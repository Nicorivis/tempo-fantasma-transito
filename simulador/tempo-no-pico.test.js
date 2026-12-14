// Testes do tempo perdido na fila do semáforo no horário de pico.
// No pico a fila não cabe num verde: quem chega atrás de muitos carros espera vários ciclos.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');

const P = TF.PARAMETROS_PADRAO;
const BASE = { sorteios: 20 };

test('pico: parâmetros padrão existem e o ciclo cabe o verde e o amarelo', () => {
  const Q = P.pico;
  assert.ok(Q.ciclo >= P.semaforo.verde + P.semaforo.amarelo);
  assert.ok(Q.carrosAFrente > 0 && Q.sinais > 0 && Q.viagensPorDia > 0 && Q.diasPorAno > 0);
});

test('pico: traz o aviso de simulação', () => {
  assert.equal(TF.tempoNoPico(BASE).aviso, TF.AVISO);
});

test('pico: o 1º da fila espera o vermelho e mais a própria saída, num ciclo só', () => {
  const r = TF.tempoNoPico(Object.assign({ carrosAFrente: 0 }, BASE));
  const vermelho = P.pico.ciclo - P.semaforo.verde - P.semaforo.amarelo;
  assert.equal(r.ciclosMedia, 1);
  assert.ok(r.esperaPorSinal > vermelho && r.esperaPorSinal < vermelho + 4, String(r.esperaPorSinal));
});

test('pico: atrás de muitos carros espera mais de um ciclo', () => {
  const r = TF.tempoNoPico(Object.assign({ carrosAFrente: 40 }, BASE));
  assert.ok(r.ciclosMedia >= 2, String(r.ciclosMedia));
  assert.ok(r.esperaPorSinal > P.pico.ciclo, String(r.esperaPorSinal));
});

test('pico: contas por hora, por dia e por ano batem com a espera por sinal', () => {
  const op = Object.assign({ sinais: 6, viagensPorDia: 2, diasPorAno: 250, ciclo: 100 }, BASE);
  const r = TF.tempoNoPico(op);
  assert.ok(Math.abs(r.carrosPorHora - r.porVerde * 3600 / 100) < 0.01);
  assert.ok(Math.abs(r.minutosPorDia - r.esperaPorSinal * 6 * 2 / 60) < 0.01);
  assert.ok(Math.abs(r.horasPorAno - r.esperaPorSinal * 6 * 2 * 250 / 3600) < 0.01);
});

test('pico: com a rua livre, todos conectados esperam menos e passam mais por hora que hoje', () => {
  const hoje = TF.tempoNoPico(BASE);
  const con = TF.tempoNoPico(Object.assign({ cenario: { fracaoConectados: 1 } }, BASE));
  assert.ok(con.esperaPorSinal < hoje.esperaPorSinal, `${con.esperaPorSinal} < ${hoje.esperaPorSinal}`);
  assert.ok(con.carrosPorHora > hoje.carrosPorHora * 1.2);
});

test('pico: com a rua da frente cheia, a ajuda quase não muda a espera', () => {
  const hoje = TF.tempoNoPico(Object.assign({ ruaCheia: true }, BASE));
  const con = TF.tempoNoPico(Object.assign({ ruaCheia: true, cenario: { fracaoConectados: 1 } }, BASE));
  const livre = TF.tempoNoPico(BASE);
  assert.ok(hoje.esperaPorSinal > livre.esperaPorSinal, 'rua cheia espera mais');
  assert.ok(Math.abs(con.esperaPorSinal - hoje.esperaPorSinal) < 0.05 * hoje.esperaPorSinal);
});

test('pico: a fila simulada é maior que o que passa num verde (sem teto)', () => {
  const con = TF.tempoNoPico(Object.assign({ cenario: { fracaoConectados: 1 } }, BASE));
  assert.ok(con.porVerde < con.carrosNaFilaSimulada);
});

test('pico: recusa ciclo menor que verde + amarelo', () => {
  assert.throws(() => TF.tempoNoPico({ ciclo: 20 }), /ciclo/);
});

test('pico: filas sorteadas uma vez dão o mesmo resultado que sortear de novo', () => {
  const op = { cenario: { fracaoAviso: 1 }, sorteios: 10, carrosAFrente: 25, sinais: 5 };
  const filas = TF.sortearFilasDoPico(op);
  assert.equal(filas.length, 10);
  assert.ok(Array.isArray(filas[0].cruzou) && filas[0].cruzaram === filas[0].cruzou.length);
  const a = TF.tempoNoPico(op);
  const b = TF.tempoNoPico(Object.assign({ filas }, op));
  assert.deepEqual(b, a);
});

// ---------------------------------------------------------------- média em vez de uma fila só
// Com uma fila exata, a conta anda aos saltos: 30 carros à frente mostrava 45 h a menos por ano; 35, só 7 h.

test('pico médio: é a média das filas de carrosAFrente - margem a carrosAFrente + margem', () => {
  const op = Object.assign({ carrosAFrente: 20, margem: 2 }, BASE);
  const filas = TF.sortearFilasDoPico(op);
  const soltas = [18, 19, 20, 21, 22].map((q) => TF.tempoNoPico(Object.assign({}, op, { filas, carrosAFrente: q })));
  const r = TF.tempoNoPicoMedio(Object.assign({ filas }, op));
  const media = (k) => soltas.reduce((s, x) => s + x[k], 0) / soltas.length;
  assert.deepEqual(r.faixaCarros, [18, 22]);
  assert.ok(Math.abs(r.horasPorAno - media('horasPorAno')) < 0.01);
  assert.ok(Math.abs(r.esperaPorSinal - media('esperaPorSinal')) < 0.01);
  assert.equal(r.carrosPorHora, soltas[0].carrosPorHora);
  assert.equal(r.porFila.length, 5);
  assert.equal(r.aviso, TF.AVISO);
});

test('pico médio: margem padrão existe e a faixa nunca fica negativa', () => {
  assert.ok(P.pico.margem > 0);
  const r = TF.tempoNoPicoMedio(Object.assign({ carrosAFrente: 3 }, BASE));
  assert.deepEqual(r.faixaCarros, [0, 3 + P.pico.margem]);
});

test('pico médio: um carro a mais na fila não faz o ganho saltar', () => {
  const cen = { fracaoAviso: 1, fracaoConectados: 0.25 };
  const fh = TF.sortearFilasDoPico({});
  const fp = TF.sortearFilasDoPico({ cenario: cen });
  const ganho = (f, q) => f({ filas: fh, carrosAFrente: q }).horasPorAno - f({ filas: fp, carrosAFrente: q }).horasPorAno;
  const salto = (f) => {
    let m = 0;
    for (let q = 20; q < 40; q++) m = Math.max(m, Math.abs(ganho(f, q + 1) - ganho(f, q)));
    return m;
  };
  assert.ok(salto(TF.tempoNoPico) > 10, 'a fila exata salta');
  assert.ok(salto(TF.tempoNoPicoMedio) < 5, String(salto(TF.tempoNoPicoMedio)));
});
