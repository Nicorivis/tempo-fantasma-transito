// Mede o atraso do dado aberto de semáforo de Hamburgo: da troca do sinal até a mensagem chegar aqui.
// Fonte: API OGC SensorThings https://tld.iot.hamburg.de/v1.1 e MQTT em tld.iot.hamburg.de:1883.
// Licença do dado: Datenlizenz Deutschland Namensnennung 2.0 (crédito: Freie und Hansestadt Hamburg).
//
// Duas partes do atraso:
//   1. no servidor: resultTime - phenomenonTime (relógios de lá; não depende do relógio daqui);
//   2. na chegada:  instante em que a mensagem MQTT chega aqui (relógio local corrigido por SNTP) - phenomenonTime.
// phenomenonTime vem em segundos inteiros. Se for truncado, o atraso real fica entre (medido - 1 s) e o medido.
//
// Uso, a partir de a raiz do repositório:
//   node analises/atraso_hamburgo.js --segundos 600 --sinais 200
// Grava os dados brutos em dados-brutos/hamburgo (fora do Git) e imprime o resumo.
'use strict';

const API = 'https://tld.iot.hamburg.de/v1.1';
const MQTT_HOST = 'tld.iot.hamburg.de'; // iot.hamburg.de recusa a assinatura (SUBACK 0x80), testado em 11/12/2026
const MQTT_PORTA = 1883;
const NTP_HOST = 'pool.ntp.org';
const SAIDA = 'dados-brutos/hamburgo';

// ---------- funções puras (testadas em simulador/atraso-hamburgo.test.js) ----------

function atrasoServidor(obs) {
  return (Date.parse(obs.resultTime) - Date.parse(obs.phenomenonTime)) / 1000;
}

function atrasoChegada(obs, chegadaLocalMs, correcaoMs) {
  return (chegadaLocalMs + correcaoMs - Date.parse(obs.phenomenonTime)) / 1000;
}

// Instante "verdadeiro" (ms) a partir de uma referência SNTP e do contador monotônico do processo.
// O relógio do Windows pode ser acertado no meio da medição; o contador monotônico não pula.
function instanteCorrigido(ref, hrAgora) {
  return ref.local + ref.correcao + Number(hrAgora - ref.hr) / 1e6;
}

// t1 envio local, t2 recebido no servidor, t3 enviado pelo servidor, t4 chegada local (ms)
function diferencaRelogio(t1, t2, t3, t4) {
  return ((t2 - t1) + (t3 - t4)) / 2;
}

function quantil(ordenada, q) {
  const pos = (ordenada.length - 1) * q;
  const i = Math.floor(pos);
  const f = pos - i;
  return i + 1 < ordenada.length ? ordenada[i] + f * (ordenada[i + 1] - ordenada[i]) : ordenada[i];
}

function resumo(valores, limite) {
  if (!valores.length) return { n: 0 };
  const v = valores.slice().sort((a, b) => a - b);
  return {
    n: v.length,
    min: v[0],
    p10: quantil(v, 0.1),
    mediana: quantil(v, 0.5),
    p90: quantil(v, 0.9),
    p95: quantil(v, 0.95),
    max: v[v.length - 1],
    acimaLimite: v.filter(x => x > limite).length / v.length
  };
}

// ---------- MQTT 3.1.1 mínimo, só para assinar (sem dependência externa) ----------

function tamanhoRestante(n) {
  const b = [];
  do {
    let x = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) x |= 0x80;
    b.push(x);
  } while (n > 0);
  return Buffer.from(b);
}

function texto(s) {
  const t = Buffer.from(s, 'utf8');
  const l = Buffer.alloc(2);
  l.writeUInt16BE(t.length);
  return Buffer.concat([l, t]);
}

function pacoteConnect(clientId) {
  const variavel = Buffer.concat([texto('MQTT'), Buffer.from([4, 0x02, 0, 60])]); // nível 4, sessão limpa, keepalive 60 s
  const corpo = Buffer.concat([variavel, texto(clientId)]);
  return Buffer.concat([Buffer.from([0x10]), tamanhoRestante(corpo.length), corpo]);
}

function pacoteSubscribe(id, topicos) {
  const idb = Buffer.alloc(2);
  idb.writeUInt16BE(id);
  const corpo = Buffer.concat([idb, ...topicos.map(t => Buffer.concat([texto(t), Buffer.from([0])]))]);
  return Buffer.concat([Buffer.from([0x82]), tamanhoRestante(corpo.length), corpo]);
}

function montarPublish(topico, mensagem) {
  const corpo = Buffer.concat([texto(topico), Buffer.from(mensagem, 'utf8')]);
  return Buffer.concat([Buffer.from([0x30]), tamanhoRestante(corpo.length), corpo]);
}

