// Corredor com transversais (item 15), Tarefa 5: o aviso e os carros conectados com o semáforo que se ajusta.
// O 1º da fila reage ao início REAL do verde, lido do histórico do controle: ninguém sai antes do verde abrir, e o
// aviso só conta o que já aconteceu (nada de previsão nem de contagem regressiva). O registro de arranques
// (`registrarArranques: true`) só existe para estes testes e não muda nenhum número.
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const AV = require('./avenida.js');

const h = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 600 };
const BASE_H = 'f487ece4294b454b'; // corredor-intocado.test.js: semente 1, travessia, rodada curta
const SEMENTES = [1, 2, 3];

function rodar(opcoes) {
  const sim = AV.criarAvenida(Object.assign({ travessia: true }, CURTO, opcoes));
  while (!sim.terminou()) sim.passo();
  return sim;
}

// Início real do verde da avenida em `t`, tirado do histórico do controle (não do registro): o último item com a
// avenida no verde que já valia em t.
function verdeReal(hist, t) {
  for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= t + 1e-9 && hist[i].avenida === 'verde') return hist[i].t;
  return null;
}
// Cor da avenida em t, também só do histórico (não de `controle.cor`, que é o que se quer conferir).
function corReal(hist, t) {
  for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= t + 1e-9) return hist[i].avenida;
  return null;
}

// Arranques do 1º parado na linha, em várias sementes, cada um com a folga contra o verde real.
function arranques(opcoes) {
  const lista = [];
  for (const semente of SEMENTES) {
    const sim = rodar(Object.assign({ semente: semente, controle: 'atuado', registrarArranques: true }, opcoes));
    sim.sentidos.forEach((s, k) => {
      assert.ok(Array.isArray(s.registroArranques), 'sentido ' + k + ' sem registro');
      for (const r of s.registroArranques) {
        const hist = sim.controle.historico(r.cruzamento), tg = verdeReal(hist, r.saida);
        lista.push(Object.assign({ semente: semente, sentido: k, verdeReal: tg, folga: r.saida - tg,
          corNaSaida: corReal(hist, r.saida) }, r));
      }
    });
  }
  return lista;
}

// Só os carros que já estavam parados na linha quando o verde abriu: quem chega e para no verde (sem espaço do
// outro lado) não reage ao verde. O ônibus fica de fora: no modelo ele é sempre dirigido sem aviso nem conexão.
const paradosNoVerde = (l) => l.filter((r) => !r.onibus && r.parouEm <= r.verdeReal + 1e-9);
function mediana(xs) {
  const o = xs.slice().sort((a, b) => a - b), m = o.length >> 1;
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}
const fmt = (x) => x.toFixed(3);

// Rodadas calculadas uma vez, na primeira vez que um teste pede.
const memo = new Map();
const rodadas = (nome, opcoes) => { if (!memo.has(nome)) memo.set(nome, arranques(opcoes)); return memo.get(nome); };
const SEM_AJUDA = () => rodadas('sem ajuda', {});
const AVISO = () => rodadas('aviso', { fracaoAviso: 1 });

// --- Ninguém sai antes do verde abrir ---

for (const [nome, lista] of [['sem ajuda', SEM_AJUDA], ['aviso', AVISO]]) {
  test('atuado, ' + nome + ': o 1º da fila nunca sai antes do início real do verde', () => {
    const l = lista();
    assert.ok(l.length >= 60, 'arranques a menos: ' + l.length);
    for (const r of l) {
      const onde = 'semente ' + r.semente + ', sentido ' + r.sentido + ', cruzamento ' + r.cruzamento + ', saída em ' + r.saida;
      assert.notEqual(r.verdeReal, null, onde + ': nenhum verde antes da saída');
      assert.ok(r.folga >= 0, onde + ': saiu ' + fmt(-r.folga) + ' s antes do verde');
      assert.equal(r.corNaSaida, 'verde', onde + ': saiu com a avenida no ' + r.corNaSaida);
      // o registro usa a mesma hora do verde que o histórico: nada de previsão do próximo verde
      assert.ok(Math.abs(r.inicioDoVerde - r.verdeReal) < 1e-9, onde + ': registro ' + r.inicioDoVerde + ', histórico ' + r.verdeReal);
    }
  });
}

