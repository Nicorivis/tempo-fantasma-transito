// Testes do gerador de experimentos. Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resumo } = require('./experimentos.js');

test('resumo: média e meia-largura do intervalo de 95%', () => {
  const r = resumo([1, 2, 3, 4, 5]);
  assert.equal(r.n, 5);
  assert.equal(r.media, 3);
  // desvio amostral = raiz(2,5); meia = 1,96 · raiz(2,5) / raiz(5)
  assert.ok(Math.abs(r.meia - (1.96 * Math.sqrt(2.5)) / Math.sqrt(5)) < 1e-12);
});

test('resumo: lista vazia não quebra', () => {
  assert.deepEqual(resumo([]), { n: 0, media: null, meia: null });
});
