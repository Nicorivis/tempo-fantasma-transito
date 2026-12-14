// Testes do medidor de atraso do dado aberto de semáforo de Hamburgo (analises/atraso_hamburgo.js).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const AH = require('../analises/atraso_hamburgo.js');

test('atraso no servidor: resultTime menos phenomenonTime, em segundos', () => {
  const obs = { phenomenonTime: '2026-12-11T21:09:27Z', resultTime: '2026-12-11T21:09:28.892858Z', result: 1 };
  assert.ok(Math.abs(AH.atrasoServidor(obs) - 1.892858) < 1e-3); // Date.parse guarda só milissegundos
});

test('atraso na chegada: soma a correção do relógio local', () => {
  const obs = { phenomenonTime: '2026-12-11T21:09:27Z', resultTime: '2026-12-11T21:09:28.5Z', result: 3 };
  const chegadaLocal = Date.parse('2026-12-11T21:09:26.000Z'); // relógio local 3 s atrasado
  assert.equal(AH.atrasoChegada(obs, chegadaLocal, 3000), 2);
});

test('relógio monotônico: instante certo mesmo se o relógio do Windows pular', () => {
  // referência: local 1000 ms, correção SNTP +3000 ms, contador monotônico 5e9 ns
  const ref = { local: 1000, correcao: 3000, hr: 5000000000n };
  assert.equal(AH.instanteCorrigido(ref, 5250000000n), 4250);
});

test('SNTP: diferença do relógio pelo método padrão', () => {
  // servidor 3 s à frente, 100 ms de ida e 100 ms de volta
  const t1 = 1000, t2 = 4100, t3 = 4100, t4 = 1200;
  assert.equal(AH.diferencaRelogio(t1, t2, t3, t4), 3000);
});

test('resumo: quantis, máximo e fração acima do limite', () => {
  const r = AH.resumo([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5], 1);
  assert.equal(r.n, 10);
  assert.equal(r.mediana, 2.75);
  assert.equal(r.max, 5);
  assert.equal(r.acimaLimite, 0.8);
  assert.ok(r.p10 <= r.mediana && r.mediana <= r.p90 && r.p90 <= r.p95);
});

test('faixas: separa o que chega na hora do que chega com lote atrasado', () => {
  const f = AH.separarFaixas([1.2, 2020, 0.9, 15, 1.8], 10);
  assert.deepEqual(f.naHora, [1.2, 0.9, 1.8]);
  assert.deepEqual(f.atrasados, [2020, 15]);
  assert.equal(f.fracaoAtrasados, 0.4);
});

test('resumo: lista vazia não quebra', () => {
  assert.equal(AH.resumo([], 1).n, 0);
});

test('MQTT: monta CONNECT e SUBSCRIBE válidos', () => {
  const c = AH.pacoteConnect('tf-teste');
  assert.equal(c[0], 0x10);
  assert.equal(c[1], c.length - 2);
  assert.equal(c.subarray(4, 8).toString(), 'MQTT');
  const s = AH.pacoteSubscribe(7, ['a/b', 'c']);
  assert.equal(s[0], 0x82);
  assert.equal(s.readUInt16BE(2), 7);
});

test('MQTT: lê PUBLISH, inclusive tamanho de vários bytes e pacotes colados', () => {
  const corpo = JSON.stringify({ phenomenonTime: '2026-12-11T21:09:27Z', result: 3, pad: 'x'.repeat(200) });
  const um = AH.montarPublish('v1.1/Datastreams(35)/Observations', corpo);
  assert.ok(um[1] & 0x80, 'tamanho deve usar mais de um byte');
  const junto = Buffer.concat([um, um.subarray(0, 5)]);
  const { pacotes, resto } = AH.lerPacotes(junto);
  assert.equal(pacotes.length, 1);
  assert.equal(resto.length, 5);
  assert.equal(pacotes[0].tipo, 3);
  assert.equal(pacotes[0].topico, 'v1.1/Datastreams(35)/Observations');
  assert.equal(JSON.parse(pacotes[0].mensagem).result, 3);
});

test('id do Datastream sai do tópico', () => {
  assert.equal(AH.idDoTopico('v1.1/Datastreams(1234)/Observations'), 1234);
  assert.equal(AH.idDoTopico('outro'), null);
});
