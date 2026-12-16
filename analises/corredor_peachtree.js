// Gera docs/dados/corredor-peachtree.md (saída padrão) e docs/dados/corredor-peachtree.json: por que o modelo de uma
// faixa exagerava "quem parou num semáforo para de novo no seguinte" no norte de Peachtree (docs/dados/corredor.md),
// passo a passo (desenho desenho interno do projeto, fora deste repositório: 2026-12-16-corredor-transversais-design.md, decisões 10 e 12).
// Comparação, não calibração: nenhum parâmetro de motorista muda aqui. Simulação: carros desenhados por computador.
// Uso (da raiz do projeto, em segundo plano; o número é o de processos):
//   node analises/corredor_peachtree.js 8 > docs/dados/corredor-peachtree.md
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const AV = require('../simulador/avenida.js');
const CO = require('../simulador/corredor.js');

const SORTEIOS = 100;
const SEMENTE_UMA_FAIXA = 2000; // 2001 a 2100, as de analises/corredor.js
const SEMENTE_AVENIDA = 3000; // 3001 a 3100, nenhum outro gerador usa
const AQUECIMENTO = 300; // s
const MEDIDO = 900; // s: 15 min, como cada período gravado
const LIVRE_ANTES = 200; // m antes da 1ª linha
const DEPOIS_DA_ULTIMA = 200; // m de via depois da última linha
const LONGE = 0.15; // 15 pontos percentuais: par que "continua longe" no último passo
const META = 0.10; // decisão 10: diferença ponderada de até 10 pontos no total
// Folga do sinal "normal" (ESCOLHA DO PROJETO): mediana de 0 a 5 s (a partida de quem sai na frente), 3º quartil até
// 10 s e 10 ciclos ou mais. Fora disso, o alinhamento do arquivo de sinal continua suspeito.
const FOLGA = { mediana: 5, q3: 10, ciclos: 10 };
const DESTAQUE = { sentido: 'norte', de: '11th', para: '12th', periodo: '0400-0415' };
const PERIODOS = ['1245-0100', '0400-0415'];
const NOME_PERIODO = { '1245-0100': '12h45', '0400-0415': '16h00' };
const SENTIDOS = ['norte', 'sul'];
const CODIGO = { norte: 'NB', sul: 'SB' };
const CZ = { '10th': 1, '11th': 2, '12th': 3 };

const br = (x, c) => x.toFixed(c).replace('.', ',');
const pct = (x) => br(100 * x, 0) + '%';
// Folga com 1 casa, do valor de 2 casas do JSON, com a metade para cima: a mesma regra de br_folga em
// analises/ngsim_corredor_detalhe.py, para os dois arquivos gerados mostrarem o mesmo número.
const brFolga = (x) => br(Math.round(x * 10 + 1e-9) / 10, 1);
const pontos = (d) => { const n = Math.round(100 * d); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); };
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// Os pares de um sentido e período em ordem de viagem (o 2º de um é o 1º do seguinte).
function paresEmOrdem(D, sentido, periodo) {
  const l = D.porPeriodo.filter((p) => p.sentido === sentido && p.periodo === periodo);
  if (!l.length) throw new Error(`sem pares para ${sentido} ${periodo} em ngsim-corredor-detalhe.json`);
  const primeiro = l.find((p) => !l.some((q) => q.para === p.de));
  const ordem = [primeiro];
  while (ordem.length < l.length) ordem.push(l.find((q) => q.de === ordem[ordem.length - 1].para));
  return ordem;
}