// Separa pacotes completos; devolve o que sobrar para juntar com os próximos bytes.
function lerPacotes(buf) {
  const pacotes = [];
  let i = 0;
  while (i < buf.length) {
    let mult = 1, tam = 0, j = i + 1, b;
    do {
      if (j >= buf.length) return { pacotes, resto: buf.subarray(i) };
      b = buf[j++];
      tam += (b & 0x7f) * mult;
      mult *= 128;
    } while (b & 0x80);
    if (j + tam > buf.length) return { pacotes, resto: buf.subarray(i) };
    const tipo = buf[i] >> 4;
    const corpo = buf.subarray(j, j + tam);
    const p = { tipo };
    if (tipo === 3) {
      const qos = (buf[i] >> 1) & 3;
      const lt = corpo.readUInt16BE(0);
      p.topico = corpo.subarray(2, 2 + lt).toString('utf8');
      p.mensagem = corpo.subarray(2 + lt + (qos ? 2 : 0)).toString('utf8');
    }
    pacotes.push(p);
    i = j + tam;
  }
  return { pacotes, resto: buf.subarray(i) };
}

// Separa os atrasos em "na hora" (até o corte) e "atrasados" (lotes que chegam muito depois).
function separarFaixas(valores, corte) {
  const naHora = valores.filter(v => v <= corte);
  const atrasados = valores.filter(v => v > corte);
  return { naHora, atrasados, fracaoAtrasados: valores.length ? atrasados.length / valores.length : 0 };
}

function idDoTopico(t) {
  const m = /Datastreams\((\d+)\)/.exec(t);
  return m ? Number(m[1]) : null;
}

// ---------- rede (só roda pela linha de comando) ----------

function medirRelogio() {
  const dgram = require('dgram');
  return new Promise((resolve, reject) => {
    const s = dgram.createSocket('udp4');
    const pedido = Buffer.alloc(48);
    pedido[0] = 0x1b; // versão 3, modo cliente
    let t1;
    const tempo = setTimeout(() => { s.close(); reject(new Error('NTP sem resposta')); }, 5000);
    s.on('message', m => {
      const t4 = Date.now();
      clearTimeout(tempo);
      s.close();
      const ler = o => (m.readUInt32BE(o) - 2208988800) * 1000 + (m.readUInt32BE(o + 4) / 2 ** 32) * 1000;
      resolve({ correcao: diferencaRelogio(t1, ler(32), ler(40), t4), local: t4, hr: process.hrtime.bigint() });
    });
    t1 = Date.now();
    s.send(pedido, 123, NTP_HOST, e => { if (e) reject(e); });
  });
}

async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status + ' ' + url);
  return r.json();
}

async function escolherSinais(n) {
  const filtro = encodeURIComponent("properties/layerName eq 'primary_signal'");
  const url = `${API}/Datastreams?$filter=${filtro}&$select=@iot.id,name&$top=${n}&$orderby=@iot.id`;
  return (await json(url)).value.map(d => d['@iot.id']);
}

async function historico(ids, porSinal) {
  const valores = [];
  for (const id of ids) {
    const url = `${API}/Datastreams(${id})/Observations?$top=${porSinal}&$orderby=phenomenonTime desc&$select=phenomenonTime,resultTime,result`;
    try {
      for (const o of (await json(url)).value) valores.push({ id, ...o });
    } catch (e) { /* sinal sem dado agora: segue */ }
  }
  return valores;
}

// Uma conexão por lote de 10 sinais. Testado em 11/12/2026: o broker fecha a conexão com 20 tópicos
// num SUBSCRIBE, ou com vários SUBSCRIBE de 10 sinais existentes na mesma conexão.
function assinarLote(ids, segundos, ref, chegadas, falhas) {
  const net = require('net');
  return new Promise(resolve => {
    let resto = Buffer.alloc(0);
    let aceito = false;
    const s = net.connect(MQTT_PORTA, MQTT_HOST, () => {
      s.write(pacoteConnect('tf-' + Math.random().toString(36).slice(2, 10)));
      s.write(pacoteSubscribe(1, ids.map(id => `v1.1/Datastreams(${id})/Observations`)));
    });
    const ping = setInterval(() => s.write(Buffer.from([0xc0, 0])), 30000);
    s.on('data', d => {
      const agora = instanteCorrigido(ref, process.hrtime.bigint());
      const r = lerPacotes(Buffer.concat([resto, d]));
      resto = r.resto;
      for (const p of r.pacotes) {
        if (p.tipo === 9) aceito = true;
        if (p.tipo !== 3) continue;
        try {
          const o = JSON.parse(p.mensagem);
          chegadas.push({ id: idDoTopico(p.topico), phenomenonTime: o.phenomenonTime, resultTime: o.resultTime, result: o.result, chegadaCorrigida: agora, chegada: atrasoChegada(o, agora, 0) });
        } catch (e) { /* mensagem que não é observação */ }
      }
    });
    let feito = false;
    const fim = motivo => {
      if (feito) return;
      feito = true;
      if (motivo) falhas.push({ ids, motivo, aceito });
      clearInterval(ping);
      s.destroy();
      resolve();
    };
    s.on('error', e => fim(e.message));
    s.on('close', () => fim('conexão fechada pelo broker'));
    setTimeout(() => fim(null), segundos * 1000);
  });
}

