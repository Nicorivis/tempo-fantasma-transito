// Decisão de 15/12/2026: um só conjunto de sorteios da estrada para todas as telas e textos. A referência são os
// sorteios de "Os números" (simulador/numeros-resultados.js, gerado por node simulador/experimentos-numeros.js).
// A tela da estrada, a página inicial e docs/dados/cenarios.md citam esses números; a calibração
// (docs/dados/estrada-calibracao.md) fica com as sementes dela, declarada como calibração.
// Rodar a partir da raiz:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SO_PRIVADO } = require('./so-privado.js');

const RAIZ = path.join(__dirname, '..');
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8').replace(/\r\n/g, '\n');
const R = require('./numeros-resultados.js');
const NUM = require('./experimentos-numeros.js');
const E = require('./estrada.js');
const est = R.cenas.estrada;
const f1 = (x) => x.toFixed(1).replace('.', ',');
const casa = (cond, ajuda) => est.condicoes[cond].casas[ajuda];
const celula = (o) => f1(o.media) + ' <small>(' + f1(o.p10) + ' a ' + f1(o.p90) + ')</small>';

test('sorteios únicos: o arquivo de "Os números" é o desta versão (mesmas sementes e mesmo número de sorteios)', () => {
  assert.strictEqual(R.primeiraSemente, NUM.PRIMEIRA);
  assert.strictEqual(est.dias, NUM.CENAS.find((c) => c.chave === 'estrada').dias);
});

test('sorteios únicos: a tabela da tela da estrada é a de "Os números"', () => {
  const pagina = ler('simulador/estrada.html');
  // o aviso (queda de velocidade à frente) tem número desde a Tarefa 4 do artigo vivo
  const nomes = { hoje: 'Hoje', aviso50: 'Metade com aviso', conectados50: 'Metade conectados', conectados100: 'Todos conectados' };
  for (const [a, nome] of Object.entries(nomes)) {
    const linha = '<tr><th scope="row">' + nome + '</th>' + ['pesado', 'muitoPesado'].map((p) =>
      '<td>' + celula(casa(p, a).quase) + '</td><td>' + celula(casa(p, a).vEspaco) + '</td>').join('') + '</tr>';
    assert.ok(pagina.includes(linha), 'falta a linha: ' + linha);
  }
  assert.ok(pagina.includes('Média de ' + est.dias + ' sorteios por período'), 'quantos sorteios');
  assert.ok(pagina.includes('a onda de ' + f1(casa('pesado', 'hoje').info.onda) + ' km/h no pesado e de ' + f1(casa('muitoPesado', 'hoje').info.onda) + ' km/h no muito pesado'), 'onda de hoje');
  assert.doesNotMatch(pagina, /40 sorteios/);
});

test('sorteios únicos: o ganho dos conectados e a faixa entre modelos na tela da estrada vêm do arquivo gerado', () => {
  const pagina = ler('simulador/estrada.html');
  for (const [p, nome] of [['pesado', 'pesado'], ['muitoPesado', 'muito pesado']]) {
    const d = casa(p, 'conectados50').quase;
    const t = nome + ': ' + f1(-d.dif) + ' pontos <small>[' + f1(-d.ate) + '; ' + f1(-d.de) + ']</small>';
    assert.ok(pagina.includes(t), 'falta: ' + t);
    assert.strictEqual(casa(p, 'conectados50').quase.dif, casa(p, 'conectados100').quase.dif, 'se mudar, a página precisa mostrar as duas');
  }
  const f = est.faixaEntreModelos;
  assert.ok(pagina.includes('de ' + f.conectados[0] + ' a ' + f.conectados[1] + ' pontos (a faixa amarela)'), 'faixa');
  assert.ok(pagina.includes(est.notas[0]), 'nota do modelo com a faixa calculada');
});

