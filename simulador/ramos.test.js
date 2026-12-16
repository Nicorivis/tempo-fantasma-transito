// Testes do modelo de cruzamento com muitos ramos (4 ou 6), com PARE ou semáforo.
// Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R = require('./ramos.js');
const N = require('./nucleo.js');

const MARCACOES = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];

// Roda o motor por `segundos` com o passo padrão. `aCada` (opcional) recebe o estado depois de cada passo.
function rodar(motor, segundos, aCada) {
  const dt = R.PADRAO.dt;
  const passos = Math.round(segundos / dt);
  for (let k = 0; k < passos; k++) {
    motor.passo(dt);
    if (aCada) aCada(motor.estado());
  }
  return motor.medir();
}

function media(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// Duração curta para o teste rodar em tempo razoável: aquece o padrão e mede 10 min.
const MEDE = 600;
const SORTEIOS = Array.from({ length: 20 }, (_, i) => 101 + i);

// ------------------------------------------------------------ aviso, parâmetros e origem
test('ramos: o AVISO é o de nucleo.js e vem no estado e na medida', () => {
  assert.strictEqual(R.AVISO, N.AVISO);
  const m = R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: 1 });
  m.passo(R.PADRAO.dt);
  assert.strictEqual(m.estado().aviso, N.AVISO);
  assert.strictEqual(m.medir().aviso, N.AVISO);
});

test('ramos: os valores do estudo estão no PADRAO', () => {
  const P = R.PADRAO;
  assert.deepStrictEqual(P.pare.brecha, { frente: 6.5, esquerda: 7.1, direita: 6.2 });
  assert.deepStrictEqual(P.pare.seguimento, { frente: 4.0, esquerda: 3.5, direita: 3.3 });
  // esquerda que sai da via principal (HCM, fora do estudo; fonte em ORIGEM)
  assert.deepStrictEqual(P.pare.esquerdaPrincipal, { brecha: 4.1, seguimento: 2.2 });
  assert.strictEqual(P.semaforo.perdidoPorEstagio, 5.55);
  assert.strictEqual(P.semaforo.amarelo, 3);
  assert.strictEqual(P.semaforo.vermelhoGeral, 1.5);
  assert.strictEqual(P.semaforo.ciclo4, 90);
  assert.strictEqual(P.semaforo.ciclo6, 120);
  assert.strictEqual(P.semaforo.estagios4.length, 2);
  assert.strictEqual(P.semaforo.estagios6.length, 4);
  assert.deepStrictEqual(P.fluxos, { principal: 600, secundaria: 250 });
  assert.deepStrictEqual(P.movimentos, { frente: 0.7, direita: 0.15, esquerda: 0.15 });
});

test('ramos: reação e motorista vêm de nucleo.js (importados, não copiados)', () => {
  const H = N.PARAMETROS_PADRAO;
  assert.strictEqual(R.PADRAO.motorista, H.humano);
  assert.strictEqual(R.PADRAO.reacao, H.reacao);
  assert.strictEqual(R.PADRAO.comprimento, H.geometria.comprimento);
  // a origem desses vem da tabela de parâmetros do núcleo
  assert.match(R.ORIGEM['motorista.T'], /nucleo\.js/);
  assert.match(R.ORIGEM['motorista.T'], /headway de saturação/);
  assert.match(R.ORIGEM['reacao.mediana'], /nucleo\.js/);
});

test('ramos: todo parâmetro do PADRAO tem ORIGEM com marcação', () => {
  const folhas = [];
  (function andar(o, pre) {
    Object.keys(o).forEach((k) => {
      const v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) andar(v, pre + k + '.');
      else folhas.push(pre + k);
    });
  })(R.PADRAO, '');
  assert.ok(folhas.length > 20);
  for (const f of folhas) {
    assert.strictEqual(typeof R.ORIGEM[f], 'string', 'sem origem: ' + f);
    assert.ok(MARCACOES.some((m) => R.ORIGEM[f].startsWith(m)), f + ': ' + R.ORIGEM[f]);
  }
  // as regras do modelo que não são número também ficam registradas
  for (const k of Object.keys(R.ORIGEM)) {
    assert.ok(MARCACOES.some((m) => R.ORIGEM[k].startsWith(m)), k + ': ' + R.ORIGEM[k]);
  }
  for (const m of ['frente', 'esquerda', 'direita']) {
    assert.match(R.ORIGEM['pare.brecha.' + m], /^SÓ TRECHO.*HCM/);
    assert.match(R.ORIGEM['pare.seguimento.' + m], /^SÓ TRECHO.*HCM/);
  }
  assert.match(R.ORIGEM['pare.esquerdaPrincipal.brecha'], /^SÓ TRECHO.*HCM.*docs\.bentley\.com/);
  assert.match(R.ORIGEM['semaforo.perdidoPorEstagio'], /^CONFIRMADO \(texto\).*MBST/);
  assert.match(R.ORIGEM['semaforo.ciclo4'], /^ESCOLHA DO PROJETO/);
  assert.match(R.ORIGEM['fluxos.principal'], /^ESCOLHA DO PROJETO/);
});

