// Testes do ajuste do lado simulado da câmera a cada fila real (NGSIM).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');
const CF = require('../analises/calibrar_filas_camera.js');

test('fila: posições paradas dadas são respeitadas e nunca se sobrepõem', () => {
  const sim = TF.criarSemaforo({ N: 3, posicoes: [-1.6, -9.4, -10], amostrarCada: 0 });
  assert.equal(sim.carros[0].x, -1.6);
  assert.equal(sim.carros[1].x, -9.4);
  // -10 ficaria a 0,6 m do carro da frente: empurrado para trás até caber
  assert.ok(sim.carros[2].x <= -9.4 - TF.PARAMETROS_PADRAO.geometria.comprimento - 0.5 + 1e-9);
});

test('ajuste: recupera as reações de uma fila feita pelo próprio modelo', () => {
  const alvo = { mediana: 2.3, medianaSeguidor: 1.1, a: 2.0 };
  const posicoes = [-1.5, -8, -14, -20.5, -26, -32.5, -38, -44];
  const r = TF.simularSemaforo(Object.assign(CF.opcoesFila(posicoes, alvo), { amostrarCada: 0 }));
  const fila = r.carros.map((c, i) => ({ d_parado: -posicoes[i], cruza: c.cruzou }));
  const cal = CF.calibrarFila(fila);
  assert.ok(Math.abs(cal.mediana - alvo.mediana) <= 0.11, 'mediana ' + cal.mediana);
  assert.ok(Math.abs(cal.medianaSeguidor - alvo.medianaSeguidor) <= 0.06, 'seguidor ' + cal.medianaSeguidor);
  assert.ok(cal.erroCalibrado < 0.05);
});

test('ajuste: em cada fila real o erro ajustado não passa o do modelo padrão', () => {
  const filas = CF.carregarFilasReais();
  assert.ok(filas.length >= 3);
  for (const f of filas) {
    const cal = CF.calibrarFila(f.fila);
    assert.ok(cal.erroCalibrado <= cal.erroPadrao + 1e-9, f.aproximacao);
    assert.ok(cal.mediana >= 0.2 && cal.mediana <= 8);
    assert.ok(cal.medianaSeguidor >= 0.2 && cal.medianaSeguidor <= 2.5);
  }
});

test('ajuste: parâmetros viram opções do núcleo sem sorteio de reação nem distração', () => {
  const p = CF.parametrosNucleo({ mediana: 2, medianaSeguidor: 1, a: 2.5 });
  assert.equal(p.reacao.mediana, 2);
  assert.equal(p.reacao.medianaSeguidor, 1);
  assert.equal(p.reacao.sigma, 0);
  assert.equal(p.humano.a, 2.5);
  assert.equal(p.distracao.fracao, 0);
  // o aviso corta a reação ao verde na mesma proporção do padrão (0,8 / 1,0)
  assert.ok(Math.abs(p.aviso.medianaReacao - 2 * 0.8) < 1e-9);
});
