// Testes da rua da frente cheia: depois do cruzamento há o fim de outra fila, que anda devagar.
// Num engarrafamento de cidade quem segura a fila é a falta de espaço à frente, não a reação.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');

const P = TF.PARAMETROS_PADRAO;
const SEMENTES = Array.from({ length: 30 }, (_, i) => 500 + i);
const media = (f) => SEMENTES.reduce((s, sem) => s + f(sem), 0) / SEMENTES.length;
const passam = (op) => media((s) => TF.simularSemaforo(Object.assign({ semente: s, amostrarCada: 0 }, op)).cruzaram);

test('rua cheia: parâmetros padrão existem', () => {
  const R = P.ruaCheia;
  assert.ok(R.espaco > 0 && R.espaco < 100, 'espaço livre até o fim da fila da frente, em metros');
  assert.ok(R.velocidade > 0 && R.velocidade < 3, 'a fila da frente anda devagar, em m/s');
});

test('rua cheia: passa muito menos carro que com a rua livre', () => {
  const livre = passam({});
  const cheia = passam({ ruaCheia: true });
  assert.ok(cheia < livre * 0.8, `livre ${livre}, cheia ${cheia}`);
});

test('rua cheia: o que passa cabe no espaço que a fila da frente abre', () => {
  const R = P.ruaCheia;
  const L = P.geometria.comprimento;
  const r = TF.simularSemaforo({ semente: 7, amostrarCada: 0, ruaCheia: true });
  const tFim = r.verde + r.amarelo;
  // carros parados ocupam pelo menos L + s0; o espaço total é o livre mais o que a fila da frente andou
  const cabem = (R.espaco + R.velocidade * tFim) / (L + P.geometria.s0);
  assert.ok(r.cruzaram <= Math.ceil(cabem) + 1, `passaram ${r.cruzaram}, cabem ${cabem.toFixed(1)}`);
});

test('rua cheia: o ganho do aviso e dos conectados quase some', () => {
  const ganho = (op, base) => passam(Object.assign({}, base, op)) - passam(base);
  const avisoLivre = ganho({ fracaoAviso: 1 }, {});
  const avisoCheia = ganho({ fracaoAviso: 1 }, { ruaCheia: true });
  const todosLivre = ganho({ fracaoConectados: 1 }, {});
  const todosCheia = ganho({ fracaoConectados: 1 }, { ruaCheia: true });
  assert.ok(avisoCheia < avisoLivre / 2, `aviso: livre +${avisoLivre}, cheia +${avisoCheia}`);
  assert.ok(todosCheia < todosLivre / 2, `todos: livre +${todosLivre}, cheia +${todosCheia}`);
  assert.ok(Math.abs(avisoCheia) <= 1 && Math.abs(todosCheia) <= 2);
});

test('rua cheia: ninguém atravessa o fim da fila da frente', () => {
  const R = P.ruaCheia;
  const L = P.geometria.comprimento;
  for (const op of [{}, { fracaoAviso: 1 }, { fracaoConectados: 1 }]) {
    const r = TF.simularSemaforo(Object.assign({ semente: 11, amostrarCada: 0.5, ruaCheia: true }, op));
    for (const a of r.trajetorias) {
      const fimDaFila = R.espaco + R.velocidade * a.t; // para-choque traseiro do último da fila da frente
      assert.ok(a.x[0] <= fimDaFila + 1e-6, `t=${a.t}: frente do 1º em ${a.x[0]}, fim da fila em ${fimDaFila}`);
    }
  }
});

test('rua cheia: aceita espaço e velocidade próprios', () => {
  const pouco = TF.simularSemaforo({ semente: 3, amostrarCada: 0, ruaCheia: { espaco: 6, velocidade: 0.2 } }).cruzaram;
  const muito = TF.simularSemaforo({ semente: 3, amostrarCada: 0, ruaCheia: { espaco: 60, velocidade: 2 } }).cruzaram;
  assert.ok(pouco < muito);
});

test('rua cheia: sem a opção, nada muda', () => {
  const a = TF.simularSemaforo({ semente: 9, amostrarCada: 0 });
  const b = TF.simularSemaforo({ semente: 9, amostrarCada: 0, ruaCheia: false });
  assert.deepEqual(a.carros, b.carros);
});
