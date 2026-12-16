// Corredor com transversais (item 15), Tarefa 4: o semáforo que se ajusta (atuado), isolado e coordenado, com laço
// virtual a 40 m da linha. criarControle é uma função pura, testada sem carros; depois a avenida com o controle novo,
// conferida a cada passo pelas regras de segurança (nunca verde nas duas ruas, sempre amarelo e vermelho geral entre
// as fases, verde nunca abaixo do mínimo). O controle fixo, escrito no formato novo, não muda nenhum número antigo.
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const AV = require('./avenida.js');
const CO = require('./corredor.js');

const h = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const MARCACOES = [
  'CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'
];
const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 600 };
const BASE_H = 'f487ece4294b454b'; // corredor-intocado.test.js: semente 1, travessia, rodada curta
const semControle = (r) => { const c = Object.assign({}, r); delete c.controle; return c; };

const TEMPOS = { verde: 45, amarelo: 4, vermelhoGeral: 1.5, ciclo: 90 };
const DT = 0.1;
const tDoPasso = (k) => Math.round(k * DT * 1e6) / 1e6; // como sim.t em avenida.js

// Roda um controle de 1 cruzamento de 0 até `ate` s, com as chamadas inventadas por `chamar(t)`.
function rodarControle(modo, chamar, ate) {
  const ctrl = AV.criarControle({ modo: modo, cruzamentos: 1, tempos: TEMPOS, defasagens: [0], dt: DT });
  for (let k = 0; tDoPasso(k) <= ate + 1e-9; k++) {
    const t = tDoPasso(k), ch = chamar(t);
    ctrl.passo(t, { avenida: [ch.avenida], transversal: [ch.transversal] });
  }
  return ctrl;
}

// esperado: [t, cor da avenida, cor da transversal], com V verde, A amarelo e R vermelho.
const COR = { V: 'verde', A: 'amarelo', R: 'vermelho' };
function confereTrocas(hist, esperado) {
  assert.ok(hist.length >= esperado.length, 'trocas a menos: ' + JSON.stringify(hist));
  esperado.forEach(([t, a, b], i) => {
    assert.ok(Math.abs(hist[i].t - t) < 1e-6, 'troca ' + i + ': esperava t = ' + t + ', veio ' + hist[i].t);
    assert.equal(hist[i].avenida, COR[a], 'troca ' + i + ' (t = ' + t + '): avenida');
    assert.equal(hist[i].transversal, COR[b], 'troca ' + i + ' (t = ' + t + '): transversal');
  });
}

// --- Constantes e origem ---

test('AV.CONTROLE traz os valores do semáforo que se ajusta, fora de PADRAO', () => {
  assert.deepEqual(AV.CONTROLE, {
    laco: 40,
    passagem: 3.0,
    avenida: { minimo: 15, maximo: 60 },
    transversal: { minimo: 7, maximo: 30 },
    modos: ['fixo', 'coordenado', 'atuado']
  });
  assert.equal(AV.PADRAO.controle, undefined);
});

test('cada valor do controle tem origem com marcação de evidência', () => {
  for (const chave of Object.keys(AV.CONTROLE)) {
    const origem = AV.ORIGEM_CONTROLE[chave];
    assert.equal(typeof origem, 'string', 'sem origem: ' + chave);
    assert.ok(MARCACOES.some((m) => origem.includes(m)), 'sem marcação: ' + chave);
  }
});

test('criarControle recusa modo desconhecido', () => {
  assert.throws(() => AV.criarControle({ modo: 'inteligente', cruzamentos: 1, tempos: TEMPOS, defasagens: [0], dt: DT }), /modo/);
});

// --- criarControle, linhas do tempo exatas ---

test('A, atuado, as duas ruas chamando sempre: máximo de 60 s e de 30 s', () => {
  const ctrl = rodarControle('atuado', () => ({ avenida: true, transversal: true }), 110);
  confereTrocas(ctrl.historico(0), [
    [0, 'V', 'R'], [60, 'A', 'R'], [64, 'R', 'R'], [65.5, 'R', 'V'], [95.5, 'R', 'A'], [99.5, 'R', 'R'], [101, 'V', 'R']
  ]);
  assert.equal(ctrl.cor(0, 59.9), 'verde');
  assert.equal(ctrl.cor(0, 60), 'amarelo');
  assert.equal(ctrl.cor(0, 63.9), 'amarelo');
  assert.equal(ctrl.cor(0, 64), 'vermelho');
  assert.equal(ctrl.corLateral(0, 65.4), 'vermelho');
  assert.equal(ctrl.corLateral(0, 65.5), 'verde');
  assert.equal(ctrl.corLateral(0, 95.4), 'verde');
  assert.equal(ctrl.corLateral(0, 95.5), 'amarelo');
  assert.equal(ctrl.corLateral(0, 99.4), 'amarelo');
  assert.equal(ctrl.corLateral(0, 99.5), 'vermelho');
  assert.equal(ctrl.cor(0, 101), 'verde');
  assert.ok(Math.abs(ctrl.inicioDoVerde(0, 105) - 101) < 1e-6);
  assert.equal(ctrl.inicioDoVerde(0, 70), null);
});

