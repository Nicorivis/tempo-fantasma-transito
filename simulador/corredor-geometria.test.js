// Corredor com transversais (item 15), Tarefa 3: a avenida com a geometria e os tempos de um corredor real, as
// entradas pela direita por cruzamento e a medida "parou de novo" na régua do NGSIM (docs/dados/ngsim-corredor.md).
// A opção `corredor` fica desligada por padrão e, desligada, não muda nenhum número antigo (as impressões digitais
// são as de corredor-intocado.test.js). Simulação: carros desenhados por computador; mostra o efeito do modelo, não
// mede o trânsito real.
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
const rodar = (opcoes) => AV.simularAvenida(Object.assign({}, CURTO, opcoes));
const semCorredor = (r) => { const c = Object.assign({}, r); delete c.corredor; return c; };

// A mesma geometria da avenida padrão escrita no formato do corredor.
const meia = AV.PADRAO.larguraCruzamento / 2;
function temposDoPadrao(tipo) {
  const S = AV.PADRAO.semaforo;
  const def = CO.defasagens({ tipo: tipo, sinais: AV.PADRAO.centros.map((x) => ({ x: x, ciclo: S.ciclo })) });
  return def.map((d) => ({ verde: S.verde, amarelo: S.amarelo, vermelhoGeral: S.vermelhoGeral, ciclo: S.ciclo, defasagem: d }));
}
function corredorDoPadrao(mudar) {
  const taxa = 2 * 600 * AV.PADRAO.saida.fracao; // a mesma conta de gerarDemanda, para dar o mesmo número
  return Object.assign({
    linhas: AV.PADRAO.centros.map((c) => c - meia), // [193, 393, 593]
    comprimentoVia: 800,
    tempos: temposDoPadrao('ondaVerde'),
    porFaixa: 600,
    entradaPorHora: [taxa, taxa, taxa],
    fracaoSaida: [AV.PADRAO.saida.fracao, AV.PADRAO.saida.fracao, AV.PADRAO.saida.fracao]
  }, mudar || {});
}

// Peachtree no norte (desenho, decisão 9): linhas de 10th, 11th e 12th, 155 m e 163 m entre elas.
const PEACHTREE_NORTE = {
  linhas: [200, 354.6, 518],
  comprimentoVia: 718,
  tempos: [36.4, 36.4, 56.8].map((verde) => ({ verde: verde, amarelo: 3.2, vermelhoGeral: 1.5, ciclo: 95, defasagem: 0 })),
  porFaixa: 520,
  entradaPorHora: [0, 60, 40],
  fracaoSaida: [0.05, 0.05, 0]
};

// --- Constantes e origem ---

test('AV.CORREDOR traz as constantes do corredor, fora de PADRAO', () => {
  assert.deepEqual(AV.CORREDOR, { paradaAntes: 150, faixaMinima: 100 });
  assert.equal(AV.PADRAO.corredor, undefined);
});

test('cada constante do corredor tem origem com marcação de evidência', () => {
  for (const chave of Object.keys(AV.CORREDOR)) {
    const origem = AV.ORIGEM_CORREDOR[chave];
    assert.equal(typeof origem, 'string', 'sem origem: ' + chave);
    assert.ok(MARCACOES.some((m) => origem.includes(m)), 'sem marcação: ' + chave);
  }
});

// --- Mesma geometria do padrão, bit a bit ---

test('corredor com a geometria, os tempos e a demanda do padrão dá a mesma rodada, bit a bit', () => {
  const r = rodar({ semente: 1, travessia: true, corredor: corredorDoPadrao() });
  assert.ok(r.corredor, 'com corredor, o resultado traz a medida');
  const base = semCorredor(r);
  assert.equal(base.viagem, 137.353);
  assert.equal(base.passaramPorHora, 2328);
  assert.equal(h(base), 'f487ece4294b454b');
});

test('sem a opção, o resultado não tem a chave corredor e é igual à base', () => {
  const r = rodar({ semente: 1, travessia: true });
  assert.equal('corredor' in r, false);
  assert.equal(h(r), 'f487ece4294b454b');
});

