// Cena E, Tarefa 2: fila dupla na avenida (uma van parada a hora toda na faixa da direita do primeiro sentido).
// A opção fica desligada por padrão e, desligada, não muda nenhum número antigo (as impressões digitais são as
// de avenida-intocada.test.js). Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o
// trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const AV = require('./avenida.js');

const h = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const MARCACOES = [
  'CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'
];

// As mesmas três rodadas curtas da trava (avenida-intocada.test.js).
const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 600 };
const RODADAS = [
  { opcoes: { semente: 1 }, impressao: 'e558d4058c470e5e' },
  { opcoes: { semente: 2 }, impressao: '6d69e611213f15c3' },
  { opcoes: { semente: 3, fracaoAviso: 0.5, problemas: { onibus: 'baia' } }, impressao: '39c3eb2fe5cb3096' }
];
const SEMENTES = [1, 2, 3, 4, 5];
const rodar = (extra) => AV.simularAvenida(Object.assign({}, CURTO, extra));
const vansEm = (sim, k) => sim.sentidos[k].veiculos.filter((v) => v.van);

// ---------------------------------------------------------------- desligada é igual à base

for (const r of RODADAS) {
  test(`com filaDupla 'nao' explícito, a rodada é igual à base: ${JSON.stringify(r.opcoes)}`, () => {
    const resultado = rodar(Object.assign({ filaDupla: 'nao' }, r.opcoes));
    assert.equal(resultado.cenaE, undefined);
    assert.equal(h(resultado), r.impressao);
  });

  test(`medirCenaE só acrescenta a chave cenaE: ${JSON.stringify(r.opcoes)}`, () => {
    const resultado = rodar(Object.assign({ medirCenaE: true }, r.opcoes));
    assert.ok(resultado.cenaE, 'faltou resultado().cenaE');
    assert.equal(resultado.cenaE.filaDupla, 'nao');
    assert.ok(Number.isFinite(resultado.cenaE.passaramNoMeio) && resultado.cenaE.passaramNoMeio > 0);
    const semCenaE = Object.assign({}, resultado);
    delete semCenaE.cenaE;
    assert.equal(h(semCenaE), r.impressao);
  });
}

test('sem a opção, não há van e sim.van() é null', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1 }, CURTO));
  assert.equal(sim.van(), null);
  assert.equal(vansEm(sim, 0).length + vansEm(sim, 1).length, 0);
});

// ---------------------------------------------------------------- parâmetros e origem

test('AV.CENA_E.filaDupla tem os valores do desenho e fica fora de PADRAO', () => {
  assert.deepEqual(AV.CENA_E.filaDupla, { cruzamento: 1, sentido: 0, perto: 20, meioDaQuadra: 100, comprimento: 6 });
  assert.equal(AV.PADRAO.filaDupla, undefined);
  assert.equal(AV.PADRAO.CENA_E, undefined);
});

test('toda chave de CENA_E.filaDupla tem origem com uma das 10 marcações', () => {
  for (const k of Object.keys(AV.CENA_E.filaDupla)) {
    const o = AV.ORIGEM_CENA_E.filaDupla && AV.ORIGEM_CENA_E.filaDupla[k];
    assert.equal(typeof o, 'string', `sem origem para filaDupla.${k}`);
    assert.ok(MARCACOES.some((m) => o.includes(m)), `origem de filaDupla.${k} sem marcação: ${o}`);
  }
});

test("filaDupla com valor fora da lista dá erro com os aceitos", () => {
  assert.throws(() => AV.criarAvenida({ filaDupla: 'longe' }), (e) => /nao/.test(e.message) && /perto/.test(e.message) && /meioDaQuadra/.test(e.message));
  assert.throws(() => AV.simularAvenida({ filaDupla: true }));
});

// ---------------------------------------------------------------- a van no lugar certo

test("'perto': uma van só, no primeiro sentido, faixa 0, a 20 m da linha do semáforo do meio, e não se move", () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1, filaDupla: 'perto' }, CURTO));
  const vans = vansEm(sim, 0);
  assert.equal(vans.length, 1);
  assert.equal(vansEm(sim, 1).length, 0);
  const van = vans[0];
  assert.equal(van.x, sim.sentidos[0].sinais[1].x - 20);
  assert.equal(van.faixa, 0);
  assert.equal(van.L, 6);
  assert.equal(van.v, 0);
  assert.equal(van.noPonto, true);
  assert.equal(van.pontoAte, Infinity);
  assert.equal(van.onibus, false);
  assert.equal(van.medido, false);
  assert.deepEqual(sim.van(), { x: van.x, faixa: 0, L: 6 });
  const x0 = van.x;
  sim.passo(600);
  assert.equal(vansEm(sim, 0).length, 1);
  assert.equal(vansEm(sim, 0)[0].x, x0);
  assert.equal(vansEm(sim, 0)[0].faixa, 0);
  assert.equal(vansEm(sim, 0)[0].v, 0);
  assert.deepEqual(sim.van(), { x: x0, faixa: 0, L: 6 });
});

