'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('./experimentos-numeros.js');

test('a diferença é calculada dia a dia, com o intervalo de 95% e a parte dos dias em que melhorou', () => {
  const hoje = Array.from({ length: 20 }, (_, i) => 100 + i), ajuda = hoje.map((x, i) => x - (i < 18 ? 10 : -2));
  const r = G.comparar(ajuda, hoje, 'menos');
  assert.ok(Math.abs(r.dif + 8.8) < 1e-9);
  assert.ok(r.de < -8.8 && r.ate > -8.8 && r.claro);
  assert.strictEqual(r.melhorou, 90);
});

test('empate não conta como melhora e intervalo que passa pelo zero não é claro', () => {
  const hoje = Array.from({ length: 20 }, () => 5), ajuda = hoje.map((x, i) => x + (i % 2 ? 1 : -1));
  const r = G.comparar(ajuda, hoje, 'mais');
  assert.strictEqual(r.claro, false);
  assert.strictEqual(r.melhorou, 50);
  assert.strictEqual(G.comparar(hoje, hoje, 'mais').melhorou, 0);
});

test('resumo traz média e os limites de 8 em cada 10 dias', () => {
  const r = G.resumo(Array.from({ length: 11 }, (_, i) => i));
  assert.deepStrictEqual([r.media, r.p10, r.p90], [5, 1, 9]);
});

test('toda cena tem hoje e a ajuda de 25 a 100%, e toda medida diz para que lado é melhor', () => {
  assert.strictEqual(G.AJUDAS[0][0], 'hoje');
  for (const tipo of ['aviso', 'conectados']) assert.deepStrictEqual(G.AJUDAS.filter((a) => a[0].startsWith(tipo)).map((a) => Number(a[0].slice(tipo.length))), [25, 50, 75, 100]);
  for (const c of G.CENAS) {
    assert.ok(c.condicoes.length >= 3, c.chave);
    for (const m of c.medidas) assert.ok(['mais', 'menos'].includes(m.melhor), `${c.chave}.${m.chave}`);
  }
});

const ARQ = path.join(__dirname, 'numeros-resultados.js');
test('o arquivo gravado confere com os motores de hoje', { skip: !fs.existsSync(ARQ) && 'rode node simulador/experimentos-numeros.js' }, () => {
  const R = require('./numeros-resultados.js');
  assert.match(R.aviso, /Simulação/);
  for (const c of G.CENAS) {
    const g = R.cenas[c.chave];
    assert.deepStrictEqual(Object.keys(g.condicoes), c.condicoes.map((x) => x[0]), c.chave);
    // refaz o primeiro sorteio de uma casa da tabela e compara com a impressão digital guardada
    const cond = c.condicoes[c.amostra || 0];
    const feito = G.medir({ cena: c.chave, cond: cond[0], ajuda: 'hoje', semente: G.PRIMEIRA });
    for (const m of c.medidas) assert.ok(Math.abs(feito[m.chave] - g.digital[m.chave]) < 1e-6, `${c.chave}.${m.chave}: rode de novo node simulador/experimentos-numeros.js`);
  }
});