// Opções de AV.simularAvenida para a réplica de Peachtree num sentido e período (passo 5: tudo medido).
// O ciclo de cada sinal é o do par que começa nele; o do último, o do par que acaba nele (o arquivo do período não
// traz outro no mesmo sentido). A defasagem de cada sinal soma as dos pares anteriores.
function opcoesCorredor(D, sentido, periodo) {
  const pares = paresEmOrdem(D, sentido, periodo);
  const linhas = [LIVRE_ANTES];
  pares.forEach((p) => linhas.push(Math.round((linhas[linhas.length - 1] + p.distancia) * 10) / 10));
  const tempos = [];
  let def = 0;
  pares.forEach((p, k) => {
    const t = p.tempos;
    tempos.push({ verde: t.verde1, amarelo: t.amarelo1, ciclo: t.ciclo, defasagem: k === 0 ? 0 : def % t.ciclo });
    def += t.defasagem;
    if (k === pares.length - 1) tempos.push({ verde: t.verde2, amarelo: t.amarelo2, ciclo: t.ciclo, defasagem: def % t.ciclo });
  });
  const entradaPorHora = pares.map((p) => (p.entraram * 3600) / p.duracao).concat([0]);
  const fracaoSaida = pares.map((p) => p.sairam / (p.passaramOsDois + p.sairam)).concat([0]);
  return {
    corredor: {
      linhas, comprimentoVia: linhas[linhas.length - 1] + DEPOIS_DA_ULTIMA, tempos,
      porFaixa: pares[0].fluxoPorFaixa, entradaPorHora, fracaoSaida
    },
    problemas: { onibus: false }, travessia: false, controle: 'fixo', medirCorredor: true,
    aquecimento: AQUECIMENTO, medido: MEDIDO, limiteExtra: 0
  };
}

// Opções de CO.simularCorredor do gerador antigo (analises/corredor.js, linhas 63 a 69), uma por par do sentido e
// período, em ordem de viagem, com a fila N. Os tempos vêm de ngsim-corredor.json, como lá.
function opcoesUmaFaixa(J, D, sentido, periodo, N) {
  return paresEmOrdem(D, sentido, periodo).map((p) => {
    const s = J.peachtreeSinais.find((x) => x.sentido === CODIGO[sentido] && x.periodo === periodo && x.de === p.de && x.para === p.para);
    const par = J.locais.peachtree.pares.find((x) => x.sentido === sentido && x.de === CZ[p.de] && x.para === CZ[p.para]);
    const orig = J.peachtreeSinais.find((o) => o.sentido === s.sentido && o.periodo === s.periodo && o.para === s.de);
    const sinais = [
      { x: 0, verde: orig ? orig.verde : s.verde, amarelo: orig ? orig.amarelo : s.amarelo, ciclo: s.ciclo },
      { x: par.distancia, verde: s.verde, amarelo: s.amarelo, ciclo: s.ciclo },
    ];
    return { de: p.de, para: p.para, opcoes: { sinais, defasagem: [0, s.defasagem], N, duracao: 250 } };
  });
}

// As 5 colunas da decisão 12. Cada uma soma um passo à anterior.
function passos() {
  return [
    { nome: 'Modelo antigo (1 faixa, fila de 20)', marcacao: 'ESCOLHA DO PROJETO',
      muda: 'o modelo de docs/dados/corredor.md: 1 faixa, fila de 20 carros parada no 1º semáforo, tempos de ngsim-corredor.json; real com os dois períodos juntos' },
    { nome: '1 faixa, fila medida por faixa', marcacao: 'HIPÓTESE',
      muda: 'a fila do modelo passa a ser a medida por faixa no 1º semáforo do par (percentil 90 por ciclo, arredondado, no mínimo 1 carro)' },
    { nome: 'Real separado por período', marcacao: 'HIPÓTESE',
      muda: 'o mesmo modelo do passo 2, comparado com o real de cada período, e não com os dois períodos juntos' },
    { nome: 'Avenida de 2 faixas, chegadas medidas', marcacao: 'HIPÓTESE',
      muda: 'a avenida de duas faixas com os três semáforos em sequência, tempos do período, chegadas sorteadas no fluxo medido por faixa, sem entradas nem saídas entre as linhas' },
    { nome: 'Mais entradas e saídas pelas transversais', marcacao: 'HIPÓTESE',
      muda: 'o passo 4 mais as entradas e saídas medidas entre as linhas (veíc/h e fração que sai, por cruzamento)' },
  ];
}