test('B, atuado: a avenida encerra no mínimo; a transversal, pela brecha', () => {
  const ctrl = rodarControle('atuado', (t) => ({ avenida: t < 5, transversal: t < 30 }), 45);
  confereTrocas(ctrl.historico(0), [
    [0, 'V', 'R'], [15, 'A', 'R'], [19, 'R', 'R'], [20.5, 'R', 'V'], [33, 'R', 'A'], [37, 'R', 'R'], [38.5, 'V', 'R']
  ]);
  assert.equal(ctrl.historico(0).length, 7);
});

test('C, atuado, a transversal nunca chama: a avenida descansa no verde', () => {
  const ctrl = rodarControle('atuado', () => ({ avenida: true, transversal: false }), 500);
  assert.equal(ctrl.cor(0, 500), 'verde');
  assert.equal(ctrl.corLateral(0, 500), 'vermelho');
  assert.equal(ctrl.historico(0).length, 1);
});

test('D, coordenado, a transversal chama sempre: igual ao plano fixo', () => {
  const ctrl = rodarControle('coordenado', () => ({ avenida: true, transversal: true }), 180);
  confereTrocas(ctrl.historico(0), [
    [0, 'V', 'R'], [45, 'A', 'R'], [49, 'R', 'R'], [50.5, 'R', 'V'], [84.5, 'R', 'A'], [88.5, 'R', 'R'], [90, 'V', 'R'], [135, 'A', 'R']
  ]);
  assert.equal(ctrl.corLateral(0, 84.4), 'verde');
  assert.equal(ctrl.cor(0, 134.9), 'verde');
});

test('E, coordenado, a transversal chama até 60: brecha em 63 e a avenida volta mais cedo', () => {
  const ctrl = rodarControle('coordenado', (t) => ({ avenida: true, transversal: t < 60 }), 140);
  confereTrocas(ctrl.historico(0), [
    [0, 'V', 'R'], [45, 'A', 'R'], [49, 'R', 'R'], [50.5, 'R', 'V'], [63, 'R', 'A'], [67, 'R', 'R'], [68.5, 'V', 'R']
  ]);
  assert.equal(ctrl.historico(0).length, 7);
  for (let k = 685; k <= 1350; k++) assert.equal(ctrl.cor(0, k / 10), 'verde', 't = ' + k / 10);
});

test('F, coordenado, a transversal nunca chama: a avenida segue verde, sem amarelo', () => {
  const ctrl = rodarControle('coordenado', () => ({ avenida: false, transversal: false }), 100);
  for (const t of [45, 60, 85]) assert.equal(ctrl.cor(0, t), 'verde', 't = ' + t);
  assert.equal(ctrl.historico(0).length, 1);
});

test('G, fixo no controle: cor e corLateral iguais às da avenida antiga, de 0 a 270 s', () => {
  const S = AV.PADRAO.semaforo;
  const def = CO.defasagens({ tipo: 'ondaVerde', sinais: AV.PADRAO.centros.map((x) => ({ x: x, ciclo: S.ciclo })) });
  const ctrl = AV.criarControle({ modo: 'fixo', cruzamentos: 3, tempos: S, defasagens: def, dt: DT });
  const antiga = AV.criarAvenida(CURTO);
  const nova = AV.criarAvenida(Object.assign({ controle: 'fixoNoControle' }, CURTO));
  for (let k = 0; tDoPasso(k) <= 270 + 1e-9; k++) {
    const t = tDoPasso(k);
    ctrl.passo(t, { avenida: [false, false, false], transversal: [false, false, false] });
    for (let c = 0; c < 3; c++) {
      assert.equal(ctrl.cor(c, t), antiga.cor(c, t), 'cor, cruzamento ' + c + ', t = ' + t);
      assert.equal(ctrl.corLateral(c, t), antiga.corLateral(c, t), 'corLateral, cruzamento ' + c + ', t = ' + t);
      assert.equal(nova.cor(c, t), antiga.cor(c, t));
      assert.equal(nova.corLateral(c, t), antiga.corLateral(c, t));
    }
  }
});

