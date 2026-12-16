// Cena E, Tarefa 2: a fila dupla "perto" corta perto de metade da vazão no semáforo do meio (HIPÓTESE da nota 02 das
// causas: aritmética simples), e "meio da quadra" perde menos (tese da UMass, SÓ TRECHO).
// Separado de fila-dupla.test.js porque as 15 rodadas saturadas levam cerca de 20 s.
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const AV = require('./avenida.js');

const SEMENTES = [1, 2, 3, 4, 5];

// ---------------------------------------------------------------- "perto de metade" (HIPÓTESE da nota 02)

// Demanda acima da capacidade; limiteExtra 0 porque passaramNoMeio só conta durante a medida.
const CHEIO = { porFaixa: 1000, aquecimento: 300, medido: 1200, limiteExtra: 0 };
const mediaNoMeio = (filaDupla) => {
  const l = SEMENTES.map((s) => AV.simularAvenida(Object.assign({ semente: s, filaDupla: filaDupla, medirCenaE: true }, CHEIO)).cenaE);
  l.forEach((c) => assert.equal(c.filaDupla, filaDupla));
  return l.reduce((a, c) => a + c.passaramNoMeio, 0) / l.length;
};
let noMeio = null;
const passaramNoMeio = () => {
  if (!noMeio) noMeio = { nao: mediaNoMeio('nao'), perto: mediaNoMeio('perto'), meioDaQuadra: mediaNoMeio('meioDaQuadra') };
  return noMeio;
};

test("'perto' deixa passar no semáforo do meio entre 40% e 65% do que passa sem van (HIPÓTESE \"perto de metade\")", () => {
  const n = passaramNoMeio();
  const razao = n.perto / n.nao;
  assert.ok(razao >= 0.40 && razao <= 0.65, `razão ${razao.toFixed(3)} (sem van ${n.nao}, perto ${n.perto})`);
});

test("'meioDaQuadra' perde menos que 'perto'", () => {
  const n = passaramNoMeio();
  assert.ok(n.meioDaQuadra > n.perto, `meio da quadra ${n.meioDaQuadra}, perto ${n.perto}`);
});