test("'meioDaQuadra': a frente da van fica a 100 m da linha do semáforo do meio", () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1, filaDupla: 'meioDaQuadra' }, CURTO));
  assert.equal(vansEm(sim, 0).length, 1);
  assert.equal(vansEm(sim, 0)[0].x, sim.sentidos[0].sinais[1].x - 100);
  assert.equal(sim.van().x, sim.sentidos[0].sinais[1].x - 100);
});

// A vazão no semáforo do meio ("perto de metade" e "meio da quadra perde menos") fica em fila-dupla-vazao.test.js:
// são 15 rodadas saturadas, e juntas aqui passariam de 30 s.

// ---------------------------------------------------------------- ninguém atravessa nem fica preso

// "Sem saturar": o plano pedia 400 por faixa, mas com a van "perto" sobra uma faixa só no semáforo do meio
// (cerca de 800 veíc/h, a metade testada em fila-dupla-vazao.test.js), e 400 por faixa põe ali uns 840 veíc/h: 3 de 5 sementes saturam.
// Para "perto", 300 por faixa não satura em nenhuma das 5 sementes. ESCOLHA DO PROJETO, registrada no relatório
// da Tarefa 2.
const SEM_SATURAR = { perto: 300, meioDaQuadra: 400 };

for (const filaDupla of ['perto', 'meioDaQuadra']) {
  test(`'${filaDupla}', 600 por faixa: nenhum carro atravessa outro`, () => {
    for (const s of SEMENTES) assert.equal(rodar({ semente: s, porFaixa: 600, filaDupla: filaDupla }).encostou, 0, `semente ${s}`);
  });

  test(`'${filaDupla}', ${SEM_SATURAR[filaDupla]} por faixa (sem saturar): ninguém fica preso atrás da van`, () => {
    for (const s of SEMENTES) {
      const r = rodar({ semente: s, porFaixa: SEM_SATURAR[filaDupla], filaDupla: filaDupla });
      assert.equal(r.saturou, false, `semente ${s} saturou`);
      assert.ok(r.maiorParada < 240, `semente ${s}: maior parada ${r.maiorParada}`);
      assert.equal(r.naoSairam, 0, `semente ${s}`);
    }
  });

  test(`'${filaDupla}': quem queria sair no cruzamento da van e estava atrás dela sai ou perde a saída`, () => {
    let acompanhados = 0;
    for (const s of [1, 2, 3]) {
      const sim = AV.criarAvenida(Object.assign({ semente: s, porFaixa: SEM_SATURAR[filaDupla], filaDupla: filaDupla }, CURTO));
      const se = sim.sentidos[0], van = sim.van(), j = AV.CENA_E.filaDupla.cruzamento;
      const inicioQuadra = se.sinais[j - 1].fim;
      const vistos = new Map();
      const perderamAntes = se.perderamASaida, sairamAntes = se.sairamADireita;
      while (!sim.terminou()) {
        sim.passo();
        for (const v of se.veiculos) {
          if (v.van || v.saiEm !== j || vistos.has(v.id)) continue;
          if (v.x - v.L < van.x - van.L && v.x > inicioQuadra) vistos.set(v.id, { v: v, desde: sim.t });
        }
      }
      const naRua = new Set(se.veiculos);
      let saiu = 0, perdeu = 0, ficou = 0;
      for (const { v, desde } of vistos.values()) {
        if (v.saiEm === null) perdeu++;
        else if (!naRua.has(v)) saiu++;
        else { ficou++; assert.ok(sim.t - desde < 240, `semente ${s}: ${v.id} atrás da van há ${sim.t - desde} s`); }
      }
      assert.equal(saiu + perdeu + ficou, vistos.size);
      assert.ok(perdeu <= se.perderamASaida - perderamAntes, `semente ${s}: perdeu ${perdeu} > conta ${se.perderamASaida}`);
      assert.ok(saiu <= se.sairamADireita - sairamAntes);
      // Com a van a 20 m, não cabe ninguém entre ela e a linha fora da zona proibida (30 m): todos perdem a saída.
      if (filaDupla === 'perto') assert.equal(saiu, 0, `semente ${s}`);
      acompanhados += vistos.size;
    }
    assert.ok(acompanhados > 0, 'nenhum carro querendo sair ficou atrás da van: o teste não testou nada');
  });
}

