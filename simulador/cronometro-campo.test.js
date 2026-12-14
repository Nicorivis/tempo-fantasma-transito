// Testes das contas do cronômetro de campo (simulador/cronometro.html, bloco <script id="contas">).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, 'cronometro.html'), 'utf8');
const bloco = html.match(/<script id="contas">([\s\S]*?)<\/script>/)[1];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(bloco, ctx);
const M = ctx.Medicao;
const igual = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const limpo = (x) => JSON.parse(JSON.stringify(x));

// fila de carros: o 1º cruza em t0 e os outros a cada h segundos
function fila(t0, h, n, tipo) {
  return Array.from({ length: n }, (_, i) => ({ t: t0 + i * h, tipo: tipo || 'carro' }));
}

test('campo: saturação e tempo perdido com intervalo constante', () => {
  const r = M.contasDoCiclo({ andou: 1.5, fila: 10, passagens: fila(4, 2, 10) });
  igual(r.saturacao, 2);
  igual(r.perdido, (4 + 4 * 2) - 5 * 2); // 5º carro menos 5 intervalos, como em simulador/calibracao.js
  igual(r.reacao, 1.5);
  assert.equal(r.passaram, 10);
});

test('campo: partida longa é a do 1º carro acima de 2,3 s, e não o intervalo entre carros', () => {
  assert.equal(M.contasDoCiclo({ andou: 2.3, fila: 10, passagens: fila(4, 3, 8) }).longa, false);
  assert.equal(M.contasDoCiclo({ andou: 2.4, fila: 10, passagens: fila(4, 2, 8) }).longa, true);
  assert.equal(M.contasDoCiclo({ andou: null, fila: 10, passagens: fila(4, 2, 8) }).longa, null);
});

test('campo: moto não ocupa posição na fila; ônibus não entra na saturação', () => {
  const p = fila(4, 2, 8);
  p.push({ t: 4.5, tipo: 'moto' }, { t: 5.1, tipo: 'moto' });
  const r = M.contasDoCiclo({ andou: 1, fila: 10, passagens: p });
  igual(r.saturacao, 2);
  assert.equal(r.motos, 2);
  assert.equal(r.passaram, 8);
  // o 7º é um ônibus que abre 5 s; os intervalos dele e do carro logo atrás ficam de fora
  const q = [4, 6, 8, 10, 12, 14, 19, 23, 25].map((t, i) => ({ t, tipo: i === 6 ? 'grande' : 'carro' }));
  igual(M.contasDoCiclo({ andou: 1, fila: 10, passagens: q }).saturacao, 2);
});

test('campo: ônibus entre os 5 primeiros não vira tempo perdido da largada', () => {
  const p = fila(4, 2, 10); p[1].tipo = 'grande';
  const r = M.contasDoCiclo({ andou: 1.5, fila: 10, passagens: p });
  assert.equal(r.perdido, null);
  igual(r.saturacao, 2);
});

test('campo: cada cruzamento tem o seu resultado', () => {
  const cs = [{ local: 'A' }, { local: 'B' }, { local: 'A' }];
  assert.deepEqual(limpo(M.doLocal(cs, 'A').map((x) => x.i)), [0, 2]);
  assert.equal(M.doLocal(cs, '').length, 0);
});

test('campo: quem não estava parado na fila não entra', () => {
  const p = fila(4, 2, 6).concat([{ t: 30, tipo: 'carro' }]);
  const r = M.contasDoCiclo({ andou: 1, fila: 6, passagens: p });
  igual(r.saturacao, 2);
  assert.equal(r.passaram, 6);
});

test('campo: fila curta não inventa saturação', () => {
  const r = M.contasDoCiclo({ andou: 1, fila: 4, passagens: fila(4, 2, 4) });
  assert.equal(r.saturacao, null);
  assert.equal(r.perdido, null);
});

test('campo: intervalo de Wilson bate com valores conhecidos', () => {
  const [a, b] = M.wilson(3, 30); // 10%: 3,46% a 25,62%
  assert.ok(Math.abs(a - 0.0346) < 0.0005 && Math.abs(b - 0.2562) < 0.0005, `${a} ${b}`);
  assert.deepEqual(limpo(M.wilson(0, 0)), [0, 1]);
});

test('campo: veredito segue o placar do plano, amarelo se o intervalo cruza o limite', () => {
  assert.equal(M.veredito(2, 10).cor, 'cinza');
  assert.equal(M.veredito(3, 30).cor, 'amarelo');
  assert.equal(M.veredito(0, 200).cor, 'vermelho');
  assert.equal(M.veredito(40, 100).cor, 'verde');
});

test('campo: moto que cruza antes do 1º carro não apaga a medida da partida', () => {
  const c = { andou: null, fila: 10, passagens: [{ t: 0.4, tipo: 'moto' }] };
  assert.equal(M.esperaAndar(c), true);
  c.passagens.push({ t: 3, tipo: 'carro' });
  assert.equal(M.esperaAndar(c), false);
});

test('campo: desfazer tira o último toque na ordem do tempo', () => {
  const c = { andou: 1.2, fila: 10, passagens: [{ t: 0.4, tipo: 'moto' }, { t: 3, tipo: 'carro' }] };
  M.desfazer(c); assert.equal(c.passagens.length, 1);
  M.desfazer(c); assert.equal(c.andou, null);
  M.desfazer(c); assert.equal(c.passagens.length, 0);
  assert.equal(M.desfazer(c), false);
});

test('campo: CSV tem uma linha por evento e nenhum dado pessoal', () => {
  const csv = M.csv([{ local: 'A; B', data: '2026-12-15T17:00:00', clima: 'seco', fila: 2, andou: 1.25, fechou: 33.4, passagens: [{ t: 3.5, tipo: 'carro' }, { t: 4, tipo: 'moto' }] }]);
  const L = csv.trim().split('\n');
  assert.equal(L.length, 1 + 4);
  assert.match(L[0], /^ciclo;local;data;clima;fila;evento;tipo;segundos$/);
  assert.match(L[1], /^1;A, B;/);
  assert.match(L[1], /andou;;1,25$/);
});

test('campo: a página não usa rede, câmera nem localização', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|getUserMedia|geolocation|https?:\/\//.test(html));
  assert.match(html, /connect-src 'none'/);
});
