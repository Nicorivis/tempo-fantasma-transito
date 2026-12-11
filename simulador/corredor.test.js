// Testes do corredor: 2 ou 3 semáforos seguidos na mesma avenida. A fila sai do 1º e pode parar de novo
// no 2º e no 3º, conforme a defasagem entre os verdes.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');
const CO = require('./corredor.js');

const SEMENTES = Array.from({ length: 20 }, (_, i) => 700 + i);
const media = (f) => SEMENTES.reduce((s, sem) => s + f(sem), 0) / SEMENTES.length;
const rodar = (op, s) => CO.simularCorredor(Object.assign({ semente: s }, op));

test('corredor: traz o aviso de simulação e é reprodutível', () => {
  const a = rodar({}, 1);
  const b = rodar({}, 1);
  assert.equal(a.aviso, TF.AVISO);
  assert.deepEqual(a.carros, b.carros);
});

test('corredor: padrão tem 3 semáforos em ordem e defasagens prontas', () => {
  const P = CO.PADRAO;
  assert.equal(P.sinais.length, 3);
  for (let i = 1; i < P.sinais.length; i++) assert.ok(P.sinais[i].x > P.sinais[i - 1].x);
  const d = CO.defasagens({ tipo: 'ondaVerde' });
  assert.equal(d[0], 0);
  assert.ok(d[1] > 0 && d[2] > d[1]);
});

test('corredor: com 1 semáforo só, passam no verde quase tantos quanto no núcleo', () => {
  const op = { N: 20, sinais: [{ x: 0, verde: 30, amarelo: 3, ciclo: 90, defasagem: 0 }], duracao: 33 };
  const corr = media((s) => rodar(op, s).passaram[0]);
  const nuc = media((s) => TF.simularSemaforo({ semente: s, N: 20, amostrarCada: 0 }).cruzaram);
  assert.ok(Math.abs(corr - nuc) <= 1.5, `corredor ${corr} x núcleo ${nuc}`);
});

test('corredor: ninguém passa a linha no vermelho (só quem já estava no amarelo perto da linha)', () => {
  for (const s of SEMENTES.slice(0, 8)) {
    const r = rodar({ defasagem: 'contraOnda' }, s);
    r.carros.forEach((c) => c.cruzou.forEach((t, j) => {
      if (t === null) return;
      const sin = r.sinais[j];
      const fase = (((t - sin.defasagem) % sin.ciclo) + sin.ciclo) % sin.ciclo;
      assert.ok(fase <= sin.verde + sin.amarelo + 0.5, `carro passou o sinal ${j + 1} no vermelho (fase ${fase})`);
    }));
  }
});

test('corredor: carros nunca se sobrepõem', () => {
  const r = rodar({ amostrarCada: 0.5 }, 3);
  r.trajetorias.forEach((q) => {
    for (let i = 1; i < q.x.length; i++) assert.ok(q.x[i - 1] - q.x[i] >= CO.PADRAO.comprimento - 0.01, `t ${q.t}`);
  });
});

test('corredor: com onda verde, menos carros param de novo que com os verdes contra a onda', () => {
  const onda = media((s) => rodar({ defasagem: 'ondaVerde' }, s).paramDeNovo);
  const contra = media((s) => rodar({ defasagem: 'contraOnda' }, s).paramDeNovo);
  assert.ok(onda < contra, `onda ${onda} x contra ${contra}`);
});

test('corredor: todos conectados têm menos atraso que hoje', () => {
  const hoje = media((s) => rodar({}, s).atrasoMedio);
  const con = media((s) => rodar({ fracaoConectados: 1 }, s).atrasoMedio);
  assert.ok(con < hoje, `${con} < ${hoje}`);
});

test('corredor: o 1º carro, saindo na frente com onda verde, não para no 2º sinal', () => {
  const r = rodar({ defasagem: 'ondaVerde' }, 5);
  assert.equal(r.carros[0].paradas[1], 0);
});