// Correção 1 da revisão: a trava "ninguém entra na faixa da direita logo atrás da van" valia em toda a avenida, e
// quem queria sair no cruzamento 0, antes da quadra da van, perdia a saída quando a faixa da direita estava vazia
// até a van. O cruzamento 0 fica antes da van e não pode sentir efeito nenhum dela.
test("'meioDaQuadra', 100 por faixa: ninguém que quer sair no cruzamento 0, antes da van, perde a saída", () => {
  let acompanhados = 0;
  for (const s of SEMENTES) {
    const sim = AV.criarAvenida(Object.assign({ semente: s, porFaixa: 100, filaDupla: 'meioDaQuadra' }, CURTO));
    const se = sim.sentidos[0], vistos = new Set();
    while (!sim.terminou()) {
      sim.passo();
      for (const v of se.veiculos) if (!v.van && v.saiEm === 0) vistos.add(v);
    }
    const perderam = [...vistos].filter((v) => v.saiEm === null).length;
    assert.equal(perderam, 0, `semente ${s}: ${perderam} de ${vistos.size} perderam a saída no cruzamento 0`);
    acompanhados += vistos.size;
  }
  assert.ok(acompanhados > 0, 'ninguém quis sair no cruzamento 0: o teste não testou nada');
});

test('a van não conta: com 100 por faixa, a maior parada fica abaixo de 240 s com a van parada a hora toda', () => {
  for (const filaDupla of ['perto', 'meioDaQuadra']) {
    const r = rodar({ semente: 1, porFaixa: 100, filaDupla: filaDupla });
    assert.ok(r.maiorParada < 240, `${filaDupla}: ${r.maiorParada}`);
    assert.equal(r.encostou, 0);
  }
});

test('a van não entra nas medidas de km nem de paradas', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1, porFaixa: 100, filaDupla: 'perto' }, CURTO));
  sim.passo(400);
  const van = vansEm(sim, 0)[0];
  assert.equal(van.parado, 0);
  assert.equal(van.nParadas, 0);
});

test('mesma semente, mesmo resultado, com a fila dupla ligada', () => {
  const a = rodar({ semente: 4, filaDupla: 'perto' }), b = rodar({ semente: 4, filaDupla: 'perto' });
  assert.equal(h(a), h(b));
  assert.equal(a.cenaE.filaDupla, 'perto');
  assert.ok(a.cenaE.passaramNoMeio > 0);
});

// ================================================================ Tarefa 3: rua que cruza e cruzamento bloqueado
// A rua que cruza é uma fila sem quadra em cada cruzamento (desenho, decisão 7): não ocupa a avenida e não devolve
// fila para ela. Quem bloqueia é sorteado por motorista, com semente própria (decisão 4). Tudo desligado por padrão.

const TF = require('./nucleo.js');
const comTravessia = (extra) => rodar(Object.assign({ travessia: true }, extra));
const CAMPOS_TRAVESSIA = [
  'esperaMedia', 'atravessaram', 'naFila', 'caixaBloqueada', 'chegaram', 'passaram',
  'paradosNaCaixa', 'bloquearam'
];

// ---------------------------------------------------------------- parâmetros e origem

test('AV.CENA_E: travessia, bloqueio e caixa com os valores do desenho', () => {
  assert.deepEqual(AV.CENA_E.travessia, { porHora: 400, intervalo: 2.0, intervaloMinimo: 1.0 });
  assert.deepEqual(AV.CENA_E.bloqueio, { canal: 900000, maximo: 0.4 });
  assert.equal(AV.CENA_E.caixaParadaAbaixoDe, 0.5);
  assert.equal(AV.CENA_E.caixaParadaAbaixoDe, AV.PADRAO.paradaAbaixoDe);
  assert.equal(AV.PADRAO.travessia, undefined);
  assert.equal(AV.PADRAO.bloqueio, undefined);
});

test('toda chave de CENA_E (e de cada grupo) tem origem com uma das 10 marcações', () => {
  for (const k of Object.keys(AV.CENA_E)) {
    const valor = AV.CENA_E[k];
    const chaves = valor !== null && typeof valor === 'object' ? Object.keys(valor).map((s) => [k, s]) : [[k]];
    for (const [g, s] of chaves) {
      const o = s === undefined ? AV.ORIGEM_CENA_E[g] : AV.ORIGEM_CENA_E[g] && AV.ORIGEM_CENA_E[g][s];
      const nome = s === undefined ? g : `${g}.${s}`;
      assert.equal(typeof o, 'string', `sem origem para ${nome}`);
      assert.ok(MARCACOES.some((m) => o.includes(m)), `origem de ${nome} sem marcação: ${o}`);
    }
  }
});