async function assinar(ids, segundos, ref) {
  const chegadas = [];
  const falhas = [];
  const lotes = [];
  for (let k = 0; k < ids.length; k += 10) {
    lotes.push(assinarLote(ids.slice(k, k + 10), segundos, ref, chegadas, falhas));
    await new Promise(r => setTimeout(r, 300)); // abre as conexões aos poucos
  }
  await Promise.all(lotes);
  if (falhas.length) console.log(`Lotes que caíram antes do fim: ${falhas.length} de ${lotes.length}`);
  return chegadas;
}

function arg(nome, padrao) {
  const i = process.argv.indexOf('--' + nome);
  return i > 0 ? Number(process.argv[i + 1]) : padrao;
}

function linha(nome, r) {
  if (!r.n) return `${nome}: sem dados`;
  const f = x => x.toFixed(2);
  return `${nome}: n=${r.n} min=${f(r.min)} p10=${f(r.p10)} mediana=${f(r.mediana)} p90=${f(r.p90)} p95=${f(r.p95)} max=${f(r.max)} s; acima de 1 s: ${(100 * r.acimaLimite).toFixed(1)}%`;
}

async function principal() {
  const fs = require('fs');
  const segundos = arg('segundos', 600);
  const nSinais = arg('sinais', 200);
  fs.mkdirSync(SAIDA, { recursive: true });

  const refInicio = await medirRelogio();
  console.log(`Relógio local: correção de ${(refInicio.correcao / 1000).toFixed(3)} s (SNTP, ${NTP_HOST})`);
  const ids = await escolherSinais(nSinais);
  console.log(`Sinais escolhidos: ${ids.length} (primary_signal, menores ids)`);

  const hist = await historico(ids, 40);
  const chegadas = await assinar(ids, segundos, refInicio);
  const refFim = await medirRelogio();
  // Conferência: o instante do fim pelo contador monotônico deve bater com o SNTP do fim.
  const deriva = (refFim.local + refFim.correcao) - instanteCorrigido(refInicio, refFim.hr);

  const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(`${SAIDA}/medicao-${carimbo}.json`, JSON.stringify({ correcaoInicio: refInicio.correcao, correcaoFim: refFim.correcao, deriva, ids, hist, chegadas }));

  const servHist = hist.map(atrasoServidor);
  const servVivo = chegadas.filter(c => c.resultTime).map(atrasoServidor);
  const verde = chegadas.filter(c => c.result === 3);
    console.log(`Correção no fim: ${(refFim.correcao / 1000).toFixed(3)} s; diferença entre o contador monotônico e o SNTP do fim: ${(deriva / 1000).toFixed(3)} s`);
  const CORTE = 10; // s: acima disso é lote atrasado, não atraso de transmissão
  const mostrar = (nome, valores) => {
    const f = separarFaixas(valores, CORTE);
    console.log(`${nome}: ${(100 * f.fracaoAtrasados).toFixed(1)}% chegaram com mais de ${CORTE} s`);
    console.log('  ' + linha('na hora', resumo(f.naHora, 1)));
    console.log('  ' + linha('atrasados', resumo(f.atrasados, 1)));
  };
  mostrar('Servidor, histórico (resultTime - phenomenonTime)', servHist);
  mostrar('Servidor, ao vivo', servVivo);
  mostrar('Chegada aqui, todas as trocas', chegadas.map(c => c.chegada));
  mostrar('Chegada aqui, trocas para verde', verde.map(c => c.chegada));
  mostrar('Rede (chegada - resultTime)', chegadas.filter(c => c.resultTime).map(c => c.chegada - atrasoServidor(c)));
  const porSinal = new Map();
  for (const c of chegadas) { const l = porSinal.get(c.id) || []; l.push(c.chegada); porSinal.set(c.id, l); }
  const sinaisAtrasados = [...porSinal.values()].filter(l => separarFaixas(l, CORTE).fracaoAtrasados > 0.5).length;
  console.log(`Sinais com mais da metade das trocas atrasadas: ${sinaisAtrasados} de ${porSinal.size}`);
  console.log(`Sinais com troca recebida: ${new Set(chegadas.map(c => c.id)).size} de ${ids.length}`);
}

module.exports = { atrasoServidor, atrasoChegada, diferencaRelogio, instanteCorrigido, resumo, separarFaixas, pacoteConnect, pacoteSubscribe, montarPublish, lerPacotes, idDoTopico };

if (require.main === module) principal().catch(e => { console.error(e); process.exit(1); });
