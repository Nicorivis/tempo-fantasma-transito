// Cena E, Tarefa 3: cruzamento bloqueado. Com mais motoristas entrando no cruzamento sem espaço do outro lado, a
// caixa fica bloqueada mais tempo no verde da rua que cruza e a espera dela sobe. A faixa de 0% a 40% vem das cenas
// sugeridas no estudo das causas; a referência de cerca de 20% é SÓ TRECHO, SIMULAÇÃO da Universidade da Flórida.
// A rua que cruza é uma fila sem quadra e não devolve fila para a avenida (desenho, decisão 7).
// Separado de fila-dupla.test.js porque são 30 rodadas de 300 + 1800 s (cerca de 50 s numa thread só); aqui correm
// em paralelo, como em estrada.test.js.
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// limiteExtra 0: a caixa bloqueada e a espera são medidas na janela; o tempo extra só serviria para os carros medidos
// da avenida saírem (ESCOLHA DO PROJETO, para o arquivo caber em 30 s).
const DIRECAO = { porFaixa: 600, filaDupla: 'perto', travessia: true, aquecimento: 300, medido: 1800, limiteExtra: 0 };
const SEMENTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FRACOES = [0, 0.2, 0.4];

// Roda AV.simularAvenida em várias threads e devolve só resultado().cenaE.travessia.
function simularEmParalelo(opcoes) {
  const { Worker } = require('node:worker_threads');
  const codigo = "const { parentPort, workerData } = require('node:worker_threads'); const AV = require(workerData);" +
    ' parentPort.on("message", (t) => parentPort.postMessage({ k: t.k, r: AV.simularAvenida(t.op).cenaE.travessia }));';
  const n = Math.max(1, Math.min(8, require('node:os').availableParallelism() - 1));
  const saida = new Array(opcoes.length);
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < n; p++) {
      const w = new Worker(codigo, { eval: true, workerData: require.resolve('./avenida.js') });
      const dar = () => { if (prox < opcoes.length) { w.postMessage({ k: prox, op: opcoes[prox] }); prox++; } else w.terminate(); };
      w.on('message', ({ k, r }) => { saida[k] = r; feitas++; dar(); if (feitas === opcoes.length) ok(saida); });
      w.on('error', erro);
      dar();
    }
  });
}

let rodadas = null;
async function porFracao() {
  if (!rodadas) {
    const opcoes = [];
    for (const b of FRACOES) for (const s of SEMENTES) opcoes.push(Object.assign({ semente: s, bloqueiam: b }, DIRECAO));
    const r = await simularEmParalelo(opcoes);
    rodadas = new Map(FRACOES.map((b, i) => [b, r.slice(i * SEMENTES.length, (i + 1) * SEMENTES.length)]));
  }
  return rodadas;
}
const mediaDe = (l, c) => l.reduce((a, x) => a + x[c], 0) / l.length;

test('mais gente bloqueando não diminui a caixa bloqueada (média de 10 sementes) e a espera da rua que cruza sobe', async () => {
  const r = await porFracao();
  const c0 = mediaDe(r.get(0), 'caixaBloqueada'), c2 = mediaDe(r.get(0.2), 'caixaBloqueada'), c4 = mediaDe(r.get(0.4), 'caixaBloqueada');
  assert.ok(c0 <= c2 && c2 <= c4, `caixa bloqueada (min): 0 → ${c0}, 0,2 → ${c2}, 0,4 → ${c4}`);
  const e0 = mediaDe(r.get(0), 'esperaMedia'), e4 = mediaDe(r.get(0.4), 'esperaMedia');
  assert.ok(e4 > e0, `espera (s): 0 → ${e0}, 0,4 → ${e4}`);
});

test('com 40% e a van perto, um sorteado para na caixa no verde da rua que cruza em pelo menos 5 de 10 sementes, mais do que os parados sem sorteio; com 0%, nenhum', async () => {
  const r = await porFracao();
  const com = r.get(0.4).filter((t) => t.bloquearam > 0).length;
  assert.ok(com >= 5, `${com} de 10 sementes com sorteado parado na caixa`);
  for (const t of r.get(0)) assert.equal(t.bloquearam, 0);
  // parte dos sorteados pararia ali de qualquer jeito: o sorteio só conta se passar dos parados com 0%
  const b4 = mediaDe(r.get(0.4), 'bloquearam'), p0 = mediaDe(r.get(0), 'paradosNaCaixa');
  assert.ok(b4 > p0, `sorteados parados com 0,4: ${b4}; parados sem sorteio com 0: ${p0}`);
});

test('bloquearam conta só sorteados: nunca passa dos parados na caixa', async () => {
  const r = await porFracao();
  for (const b of FRACOES) for (const t of r.get(b)) assert.ok(t.bloquearam <= t.paradosNaCaixa, `fração ${b}: ${t.bloquearam} de ${t.paradosNaCaixa}`);
});
