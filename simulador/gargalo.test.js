// Cena F, Tarefa 4: modelo do gargalo de rodovia (gargalo.js). Uma faixa, carro a carro: a fila cresce quando a
// demanda passa da capacidade, e a queda de capacidade liga com 5 carros esperando e desliga só com a fila zerada
// (desenho, decisões 10, 11 e 13). A conta de conferência sem sorteio está no plano (Tarefa 4).
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('./gargalo.js');
const TF = require('./nucleo.js');

const MARCAS = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];

// Roda até o fim. O modelo agenda chegadas e saídas em tempo exato, então o passo só decide quando se olha.
function rodar(opcoes, dt) {
  const m = G.criar(opcoes);
  let voltas = 0;
  while (!m.terminou()) {
    m.passo(dt || 1);
    if (++voltas > 1e6) throw new Error('não terminou');
  }
  return m.medir();
}

function perto(valor, alvo, tolRelativa, nome) {
  assert.ok(Math.abs(valor - alvo) <= Math.abs(alvo) * tolRelativa,
    nome + ': ' + valor + ' longe de ' + alvo + ' (± ' + (tolRelativa * 100) + '%)');
}

function mediana(xs) {
  const o = xs.slice().sort((a, b) => a - b);
  const n = o.length;
  return n % 2 ? o[(n - 1) / 2] : (o[n / 2 - 1] + o[n / 2]) / 2;
}

// Sem sorteio, uma vez só para os testes que leem a mesma rodada.
const SEM = {};
function semSorteio(queda) {
  if (!SEM[queda]) SEM[queda] = rodar({ queda: queda, semente: 1, ruido: false });
  return SEM[queda];
}

test('teto teórico: queda / (excesso + queda), a conta da nota 04', () => {
  const casos = [
    [0.05, 0.10, 0.6667],
    [0.05, 0.08, 0.6154],
    [0.05, 0.15, 0.75],
    [0.05, 0.05, 0.5],
    [0.05, 0, 0]
  ];
  casos.forEach(([excesso, queda, esperado]) => {
    const r = G.tetoTeorico({ excesso: excesso, queda: queda });
    assert.equal(Math.round(r * 10000) / 10000, esperado, excesso + ' / ' + queda);
  });
});

test('AVISO vem de nucleo.js, não copiado', () => {
  assert.equal(G.AVISO, TF.AVISO);
  const fonte = fs.readFileSync(path.join(__dirname, 'gargalo.js'), 'utf8');
  assert.ok(!fonte.includes('carros desenhados por computador. Mostra'), 'AVISO copiado em gargalo.js');
});

test('padrão: os valores do desenho (decisões 10, 11 e 13)', () => {
  const P = G.PADRAO;
  assert.equal(P.capacidade, 2000);
  assert.equal(P.excesso, 0.05);
  assert.equal(P.pico, 3600);
  assert.equal(P.depois, 0.75);
  assert.equal(P.limite, 14400);
  assert.equal(P.queda, 0.10);
  assert.deepEqual(P.faixaDaQueda, [0.08, 0.15]);
  assert.equal(P.liga, 5);
  assert.equal(P.chegada.intervaloMinimo, 1.0);
  assert.equal(P.saida.cv, 0.15);
  assert.equal(P.dt, 0.1);
  assert.equal(P.desenho.espaco, 7.5);
  assert.equal(P.desenho.trecho, 2000);
  assert.equal(P.desenho.velocidade, 100 / 3.6);
});

test('vazão na fila sem sorteio: capacidade × (1 − queda), erro até 0,5%', () => {
  const toda = semSorteio('toda').vazaoNaFila;
  const metade = semSorteio('metade').vazaoNaFila;
  assert.ok(Math.abs(toda - 1800) <= 9, 'toda: ' + toda);
  assert.ok(Math.abs(metade - 1900) <= 9.5, 'metade: ' + metade);
});

test('fila no pico sem sorteio confere a conta fechada (± 2%)', () => {
  perto(semSorteio('toda').filaNoPico, 140.25, 0.02, 'toda');
  perto(semSorteio('metade').filaNoPico, 95.125, 0.02, 'metade');
  perto(semSorteio('nenhuma').filaNoPico, 50.0, 0.02, 'nenhuma');
});

test('histerese sem sorteio: liga uma vez e desliga uma vez, com a fila zerada', () => {
  const r = semSorteio('toda');
  assert.equal(r.ligou, 1);
  assert.equal(r.desligou, 1);
  assert.equal(r.trocas.length, 2);
  assert.equal(r.trocas[0].liga, true);
  assert.equal(r.trocas[0].fila, G.PADRAO.liga);
  assert.equal(r.trocas[1].liga, false);
  assert.equal(r.trocas[1].fila, 0);
  assert.equal(r.sumiu, true);
  perto(r.minutosAteSumir, 58, 0.05, 'toda até sumir');
});

test('tempo até sumir sem sorteio (± 5%)', () => {
  perto(semSorteio('metade').minutosAteSumir, 29.25, 0.05, 'metade');
  perto(semSorteio('nenhuma').minutosAteSumir, 12, 0.05, 'nenhuma');
});

