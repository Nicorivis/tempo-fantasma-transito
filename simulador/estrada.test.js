// Testes do modelo da freada fantasma na estrada. Rodar da raiz do projeto: node --test simulador/
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('./estrada.js');

function media(cenario, campo, sementes) {
  let soma = 0;
  for (let s = 1; s <= sementes; s++) soma += E.compararComSemEvento(Object.assign({ semente: s }, cenario))[campo];
  return soma / sementes;
}

test('sem o animal, a fila segue sem parar e quase na mesma velocidade', () => {
  const r = E.simularEstrada({ semente: 1, semEvento: true });
  assert.strictEqual(r.paradas, 0);
  assert.ok(r.menorVelocidade > E.PADRAO.vInicial * 0.9, 'menor velocidade ' + r.menorVelocidade);
});

test('a mesma semente dá o mesmo resultado', () => {
  const a = E.simularEstrada({ semente: 5, fracaoAviso: 1 });
  const b = E.simularEstrada({ semente: 5, fracaoAviso: 1 });
  assert.deepStrictEqual(a, b);
});

test('os cenários começam com os carros nos mesmos lugares', () => {
  const h = E.criarEstrada({ semente: 2 });
  const c = E.criarEstrada({ semente: 2, fracaoConectados: 1 });
  assert.deepStrictEqual(h.carros.map(x => x.x), c.carros.map(x => x.x));
});

test('nenhum carro encosta no da frente', () => {
  for (const op of [{}, { fracaoAviso: 1 }, { fracaoConectados: 0.5 }, { fracaoConectados: 1 }]) {
    const s = E.criarEstrada(Object.assign({ semente: 4 }, op));
    let menorEspaco = Infinity;
    while (!s.terminou()) {
      s.passo();
      for (let i = 1; i < s.carros.length; i++) menorEspaco = Math.min(menorEspaco, s.carros[i - 1].x - E.PADRAO.comprimento - s.carros[i].x);
    }
    assert.ok(menorEspaco >= 0.49, JSON.stringify(op) + ' espaço mínimo ' + menorEspaco);
  }
});

test('hoje a freada cresce para trás: alguém fica mais lento que o carro que freou', () => {
  const r = E.simularEstrada({ semente: 1 });
  assert.ok(r.menorVelocidade < E.PADRAO.evento.vMin, 'menor velocidade ' + r.menorVelocidade);
  assert.ok(r.paradas > 0);
});

test('com todos conectados ninguém fica mais lento que o carro que freou', () => {
  for (let s = 1; s <= 10; s++) {
    const r = E.simularEstrada({ semente: s, fracaoConectados: 1 });
    assert.ok(r.menorVelocidade >= E.PADRAO.evento.vMin - 0.05, 'semente ' + s + ': ' + r.menorVelocidade);
  }
});

test('o aviso no celular reduz paradas e atraso em média', () => {
  const pHoje = media({}, 'paradas', 15), pAviso = media({ fracaoAviso: 1 }, 'paradas', 15);
  const aHoje = media({}, 'atrasoTotal', 15), aAviso = media({ fracaoAviso: 1 }, 'atrasoTotal', 15);
  assert.ok(pAviso < pHoje, 'paradas ' + pAviso + ' contra ' + pHoje);
  assert.ok(aAviso < aHoje, 'atraso ' + aAviso + ' contra ' + aHoje);
});

test('todos conectados atrasam menos que hoje', () => {
  assert.ok(media({ fracaoConectados: 1 }, 'atrasoTotal', 10) < media({}, 'atrasoTotal', 10));
});

test('o aviso chega depois da latência da rede, não antes', () => {
  const s = E.criarEstrada({ semente: 1, fracaoAviso: 1 });
  while (s.tFreada === null) s.passo();
  s.passo();
  // o 1º carro é o que freia; o aviso é para os de trás
  const comAviso = s.carros.filter(c => c.tipo === 'aviso' && c.i > 0);
  assert.ok(comAviso.length > 0);
  comAviso.forEach(c => assert.ok(Math.abs(c.avisoEm - (s.tFreada + E.PADRAO.aviso.latencia)) < 1e-9));
});
