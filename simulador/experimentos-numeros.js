/*
 * Gera as estatísticas de todas as circunstâncias: quanto a ajuda muda cada cena, conforme o movimento da rua
 * e a parte dos carros que recebe ajuda.
 * Rodar na raiz do projeto:  node simulador/experimentos-numeros.js [processos] [cena ...]
 * Saída: simulador/numeros-resultados.js e docs/RESULTADOS-NUMEROS.md. Não edite as saídas à mão.
 *
 * Cada comparação usa os mesmos sorteios com e sem a ajuda. "Dia" é um sorteio de motoristas e horários.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const TF = require('./nucleo.js');
const E = require('./estrada.js');
const CO = require('./corredor.js');
const AV = require('./avenida.js');

const PRIMEIRA = 5000; // sementes que nenhum outro experimento usou
const T95 = { 19: 2.093, 99: 1.984, 199: 1.972 };
const AJUDAS = [['hoje', 'Hoje', {}]]
  .concat([25, 50, 75, 100].map((p) => [`aviso${p}`, `Aviso em ${p}% dos carros`, { fracaoAviso: p / 100 }]))
  .concat([25, 50, 75, 100].map((p) => [`conectados${p}`, `${p}% dos carros conectados`, { fracaoConectados: p / 100 }]));

// problemas da avenida, desligados um a um
const SEM = [['semOnibus', 'onibus'], ['semAmarelo', 'amarelo'], ['semTrocas', 'trocas'], ['semLaterais', 'laterais'], ['semDistraidos', 'distraidos']];

const CENAS = [
  {
    chave: 'semaforo', nome: 'Um semáforo', dias: 200,
    detalhe: 'Fila de 60 carros, para nunca faltar carro no verde. Distraído é o motorista que olhava o celular quando o sinal abriu.',
    medidas: [{ chave: 'carros', nome: 'Carros que passam por verde', unidade: 'carros', melhor: 'mais', casas: 1 }],
    condicoes: [
      ['v15', 'Verde de 15 s', { verde: 15 }], ['v30', 'Verde de 30 s', {}], ['v45', 'Verde de 45 s', { verde: 45 }], ['v60', 'Verde de 60 s', { verde: 60 }],
      ['d0', 'Verde de 30 s, ninguém distraído', { fracaoDistraidos: 0 }], ['d30', 'Verde de 30 s, 30% distraídos', { fracaoDistraidos: 0.3 }],
      ['cheia', 'Verde de 30 s, rua cheia depois do sinal', { ruaCheia: true }],
      ['atraso2', 'Verde de 30 s, aviso chegando 2 s depois do verde (como em Hamburgo)', { atrasoAviso: 2 }]
    ],
    amostra: 1,
    rodar: (op) => ({ carros: TF.simularSemaforo(Object.assign({ N: 60, amostrarCada: 0 }, op)).cruzaram })
  },
  {
    chave: 'cruzamento', nome: 'Alguém avança o vermelho', dias: 200,
    detalhe: 'A chance de conflito grave com o primeiro carro da fila, a cada 100 motoristas que avançam o vermelho da outra rua. O tempo é o intervalo em que todos os sinais ficam vermelhos.',
    medidas: [{ chave: 'conflito', nome: 'Conflitos graves a cada 100 avanços', unidade: 'em 100', melhor: 'menos', casas: 1 }],
    condicoes: [1, 2, 3].map((s) => [`vg${s}`, `${s} s de vermelho para todos`, { parametros: { cruzamento: { vermelhoGeral: s } } }]),
    amostra: 1,
    rodar: (op) => ({ conflito: 100 * TF.simularCruzamento(op).probConflito })
  },
  {
    chave: 'corredor', nome: 'Três semáforos seguidos', dias: 100,
    detalhe: 'Fila de 30 carros e semáforos a 200 m um do outro, com 30 s de verde a cada 90 s.',
    medidas: [
      { chave: 'atraso', nome: 'Atraso por carro', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'paradas', nome: 'Paradas depois do 1º semáforo, por carro', unidade: 'paradas', melhor: 'menos', casas: 2 }
    ],
    condicoes: [['ondaVerde', 'Onda verde'], ['simultaneo', 'Todos abrem juntos'], ['contraOnda', 'Sinais desencontrados']].map(([c, n]) => [c, n, { defasagem: c }]),
    rodar: (op) => { const r = CO.simularCorredor(op); return { atraso: r.atrasoMedio, paradas: r.paradasPorCarro }; }
  },
  {
    chave: 'estrada', nome: 'Uma freada na estrada', dias: 200,
    detalhe: 'Quarenta carros a 54 km/h. O primeiro freia, segura por 2 s e volta a andar.',
    medidas: [
      { chave: 'pararam', nome: 'Carros que param por completo', unidade: 'de 39', melhor: 'menos', casas: 1 },
      { chave: 'atraso', nome: 'Atraso por carro', unidade: 's', melhor: 'menos', casas: 1 }
    ],
    condicoes: [[30, 'O primeiro cai para 30 km/h'], [20, 'O primeiro cai para 20 km/h'], [10.8, 'O primeiro cai para 11 km/h']]
      .map(([k, n]) => [`v${Math.round(k)}`, n, { parametros: { evento: { vMin: k / 3.6 } } }]),
    amostra: 2,
    rodar: (op) => { const r = E.compararComSemEvento(op); return { pararam: r.paradas, atraso: r.atrasoTotal / r.carrosMedidos }; }
  },
  {
    chave: 'avenida', nome: 'A avenida do dia a dia', dias: 20,
    detalhe: 'Avenida de 800 m com duas faixas por sentido, três semáforos, ônibus, trocas de faixa, ruas laterais, distraídos e decisão no amarelo. Cada dia mede uma hora.',
    medidas: [
      { chave: 'viagem', nome: 'Viagem de 800 m', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'paradas', nome: 'Paradas por carro', unidade: 'paradas', melhor: 'menos', casas: 2 },
      { chave: 'freadas', nome: 'Freadas fortes a cada 100 carros', unidade: 'em 100', melhor: 'menos', casas: 2 },
      { chave: 'vermelho', nome: 'Passagens no vermelho a cada mil', unidade: 'por mil', melhor: 'menos', casas: 1 }
    ],
    condicoes: [300, 400, 500, 600, 700].map((q) => [`q${q}`, `${q} carros por hora em cada faixa`, { porFaixa: q }]).concat([
      ['atraso2', '600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo)', { porFaixa: 600, atrasoAviso: 2 }],
      ['soInfo', '600 carros por faixa, conectado só com a informação (mesma distância de um motorista)', { porFaixa: 600, soInformacao: true }]
    ]),
    extras: SEM.map(([c, p]) => [c, p, { problemas: { [p]: false } }]),
    amostra: 3,
    rodar: (op) => {
      const r = AV.simularAvenida(op);
      return { viagem: r.viagem, paradas: r.paradas, freadas: r.freadasPor100, vermelho: r.vermelhoPorMil, parado: r.tempoParado, livre: r.tempoLivre, saturou: r.saturou };
    }
  }
];

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);
const quantil = (v, p) => { const s = v.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };
const resumo = (v) => ({ media: media(v), p10: quantil(v, 0.1), p90: quantil(v, 0.9) });

// a - b, dia a dia: média, intervalo de 95% e em quantos dias de cada 100 ficou melhor.
function comparar(a, b, melhor) {
  const d = a.map((x, i) => x - b[i]), n = d.length, m = media(d), t = T95[n - 1];
  if (!t) throw new Error(`sem valor t para ${n} dias`);
  const ep = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n);
  const bom = d.filter((x) => (melhor === 'mais' ? x > 1e-9 : x < -1e-9)).length;
  return { dif: m, de: m - t * ep, ate: m + t * ep, claro: m - t * ep > 0 || m + t * ep < 0, melhorou: Math.round(100 * bom / n) };
}

function medir({ cena, cond, ajuda, semente }) {
  const c = CENAS.find((x) => x.chave === cena);
  const a = AJUDAS.concat(c.extras || []).find((x) => x[0] === ajuda);
  return c.rodar(Object.assign({ semente }, c.condicoes.find((x) => x[0] === cond)[2], a[2]));
}

function rodarTudo(processos, cenas) {
  const tarefas = cenas.flatMap((c) => c.condicoes.flatMap(([cond]) => AJUDAS.concat(c.extras || []).flatMap(([ajuda]) =>
    Array.from({ length: c.dias }, (_, i) => ({ cena: c.chave, cond, ajuda, semente: PRIMEIRA + i, i })))));
  tarefas.sort((a, b) => (b.cena === 'avenida') - (a.cena === 'avenida'));
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { numeros: true } });
      const dar = () => { if (prox < tarefas.length) w.postMessage(tarefas[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        const k = `${t.cena}|${t.cond}|${t.ajuda}`;
        (saida[k] = saida[k] || [])[t.i] = r;
        if (++feitas % 500 === 0) process.stderr.write(`${feitas}/${tarefas.length}\n`);
        dar();
        if (feitas === tarefas.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

// Junta os sorteios de uma cena numa tabela pequena, já arredondada.
function tabela(c, saida) {
  const g = { nome: c.nome, detalhe: c.detalhe, dias: c.dias, medidas: c.medidas, condicoes: {}, digital: {} };
  const am = saida[`${c.chave}|${c.condicoes[c.amostra || 0][0]}|hoje`][0];
  c.medidas.forEach((m) => { g.digital[m.chave] = am[m.chave]; });
  c.condicoes.forEach(([cond, nome]) => {
    const hoje = saida[`${c.chave}|${cond}|hoje`], casas = {};
    AJUDAS.concat(c.extras || []).forEach(([ajuda]) => {
      const dias = saida[`${c.chave}|${cond}|${ajuda}`], cel = {};
      const saturou = dias.filter((d, i) => d.saturou || hoje[i].saturou).length;
      if (saturou) cel.saturou = dias.filter((d) => d.saturou).length;
      c.medidas.forEach((m) => {
        if (saturou) { cel[m.chave] = null; return; }
        const v = dias.map((d) => d[m.chave]), r = resumo(v), q = m.casas + 1;
        cel[m.chave] = { media: arred(r.media, q), p10: arred(r.p10, q), p90: arred(r.p90, q) };
        if (ajuda !== 'hoje') {
          const k = comparar(v, hoje.map((d) => d[m.chave]), m.melhor);
          Object.assign(cel[m.chave], { dif: arred(k.dif, q + 1), de: arred(k.de, q + 1), ate: arred(k.ate, q + 1), claro: k.claro, melhorou: k.melhorou });
        }
      });
      if (c.chave === 'avenida' && !saturou) { cel.parado = arred(media(dias.map((d) => d.parado)), 1); cel.livre = arred(media(dias.map((d) => d.livre)), 1); }
      casas[ajuda] = cel;
    });
    g.condicoes[cond] = { nome, casas };
  });
  return g;
}

const br = (x, c) => (x === null || x === undefined ? '' : x.toFixed(c).replace('.', ',').replace('-', '−'));
const sinal = (x, c) => (Number(x.toFixed(c)) > 0 ? '+' : '') + br(Number(x.toFixed(c)) === 0 ? 0 : x, c);

function markdown(R) {
  const o = ['# Os números de cada circunstância', '',
    `Gerado por \`node simulador/experimentos-numeros.js\`. Não edite à mão. Todo número daqui é **SIMULAÇÃO**. ${R.aviso}`, '',
    'Cada casa mostra a mudança média contra hoje, com o intervalo de 95% entre parênteses. Os sorteios são os mesmos com e sem a ajuda. "Sem diferença clara" quer dizer que o intervalo passa pelo zero. "A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora, ou que algum carro não saiu no prazo; aí a média perde o sentido e a tabela conta os dias.', ''];
  Object.values(R.cenas).forEach((c) => {
    o.push(`## ${c.nome}`, '', `${c.detalhe} ${c.dias} sorteios por casa.`, '');
    c.medidas.forEach((m) => {
      const cols = AJUDAS.slice(1).map((a) => a[0]);
      o.push(`### ${m.nome} (melhor: ${m.melhor})`, '', `| Circunstância | Hoje (8 em cada 10 dias) | ${AJUDAS.slice(1).map((a) => a[1]).join(' | ')} |`, `|---|---:|${cols.map(() => '---:').join('|')}|`);
      Object.values(c.condicoes).forEach((k) => {
        const h = k.casas.hoje[m.chave];
        o.push(`| ${k.nome} | ${h ? `${br(h.media, m.casas)} (${br(h.p10, m.casas)} a ${br(h.p90, m.casas)})` : `a rua não dá conta em ${k.casas.hoje.saturou} de ${c.dias} dias`} | ${cols.map((a) => {
          const x = k.casas[a][m.chave];
          if (!x) return `a rua não dá conta em ${k.casas[a].saturou} de ${c.dias} dias`;
          return x.claro ? `${sinal(x.dif, m.casas)} (${sinal(x.de, m.casas)} a ${sinal(x.ate, m.casas)})` : 'sem diferença clara';
        }).join(' | ')} |`);
      });
      o.push('');
    });
  });
  const A = R.cenas.avenida;
  if (A) {
    const nomes = { semOnibus: 'Ônibus parando na faixa', semAmarelo: 'Cada um decide de um jeito no amarelo', semTrocas: 'Troca de faixa', semLaterais: 'Ruas laterais', semDistraidos: 'Motoristas distraídos' };
    o.push('### Quanto cada coisa custa na viagem, por movimento (s)', '', `| O que | ${Object.values(A.condicoes).map((k) => k.nome).join(' | ')} |`, `|---|${Object.keys(A.condicoes).map(() => '---:').join('|')}|`);
    Object.entries(nomes).forEach(([s, n]) => o.push(`| ${n} | ${Object.values(A.condicoes).map((k) => {
      const x = k.casas[s].viagem;
      if (!x) return `a rua não dá conta em ${k.casas.hoje.saturou || 0} de ${A.dias} dias com isso, e em ${k.casas[s].saturou} sem isso`;
      return x.claro ? sinal(-x.dif, 0) : 'sem diferença clara';
    }).join(' | ')} |`));
    o.push('');
  }
  return o.join('\n');
}

async function principal() {
  const args = process.argv.slice(2), processos = Number(args[0]) || 4, quais = args.slice(1);
  const arq = path.join(__dirname, 'numeros-resultados.js');
  const cenas = quais.length ? CENAS.filter((c) => quais.includes(c.chave)) : CENAS;
  const antes = quais.length && fs.existsSync(arq) ? require(arq).cenas : {};
  const saida = await rodarTudo(processos, cenas);
  const R = { aviso: TF.AVISO, primeiraSemente: PRIMEIRA, ajudas: AJUDAS.map((a) => [a[0], a[1]]), cenas: {} };
  CENAS.forEach((c) => { if (cenas.includes(c)) R.cenas[c.chave] = tabela(c, saida); else if (antes[c.chave]) R.cenas[c.chave] = antes[c.chave]; });
  fs.writeFileSync(arq, `// Gerado por node simulador/experimentos-numeros.js. Não edite à mão.\n(function (raiz, R) {\n  if (typeof module === 'object' && module.exports) module.exports = R;\n  else raiz.NumerosTempoFantasma = R;\n})(this, ${JSON.stringify(R)});\n`);
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-NUMEROS.md'), markdown(R));
}

if (!isMainThread && workerData && workerData.numeros) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = { AJUDAS, CENAS, PRIMEIRA, comparar, resumo, medir, markdown };