test('a origem da rua que cruza diz que ela não devolve fila para a avenida', () => {
  const textos = Object.values(AV.ORIGEM_CENA_E.travessia).join(' ');
  assert.match(textos, /não devolve fila para a avenida/);
});

// ---------------------------------------------------------------- quem bloqueia

test('bloqueia: quem bloqueia com 0,2 também bloqueia com 0,4; com 0,4 a fração fica entre 0,37 e 0,43; com 0 ninguém', () => {
  let com4 = 0;
  for (let id = 1; id <= 2000; id++) {
    const b2 = AV.bloqueia(7, id, 0.2), b4 = AV.bloqueia(7, id, 0.4);
    assert.equal(typeof b4, 'boolean');
    if (b2) assert.equal(b4, true, `id ${id} bloqueia com 0,2 e não com 0,4`);
    if (b4) com4++;
    assert.equal(AV.bloqueia(7, id, 0), false);
  }
  assert.ok(com4 / 2000 >= 0.37 && com4 / 2000 <= 0.43, `fração com 0,4: ${com4 / 2000}`);
});

test('bloqueia com fração 0 não sorteia nada', () => {
  const original = TF.criarAleatorio;
  let sorteios = 0;
  TF.criarAleatorio = function () { sorteios++; return original.apply(this, arguments); };
  try {
    for (let id = 1; id <= 50; id++) assert.equal(AV.bloqueia(7, id, 0), false);
  } finally { TF.criarAleatorio = original; }
  assert.equal(sorteios, 0);
});

test('bloqueia é função pura da semente do sentido, do id e da fração', () => {
  const g = TF.criarAleatorio(TF.subSemente(7, AV.CENA_E.bloqueio.canal + 15));
  assert.equal(AV.bloqueia(7, 15, 0.3), g.uniforme() < 0.3);
  assert.equal(AV.bloqueia(7, 15, 0.3), AV.bloqueia(7, 15, 0.3));
});

test('bloqueiam fora de 0 a 0,4 dá erro', () => {
  assert.throws(() => AV.criarAvenida({ bloqueiam: 0.5 }), /bloqueiam/);
  assert.throws(() => AV.criarAvenida({ bloqueiam: -0.1 }), /bloqueiam/);
  assert.throws(() => AV.criarAvenida({ bloqueiam: 'muito' }), /bloqueiam/);
  assert.doesNotThrow(() => AV.criarAvenida({ bloqueiam: 0 }));
  assert.doesNotThrow(() => AV.criarAvenida({ bloqueiam: 0.4 }));
});

test('cada veículo da avenida sabe se bloqueia, sorteado com a semente do sentido', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1, bloqueiam: 0.4 }, CURTO));
  sim.passo(300);
  let vistos = 0, bloqueiam = 0;
  for (let k = 0; k < 2; k++) {
    const semente = TF.subSemente(1, 70 + k);
    for (const v of sim.sentidos[k].veiculos) {
      if (v.van) continue;
      vistos++;
      assert.equal(v.bloqueia, AV.bloqueia(semente, v.id, 0.4), `sentido ${k}, id ${v.id}`);
      if (v.bloqueia) bloqueiam++;
    }
  }
  assert.ok(vistos > 20 && bloqueiam > 0 && bloqueiam < vistos, `${bloqueiam} de ${vistos}`);
});

// ---------------------------------------------------------------- desligada por padrão; a avenida não muda

test('sem as opções, não há rua que cruza: sim.travessia() é null e não há cenaE', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1 }, CURTO));
  assert.equal(sim.travessia(0), null);
});

// Limitação da decisão 7, deixada explícita: a fila sem quadra não empurra a avenida.
for (const r of RODADAS) {
  test(`com a travessia ligada e ninguém bloqueando, a avenida fica igual à base: ${JSON.stringify(r.opcoes)}`, () => {
    const resultado = comTravessia(Object.assign({ bloqueiam: 0 }, r.opcoes));
    assert.ok(resultado.cenaE && resultado.cenaE.travessia, 'faltou resultado().cenaE.travessia');
    const semCenaE = Object.assign({}, resultado);
    delete semCenaE.cenaE;
    assert.equal(h(semCenaE), r.impressao);
  });
}

// ---------------------------------------------------------------- o que a travessia mede

