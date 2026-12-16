// Corredor com transversais (item 15), Tarefa 6: por que o modelo exagerava as paradas no norte de Peachtree.
// Testa as montagens de analises/corredor_peachtree.js (uma faixa e avenida de duas faixas) e o arquivo que ele gera,
// docs/dados/corredor-peachtree.md. Comparação, não calibração: nenhum parâmetro de motorista muda aqui.
// Simulação: carros desenhados por computador; mostra o efeito do modelo, não mede o trânsito real.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const AV = require('./avenida.js');
const CO = require('./corredor.js');
const PT = require('../analises/corredor_peachtree.js');
const J = require('../docs/dados/ngsim-corredor.json');
const D = require('../docs/dados/ngsim-corredor-detalhe.json');

const MARCACOES = [
  'CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'
];
const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} longe de ${b} (± ${tol})`);

// --- a avenida de duas faixas no formato de Peachtree ---

test('opcoesCorredor: norte às 12h45 tem as três linhas medidas, 200 m livres antes da 1ª', () => {
  const o = PT.opcoesCorredor(D, 'norte', '1245-0100');
  const L = o.corredor.linhas;
  assert.equal(L.length, 3);
  [200, 354.6, 518].forEach((x, k) => perto(L[k], x, 0.1, `linha ${k}`));
  // as distâncias são as de ngsim-corredor.json
  const pares = J.locais.peachtree.pares.filter((p) => p.sentido === 'norte');
  perto(L[1] - L[0], pares.find((p) => p.de === 1).distancia, 0.1);
  perto(L[2] - L[1], pares.find((p) => p.de === 2).distancia, 0.1);
});

test('opcoesCorredor: ciclo entre 94,9 e 95,5 s nos três sinais; defasagem do 2º igual à de ngsim-corredor.json', () => {
  const o = PT.opcoesCorredor(D, 'norte', '1245-0100');
  const T = o.corredor.tempos;
  assert.equal(T.length, 3);
  T.forEach((t, k) => assert.ok(t.ciclo >= 94.9 && t.ciclo <= 95.5, `ciclo do sinal ${k}: ${t.ciclo}`));
  assert.equal(T[0].defasagem, 0);
  const s = J.peachtreeSinais.find((x) => x.sentido === 'NB' && x.periodo === '1245-0100' && x.de === '10th');
  perto(T[1].defasagem, s.defasagem, 0.01, 'defasagem 10th→11th');
  perto(s.defasagem, 92.75, 0.01);
  // verde e amarelo de cada sinal no sentido medido, do arquivo de sinal do período
  assert.deepEqual(T.map((t) => t.verde), [26, 36.4, 56.8]);
  assert.deepEqual(T.map((t) => t.amarelo), [3.6, 3.2, 3.2]);
});

test('opcoesCorredor: demanda, entradas e saídas medidas; sem ônibus, sem rua que cruza, tempo fixo, medindo o corredor', () => {
  const o = PT.opcoesCorredor(D, 'norte', '1245-0100');
  const p = D.porPeriodo.find((x) => x.sentido === 'norte' && x.periodo === '1245-0100' && x.de === '10th');
  assert.equal(o.medirCorredor, true);
  assert.equal(o.travessia, false);
  assert.equal(o.controle, 'fixo');
  assert.deepEqual(o.problemas, { onibus: false });
  assert.equal(o.corredor.porFaixa, p.fluxoPorFaixa);
  perto(o.corredor.entradaPorHora[0], (p.entraram * 3600) / p.duracao, 1e-9);
  perto(o.corredor.fracaoSaida[0], p.sairam / (p.passaramOsDois + p.sairam), 1e-9);
  // depois da última linha não há par medido: nada entra nem sai ali
  assert.equal(o.corredor.entradaPorHora[2], 0);
  assert.equal(o.corredor.fracaoSaida[2], 0);
});

test('opcoesCorredor: no sul a ordem é 12th, 11th, 10th', () => {
  const o = PT.opcoesCorredor(D, 'sul', '0400-0415');
  const L = o.corredor.linhas;
  perto(L[1] - L[0], 140.8, 0.1);
  perto(L[2] - L[1], 165.8, 0.1);
  assert.deepEqual(o.corredor.tempos.map((t) => t.verde), [61.4, 41.4, 34.7]);
});

test('opcoesCorredor: a avenida roda com elas e mede os dois pares do sentido', () => {
  const o = Object.assign(PT.opcoesCorredor(D, 'norte', '1245-0100'), { semente: 3001, aquecimento: 120, medido: 300, limiteExtra: 0 });
  const r = AV.simularAvenida(o);
  assert.equal(r.corredor.porSentido[0].porPar.length, 2);
  assert.ok(r.corredor.porSentido[0].porPar[0].pararamNo1 > 0);
});

// --- o modelo de uma faixa do gerador antigo ---

// A montagem de analises/corredor.js (linhas 63 a 69), copiada para comparar.
function montagemAntiga(sentido, periodo) {
  const CZ = { '10th': 1, '11th': 2, '12th': 3 };
  const SN = { NB: 'norte', SB: 'sul' };
  const saida = [];
  J.peachtreeSinais.forEach((s) => {
    if (SN[s.sentido] !== sentido || s.periodo !== periodo) return;
    const par = J.locais.peachtree.pares.find((p) => p.sentido === SN[s.sentido] && p.de === CZ[s.de] && p.para === CZ[s.para]);
    if (!par) return;
    const orig = J.peachtreeSinais.find((o) => o.sentido === s.sentido && o.periodo === s.periodo && o.para === s.de);
    const sinais = [
      { x: 0, verde: orig ? orig.verde : s.verde, amarelo: orig ? orig.amarelo : s.amarelo, ciclo: s.ciclo },
      { x: par.distancia, verde: s.verde, amarelo: s.amarelo, ciclo: s.ciclo },
    ];
    saida.push({ de: s.de, para: s.para, sinais, defasagem: [0, s.defasagem] });
  });
  return saida;
}

test('opcoesUmaFaixa: as mesmas sinais e defasagem do gerador antigo, com a fila pedida', () => {
  ['norte', 'sul'].forEach((sentido) => ['0400-0415', '1245-0100'].forEach((periodo) => {
    const novo = PT.opcoesUmaFaixa(J, D, sentido, periodo, 20);
    const antigo = montagemAntiga(sentido, periodo);
    assert.equal(novo.length, 2, `${sentido} ${periodo}`);
    antigo.forEach((a) => {
      const n = novo.find((x) => x.de === a.de && x.para === a.para);
      assert.ok(n, `${sentido} ${periodo} ${a.de}→${a.para}`);
      assert.deepEqual(n.opcoes.sinais, a.sinais);
      assert.deepEqual(n.opcoes.defasagem, a.defasagem);
      assert.equal(n.opcoes.N, 20);
      assert.equal(n.opcoes.duracao, 250);
    });
  }));
  assert.equal(PT.opcoesUmaFaixa(J, D, 'norte', '0400-0415', 4)[0].opcoes.N, 4);
  // em ordem de viagem
  assert.deepEqual(PT.opcoesUmaFaixa(J, D, 'sul', '0400-0415', 20).map((x) => x.de), ['12th', '11th']);
});

test('passo 1 reproduz o número antigo: norte 10th→11th às 12h45, fila de 20, perto de 41%', () => {
  const par = PT.opcoesUmaFaixa(J, D, 'norte', '1245-0100', 20).find((x) => x.de === '10th');
  let soma = 0;
  for (let k = 1; k <= 10; k++) soma += CO.simularCorredor(Object.assign({ semente: 2000 + k }, par.opcoes)).paramDeNovo;
  perto(soma / 10, 0.41, 0.15, 'média de 10 sorteios');
});

// --- os passos e o texto ---

test('passos: as 5 colunas da decisão 12, cada uma com nome e marcação', () => {
  const P = PT.passos();
  assert.equal(P.length, 5);
  P.forEach((p) => {
    assert.equal(typeof p.nome, 'string');
    assert.ok(p.nome.length > 5);
    assert.ok(MARCACOES.includes(p.marcacao), p.marcacao);
  });
  assert.match(P[0].nome, /20/);
});

test('paresLonge: par a mais de 15 pontos no último passo sai com os três suspeitos', () => {
  const linhas = [
    { sentido: 'norte', de: '11th', para: '12th', periodo: '0400-0415', modelo: [0.88, 0.7, 0.7, 0.6, 0.55], real: { pararamNo1: 22, paramDeNovo: 6 } },
    { sentido: 'norte', de: '10th', para: '11th', periodo: '1245-0100', modelo: [0.41, 0.0, 0.0, 0.05, 0.05], real: { pararamNo1: 53, paramDeNovo: 1 } }
  ];
  const longe = PT.paresLonge(linhas, 0.15);
  assert.equal(longe.length, 1);
  assert.equal(longe[0].de, '11th');
  const txt = PT.textoPar(longe[0], D);
  assert.match(txt, /11th para 12th/);
  assert.match(txt, /16h00/);
  assert.match(txt, /alinhamento do sinal da 12th/);
  assert.match(txt, /número por período/);
  assert.match(txt, /transversais/);
  assert.match(txt, /6 de 22/);
});

test('o .md gerado abre com o AVISO e diz "Comparação, não calibração"', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.md'), 'utf8').replace(/\r\n/g, '\n');
  const topo = md.split('\n').slice(0, 6).join('\n');
  assert.ok(topo.includes(AV.AVISO), 'AVISO no topo');
  assert.ok(md.includes('Comparação, não calibração'));
  assert.ok(md.includes('a parte atribuída a cada passo depende da ordem dos passos (INFERÊNCIA)'));
  assert.ok(md.includes('CC BY-SA 3.0'));
});

test('mudancaDoPasso: a diferença com sinal, como na tabela, e o tamanho em módulo; diz quando o modelo passa da rua', () => {
  const T = [{ modelo: 0.6134, real: 0.4 }, { modelo: 0.3634, real: 0.4 }, { modelo: 0.49, real: 0.4 }, { modelo: 0.52, real: 0.4 }];
  assert.equal(PT.mudancaDoPasso(T, 1), 'passo 2, de +21 para −4 pontos (−25 com sinal; o tamanho cai 18; o modelo passa de acima para abaixo da rua)');
  assert.equal(PT.mudancaDoPasso(T, 2), 'passo 3, de −4 para +9 pontos (+13 com sinal; o tamanho sobe 5; o modelo passa de abaixo para acima da rua)');
  assert.equal(PT.mudancaDoPasso(T, 3), 'passo 4, de +9 para +12 pontos (+3 com sinal; o tamanho sobe 3)');
});

test('o .md gerado mostra a mudança de cada passo com sinal, não só o tamanho', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(md, /Mudança a cada passo, com sinal e no tamanho da diferença \(em módulo\): passo 2, de [+−]\d+ para [+−]?\d+ pontos \([+−]?\d+ com sinal; o tamanho/);
  assert.doesNotMatch(md, /Mudança da diferença total a cada passo/);
});

test('o .md gerado tem uma coluna por passo e a linha "Todos os pares" com um valor por coluna', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.md'), 'utf8').replace(/\r\n/g, '\n');
  const linhas = md.split('\n');
  const cab = linhas.find((l) => l.startsWith('| Sentido | Par | Período |'));
  assert.ok(cab, 'cabeçalho da tabela');
  PT.passos().forEach((p, k) => assert.ok(cab.includes(`${k + 1}. ${p.nome}`), `coluna do passo ${k + 1}`));
  const tot = linhas.find((l) => l.startsWith('| **Todos os pares (pesados pelos carros reais)**'));
  assert.ok(tot, 'linha Todos os pares');
  const celulas = tot.split('|').slice(1, -1).map((c) => c.trim());
  assert.equal(celulas.length, cab.split('|').slice(1, -1).length);
  celulas.slice(3, 8).forEach((c, k) => assert.match(c, /\d+% contra \d+%/, `passo ${k + 1}: ${c}`));
});

test('textoDestaque: o par que sobrava no desenho (norte 11th→12th às 16h00) diz se fechou e por quanto', () => {
  const base = { sentido: 'norte', de: '11th', para: '12th', periodo: '0400-0415', real: { pararamNo1: 22, paramDeNovo: 6 } };
  const fechou = PT.textoDestaque([Object.assign({ modelo: [0.88, 0.39, 0.39, 0, 0.14] }, base)], D);
  assert.match(fechou, /norte, 11th para 12th, 16h00/);
  assert.match(fechou, /88% → 39% → 39% → 0% → 14%/);
  assert.match(fechou, /fecha/);
  const longe = PT.textoDestaque([Object.assign({ modelo: [0.88, 0.7, 0.7, 0.6, 0.6] }, base)], D);
  assert.match(longe, /não fecha/);
});

test('o .md gerado diz o que houve com o par que sobrava no desenho', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(md, /O par que sobrava no diagnóstico preliminar/);
});

test('a folga do sinal sai igual em corredor-peachtree.md e em ngsim-corredor-detalhe.md (mesmo arredondamento)', () => {
  const ler = (n) => fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', n), 'utf8').replace(/\r\n/g, '\n').split('\n');
  const py = {}, js = {};
  ler('ngsim-corredor-detalhe.md').forEach((l) => {
    const m = l.match(/^\| (\d+th) \| (norte|sul) \| (\d+h\d+)(?:-\d+h\d+)? \| \d+ \| ([\d,]+) s \(([\d,]+) a ([\d,]+) s\) \|$/);
    if (m) py[m.slice(1, 4).join(' ')] = m.slice(4).join(' ');
  });
  ler('corredor-peachtree.md').forEach((l) => {
    const m = l.match(/^\| (\d+th) \| (norte|sul) \| (\d+h\d+) \| ([\d,]+) s \| ([\d,]+) a ([\d,]+) s \| \d+ \|$/);
    if (m) js[m.slice(1, 4).join(' ')] = m.slice(4).join(' ');
  });
  assert.ok(Object.keys(js).length >= 6, 'linhas de folga em corredor-peachtree.md');
  assert.deepEqual(js, py);
});

test('o .md gerado tem a folga do sinal por cruzamento', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(md, /### Alinhamento do sinal: folga por cruzamento/);
  ['10th', '11th', '12th'].forEach((c) => assert.match(md, new RegExp(`\\| ${c} \\| (norte|sul) \\| \\d+h\\d+ \\| [\\d,]+ s`)));
});

test('o .json gerado traz o aviso, a fonte e as 5 colunas', () => {
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'corredor-peachtree.json'), 'utf8'));
  assert.equal(R.aviso, AV.AVISO);
  assert.equal(R.licenca, 'CC BY-SA 3.0');
  assert.equal(R.passos.length, 5);
  assert.equal(R.linhas.length, 8);
  R.linhas.forEach((l) => assert.equal(l.modelo.length, 5));
});