// --- Quanto o aviso encurta a reação ---

test('atuado, aviso para todos: mediana da folga entre 0,5 e 1,3 s, abaixo da de quem não tem ajuda', () => {
  const av = paradosNoVerde(AVISO()), sa = paradosNoVerde(SEM_AJUDA());
  assert.ok(av.length >= 60 && sa.length >= 60, 'arranques a menos: ' + av.length + ' e ' + sa.length);
  const comAviso = mediana(av.map((r) => r.folga)), semAjuda = mediana(sa.map((r) => r.folga));
  assert.ok(comAviso >= 0.5 && comAviso <= 1.3, 'mediana com aviso: ' + fmt(comAviso));
  assert.ok(semAjuda > comAviso, 'sem ajuda ' + fmt(semAjuda) + ' contra aviso ' + fmt(comAviso));
});

// Aviso que chega tarde: vale o que vier primeiro, ver o verde sozinho ou o aviso (a regra de nucleo.js). Quem está
// atento vê o verde sozinho e quase não muda; quem estaria distraído (17% dos humanos) depende do aviso, e é aí que o
// atraso pesa.
test('atuado, aviso com 2 s de atraso: a folga sobe, e sobe 1 s ou mais em quem estaria distraído', () => {
  const na = paradosNoVerde(arranques({ fracaoAviso: 1, atrasoAviso: 0 }));
  const tarde = paradosNoVerde(arranques({ fracaoAviso: 1, atrasoAviso: 2 }));
  const todos0 = mediana(na.map((r) => r.folga)), todos2 = mediana(tarde.map((r) => r.folga));
  assert.ok(todos2 > todos0, 'todos: atraso 0 dá ' + fmt(todos0) + ', atraso 2 dá ' + fmt(todos2));
  const dist0 = na.filter((r) => r.estariaDistraido), dist2 = tarde.filter((r) => r.estariaDistraido);
  assert.ok(dist0.length >= 10 && dist2.length >= 10, 'distraídos a menos: ' + dist0.length + ' e ' + dist2.length);
  const d0 = mediana(dist0.map((r) => r.folga)), d2 = mediana(dist2.map((r) => r.folga));
  assert.ok(d2 - d0 >= 1, 'distraídos: atraso 0 dá ' + fmt(d0) + ', atraso 2 dá ' + fmt(d2));
  for (const r of tarde) assert.ok(r.folga >= 0 && r.corNaSaida === 'verde', 'atraso 2: saiu antes do verde em ' + r.saida);
});

// --- Conectados ---

test('atuado, todos conectados: a folga fica entre 0 e 0,5 s', () => {
  const l = paradosNoVerde(arranques({ fracaoConectados: 1 }));
  assert.ok(l.length >= 60, 'arranques a menos: ' + l.length);
  for (const r of l) {
    assert.equal(r.tipo, 'conectado');
    assert.ok(r.folga >= 0 && r.folga <= 0.5, 'semente ' + r.semente + ', saída em ' + r.saida + ': folga ' + fmt(r.folga));
    assert.equal(r.corNaSaida, 'verde');
  }
});

// --- Nada muda nos números ---

test('sem registrarArranques não há registro; com ele, o fixo continua com a h da Tarefa 1', () => {
  const sem = rodar({ semente: 1 });
  assert.equal(h(sem.resultado()), BASE_H);
  sem.sentidos.forEach((s) => assert.equal(s.registroArranques, undefined));
  const com = rodar({ semente: 1, registrarArranques: true });
  assert.equal(h(com.resultado()), BASE_H);
  assert.deepEqual(com.opcoes, sem.opcoes); // a opção fica fora de cfg, como a cena E
  assert.ok(com.sentidos.every((s) => Array.isArray(s.registroArranques)));
});

test('no atuado, o registro também não muda o resultado', () => {
  const sem = rodar({ semente: 2, controle: 'atuado' }).resultado();
  const com = rodar({ semente: 2, controle: 'atuado', registrarArranques: true }).resultado();
  assert.equal(h(com), h(sem));
});