test('medidas: ciclo médio e fração de verde da avenida', () => {
  const at = rodarControle('atuado', () => ({ avenida: true, transversal: true }), 1010).medidas();
  assert.ok(Math.abs(at.cicloMedio - 101) < 1e-6, 'ciclo ' + at.cicloMedio);
  assert.ok(Math.abs(at.fracaoVerdeAvenida - 600.1 / 1010.1) < 1e-6, 'fração ' + at.fracaoVerdeAvenida);
  assert.equal(at.porCruzamento.length, 1);
  const fx = rodarControle('fixo', () => ({ avenida: false, transversal: false }), 269.9).medidas();
  assert.ok(Math.abs(fx.cicloMedio - 90) < 1e-6, 'ciclo ' + fx.cicloMedio);
  assert.ok(Math.abs(fx.fracaoVerdeAvenida - 0.5) < 1e-6, 'fração ' + fx.fracaoVerdeAvenida);
});

// --- Na avenida ---

test("controle: 'fixo' explícito dá a mesma rodada da base, bit a bit", () => {
  const r = AV.simularAvenida(Object.assign({ semente: 1, travessia: true, controle: 'fixo' }, CURTO));
  assert.equal('controle' in r, false);
  assert.equal(h(r), BASE_H);
});

test("controle: 'fixoNoControle' passa o plano por criarControle e dá os mesmos números", () => {
  const r = AV.simularAvenida(Object.assign({ semente: 1, travessia: true, controle: 'fixoNoControle' }, CURTO));
  assert.ok(r.controle, 'com o controle novo, o resultado traz a chave controle');
  assert.equal(r.controle.modo, 'fixoNoControle');
  assert.equal(r.viagem, 137.353);
  assert.equal(r.passaramPorHora, 2328);
  assert.equal(h(semControle(r)), BASE_H);
  assert.ok(Math.abs(r.controle.cicloMedio - 90) < 1e-6);
  assert.equal(r.controle.porCruzamento.length, 3);
});

// porVerde (carros por verde e por faixa no 1º sinal) não pode supor o ciclo fixo de 90 s: com o controle novo, o
// número de verdes vem do histórico do controle. Conta os verdes da avenida que tocam a janela medida.
function verdesNaJanela(hist, ini, fim) {
  let n = 0;
  for (let i = 0; i < hist.length; i++) {
    if (hist[i].avenida !== 'verde') continue;
    const ate = i + 1 < hist.length ? hist[i + 1].t : Infinity;
    if (hist[i].t < fim && ate > ini) n++;
  }
  return n;
}
for (const modo of ['atuado', 'coordenado']) {
  test(modo + ': porVerde conta os verdes do controle na janela medida, não o ciclo de 90 s', () => {
    const sim = AV.criarAvenida(Object.assign({ semente: 1, travessia: true, controle: modo }, CURTO));
    while (!sim.terminou()) sim.passo();
    const r = sim.resultado(), ini = CURTO.aquecimento, fim = CURTO.aquecimento + CURTO.medido;
    const esperado = sim.sentidos.map((s) => {
      const verdes = verdesNaJanela(sim.controle.historico(s.sinais[0].cruzamento), ini, fim);
      assert.ok(verdes > 0, modo + ': algum verde na janela');
      return s.medidas.primeiroSinal / verdes / 2;
    });
    if (modo === 'atuado') {
      // o ciclo médio do atuado fica bem abaixo de 90 s: a conta antiga daria outro número
      const antigo = sim.sentidos[0].medidas.primeiroSinal / (CURTO.medido / 90) / 2;
      assert.ok(Math.abs(antigo - esperado[0]) > 1, 'a conta antiga daria ' + antigo + ', a nova ' + esperado[0]);
    }
    r.porSentido.forEach((p, i) => assert.ok(Math.abs(p.porVerde - esperado[i]) < 1e-9, 'sentido ' + i + ': ' + p.porVerde + ' e ' + esperado[i]));
    assert.ok(Math.abs(r.porVerde - (esperado[0] + esperado[1]) / 2) < 1e-9);
  });
}

test('controle desconhecido e atuado sem a rua que cruza dão erro', () => {
  assert.throws(() => AV.criarAvenida(Object.assign({ travessia: true, controle: 'inteligente' }, CURTO)), /controle/);
  assert.throws(() => AV.criarAvenida(Object.assign({ controle: 'atuado' }, CURTO)),
    { message: 'o semáforo que se ajusta precisa da rua que cruza (travessia: true)' });
});