test('medirCorredor sem corredor só acrescenta a chave corredor', () => {
  const r = rodar({ semente: 1, travessia: true, medirCorredor: true });
  assert.ok(r.corredor);
  assert.equal(h(semCorredor(r)), 'f487ece4294b454b');
});

// --- Geometria de Peachtree no norte ---

test('Peachtree no norte: linhas do sentido 0 como vieram e do sentido 1 espelhadas', () => {
  const sim = AV.criarAvenida(Object.assign({}, CURTO, { corredor: PEACHTREE_NORTE }));
  const x0 = sim.sentidos[0].sinais.map((s) => s.x);
  const x1 = sim.sentidos[1].sinais.map((s) => s.x);
  [200, 354.6, 518].forEach((x, k) => assert.ok(Math.abs(x0[k] - x) < 1e-9, `sentido 0, linha ${k}: ${x0[k]}`));
  [186, 349.4, 504].forEach((x, k) => assert.ok(Math.abs(x1[k] - x) < 1e-9, `sentido 1, linha ${k}: ${x1[k]}`));
  // cada sinal leva os tempos do seu cruzamento
  assert.equal(sim.sentidos[0].sinais[2].tempos.verde, 56.8);
  assert.equal(sim.sentidos[1].sinais[0].tempos.verde, 56.8);
  assert.equal(sim.sentidos[1].sinais[0].cruzamento, 2);
});

test('Peachtree no norte: o verde de cada semáforo segue o seu tempo', () => {
  const sim = AV.criarAvenida(Object.assign({}, CURTO, { corredor: PEACHTREE_NORTE }));
  assert.equal(sim.cor(0, 36.3), 'verde');
  assert.equal(sim.cor(0, 36.5), 'amarelo');
  assert.equal(sim.cor(0, 39.7), 'vermelho');
  assert.equal(sim.cor(2, 56.7), 'verde');
  assert.equal(sim.cor(2, 57), 'amarelo');
  assert.equal(sim.cor(2, 95.1), 'verde'); // ciclo de 95 s
});

test('Peachtree no norte: a rodada curta anda até o fim e mede só os pares seguidos', () => {
  const r = rodar({ semente: 1, problemas: { onibus: false }, corredor: PEACHTREE_NORTE });
  assert.equal(r.corredor.porSentido.length, 2);
  for (const s of r.corredor.porSentido) {
    assert.equal(s.porPar.length, 2);
    assert.equal(s.entraramPorCruzamento.length, 3);
  }
  assert.ok(r.corredor.porSentido[0].porPar[0].carros > 50);
});

// --- Medida "parou de novo" ---

test('com tudo verde e pouco carro ninguém para no 1º nem de novo', () => {
  const r = rodar({ semente: 1, sempreVerde: true, corredor: corredorDoPadrao({ porFaixa: 200 }) });
  assert.equal(r.corredor.paramDeNovo, 0);
  for (const s of r.corredor.porSentido) {
    for (const p of s.porPar) {
      assert.equal(p.pararamNo1, 0);
      assert.equal(p.paramDeNovo, 0);
      assert.ok(p.carros > 0);
    }
  }
});

test('com a defasagem contra a onda, mais da metade de quem parou no 1º para de novo', () => {
  const r = rodar({ semente: 1, corredor: corredorDoPadrao({ tempos: temposDoPadrao('contraOnda') }) });
  assert.ok(r.corredor.paramDeNovo > 0.5, 'paramDeNovo = ' + r.corredor.paramDeNovo);
});