test('sorteios únicos: quanto o sorteio pesa e as batidas, na tela da estrada, são os do arquivo gerado', () => {
  const pagina = ler('simulador/estrada.html');
  const h = (p) => casa(p, 'hoje').info;
  const t = 'no pesado, ' + h('pesado').diasAbaixoDe5 + ' de ' + est.dias + ' sorteios ficam abaixo de 5%, e ' + h('pesado').diasAcimaDe50 +
    ', acima de 50%; no muito pesado, ' + h('muitoPesado').diasAbaixoDe5 + ' ficam abaixo de 5%, e ' + h('muitoPesado').diasAcimaDe50 + ', acima de 50%';
  assert.ok(pagina.includes(t), 'falta: ' + t);
  const b = 'Nos ' + est.dias + ' sorteios da tela "Os números", sem ajuda, houve batida em ' + h('muitoPesado').diasComBatida + ' no muito pesado e em ' + h('pesado').diasComBatida + ' no pesado';
  assert.ok(pagina.includes(b), 'falta: ' + b);
});

test('sorteios únicos: o sorteio da cena é um dos de "Os números", perto da média, e sem batida', () => {
  const pagina = ler('simulador/estrada.html');
  const m = /var SEMENTES_DEMO = \{ pesado: (\d+), muitoPesado: (\d+) \};/.exec(pagina);
  assert.ok(m);
  for (const [p, s] of [['pesado', +m[1]], ['muitoPesado', +m[2]]]) {
    assert.ok(s >= R.primeiraSemente && s < R.primeiraSemente + est.dias, p + ': semente ' + s + ' fora dos sorteios de "Os números"');
    const r = E.simular({ semente: s, periodo: p });
    assert.ok(Math.abs(100 * r.quase - casa(p, 'hoje').quase.media) < 3, p + ': sorteio ' + s + ' dá ' + (100 * r.quase).toFixed(1) + '%');
    assert.strictEqual(r.batidas, 0, p);
  }
  assert.match(pagina, /escolhido entre os \d+ sorteios de "Os números" por ficar perto da média/);
});

// Início virou atalho para o artigo (Tarefa 8 do artigo vivo, paginas-modelo.test.js): sem a tabela de cenários,
// o teste "a página inicial cita os números de Os números" saiu. Os números do artigo vêm de numeros-resultados.js.

test('sorteios únicos: docs/dados/cenarios.md roda a estrada nas mesmas sementes e dá os mesmos números', () => {
  const md = ler('docs/dados/cenarios.md');
  assert.ok(md.includes('sementes ' + R.primeiraSemente + ' a ' + (R.primeiraSemente + est.dias - 1) + ', as mesmas da tela "Os números"'));
  const nomes = { hoje: 'Hoje \\(ninguém com ajuda\\)', conectados50: 'Metade conectados, metade sem ajuda', conectados100: 'Todos conectados' };
  for (const p of ['pesado', 'muitoPesado']) for (const [a, nome] of Object.entries(nomes)) {
    const o = casa(p, a).quase;
    const re = new RegExp('\\| ' + E.PERIODOS[p].nome + ' \\(\\d+ carros/km\\) \\| ' + nome + ' \\| ' + f1(o.media).replace('.', '\\.') + '% \\| ' + f1(o.p10) + '% a ' + f1(o.p90) + '% \\| ' + f1(casa(p, a).vEspaco.media) + ' km/h');
    assert.match(md, re, p + ' / ' + a);
  }
  assert.ok(md.includes(est.notas[0]), 'mesma nota, com a mesma faixa');
});

// Tarefa 4 (artigo vivo): os cenários novos da estrada também entram em cenarios.md, com os números de "Os números".
test('sorteios únicos: docs/dados/cenarios.md traz os cenários novos da estrada com os números de "Os números"', () => {
  const md = ler('docs/dados/cenarios.md');
  const nomes = { aviso50: 'Aviso no celular para metade \\(queda de velocidade à frente\\)', avisoFreada50: 'Aviso antigo para metade \\(freada forte de um carro\\)',
    conectados1: '1% conectados', conectados2: '2% conectados', conectados5: '5% conectados', conectados10: '10% conectados', acc50: 'Metade com ACC de fábrica' };
  for (const p of ['pesado', 'muitoPesado']) for (const [a, nome] of Object.entries(nomes)) {
    const o = casa(p, a).quase;
    const re = new RegExp('\\| ' + E.PERIODOS[p].nome + ' \\(\\d+ carros/km\\) \\| ' + nome + ' \\| ' + f1(o.media) + '% \\| ' + f1(o.p10) + '% a ' + f1(o.p90) + '% \\| ' + f1(casa(p, a).vEspaco.media) + ' km/h');
    assert.match(md, re, p + ' / ' + a);
  }
  assert.doesNotMatch(md, /efeito ainda não medido/);
  // semáforo: os três cenários novos na tabela do semáforo
  for (const n of ['Reações medidas em Fortaleza', '30% de motos na fila', 'Metade autônomos sem conexão']) assert.match(md, new RegExp('^\\| ' + n + '[^|]* \\| [\\d,]+', 'm'), n);
});