// Correção 1 da revisão: com queda 0 não há queda para ligar (ligou, desligou e trocas ficam em 0), mas o regime
// de fila segue a mesma regra (começa com `liga` carros esperando e acaba com a fila zerada). vazaoNaFila é medida
// nesse regime, então 'nenhuma' também tem número: a capacidade sem queda, cerca de 2.000 veíc/h.
test('sem queda: nada liga, mas a vazão na fila é medida no regime de fila (2.000 ± 0,5%)', () => {
  const nenhuma = semSorteio('nenhuma');
  assert.equal(nenhuma.ligou, 0);
  assert.equal(nenhuma.desligou, 0);
  assert.deepEqual(nenhuma.trocas, []);
  assert.equal(typeof nenhuma.vazaoNaFila, 'number');
  assert.ok(Math.abs(nenhuma.vazaoNaFila - 2000) <= 10, 'nenhuma: ' + nenhuma.vazaoNaFila);
  const m = G.criar({ queda: 'nenhuma', semente: 1, ruido: false });
  while (!m.terminou()) {
    m.passo(10);
    const e = m.estado();
    assert.equal(e.quedaLigada, false, 't = ' + e.t);
    assert.equal(e.vazaoAgora, 2000, 't = ' + e.t);
  }
});

test('sem queda, com sorteio, sementes 1 a 20: vazaoNaFila é número finito perto da capacidade', () => {
  for (let s = 1; s <= 20; s++) {
    const r = rodar({ queda: 'nenhuma', semente: s });
    assert.ok(Number.isFinite(r.vazaoNaFila), 'semente ' + s + ': ' + r.vazaoNaFila);
    perto(r.vazaoNaFila, 2000, 0.03, 'semente ' + s);
    assert.equal(r.ligou, 0, 'semente ' + s);
  }
});

test('fila máxima e atraso sem sorteio ficam perto da conta fechada', () => {
  perto(semSorteio('toda').filaMaxima, 292, 0.03, 'toda');
  perto(semSorteio('metade').filaMaxima, 196, 0.03, 'metade');
  perto(semSorteio('nenhuma').filaMaxima, 100, 0.03, 'nenhuma');
  // Sem queda: 50 veíc·h no pico + 100 carros saindo em 0,2 h (10 veíc·h).
  perto(semSorteio('nenhuma').atrasoTotal, 60, 0.03, 'nenhuma, atraso total');
  // O atraso total, em veíc·h, é a área sob a fila; ela não pode ser menor que a do pico.
  ['toda', 'metade', 'nenhuma'].forEach((q) => {
    const r = semSorteio(q);
    assert.ok(r.atrasoTotal >= r.filaNoPico, q);
    assert.ok(r.atrasoNoPico > 0, q);
  });
});

test('números como as opções: 0,10 é igual a toda; 0,05 é igual a metade; 0 é igual a nenhuma', () => {
  assert.deepEqual(rodar({ queda: 0.10, semente: 3 }), rodar({ queda: 'toda', semente: 3 }));
  assert.deepEqual(rodar({ queda: 0.05, semente: 3 }), rodar({ queda: 'metade', semente: 3 }));
  assert.deepEqual(rodar({ queda: 0, semente: 3 }), rodar({ queda: 'nenhuma', semente: 3 }));
});

test('com sorteio, sementes 1 a 20: só desliga com a fila zerada, não pisca e a fila some', () => {
  const razoes = [];
  for (let s = 1; s <= 20; s++) {
    const toda = rodar({ queda: 'toda', semente: s });
    toda.trocas.filter((x) => !x.liga).forEach((x) => assert.equal(x.fila, 0, 'semente ' + s));
    toda.trocas.filter((x) => x.liga).forEach((x) => assert.equal(x.fila, G.PADRAO.liga, 'semente ' + s));
    assert.ok(toda.ligou <= 3, 'semente ' + s + ': ligou ' + toda.ligou);
    assert.equal(toda.sumiu, true, 'semente ' + s);
    const nenhuma = rodar({ queda: 'nenhuma', semente: s });
    razoes.push(nenhuma.filaNoPico / toda.filaNoPico);
  }
  const m = mediana(razoes);
  assert.ok(m >= 0.25 && m <= 0.45, 'mediana ' + m);
});

test('queda fora da faixa ou desconhecida dá erro', () => {
  assert.throws(() => G.criar({ queda: 0.2, semente: 1 }));
  assert.throws(() => G.criar({ queda: -0.01, semente: 1 }));
  assert.throws(() => G.criar({ queda: 'muita', semente: 1 }));
  assert.throws(() => G.criar({ queda: NaN, semente: 1 }));
  assert.doesNotThrow(() => G.criar({ queda: 0.15, semente: 1 }));
  assert.doesNotThrow(() => G.criar({ queda: 0.08, semente: 1 }));
});