// Intervalo de 95% de Wilson para x de n.
function wilson(x, n) {
  if (!n) return [0, 1];
  const z = 1.96, p = x / n, z2 = z * z;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const meia = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, centro - meia), Math.min(1, centro + meia)];
}

// Linhas cujo modelo no último passo fica a mais de `limite` do real do período.
function paresLonge(linhas, limite) {
  return linhas.filter((l) => {
    const m = l.modelo[l.modelo.length - 1];
    return Math.abs(m - l.real.paramDeNovo / l.real.pararamNo1) > limite;
  });
}

function folgaDe(D, cruzamento, sentido, periodo) {
  return D.folgas.find((f) => f.cruzamento === cruzamento && f.sentido === sentido && f.periodo === periodo) || null;
}

// O que sobra num par que continua longe: número do período, alinhamento do sinal do 2º e as transversais.
function textoPar(l, D) {
  const m = l.modelo[l.modelo.length - 1], x = l.real.paramDeNovo, n = l.real.pararamNo1, real = x / n;
  const [a, b] = wilson(x, n);
  const p = D.porPeriodo.find((q) => q.sentido === l.sentido && q.periodo === l.periodo && q.de === l.de && q.para === l.para);
  const f = folgaDe(D, l.para, l.sentido, l.periodo);
  const partes = [];
  partes.push(`**${l.sentido}, ${l.de} para ${l.para}, ${NOME_PERIODO[l.periodo]}:** o modelo dá ${pct(m)} no último passo e a rua, ${pct(real)} (${x} de ${n}); diferença de ${pontos(m - real)} pontos. Suspeitos que sobram (**INFERÊNCIA**):`);
  partes.push(`- **número por período:** o real é ${x} de ${n} carros; o intervalo de 95% (Wilson) vai de ${pct(a)} a ${pct(b)}. O modelo fica ${m >= a && m <= b ? 'dentro' : 'fora'} dele${m >= a && m <= b ? ': a diferença cabe no acaso de uma amostra tão pequena' : ''}.`);
  if (f) {
    const motivos = [];
    if (!(f.mediana >= 0 && f.mediana <= FOLGA.mediana)) motivos.push(`a mediana passa de ${FOLGA.mediana} s`);
    if (!(f.q3 <= FOLGA.q3)) motivos.push(`o 3º quartil passa de ${FOLGA.q3} s (folga espalhada)`);
    if (!(f.n >= FOLGA.ciclos)) motivos.push(`só ${f.n} ciclos medidos`);
    partes.push(`- **alinhamento do sinal da ${l.para}:** folga mediana de ${brFolga(f.mediana)} s entre o verde do arquivo e a partida do 1º da fila (quartis ${brFolga(f.q1)} a ${brFolga(f.q3)} s, ${f.n} ciclos). ${motivos.length ? `O alinhamento continua suspeito: ${motivos.join('; ')}` : 'Fica na faixa de quem sai na frente; não aponta desalinhamento'}.`);
  } else {
    partes.push(`- **alinhamento do sinal da ${l.para}:** sem folga medida neste sentido e período; continua suspeito.`);
  }
  const muda = l.modelo.length >= 5 ? l.modelo[4] - l.modelo[3] : null;
  partes.push(`- **entradas pelas transversais:** na rua entraram ${p ? p.entraram : '?'} e saíram ${p ? p.sairam : '?'} carros entre as linhas no período${muda === null ? '' : `; somar as entradas e saídas medidas (passo 5) mudou este par em ${pontos(muda)} pontos`}. No modelo, quem entra vem só pela direita, no verde da transversal; na rua vem também de garagens, de outras faixas e de quem vira dentro do cruzamento (docs/dados/ngsim-corredor-detalhe.md).`);
  return partes.join('\n');
}