test('telas: o alvo da I-80 citado é o do arquivo de alvos (ids reusados separados, 15/12/2026)', () => {
  const A = JSON.parse(ler('docs/dados/ngsim-alvos-estrada.json'));
  const [a, b] = A.periodos.map((p) => f1(100 * p.quase.suave_cruzam) + '%');
  assert.ok(ler('simulador/estrada.html').includes(a + ' e ' + b + ' nos dois períodos filmados em 2005'), 'tela da estrada');
  for (const rel of ['simulador/estrada.html']) assert.doesNotMatch(ler(rel), /32,7%|34,1%/, rel);
});

// (Tarefa 8) "o número de casos do tempo de reação na página inicial" saiu junto com o texto do Início.

test('telas: o trecho das quase paradas citado é o do modelo (480 m, o que se vê na I-80), e a I-80 vai de um quarto a um terço', () => {
  const t = E.PADRAO.trecho + ' m';
  const est = ler('simulador/estrada.html');
  assert.ok(est.includes('num trecho de ' + t + ' (a porcentagem é das passagens por trechos de ' + t + ')'), 'tela da estrada, placar');
  assert.ok(est.includes('Uma rodada só; a média de ' + R.cenas.estrada.dias + ' sorteios está abaixo.'), 'tela da estrada, placar');
  assert.ok(est.includes('de um quarto a um terço dos carros que cruzam o trecho filmado quase param'), 'tela da estrada, passos');
  for (const [rel, html] of [['estrada.html', est]]) { // Início virou atalho para o artigo (Tarefa 8)
    assert.doesNotMatch(html, /trechos? de 500 m|em 500 m|40 rodadas|<b>1 em 3<\/b>|cerca de um terço/, rel);
  }
});

test('telas: o texto do que o modelo reproduz é o de "Os números" e cita a I-80 dos dois períodos', () => {
  const nota = R.cenas.estrada.notas[0];
  assert.ok(ler('simulador/estrada.html').includes(nota), 'tela da estrada');
  const A = JSON.parse(ler('docs/dados/ngsim-alvos-estrada.json'));
  for (const p of A.periodos) assert.ok(nota.includes(f1(100 * p.quase.suave_cruzam) + '% na I-80') || nota.includes(f1(100 * p.quase.suave_cruzam) + '%.'), 'alvo ' + p.quase.suave_cruzam);
  assert.doesNotMatch(nota, /não a frequência de quase paradas/);
});

test('telas: a batida rara fora da grade da calibração é dita com os números de estrada-calibracao.md (decisão 7)', () => {
  const md = ler('docs/dados/estrada-calibracao.md');
  const sec = md.slice(md.indexOf('300 sorteios por linha'));
  const linhas = [...sec.matchAll(/^\| 0,(?:10|05) s \| (?:muito )?pesado \| (\d+) \| (\d+) \|/gm)].slice(0, 4);
  assert.strictEqual(linhas.length, 4, 'tabela de segurança fora da grade');
  const batidas = linhas.reduce((s, m) => s + Number(m[1]), 0);
  const perto = linhas.map((m) => Number(m[2]));
  const t = 'nos 300 sorteios de segurança fora da grade da calibração (sementes 7000 a 7299), ' +
    (batidas ? 'houve batida em ' + batidas : 'em nenhum') + ', mas em ' + Math.min(...perto) + ' a ' + Math.max(...perto) +
    ' por período e passo de tempo o espaço livre chegou a 0,5 m ou menos';
  assert.ok(ler('simulador/estrada.html').includes(t), 'falta: ' + t);
  assert.match(ler('simulador/estrada.html'), /A batida é rara, não impossível/);
});