// Roda a avenida inteira com o controle novo, anotando as chamadas de cada passo, e confere as regras de segurança.
function rodarComInvariantes(modo, semente) {
  const sim = AV.criarAvenida(Object.assign({ semente: semente, travessia: true, controle: modo }, CURTO));
  const ctrl = sim.controle, n = sim.sinais.length, chamadas = new Map();
  const passoOriginal = ctrl.passo;
  let tFim = null; // último passo do controle (o histórico pode trazer a troca já marcada depois dele)
  ctrl.passo = function (t, ch) {
    tFim = t;
    chamadas.set(Math.round(t * 10), { avenida: ch.avenida.slice(), transversal: ch.transversal.slice() });
    return passoOriginal.call(ctrl, t, ch);
  };
  while (!sim.terminou()) {
    sim.passo();
    for (let c = 0; c < n; c++) {
      const a = sim.cor(c), b = sim.corLateral(c);
      assert.ok(a === 'vermelho' || b === 'vermelho', modo + ', semente ' + semente + ', cruzamento ' + c + ', t = ' + sim.t + ': ' + a + ' e ' + b);
    }
  }
  const K = AV.CONTROLE, S = AV.PADRAO.semaforo;
  const chamou = (t, rua, c) => { const x = chamadas.get(Math.round(t * 10)); return !!(x && x[rua][c]); };
  let abriuTransversal = 0;
  for (let c = 0; c < n; c++) {
    const l = ctrl.historico(c).filter((x) => x.t <= tFim + 1e-9), onde = modo + ', semente ' + semente + ', cruzamento ' + c;
    for (let i = 0; i < l.length; i++) {
      const x = l[i], prox = l[i + 1];
      const verdeAv = x.avenida === 'verde', verdeTr = x.transversal === 'verde';
      if (!verdeAv && !verdeTr) continue;
      // toda troca: verde, amarelo de 4 s, vermelho geral de 1,5 s, verde da outra rua
      if (prox) {
        assert.equal(verdeAv ? prox.avenida : prox.transversal, 'amarelo', onde + ', t = ' + prox.t);
        const vg = l[i + 2], outro = l[i + 3];
        if (vg) {
          assert.ok(Math.abs(vg.t - prox.t - S.amarelo) < 1e-6, onde + ': amarelo de ' + (vg.t - prox.t));
          assert.ok(vg.avenida === 'vermelho' && vg.transversal === 'vermelho', onde + ': sem vermelho geral em ' + vg.t);
        }
        if (outro) {
          assert.ok(Math.abs(outro.t - vg.t - S.vermelhoGeral) < 1e-6, onde + ': vermelho geral de ' + (outro.t - vg.t));
          assert.equal(verdeAv ? outro.transversal : outro.avenida, 'verde', onde + ', t = ' + outro.t);
        }
      }
      const fim = prox ? prox.t : tFim, dura = fim - x.t;
      const L = verdeAv ? K.avenida : K.transversal;
      if (prox) assert.ok(dura >= L.minimo - 1e-6, onde + ': verde de ' + dura + ' s em ' + x.t);
      if (verdeTr) {
        abriuTransversal++;
        // a transversal nunca abre sem chamada: chamava quando a avenida encerrou e quando abriu
        assert.ok(chamou(x.t - S.amarelo - S.vermelhoGeral, 'transversal', c), onde + ': decidiu abrir sem chamada, ' + x.t);
        assert.ok(chamou(x.t, 'transversal', c), onde + ': abriu sem chamada em ' + x.t);
        if (modo === 'atuado') assert.ok(dura <= K.transversal.maximo + 1e-6, onde + ': verde da transversal de ' + dura);
      }
      if (verdeAv && modo === 'atuado') {
        // verde da avenida não passa do máximo contado da 1ª chamada da transversal
        let primeira = null;
        for (let k = Math.round(x.t * 10); k < Math.round(fim * 10); k++) if (chamou(k / 10, 'transversal', c)) { primeira = k / 10; break; }
        if (primeira !== null) assert.ok(fim - primeira <= K.avenida.maximo + 1e-6, onde + ': verde da avenida de ' + (fim - primeira) + ' s com chamada');
      }
    }
  }
  assert.ok(abriuTransversal > 0, 'a transversal precisa abrir alguma vez');
  const r = sim.resultado();
  assert.equal(r.controle.modo, modo);
  assert.equal(r.controle.porCruzamento.length, n);
  assert.ok(r.controle.fracaoVerdeAvenida > 0 && r.controle.fracaoVerdeAvenida < 1);
  assert.ok(r.controle.cicloMedio > 0);
}

for (const modo of ['coordenado', 'atuado']) {
  test(modo + ': regras de segurança a cada passo, sementes 1 a 3', () => {
    for (const semente of [1, 2, 3]) rodarComInvariantes(modo, semente);
  });
}
