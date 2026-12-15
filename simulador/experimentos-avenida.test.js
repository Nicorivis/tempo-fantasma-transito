// Testes do gerador da tabela da avenida e do arquivo gerado.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');
const AV = require('./avenida.js');
const EX = require('./experimentos-avenida.js');
const R = require('./avenida-resultados.js');

test('diferença pareada: média e intervalo de 95% com t de Student', () => {
  const d = EX.pareada([11, 12, 13, 14], [10, 10, 10, 10]);
  assert.equal(d.dif, 2.5);
  assert.ok(Math.abs(d.ate - d.dif - 3.182 * Math.sqrt(5 / 3) / 2) < 0.01);
  assert.ok(Math.abs(d.dif - d.de - (d.ate - d.dif)) < 1e-9);
  assert.equal(d.claro, true);
});

test('diferença pareada: se o intervalo inclui o zero, não é clara', () => {
  assert.equal(EX.pareada([9, 12, 8, 13], [10, 10, 10, 10]).claro, false);
});

test('linha: um dia em que a fila não para de crescer tira a média da linha', () => {
  const dia = (viagem, saturou) => ({ viagem, saturou });
  const l = EX.linha([dia(10, false), dia(11, false)], [dia(30, false), dia(90, true)]);
  assert.equal(l.saturou, 1);
  assert.equal(l.dif, null);
});

test('arquivo gerado: aviso, 20 dias, os cinco problemas, as duas ajudas e os parâmetros de agora', () => {
  assert.equal(R.aviso, TF.AVISO);
  assert.equal(R.sementes, 20);
  assert.deepEqual(R.problemas.map((l) => l.chave).sort(), ['amarelo', 'distraidos', 'laterais', 'onibus', 'trocas']);
  assert.deepEqual(R.ajudas.map((l) => l.chave).sort(), ['aviso', 'conectados']);
  assert.deepEqual(R.parametros, JSON.parse(JSON.stringify(AV.PADRAO)), 'rode node simulador/experimentos-avenida.js de novo');
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-AVENIDA.md'), 'utf8');
  assert.ok(md.includes(TF.AVISO));
});

test('arquivo gerado: o primeiro dia da base bate com o motor de agora', () => {
  const r = AV.simularAvenida(Object.assign({ semente: R.primeiraSemente }));
  assert.equal(r.viagem, R.primeiroDia.viagem);
  assert.equal(r.saturou, R.primeiroDia.saturou);
});

test('conferência com a rua: cada medida diz se ficou dentro ou fora da faixa', () => {
  assert.ok(R.conferencia.length >= 5);
  R.conferencia.forEach((c) => assert.equal(c.dentro, c.valor >= c.min && c.valor <= c.max, c.nome));
});