// ------------------------------------------------------------ pontos de conflito
test('ramos: pontos de conflito pela fórmula (32 com 4 ramos, 168 com 6)', () => {
  assert.deepStrictEqual(R.conflitos(4), { cruzamento: 16, convergencia: 8, divergencia: 8, total: 32 });
  assert.strictEqual(R.conflitos(6).total, 168);
  assert.deepStrictEqual(R.conflitos(6), { cruzamento: 120, convergencia: 24, divergencia: 24, total: 168 });
  // os outros valores da tabela B7 do estudo
  assert.strictEqual(R.conflitos(3).total, 9);
  assert.strictEqual(R.conflitos(5).total, 80);
});

// ------------------------------------------------------------ semáforo: verde útil
test('ramos: verde útil por ciclo bate com (ciclo − estágios × 5,55)/ciclo', () => {
  // Confere a montagem do plano do semáforo: medir() soma o verde útil do próprio plano (é a conta, registrada em
  // ORIGEM, não uma medida dos carros). A validação física de quem passa fica com o teste do headway de saturação.
  const S = R.PADRAO.semaforo;
  for (const [ramos, ciclo, estagios] of [[4, S.ciclo4, 2], [6, S.ciclo6, 4]]) {
    const m = R.criar({ ramos, controle: 'semaforo', fechado: null, semente: 3 });
    const r = rodar(m, 2 * ciclo);
    assert.strictEqual(r.estagios, estagios, ramos + ' ramos');
    assert.strictEqual(r.ciclo, ciclo, ramos + ' ramos');
    const conta = (ciclo - estagios * 5.55) / ciclo;
    assert.ok(Math.abs(r.verdeUtilPorCiclo - conta) / conta < 0.005, ramos + ' ramos: ' + r.verdeUtilPorCiclo + ' contra ' + conta);
  }
  // no PARE não há verde
  const p = R.criar({ ramos: 4, controle: 'pare', fechado: null, semente: 3 });
  assert.strictEqual(rodar(p, 10).verdeUtilPorCiclo, null);
});

test('ramos: o sinal de cada ramo segue os estágios (só os ramos do estágio ficam verdes)', () => {
  const m = R.criar({ ramos: 6, controle: 'semaforo', fechado: null, semente: 4 });
  const vistos = new Set();
  rodar(m, R.PADRAO.semaforo.ciclo6, (e) => {
    assert.strictEqual(e.sinais.length, 6);
    const verdes = e.sinais.map((s, i) => (s === 'verde' ? i : -1)).filter((i) => i >= 0);
    if (verdes.length) vistos.add(verdes.join(','));
  });
  assert.deepStrictEqual([...vistos].sort(), R.PADRAO.semaforo.estagios6.map((g) => g.join(',')).sort());
});

// ------------------------------------------------------------ comparações (20 sorteios, pareados pela semente)
const memoria = new Map();
function atrasos(opcoes, sementes, segundos) {
  const chave = JSON.stringify([opcoes, sementes, segundos]);
  if (!memoria.has(chave)) memoria.set(chave, sementes.map((s) => {
    const m = R.criar(Object.assign({ semente: s }, opcoes));
    return rodar(m, R.PADRAO.aquece + segundos).atrasoMedio;
  }));
  return memoria.get(chave);
}

// A média sozinha pode passar por sorte. Cada par usa a mesma semente nos dois cenários; o pedido é uma maioria
// clara de pares no mesmo sentido, além da média.
function comparar(menor, maior, minimoDePares, rotulo) {
  const a = atrasos(menor, SORTEIOS, MEDE);
  const b = atrasos(maior, SORTEIOS, MEDE);
  const pares = a.filter((x, i) => x < b[i]).length;
  const texto = rotulo + ': ' + media(a).toFixed(1) + ' s contra ' + media(b).toFixed(1) + ' s; menor em ' + pares +
    ' de ' + a.length + ' pares';
  assert.ok(media(a) < media(b), texto);
  assert.ok(pares >= minimoDePares, texto);
}