test('telas: o trecho filmado tem cerca de 500 m; os 480 m são o que se vê de cada carro que o cruza', SO_PRIVADO, () => {
  for (const rel of ['docs/projeto-pdf/projeto.html', 'ferramentas/montar_painel.py', 'docs/painel/index.html', 'simulador/estrada.html']) {
    assert.doesNotMatch(ler(rel), /480 m de pista/, rel);
  }
  const t = 'o trecho filmado (cerca de 500 m; cada carro que o cruza é visto em ' + E.PADRAO.trecho + ' m)';
  for (const rel of ['docs/projeto-pdf/projeto.html', 'ferramentas/montar_painel.py', 'docs/painel/index.html']) {
    assert.ok(ler(rel).includes(t), rel + ': falta ' + t);
  }
});

test('segurança: o maior ganho do aviso entre modelos vem com a ressalva das freadas no limite, em todo texto que cita a faixa', SO_PRIVADO, () => {
  const f = est.faixaEntreModelos;
  assert.ok(f.ressalvaAviso, 'o anel IDM, de onde vem o 12, aumentou as freadas a 9 m/s²');
  for (const rel of ['simulador/estrada.html', 'docs/dados/cenarios.md', 'docs/RESULTADOS-NUMEROS.md', 'docs/ESTUDO.md', 'docs/dados/estrada-modelos.md']) {
    assert.ok(ler(rel).includes(f.ressalvaAviso), rel);
  }
});

test('calibração: a sensibilidade ao T é gerada com as sementes de "Os números", e a linha do T em uso dá os números das telas', () => {
  const md = ler('docs/dados/estrada-calibracao.md');
  const A = JSON.parse(ler('docs/dados/ngsim-alvos-estrada.json'));
  assert.strictEqual(E.PADRAO.idm.T, A.s0_T.T, 'o modelo usa o T medido');
  assert.strictEqual(Math.round(100 * A.s0_T.T_sem_arredondar) / 100, A.s0_T.T);
  const i = md.indexOf('### Sensibilidade ao T');
  assert.ok(i > 0, 'falta a seção');
  const sec = md.slice(i, md.indexOf('\n### ', i + 10));
  assert.ok(sec.includes('sementes ' + R.primeiraSemente + ' a ' + (R.primeiraSemente + est.dias - 1)), 'sementes de "Os números"');
  const T = (x) => String(+x.toFixed(3)).replace('.', ',');
  const emUso = '| ' + T(E.PADRAO.idm.T) + ' s (em uso) | ' + E.PADRAO.trecho + ' m | ' + f1(casa('pesado', 'hoje').quase.media) + '% | ' + f1(casa('muitoPesado', 'hoje').quase.media) + '% |';
  assert.ok(sec.includes(emUso), 'falta: ' + emUso);
  assert.ok(sec.includes('| ' + T(A.s0_T.T_sem_arredondar) + ' s (medido na I-80, sem arredondar) | ' + E.PADRAO.trecho + ' m |'), 'T sem arredondar');
  assert.ok(sec.includes('| ' + T(E.PADRAO.idm.T) + ' s | 500 m |'), 'o trecho de antes, para separar o efeito do trecho do de T');
  // o texto da recalibração não se contradiz (nota menor é melhor) e diz quais pontos passam do limite de segurança
  assert.doesNotMatch(md, /nenhum ficou melhor que o atual/);
  assert.match(md, /nenhum ficou claramente melhor/);
});

test('textos: a queda de "hoje" no muito pesado vem sobretudo do T medido de novo, e o estudo diz que o "hoje" é sensível a T', SO_PRIVADO, () => {
  const art = ler('docs/ARTIGO-LINKEDIN.md');
  assert.doesNotMatch(art, /Com isso, hoje no modelo passou/);
  assert.match(art, /sobretudo pelo T/);
  const A = JSON.parse(ler('docs/dados/ngsim-alvos-estrada.json'));
  const T = String(A.s0_T.T_sem_arredondar).replace('.', ',');
  for (const rel of ['docs/ESTUDO.md', 'docs/ARTIGO-LINKEDIN.md']) assert.ok(ler(rel).includes(T + ' s'), rel + ': T sem arredondar');
  assert.match(ler('docs/ESTUDO.md'), /sensível ao T/);
});
