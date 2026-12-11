// Testes da calibração. Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
// Cada alvo com faixa precisa ficar dentro dela. Se um parâmetro mudar e o alvo sair da faixa, o teste falha.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const CAL = require('./calibracao.js');

test('calibração: cada alvo tem nome, valor medido, fonte, marcação e tipo de evidência', () => {
  assert.ok(CAL.ALVOS.length >= 10);
  for (const a of CAL.ALVOS) {
    for (const campo of ['id', 'cenario', 'nome', 'medido', 'fonte', 'marcacao', 'evidencia']) {
      assert.ok(typeof a[campo] === 'string' && a[campo].length > 0, `${a.id || '?'}: falta ${campo}`);
    }
    if (a.faixa) assert.ok(a.faixa[0] <= a.faixa[1], a.id);
  }
});

test('calibração: o cenário "Hoje" fica dentro das faixas medidas (100 sementes)', () => {
  const sim = CAL.medirSemaforo(100);
  for (const a of CAL.ALVOS.filter((x) => x.cenario === 'semaforo' && x.faixa)) {
    const v = sim[a.id];
    assert.equal(typeof v, 'number', a.id);
    assert.ok(v >= a.faixa[0] && v <= a.faixa[1], `${a.id}: ${v} fora de ${a.faixa}`);
  }
});

test('calibração: o anel fica dentro das faixas medidas (8 sementes)', () => {
  const sim = CAL.medirAnel(8);
  for (const a of CAL.ALVOS.filter((x) => x.cenario === 'anel' && x.faixa)) {
    const v = sim[a.id];
    assert.equal(typeof v, 'number', a.id);
    assert.ok(v >= a.faixa[0] && v <= a.faixa[1], `${a.id}: ${v} fora de ${a.faixa}`);
  }
});

test('calibração: tabela traz uma linha por alvo e diz se bate', () => {
  const linhas = CAL.linhasTabela(CAL.medirSemaforo(20), CAL.medirAnel(2));
  assert.equal(linhas.length, CAL.ALVOS.length);
  for (const l of linhas) assert.ok(['dentro', 'fora', 'só referência'].includes(l[4]), l[4]);
});