test('ramos: com semáforo, 6 ramos atrasam mais que 4 na mesma demanda por aproximação', () => {
  comparar({ ramos: 4, controle: 'semaforo', fechado: null }, { ramos: 6, controle: 'semaforo', fechado: null }, 18,
    '4 ramos contra 6');
});

test('ramos: fechar um ramo (6 → 5) reduz o atraso frente aos 6', () => {
  comparar({ ramos: 6, controle: 'semaforo', fechado: 5 }, { ramos: 6, controle: 'semaforo', fechado: null }, 16,
    '6 com o ramo 5 fechado contra 6');
  // o ramo fechado não recebe nem manda carro, e o plano perde o estágio dele
  const m = R.criar({ ramos: 6, controle: 'semaforo', fechado: 5, semente: 1 });
  const r = rodar(m, 300, (e) => {
    assert.strictEqual(e.sinais[5], 'fechado');
    for (const c of e.carros) assert.ok(c.ramo !== 5 && c.destino !== 5, 'carro no ramo fechado');
  });
  assert.strictEqual(r.estagios, 3);
});

test('ramos: com a mesma demanda nos 4 ramos, ramos opostos têm atraso parecido (a ordem do laço não dá vantagem)', () => {
  // Cruzamento simétrico, 450 veíc/h em todos os ramos, 40 sorteios. O ramo 0 e o 2 (e o 1 e o 3) dividem o mesmo
  // estágio: nenhum dos dois pode ganhar na maioria clara dos sorteios nem ter média muito diferente.
  const sementes = Array.from({ length: 40 }, (_, i) => 201 + i);
  const por = sementes.map((s) => rodar(R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: s,
    fluxos: { principal: 450, secundaria: 450 } }), R.PADRAO.aquece + 1200).atrasoPorRamo);
  for (const [a, b] of [[0, 2], [1, 3]]) {
    const piorB = por.filter((x) => x[b] > x[a]).length;
    const ma = media(por.map((x) => x[a]));
    const mb = media(por.map((x) => x[b]));
    const texto = 'ramo ' + a + ': ' + ma.toFixed(1) + ' s; ramo ' + b + ': ' + mb.toFixed(1) + ' s; ramo ' + b +
      ' pior em ' + piorB + ' de 40';
    assert.ok(piorB >= 13 && piorB <= 27, texto);
    assert.ok(Math.abs(ma - mb) / ((ma + mb) / 2) < 0.2, texto);
  }
});

test('ramos: a esquerda que espera brecha parada na linha sai no fim do verde (amarelo)', () => {
  // Fluxos padrão, 4 ramos: a via oposta pode não abrir brecha no verde inteiro. Mesmo assim a esquerda que esperava
  // parada na linha termina a conversão no amarelo, como no real (no HCM, 1 ou 2 por ciclo). Conta os ciclos em que
  // uma aproximação da via principal teve esquerda esperando brecha e não passou carro nenhum: são raros.
  let comEsquerda = 0, semNinguem = 0, noAmarelo = 0;
  for (const s of [1, 2, 3, 4, 5]) {
    const m = R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: s });
    const antes = new Map();
    let passaram = [0, 0, 0, 0], esperou = [false, false, false, false], passos = 0;
    rodar(m, 30 * R.PADRAO.semaforo.ciclo4, (e) => {
      for (const c of e.carros) {
        const s0 = antes.get(c.id);
        if (s0 !== undefined && s0 < 0 && c.s >= 0) {
          passaram[c.ramo]++;
          if (c.movimento === 'esquerda' && e.sinais[c.ramo] === 'amarelo') noAmarelo++;
        }
        if (c.esperandoBrecha) esperou[c.ramo] = true;
        antes.set(c.id, c.s);
      }
      if (++passos % Math.round(R.PADRAO.semaforo.ciclo4 / R.PADRAO.dt) === 0) {
        for (const r of [0, 2]) if (esperou[r]) { comEsquerda++; if (!passaram[r]) semNinguem++; }
        passaram = [0, 0, 0, 0];
        esperou = [false, false, false, false];
      }
    });
  }
  const texto = semNinguem + ' de ' + comEsquerda + ' ciclos sem ninguém; ' + noAmarelo + ' esquerdas no amarelo';
  assert.ok(comEsquerda > 50, texto);
  assert.ok(semNinguem / comEsquerda < 0.1, texto);
  assert.ok(noAmarelo > 30, texto);
});