test('mesma semente, mesmo resultado; outra semente, outro', () => {
  const a = rodar({ queda: 'toda', semente: 7 });
  const b = rodar({ queda: 'toda', semente: 7 });
  const c = rodar({ queda: 'toda', semente: 8 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.notEqual(a.filaNoPico, c.filaNoPico);
});

test('origem: todo parâmetro do padrão tem marcação; a faixa da queda é CONFIRMADO (resumo)', () => {
  Object.keys(G.PADRAO).forEach((k) => {
    const o = G.ORIGEM[k];
    assert.equal(typeof o, 'string', 'sem origem: ' + k);
    assert.ok(MARCAS.some((m) => o.includes(m)), k + ': ' + o);
  });
  assert.match(G.ORIGEM.faixaDaQueda, /CONFIRMADO \(resumo\)/);
  assert.match(G.ORIGEM.faixaDaQueda, /Yuan/);
  assert.match(G.ORIGEM.queda, /Anderson e Davis/);
  assert.match(G.ORIGEM.queda, /NÃO ENCONTRADO/);
  assert.equal(typeof G.ORIGEM.desliga, 'string');
  assert.match(G.ORIGEM.desliga, /INFERÊNCIA/);
  const fonte = fs.readFileSync(path.join(__dirname, 'gargalo.js'), 'utf8');
  assert.ok(!fonte.includes('18%'), 'gargalo.js cita "18%"');
});

// Confere o desenho em vários momentos de uma rodada.
function conferirDesenho(opcoes) {
  const m = G.criar(opcoes);
  const esp = G.PADRAO.desenho.espaco;
  const trecho = G.PADRAO.desenho.trecho;
  let vistos = 0, comFila = 0;
  while (!m.terminou()) {
    m.passo(5);
    const e = m.estado();
    assert.equal(e.aviso, TF.AVISO);
    for (let i = 1; i < e.carros.length; i++) {
      assert.ok(e.carros[i].x >= e.carros[i - 1].x, 'fora de ordem em t = ' + e.t);
    }
    e.carros.forEach((c) => assert.ok(c.x >= 0 && c.x <= trecho, 'fora do trecho: ' + c.x));
    const parados = e.carros.filter((c) => c.parado);
    for (let i = 1; i < parados.length; i++) {
      assert.ok(parados[i].x - parados[i - 1].x >= esp - 1e-6, 'parados perto demais em t = ' + e.t);
    }
    if (parados.length > 0) comFila++;
    vistos++;
  }
  assert.ok(vistos > 100 && comFila > 50, 'desenho pouco conferido');
}

test('desenho: carros em ordem, parados a pelo menos um espaço, AVISO no estado e na medida', () => {
  conferirDesenho({ queda: 'toda', semente: 1, ruido: false });
  conferirDesenho({ queda: 'toda', semente: 2 });
  const m = G.criar({ queda: 'toda', semente: 1 });
  m.passo(600);
  const e = m.estado();
  assert.equal(e.aviso, TF.AVISO);
  assert.equal(m.medir().aviso, TF.AVISO);
  ['t', 'fila', 'quedaLigada', 'vazaoAgora', 'chegaram', 'sairam', 'carros', 'curvas'].forEach((k) => {
    assert.ok(k in e, 'estado sem ' + k);
  });
  assert.ok(e.fila > 0 && e.quedaLigada);
  assert.equal(e.vazaoAgora, 1800);
  assert.equal(e.chegaram - e.sairam, e.fila);
  // Curvas acumuladas amostradas a cada 60 s, de 0 a 600 s.
  assert.equal(e.curvas.chegadas.length, 11);
  assert.equal(e.curvas.saidas.length, 11);
  e.curvas.chegadas.forEach(([t], i) => assert.equal(t, i * 60));
  // Os parados formam a fila encostada no gargalo; ids não se repetem.
  const ids = e.carros.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('ritmo de saída: a média dos intervalos entre saídas com a fila presente confere vazaoNaFila', () => {
  const m = G.criar({ queda: 'toda', semente: 4 });
  const dt = G.PADRAO.dt;
  let antes = m.estado();
  const tempos = [];
  let fechou = false;
  while (!m.terminou() && !fechou) {
    m.passo(dt);
    const e = m.estado();
    // Só o primeiro trecho com a queda ligada e fila presente, contínuo.
    if (antes.quedaLigada && e.quedaLigada && e.fila > 0) {
      if (e.sairam > antes.sairam) {
        assert.equal(e.sairam - antes.sairam, 1, 'duas saídas num passo de 0,1 s');
        tempos.push(e.t);
      }
    } else if (tempos.length > 0) fechou = true;
    antes = e;
  }
  assert.ok(tempos.length > 200, 'poucas saídas: ' + tempos.length);
  const media = (tempos[tempos.length - 1] - tempos[0]) / (tempos.length - 1);
  const r = m.medir();
  perto(3600 / media, r.vazaoNaFila, 0.01, 'ritmo medido nos passos');
  perto(r.vazaoNaFila, 1800, 0.02, 'vazão na fila com sorteio');
});
