// Testes do atraso do aviso "o sinal abriu" (a mensagem da nuvem chega depois do verde).
// Medido em Hamburgo: mediana de 2,0 s (docs/dados/hamburgo.md).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');

const N = 400;
function media(op) {
  let s = 0;
  for (let i = 1; i <= N; i++) s += TF.simularSemaforo(Object.assign({ semente: i, amostrarCada: 0 }, op)).cruzaram;
  return s / N;
}

test('atraso do aviso: sem a opção, nada muda', () => {
  const a = TF.simularSemaforo({ semente: 3, fracaoAviso: 1 });
  const b = TF.simularSemaforo({ semente: 3, fracaoAviso: 1, atrasoAviso: null });
  assert.deepEqual(b, a);
});

test('atraso do aviso: não mexe em quem não usa o aviso', () => {
  const a = TF.simularSemaforo({ semente: 3, fracaoConectados: 0.5 });
  const b = TF.simularSemaforo({ semente: 3, fracaoConectados: 0.5, atrasoAviso: 2 });
  assert.deepEqual(b.carros, a.carros);
});

test('atraso do aviso: quanto mais tarde chega, menor o ganho', () => {
  const hoje = media({});
  const g = [0, 1, 2, 4].map((at) => media({ fracaoAviso: 1, atrasoAviso: at }) - hoje);
  for (let i = 1; i < g.length; i++) assert.ok(g[i] < g[i - 1], g.join(' '));
  const ideal = media({ fracaoAviso: 1 }) - hoje;
  assert.ok(g[2] < 0.7 * ideal, `${g[2]} contra ${ideal}`);
});

test('atraso do aviso: se chega tarde demais, a fila é igual à de hoje', () => {
  for (let s = 1; s <= 30; s++) {
    const a = TF.simularSemaforo({ semente: s });
    const b = TF.simularSemaforo({ semente: s, fracaoAviso: 1, atrasoAviso: 1000 });
    assert.deepEqual(b.carros.map((c) => c.cruzou), a.carros.map((c) => c.cruzou));
  }
});

test('atraso do aviso: o aviso nunca faz ninguém sair mais tarde que hoje', () => {
  for (let s = 1; s <= 100; s++) {
    const a = TF.simularSemaforo({ semente: s, amostrarCada: 0 });
    const b = TF.simularSemaforo({ semente: s, amostrarCada: 0, fracaoAviso: 1, atrasoAviso: 1 });
    assert.ok(b.carros[0].inicio <= a.carros[0].inicio + 1e-9, `semente ${s}`);
  }
});

test('atraso do aviso: recusa valor negativo', () => {
  assert.throws(() => TF.simularSemaforo({ atrasoAviso: -1 }), /atrasoAviso/);
});