// O par que sobrava no diagnóstico preliminar do desenho (seção 1.1): norte, 11th para 12th, 16h00.
function textoDestaque(linhas, D) {
  const l = linhas.find((r) => r.sentido === DESTAQUE.sentido && r.de === DESTAQUE.de && r.para === DESTAQUE.para && r.periodo === DESTAQUE.periodo);
  if (!l) return '';
  const m = l.modelo[l.modelo.length - 1], x = l.real.paramDeNovo, n = l.real.pararamNo1, real = x / n;
  const [a, b] = wilson(x, n);
  const fecha = Math.abs(m - real) <= LONGE;
  return `**O par que sobrava no diagnóstico preliminar** (desenho, seção 1.1: ${l.sentido}, ${l.de} para ${l.para}, ${NOME_PERIODO[l.periodo]}). ` +
    `Passo a passo, o modelo dá ${l.modelo.map(pct).join(' → ')}; a rua, ${pct(real)} (${x} de ${n}; intervalo de 95% de Wilson, ${pct(a)} a ${pct(b)}). ` +
    (fecha
      ? `No passo ${l.modelo.length} fica a ${pontos(m - real)} pontos: fecha dentro do limite de ${br(100 * LONGE, 0)} pontos.`
      : `No passo ${l.modelo.length} fica a ${pontos(m - real)} pontos: não fecha (limite de ${br(100 * LONGE, 0)} pontos); os suspeitos que sobram estão logo abaixo.`) +
    ' Leitura: **INFERÊNCIA**; simulação contra rua, sem ajuste.';
}

// ---------------------------------------------------------------- as rodadas

function medir(t) {
  if (t.tipo === 'umaFaixa') return CO.simularCorredor(Object.assign({ semente: t.semente }, t.opcoes)).paramDeNovo;
  const D = require('../docs/dados/ngsim-corredor-detalhe.json');
  const o = Object.assign(opcoesCorredor(D, t.sentido, t.periodo), { semente: t.semente });
  if (t.passo === 4) {
    const n = o.corredor.linhas.length;
    o.corredor = Object.assign({}, o.corredor, { entradaPorHora: new Array(n).fill(0), fracaoSaida: new Array(n).fill(0) });
  }
  return AV.simularAvenida(o).corredor.porSentido[0].porPar.map((p) => ({ pararamNo1: p.pararamNo1, paramDeNovo: p.paramDeNovo }));
}

function filaMedida(p) { return Math.max(1, Math.round(p.fila.p90)); }

function tarefas(J, D) {
  const lista = [];
  SENTIDOS.forEach((sentido) => PERIODOS.forEach((periodo) => {
    paresEmOrdem(D, sentido, periodo).forEach((p) => {
      [[1, 20], [2, filaMedida(p)]].forEach(([passo, N]) => {
        const op = opcoesUmaFaixa(J, D, sentido, periodo, N).find((x) => x.de === p.de).opcoes;
        for (let k = 1; k <= SORTEIOS; k++) lista.push({ tipo: 'umaFaixa', chave: `${sentido}|${periodo}|${p.de}|${passo}`, i: k - 1, semente: SEMENTE_UMA_FAIXA + k, opcoes: op });
      });
    });
    [4, 5].forEach((passo) => {
      for (let k = 1; k <= SORTEIOS; k++) lista.push({ tipo: 'avenida', chave: `${sentido}|${periodo}|${passo}`, i: k - 1, semente: SEMENTE_AVENIDA + k, sentido, periodo, passo });
    });
  }));
  return lista;
}