test('em todos os pares, as contas fecham: paramDeNovo <= pararamNo1 e os grupos somam os carros', () => {
  for (const corredor of [corredorDoPadrao(), corredorDoPadrao({ tempos: temposDoPadrao('contraOnda') }), PEACHTREE_NORTE]) {
    const r = rodar({ semente: 1, corredor: corredor });
    for (const s of r.corredor.porSentido) {
      for (const p of s.porPar) {
        assert.ok(p.paramDeNovo <= p.pararamNo1, JSON.stringify(p));
        assert.equal(p.pararamNo1 + p.semPararNo1, p.carros, JSON.stringify(p));
        assert.ok(p.paramNo2SemParar1 <= p.semPararNo1, JSON.stringify(p));
      }
    }
    // a fração de cima é a do sentido 0, como na comparação com a rua
    const s0 = r.corredor.porSentido[0].porPar;
    const pararam = s0.reduce((a, p) => a + p.pararamNo1, 0), deNovo = s0.reduce((a, p) => a + p.paramDeNovo, 0);
    assert.equal(r.corredor.paramDeNovo, pararam ? deNovo / pararam : 0);
  }
});

// --- Entradas pela direita ---

test('sem entrada pela direita, ninguém entra pela lateral', () => {
  const r = rodar({ semente: 1, corredor: corredorDoPadrao({ entradaPorHora: [0, 0, 0] }) });
  for (const s of r.corredor.porSentido) assert.deepEqual(s.entraramPorCruzamento, [0, 0, 0]);
});

test('300 veíc/h só depois do 2º cruzamento: só ele recebe carros, perto da média de Poisson', () => {
  const r = rodar({ semente: 1, corredor: corredorDoPadrao({ entradaPorHora: [0, 300, 0] }) });
  const e = r.corredor.porSentido[0].entraramPorCruzamento;
  assert.equal(e[0], 0);
  assert.equal(e[2], 0);
  assert.ok(e[1] >= 30 && e[1] <= 70, 'entraram ' + e[1]);
});

// --- Erros ---

test('linhas fora de ordem dão erro em português', () => {
  assert.throws(() => AV.criarAvenida({ corredor: corredorDoPadrao({ linhas: [393, 193, 593] }) }),
    { message: 'linhas do corredor em ordem crescente; veio [393,193,593]' });
});

test('um tempo de semáforo por linha', () => {
  assert.throws(() => AV.criarAvenida({ corredor: corredorDoPadrao({ tempos: temposDoPadrao('ondaVerde').slice(0, 2) }) }),
    { message: 'um tempo de semáforo por linha' });
});

test('verde, amarelo e vermelho geral precisam caber no ciclo', () => {
  const tempos = temposDoPadrao('ondaVerde');
  tempos[1] = Object.assign({}, tempos[1], { verde: 85 });
  assert.throws(() => AV.criarAvenida({ corredor: corredorDoPadrao({ tempos: tempos }) }),
    { message: 'verde, amarelo e vermelho geral não cabem no ciclo do semáforo 1' });
});

test('no sentido 1, espelhado, a 1ª linha também fica a 100 m ou mais do começo da via', () => {
  // linhas [100, 300, 500] e via de 551 m: no sentido 1 elas viram [37, 237, 437], e a fila do 1º semáforo chegava à entrada
  const tempos = [0, 1, 2].map(() => temposDoPadrao('ondaVerde')[0]);
  assert.throws(() => AV.criarAvenida({ corredor: corredorDoPadrao({ linhas: [100, 300, 500], comprimentoVia: 551, tempos: tempos }) }),
    { message: 'no outro sentido, a 1ª linha do corredor fica a 100 m ou mais do começo da via; veio 37' });
  // a via de 614 m deixa exatamente 100 m no sentido 1
  assert.doesNotThrow(() => AV.criarAvenida({ corredor: corredorDoPadrao({ linhas: [100, 300, 500], comprimentoVia: 614, tempos: tempos }) }));
});

test('o corredor aceita até 10 linhas: com 11, os canais de sorteio das entradas pela lateral se cruzariam', () => {
  const linhas = Array.from({ length: 11 }, (_, j) => 100 + 200 * j);
  const tempos = linhas.map(() => temposDoPadrao('ondaVerde')[0]);
  assert.throws(() => AV.criarAvenida({ corredor: corredorDoPadrao({ linhas: linhas, comprimentoVia: 2300, tempos: tempos, entradaPorHora: [], fracaoSaida: [] }) }),
    { message: 'o corredor aceita até 10 linhas; veio 11' });
});