test('ramos: no PARE, o atraso da secundária cresce quando a principal sobe de 300 para 900 veíc/h', () => {
  const sementes = SORTEIOS.slice(0, 10);
  function secundaria(principal) {
    return media(sementes.map((s) => {
      const m = R.criar({ ramos: 4, controle: 'pare', fechado: null, semente: s, fluxos: { principal, secundaria: 250 } });
      const r = rodar(m, R.PADRAO.aquece + MEDE);
      // ramos 1 e 3 são a secundária no cruzamento de 4 ramos (0 e 2 são a principal)
      return (r.atrasoPorRamo[1] + r.atrasoPorRamo[3]) / 2;
    }));
  }
  const baixa = secundaria(300);
  const alta = secundaria(900);
  assert.ok(alta > baixa, 'principal 900: ' + alta.toFixed(1) + ' s; principal 300: ' + baixa.toFixed(1) + ' s');
});

test('ramos: o headway de saturação na linha fica perto dos 2 s calibrados em nucleo.js (aceita de 1,8 a 2,3 s)', () => {
  // fila sempre cheia na principal, só carros em frente; mede a partir do 5º carro de cada verde
  const m = R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: 5, fluxos: { principal: 1500, secundaria: 100 },
    parametros: { movimentos: { frente: 1, direita: 0, esquerda: 0 } } });
  const antes = new Map();
  const intervalos = [];
  let ultimo = null, posicao = 0, sinalAntes = null;
  rodar(m, 900, (e) => {
    if (e.sinais[0] === 'verde' && sinalAntes !== 'verde') { ultimo = null; posicao = 0; }
    sinalAntes = e.sinais[0];
    for (const c of e.carros) {
      if (c.ramo !== 0) continue;
      const s0 = antes.get(c.id);
      if (s0 !== undefined && s0 < 0 && c.s >= 0) {
        posicao++;
        if (ultimo !== null && posicao >= 5) intervalos.push(e.t - ultimo);
        ultimo = e.t;
      }
      antes.set(c.id, c.s);
    }
  });
  intervalos.sort((a, b) => a - b);
  const mediana = intervalos[intervalos.length >> 1];
  assert.ok(intervalos.length > 100);
  assert.ok(mediana >= 1.8 && mediana <= 2.3, 'headway de saturação: ' + mediana.toFixed(2) + ' s');
});

// ------------------------------------------------------------ segurança do modelo
// Confere de fora, a cada passo: ninguém passa a linha de retenção com o sinal do seu ramo vermelho e duas
// correntes nunca ocupam a mesma área de conflito ao mesmo tempo.
function conferirSeguranca(opcoes, sementes, segundos) {
  let travessias = 0;
  for (const s of sementes) {
    const m = R.criar(Object.assign({ semente: s }, opcoes));
    const antes = new Map();
    const r = rodar(m, segundos, (e) => {
      for (const c of e.carros) {
        const sAntes = antes.get(c.id);
        if (sAntes !== undefined && sAntes < 0 && c.s >= 0) {
          travessias++;
          if (opcoes.controle === 'semaforo') {
            assert.notStrictEqual(e.sinais[c.ramo], 'vermelho', 'carro ' + c.id + ' passou no vermelho em t = ' + e.t.toFixed(1));
          }
        }
        antes.set(c.id, c.s);
      }
      for (const a of e.areas) {
        assert.ok(!(a.ocupantes[0].length && a.ocupantes[1].length),
          'colisão na área ' + a.id + ' em t = ' + e.t.toFixed(1) + ': ' + a.ocupantes[0] + ' e ' + a.ocupantes[1]);
      }
    });
    assert.strictEqual(r.colisoes, 0);
    assert.strictEqual(r.atravessouNoVermelho, 0);
    assert.strictEqual(r.freadasForcadas, 0, 'carro sem permissão chegou à linha');
  }
  assert.ok(travessias > 100, 'poucas travessias: ' + travessias);
}

test('ramos: ninguém atravessa no vermelho e não há colisão (semáforo, 4 e 6 ramos)', () => {
  conferirSeguranca({ ramos: 4, controle: 'semaforo', fechado: null }, [1, 2], 900);
  conferirSeguranca({ ramos: 6, controle: 'semaforo', fechado: null }, [1, 2], 900);
  conferirSeguranca({ ramos: 6, controle: 'semaforo', fechado: 5 }, [1], 600);
});

test('ramos: não há colisão no PARE, com a principal leve e cheia', () => {
  conferirSeguranca({ ramos: 4, controle: 'pare', fechado: null }, [1, 2], 900);
  conferirSeguranca({ ramos: 4, controle: 'pare', fechado: null, fluxos: { principal: 900, secundaria: 250 } }, [3], 900);
  conferirSeguranca({ ramos: 6, controle: 'pare', fechado: null }, [1], 900);
});