function rodarEmProcessos(lista, processos) {
  const saida = {};
  let prox = 0, feitas = 0;
  // as rodadas da avenida, mais longas, vão primeiro
  lista = lista.slice().sort((a, b) => (a.tipo === 'avenida' ? 0 : 1) - (b.tipo === 'avenida' ? 0 : 1));
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { peachtree: true } });
      const dar = () => { if (prox < lista.length) w.postMessage(lista[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        (saida[t.chave] = saida[t.chave] || [])[t.i] = r;
        if (++feitas % 200 === 0) process.stderr.write(`${feitas}/${lista.length}\n`);
        dar();
        if (feitas === lista.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

// Junta os sorteios: uma linha por sentido, par e período, com o modelo de cada passo.
function juntar(saida, J, D) {
  const linhas = [];
  SENTIDOS.forEach((sentido) => PERIODOS.forEach((periodo) => {
    const av = [4, 5].map((passo) => saida[`${sentido}|${periodo}|${passo}`]);
    paresEmOrdem(D, sentido, periodo).forEach((p, q) => {
      const um = [1, 2].map((passo) => { const v = saida[`${sentido}|${periodo}|${p.de}|${passo}`]; return v.reduce((a, b) => a + b, 0) / v.length; });
      const avenida = av.map((v) => {
        const pararam = v.reduce((a, r) => a + r[q].pararamNo1, 0), deNovo = v.reduce((a, r) => a + r[q].paramDeNovo, 0);
        return { fracao: pararam ? deNovo / pararam : 0, pararamPorRodada: pararam / v.length };
      });
      const par = J.locais.peachtree.pares.find((x) => x.sentido === sentido && x.de === CZ[p.de] && x.para === CZ[p.para]);
      linhas.push({
        sentido, periodo, de: p.de, para: p.para, distancia: p.distancia, filaMedida: filaMedida(p),
        modelo: [um[0], um[1], um[1], avenida[0].fracao, avenida[1].fracao].map(r4),
        pararamNo1Modelo: { passo4: r4(avenida[0].pararamPorRodada), passo5: r4(avenida[1].pararamPorRodada) },
        real: { pararamNo1: p.pararamNo1, paramDeNovo: p.paramDeNovo },
        realJunto: { pararamNo1: par.pararamNo1, paramDeNovo: par.paramDeNovo }
      });
    });
  }));
  return linhas;
}

// Total ponderado pelos carros reais de cada coluna. Passos 1 e 2: como docs/dados/corredor.md (média dos dois
// períodos por par, peso = carros que pararam no 1º, os dois períodos juntos). Passos 3 a 5: cada período com o seu.
function totais(linhas, filtro) {
  const l = linhas.filter(filtro || (() => true));
  return [0, 1, 2, 3, 4].map((k) => {
    let m = 0, x = 0, n = 0;
    if (k < 2) {
      const pares = {};
      l.forEach((r) => { const c = `${r.sentido}|${r.de}`; (pares[c] = pares[c] || []).push(r); });
      Object.values(pares).forEach((rs) => {
        const w = rs[0].realJunto.pararamNo1;
        m += w * rs.reduce((a, r) => a + r.modelo[k], 0) / rs.length; x += rs[0].realJunto.paramDeNovo; n += w;
      });
    } else {
      l.forEach((r) => { m += r.real.pararamNo1 * r.modelo[k]; x += r.real.paramDeNovo; n += r.real.pararamNo1; });
    }
    return { modelo: r4(m / n), real: r4(x / n) };
  });
}

// ---------------------------------------------------------------- o texto

// Passo k contra o anterior: a diferença com sinal (a que a tabela mostra) e o tamanho dela, em módulo. Mostrar só o
// módulo esconde o passo que passa da rua (o modelo sai de acima para abaixo do real).
function mudancaDoPasso(T, k) {
  const d = (i) => T[i].modelo - T[i].real, antes = d(k - 1), agora = d(k);
  const n = Math.round(100 * (Math.abs(agora) - Math.abs(antes)));
  const tam = n < 0 ? `o tamanho cai ${-n}` : n > 0 ? `o tamanho sobe ${n}` : 'o tamanho fica igual';
  const lado = (x) => (x > 0 ? 'acima' : 'abaixo');
  const passa = Math.round(100 * antes) && Math.round(100 * agora) && lado(antes) !== lado(agora) ? `; o modelo passa de ${lado(antes)} para ${lado(agora)} da rua` : '';
  return `passo ${k + 1}, de ${pontos(antes)} para ${pontos(agora)} pontos (${pontos(agora - antes)} com sinal; ${tam}${passa})`;
}

function markdown(R, D) {
  const P = R.passos, out = [];
  const ultimo = P.length - 1;
  out.push('## Peachtree no norte: por que o modelo de uma faixa exagerava, passo a passo');
  out.push('');
  out.push(`> ${R.aviso}`);
  out.push('');
  out.push('Gerado por `node analises/corredor_peachtree.js 8 > docs/dados/corredor-peachtree.md`. Não edite à mão.');
  out.push('');
  out.push('**Comparação, não calibração.** Nenhum parâmetro de motorista foi mexido para bater a rua (desenho do corredor com transversais, decisão 10). Cada coluna soma um passo à anterior e mostra quanto o modelo muda.');
  out.push('');
  out.push(`Rua real: ${R.fonte}, licença ${R.licenca}, acesso em 11/12/2026 (docs/dados/ngsim-corredor-detalhe.md e docs/dados/ngsim-corredor.md). Medida: de quem parou no 1º semáforo do par (nos 150 m antes da linha, faixa comum), quantos param de novo no 2º.`);
  out.push('');
  out.push('### Os passos');
  out.push('');
  P.forEach((p, k) => out.push(`${k + 1}. **${p.nome}** (${p.marcacao}): ${p.muda}.`));
  out.push('');
  out.push('### Quem parou num semáforo para de novo no seguinte');
  out.push('');
  out.push('Cada célula: modelo (diferença para o real de referência, em pontos percentuais). Nos passos 1 e 2 a referência é o real dos dois períodos juntos, como em docs/dados/corredor.md; do passo 3 em diante, o real do período. Modelo: simulação; real: rua (NGSIM).');
  out.push('');
  out.push(`| Sentido | Par | Período | ${P.map((p, k) => `${k + 1}. ${p.nome}`).join(' | ')} | Real no período | Real, os dois períodos juntos | Folga do sinal no 2º (rua, mediana) |`);
  out.push(`|---|---|---|${P.map(() => '---:').join('|')}|---:|---:|---:|`);
  R.linhas.forEach((l) => {
    const rp = l.real.paramDeNovo / l.real.pararamNo1, rj = l.realJunto.paramDeNovo / l.realJunto.pararamNo1;
    const cel = l.modelo.map((m, k) => `${pct(m)} (${pontos(m - (k < 2 ? rj : rp))})`);
    const f = folgaDe(D, l.para, l.sentido, l.periodo);
    out.push(`| ${l.sentido} | ${l.de} para ${l.para} | ${NOME_PERIODO[l.periodo]} | ${cel.join(' | ')} | ${pct(rp)} (${l.real.paramDeNovo} de ${l.real.pararamNo1}) | ${pct(rj)} (${l.realJunto.paramDeNovo} de ${l.realJunto.pararamNo1}) | ${f ? brFolga(f.mediana) + ' s' : '—'} |`);
  });
  out.push(`| **Todos os pares (pesados pelos carros reais)** |  |  | ${R.totais.map((t) => `${pct(t.modelo)} contra ${pct(t.real)} (${pontos(t.modelo - t.real)})`).join(' | ')} |  |  |  |`);
  out.push('');
  // leitura
  const T = R.totais, dir = R.direcao;
  out.push('**Leitura.** Diferença total para a rua: ' + P.map((p, k) => `passo ${k + 1}, ${pontos(T[k].modelo - T[k].real)} pontos`).join('; ') + '. ' +
    `O passo 1 repete a conta de docs/dados/corredor.md (modelo ${pct(T[0].modelo)}, real ${pct(T[0].real)}). ` +
    `Mudança a cada passo, com sinal e no tamanho da diferença (em módulo): ${P.slice(1).map((p, j) => mudancaDoPasso(T, j + 1)).join('; ')}. ` +
    'Atenção: a parte atribuída a cada passo depende da ordem dos passos (INFERÊNCIA). Outra ordem daria outra divisão do mesmo total.');
  out.push('');
  const acerta = (dir.modeloNorte < dir.modeloSul) === (dir.realNorte < dir.realSul);
  const fechou = Math.abs(T[ultimo].modelo - T[ultimo].real) <= META && acerta;
  out.push(`**Meta de leitura (decisão 10: diferença ponderada de até ${br(100 * META, 0)} pontos no total e a direção norte contra sul certa):** no passo ${ultimo + 1}, o modelo dá ${pct(dir.modeloNorte)} no norte e ${pct(dir.modeloSul)} no sul; a rua, ${pct(dir.realNorte)} e ${pct(dir.realSul)}. ${acerta ? 'Acerta a direção' : 'Erra a direção'}, e a diferença total é de ${pontos(T[ultimo].modelo - T[ultimo].real)} pontos: ${fechou ? 'chegou à meta' : 'não chegou à meta'}. Isso é leitura, não teste: nada foi ajustado para chegar.`);
  out.push('');
  const destaque = textoDestaque(R.linhas, D);
  if (destaque) { out.push(destaque); out.push(''); }
  out.push(`### Pares que continuam longe (mais de ${br(100 * LONGE, 0)} pontos no passo ${ultimo + 1})`);
  out.push('');
  if (!R.longe.length) out.push(`Nenhum par fica a mais de ${br(100 * LONGE, 0)} pontos do real do seu período no passo ${ultimo + 1}.`);
  R.longe.forEach((l) => { out.push(textoPar(l, D)); out.push(''); });
  if (R.longe.length) out.pop();
  out.push('');
  out.push('### Alinhamento do sinal: folga por cruzamento (rua real, NGSIM)');
  out.push('');
  out.push(`Folga = partida do 1º carro da fila (faixa comum) menos o último início de verde antes dela, no arquivo de sinal do período (docs/dados/ngsim-corredor-detalhe.md). Folga de 0 a ${FOLGA.mediana} s é a de quem sai na frente; folga espalhada ou grande aponta arquivo de sinal fora do lugar (INFERÊNCIA; o casamento dos arquivos com as trajetórias foi deduzido dos dados). Régua usada acima para "não aponta desalinhamento" (ESCOLHA DO PROJETO): mediana de 0 a ${FOLGA.mediana} s, 3º quartil até ${FOLGA.q3} s e ${FOLGA.ciclos} ciclos ou mais.`);
  out.push('');
  out.push('| Cruzamento | Sentido | Período | Folga mediana | Quartis | Ciclos |');
  out.push('|---|---|---|---:|---:|---:|');
  D.folgas.slice().sort((a, b) => a.cruzamento.localeCompare(b.cruzamento) || a.sentido.localeCompare(b.sentido) || PERIODOS.indexOf(a.periodo) - PERIODOS.indexOf(b.periodo))
    .forEach((f) => out.push(`| ${f.cruzamento} | ${f.sentido} | ${NOME_PERIODO[f.periodo]} | ${brFolga(f.mediana)} s | ${brFolga(f.q1)} a ${brFolga(f.q3)} s | ${f.n} |`));
  out.push('');
  out.push('### Como foi feito');
  out.push('');
  out.push(`- Passos 1 e 2: o modelo de uma faixa (simulador/corredor.js), ${R.sorteios} sorteios por par e período, sementes ${R.sementes.umaFaixa[0]} a ${R.sementes.umaFaixa[1]} (as de analises/corredor.js), média da fração por sorteio, como lá.`);
  out.push(`- Fila do passo 2 (ESCOLHA DO PROJETO): percentil 90 da fila parada por faixa e por ciclo no 1º semáforo do par, arredondado, no mínimo 1 carro. A medida conta carros, e o carro de uma fila longa pesa mais que o de uma curta; a mediana por ciclo subestimaria a fila que o carro típico enfrenta. Filas usadas: ${R.linhas.map((l) => `${l.sentido} ${l.de}→${l.para} ${NOME_PERIODO[l.periodo]}, ${l.filaMedida}`).join('; ')}.`);
  out.push(`- Passos 4 e 5: a avenida de duas faixas (simulador/avenida.js, opção \`corredor\`), ${R.sorteios} sorteios por sentido e período, sementes ${R.sementes.avenida[0]} a ${R.sementes.avenida[1]}, ${R.aquecimento} s de aquecimento e ${R.medido} s de medida (15 min, como cada período gravado); fração = soma de quem parou de novo / soma de quem parou no 1º, nos sorteios juntos (ESCOLHA DO PROJETO). Sem ônibus, sem a rua que cruza, tempo fixo; os motoristas, a troca de faixa e o amarelo são os da avenida, sem ajuste.`);
  out.push(`- Geometria: ${LIVRE_ANTES} m livres antes da 1ª linha e as distâncias medidas entre as linhas; ${DEPOIS_DA_ULTIMA} m depois da última (ESCOLHA DO PROJETO). Tempos de cada sinal: verde e amarelo em frente do período; ciclo do par que começa no sinal (no último, o do par que acaba nele); defasagem somada par a par (docs/dados/ngsim-corredor-detalhe.json). No passo 4 o sinal de 10th no norte passa a ter o seu verde (o gerador antigo usava o de 11th, por falta do par anterior).`);
  out.push('- Demanda: fluxo por faixa comum na 1ª linha; entradas por hora = carros que entraram entre as linhas / duração do vídeo do período; fração que sai = saíram / (passaram as duas + saíram). Depois da última linha nada entra nem sai. O outro sentido roda com os mesmos tempos e fica fora da conta.');
  out.push('- Limites: 30 minutos de vídeo num só dia; poucos ciclos por período; na avenida, quem entra vem só pela direita e só no verde da transversal. A parada no 2º semáforo pode ser por fila de quem vira, pedestre ou ônibus, não só pelo vermelho.');
  out.push('');
  out.push(R.aviso);
  return out.join('\n');
}

// ---------------------------------------------------------------- principal

async function main(processos) {
  const J = require('../docs/dados/ngsim-corredor.json');
  const D = require('../docs/dados/ngsim-corredor-detalhe.json');
  const inicio = Date.now();
  const lista = tarefas(J, D);
  const saida = await rodarEmProcessos(lista, processos);
  const linhas = juntar(saida, J, D);
  const norte = totais(linhas, (l) => l.sentido === 'norte'), sul = totais(linhas, (l) => l.sentido === 'sul');
  const R = {
    aviso: AV.AVISO, marcacao: 'Modelo: simulação (carros desenhados por computador). Real: rua (NGSIM). Comparação, não calibração.',
    fonte: D.fonte, licenca: D.licenca, acesso: D.acesso,
    sorteios: SORTEIOS, sementes: { umaFaixa: [SEMENTE_UMA_FAIXA + 1, SEMENTE_UMA_FAIXA + SORTEIOS], avenida: [SEMENTE_AVENIDA + 1, SEMENTE_AVENIDA + SORTEIOS] },
    aquecimento: AQUECIMENTO, medido: MEDIDO,
    passos: passos(), linhas, totais: totais(linhas),
    direcao: { modeloNorte: norte[4].modelo, modeloSul: sul[4].modelo, realNorte: norte[4].real, realSul: sul[4].real },
    longe: paresLonge(linhas, LONGE)
  };
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.json'), JSON.stringify(R, null, 1) + '\n');
  process.stdout.write(markdown(R, D) + '\n');
  process.stderr.write(`pronto em ${Math.round((Date.now() - inicio) / 1000)} s com ${processos} processos\n`);
}

if (!isMainThread && workerData && workerData.peachtree) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) main(Number(process.argv[2]) || 4).catch((e) => { console.error(e); process.exit(1); });

module.exports = { opcoesCorredor, opcoesUmaFaixa, passos, main, paresLonge, textoPar, textoDestaque, wilson, totais, markdown, mudancaDoPasso };