test('resultado().cenaE.travessia: campos, conservação e lista por cruzamento', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 1, travessia: true, bloqueiam: 0.4, filaDupla: 'perto' }, CURTO));
  while (!sim.terminou()) sim.passo();
  const tr = sim.resultado().cenaE.travessia;
  for (const c of CAMPOS_TRAVESSIA.concat(['porCruzamento'])) assert.ok(c in tr, `faltou ${c}`);
  assert.equal(tr.porCruzamento.length, 3);
  for (const item of [tr].concat(tr.porCruzamento)) {
    for (const c of CAMPOS_TRAVESSIA) assert.ok(c in item, `faltou ${c} por cruzamento`);
    for (const c of ['chegaram', 'passaram', 'naFila', 'paradosNaCaixa', 'bloquearam']) {
      assert.ok(Number.isInteger(item[c]) && item[c] >= 0, `${c}: ${item[c]}`);
    }
    assert.ok(item.passaram <= item.chegaram, `passaram ${item.passaram}, chegaram ${item.chegaram}`);
    // quem bloqueou parou na caixa: os sorteados são parte dos parados
    assert.ok(item.bloquearam <= item.paradosNaCaixa, `bloquearam ${item.bloquearam}, parados ${item.paradosNaCaixa}`);
    assert.ok(item.chegaram > 0);
    assert.ok(Math.abs(item.atravessaram - (item.passaram * 3600) / CURTO.medido) < 1e-9);
    assert.ok(item.esperaMedia >= 0 && item.caixaBloqueada >= 0);
  }
  for (const c of ['chegaram', 'passaram', 'naFila']) {
    assert.equal(tr[c], tr.porCruzamento.reduce((a, p) => a + p[c], 0), `soma de ${c}`);
  }
  // paradosNaCaixa e bloquearam são motoristas distintos: quem parou em duas caixas conta uma vez no total
  for (const c of ['paradosNaCaixa', 'bloquearam']) {
    const somaB = tr.porCruzamento.reduce((a, p) => a + p[c], 0), maiorB = Math.max(...tr.porCruzamento.map((p) => p[c]));
    assert.ok(tr[c] <= somaB && tr[c] >= maiorB, `${c} ${tr[c]}, soma ${somaB}, maior ${maiorB}`);
  }
  for (const c of ['passouComCaixaOcupada', 'passouNoVermelho', 'bloqueadores']) assert.ok(!(c in tr), `sobrou ${c}`);
  assert.ok(Math.abs(tr.caixaBloqueada - tr.porCruzamento.reduce((a, p) => a + p.caixaBloqueada, 0)) < 1e-9);
  // cerca de 400 veíc/h por cruzamento em 600 s: perto de 67 chegadas em cada um
  for (const p of tr.porCruzamento) assert.ok(p.chegaram > 35 && p.chegaram < 110, `chegaram ${p.chegaram}`);
});

test('sim.travessia(k): filas dos dois lados e caixa bloqueada, para o desenho', () => {
  const sim = AV.criarAvenida(Object.assign({ semente: 2, travessia: true }, CURTO));
  let comFila = 0;
  for (let n = 0; n < 200; n++) {
    sim.passo(1);
    for (let k = 0; k < 3; k++) {
      const t = sim.travessia(k);
      assert.deepEqual(Object.keys(t).sort(), ['bloqueada', 'filaA', 'filaB']);
      assert.ok(Number.isInteger(t.filaA) && t.filaA >= 0 && Number.isInteger(t.filaB) && t.filaB >= 0);
      assert.equal(typeof t.bloqueada, 'boolean');
      if (t.filaA + t.filaB > 0) comFila++;
    }
  }
  assert.ok(comFila > 0, 'a rua que cruza nunca teve fila');
});

// A rua que cruza só sai com a caixa vazia e no verde dela por construção (passo() da travessia em avenida.js);
// contar isso de novo no mesmo instante seria uma conta que nunca sai de zero. Aqui fica só o que o modelo mede.
test('segurança: com 40% bloqueando e a van perto, nenhum carro da avenida encosta no da frente', () => {
  for (const s of SEMENTES) {
    const r = comTravessia({ semente: s, filaDupla: 'perto', bloqueiam: 0.4 });
    assert.equal(r.encostou, 0, `semente ${s}`);
  }
});

test('mesma semente, mesmo resultado, com travessia e bloqueio', () => {
  const a = comTravessia({ semente: 4, filaDupla: 'perto', bloqueiam: 0.4 });
  const b = comTravessia({ semente: 4, filaDupla: 'perto', bloqueiam: 0.4 });
  assert.equal(h(a), h(b));
});

// A direção do efeito (10 sementes × 3 frações, rodadas de 300 + 1800 s) fica em cruzamento-bloqueado.test.js:
// juntas aqui passariam de 30 s.