// ------------------------------------------------------------ medidas e estado
test('ramos: a mesma semente dá o mesmo resultado; outra semente, outro', () => {
  const opcoes = { ramos: 6, controle: 'semaforo', fechado: null };
  const a = rodar(R.criar(Object.assign({ semente: 7 }, opcoes)), 400);
  const b = rodar(R.criar(Object.assign({ semente: 7 }, opcoes)), 400);
  const c = rodar(R.criar(Object.assign({ semente: 8 }, opcoes)), 400);
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
});

test('ramos: estado e medida trazem o que a tela precisa', () => {
  const m = R.criar({ ramos: 4, controle: 'pare', fechado: null, semente: 9 });
  const r = rodar(m, R.PADRAO.aquece + 300);
  const e = m.estado();
  assert.strictEqual(e.sinais.length, 4);
  assert.deepStrictEqual(e.sinais, ['livre', 'pare', 'livre', 'pare']);
  assert.strictEqual(e.filas.length, 4);
  assert.ok(e.carros.length > 0);
  for (const c of e.carros) {
    for (const k of ['id', 'ramo', 'destino', 'movimento', 'x', 'y', 'angulo', 'v', 's']) assert.ok(k in c, k);
    assert.ok(['frente', 'direita', 'esquerda'].includes(c.movimento));
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y));
  }
  for (const k of ['atrasoMedio', 'atrasoPorRamo', 'filaMaxima', 'filaMaximaPorRamo', 'verdeUtilPorCiclo',
    'tempoEsperandoBrecha', 'veiculos']) assert.ok(k in r, k);
  assert.ok(r.veiculos > 50);
  assert.ok(r.atrasoMedio > 0);
  assert.ok(r.tempoEsperandoBrecha > 0, 'no PARE, alguém espera brecha');
  assert.strictEqual(r.atrasoPorRamo.length, 4);
});

test('ramos: a espera de brecha divide só pelos carros que cedem e já passaram da linha; medir traz a fração de concluídos', () => {
  // Quem ainda está preso na fila não chegou à linha e não espera brecha: dividir por todos os carros (como antes)
  // dava ao PARE saturado menos espera que ao semáforo. Agora o número é por carro que cede e passou da linha.
  const m = R.criar({ ramos: 4, controle: 'pare', fechado: null, semente: 7000 });
  const r = rodar(m, R.PADRAO.aquece + 600);
  for (const k of ['cedemQuePassaram', 'fracaoConcluidos', 'tempoEsperandoBrechaTotal']) assert.ok(k in r, k);
  assert.ok(r.cedemQuePassaram > 0 && r.cedemQuePassaram < r.veiculos, 'cedem e passaram: ' + r.cedemQuePassaram);
  assert.ok(Math.abs(r.tempoEsperandoBrecha * r.cedemQuePassaram - r.tempoEsperandoBrechaTotal) < 1e-6, 'média = soma / quem cede e passou');
  assert.ok(r.fracaoConcluidos > 0 && r.fracaoConcluidos < 1, 'com este fluxo, parte dos carros medidos ainda não saiu: ' + r.fracaoConcluidos);
  assert.strictEqual(r.fracaoConcluidos, r.concluidos / r.veiculos);
  assert.ok(r.tempoEsperandoBrecha > 2, 'quem cede e chega à linha do PARE espera brecha de verdade: ' + r.tempoEsperandoBrecha);
});

test('ramos: carro sozinho quase não tem atraso; a movimentação divide 70/15/15', () => {
  // principal e secundária quase vazias: o atraso vem só da curva e da espera do vermelho (cerca de 19 s neste sorteio)
  const m = R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: 11, fluxos: { principal: 30, secundaria: 30 } });
  const r = rodar(m, R.PADRAO.aquece + 1200);
  assert.ok(r.atrasoMedio < 25, 'atraso de quem chega sozinho: ' + r.atrasoMedio);
  const cont = { frente: 0, direita: 0, esquerda: 0 };
  const mm = R.criar({ ramos: 4, controle: 'semaforo', fechado: null, semente: 12 });
  const vistos = new Set();
  rodar(mm, 900, (e) => {
    for (const c of e.carros) if (!vistos.has(c.id)) { vistos.add(c.id); cont[c.movimento]++; }
  });
  const total = cont.frente + cont.direita + cont.esquerda;
  assert.ok(Math.abs(cont.frente / total - 0.7) < 0.06, JSON.stringify(cont));
  assert.ok(Math.abs(cont.esquerda / total - 0.15) < 0.05, JSON.stringify(cont));
});
