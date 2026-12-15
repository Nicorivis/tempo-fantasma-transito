// Testes da tela "Os números": tudo que aparece nela tem dado gravado, explicação e origem.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const J = require('./junto.js');
const R = require('./numeros-resultados.js');

const ler = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');
const html = ler('numeros.html'), js = ler('numeros.js');
const bloco = (nome) => { const i = js.indexOf(`var ${nome} = {`); return js.slice(i, js.indexOf('\n  };', i)); };

test('a tela está no menu de todas as páginas, no mapa e na página única', () => {
  assert.strictEqual(J.ROTAS.numeros, 'numeros.html');
  assert.match(ler('tudo.html'), /href="#numeros" data-pagina="numeros\.html"/);
  for (const p of fs.readdirSync(__dirname).filter((f) => f.endsWith('.html') && !['tudo.html', 'cronometro.html'].includes(f))) assert.match(ler(p), /href="numeros\.html"/, p);
});

test('cada cena gravada tem nome, explicação do porquê e de quando não adianta', () => {
  for (const c of Object.keys(R.cenas)) {
    assert.match(bloco('ONDE'), new RegExp(`${c}: '`), c);
    assert.match(bloco('TEXTO'), new RegExp(`${c}: \\[`), c);
    const padrao = js.match(/var PADRAO = \{([^}]*)\}/)[1].match(new RegExp(`${c}: '([^']+)'`));
    assert.ok(padrao && R.cenas[c].condicoes[padrao[1]], `situação inicial de ${c}`);
  }
});

test('o que é simulado e o que foi medido na rua aparecem separados, com o aviso', () => {
  assert.ok((html.match(/selo sim">Simulado/g) || []).length >= 2);
  assert.match(html, /selo rua">Medido na rua/);
  assert.match(R.aviso, /Simulação/);
  assert.match(js, /\$\('aviso'\)\.textContent = R\.aviso/);
});

test('os textos da tela dizem o que os números gravados mostram', () => {
  const q = (cena, cond, ajuda, m) => R.cenas[cena].condicoes[cond].casas[ajuda][m];
  // rua cheia: nada muda
  for (const a of ['aviso100', 'conectados100']) assert.strictEqual(q('semaforo', 'cheia', a, 'carros').claro, false);
  // ninguém distraído: o aviso quase não ajuda
  assert.ok(q('semaforo', 'd0', 'aviso100', 'carros').dif < 0.3 * q('semaforo', 'd30', 'aviso100', 'carros').dif);
  // cruzamento: a ajuda aumenta o risco, e mais vermelho para todos diminui
  for (const a of ['aviso100', 'conectados100']) assert.ok(q('cruzamento', 'vg2', a, 'conflito').de > 0);
  assert.ok(q('cruzamento', 'vg3', 'conectados100', 'conflito').media < q('cruzamento', 'vg1', 'hoje', 'conflito').media);
  // acertar os sinais vale mais que qualquer ajuda
  assert.ok(q('corredor', 'ondaVerde', 'hoje', 'atraso').media < q('corredor', 'simultaneo', 'conectados100', 'atraso').media);
  assert.ok(['aviso100', 'conectados100'].every((a) => !q('corredor', 'contraOnda', a, 'paradas').claro));
  // na avenida o ganho, em proporção, é menor que num semáforo sozinho
  const av = q('avenida', 'q600', 'conectados50', 'viagem'), se = q('semaforo', 'v30', 'conectados50', 'carros');
  assert.ok(-av.dif / (av.media - av.dif) < se.dif / (se.media - se.dif));
});

test('os números medidos na rua estão nos documentos de origem', () => {
  const dados = (f) => ler('..', 'docs', 'dados', f);
  const sem = dados('ngsim-semaforo.md');
  for (const v of ['1,0 s', '**10%**', '**22%**', '1.744', '1.498']) assert.ok(sem.includes(v), v);
  assert.match(dados('hamburgo.md'), /2,0/);
  const prf = dados('prf.md');
  for (const v of ['28.328', '19,4%', '1.318']) assert.ok(prf.includes(v) && js.includes(v), v);
});

// Revisão de usabilidade (Nielsen) de 14/12/2026: textos puros de numeros.js.
const T = require('./numeros.js');

test('números: cada valor mostra a unidade, não só os segundos', () => {
  const m = (unidade, casas) => ({ unidade, casas });
  assert.strictEqual(T.valor(36.7, m('de 39', 1)), '36,7 de 39');
  assert.strictEqual(T.valor(14.4, m('carros', 1)), '14,4 carros');
  assert.strictEqual(T.valor(138, m('s', 0)), '138 s');
  assert.strictEqual(T.valor(4.8, m('por mil', 1)), '4,8 por mil');
});

test('números: nunca escreve "não dá conta em 0 de 20 dias"', () => {
  assert.strictEqual(T.semConta(2, 20), 'a rua não dá conta em 2 de 20 dias');
  assert.doesNotMatch(T.semConta(0, 20), /não dá conta em 0/);
  assert.match(T.semConta(0, 20), /dá conta nos 20 dias/);
  assert.doesNotMatch(T.emDias(0), /\b0\b/);
});

test('números: só a frase nova é lida em voz alta, como nas outras telas', () => {
  assert.match(html, /<p class="frase" id="frase" aria-live="polite">/);
  assert.doesNotMatch(html, /<div aria-live="polite">/);
});

test('números: aviso em violeta, como os carros com aviso nas outras telas', () => {
  assert.match(ler('numeros.css'), /--aviso: light-dark\(#6E46F0, #9B7BFF\)/);
});

test('números: a tabela de custo cabe no celular sem rolar de lado', () => {
  assert.match(ler('numeros.css'), /@media \(max-width: 560px\)[\s\S]*#custo td \{ min-width: 0/);
});

test('números: o intervalo nunca vira "entre −1 e −1"', () => {
  const m = { unidade: 's', casas: 0 };
  assert.strictEqual(T.casasDoIntervalo(m, { dif: -1.2, de: -1.4, ate: -1.0 }), 1);
  assert.strictEqual(T.casasDoIntervalo(m, { dif: -10, de: -11, ate: -9 }), 0);
  assert.strictEqual(T.casasDoIntervalo({ unidade: 'carros', casas: 1 }, { dif: 0.03, de: 0.01, ate: 0.05 }), 2);
});

test('números: "Como ler" explica os dias que melhoram e por que outra tela mostra outro número', () => {
  assert.match(html, /conta só os dias em que ficou melhor; nos outros, ficou igual ou pior/);
  assert.match(html, /Cada tela sorteia os seus próprios dias/);
});

test('números: sem gráfico, a legenda dele some junto', () => {
  assert.match(html, /<ul class="legenda2" id="legendaCurva">/);
  assert.match(js, /\$\('legendaCurva'\)\.hidden = !hoje/);
  assert.match(ler('numeros.css'), /\.legenda2\[hidden\] \{ display: none; \}/);
});

// Segunda rodada da revisão (14/12/2026): a unidade aparece uma vez, no lugar certo.
test('números: a diferença diz do que é (carros, s, por mil), sem "de 39"', () => {
  // Espaço que não quebra entre o número e a unidade (no celular, "−10" e "s" não ficam em linhas diferentes).
  assert.strictEqual(T.unidadeDif({ unidade: 'de 39' }), '\u00a0carros');
  assert.strictEqual(T.unidadeDif({ unidade: 's' }), '\u00a0s');
  assert.strictEqual(T.unidadeDif({ unidade: 'carros' }), '\u00a0carros');
  assert.strictEqual(T.unidadeDif({ unidade: 'por mil' }), '\u00a0por mil');
});

test('números: a faixa dos 8 em 10 dias vem entre parênteses, sem repetir a unidade', () => {
  const m39 = { unidade: 'de 39', casas: 1 }, ms = { unidade: 's', casas: 0 };
  assert.strictEqual(T.faixaDoDia({ p10: 35, p90: 39 }, m39), ' (em 8 de cada 10 dias, entre 35,0 e 39,0)');
  assert.strictEqual(T.faixaDoDia({ p10: 130, p90: 145 }, ms), ' (em 8 de cada 10 dias, entre 130 e 145\u00a0s)');
  assert.strictEqual(T.faixaDoDia({ p10: 2, p90: 2 }, ms), '');
});

test('números: a frase da ajuda põe a unidade logo depois da mudança', () => {
  const m39 = { unidade: 'de 39', casas: 1, melhor: 'menos' };
  const f = T.frase({ claro: true, dif: -16.2, de: -18, ate: -14.1, melhorou: 100 }, 'Com aviso em metade dos carros', m39);
  assert.strictEqual(f, 'Com aviso em metade dos carros, muda −16,2\u00a0carros (entre −18,0 e −14,1) e melhora em 100 de cada 100 dias.');
  const g = T.frase({ claro: true, dif: 0.3, de: 0.2, ate: 0.4 }, 'Com metade conectada', { unidade: 'em 100', casas: 1, melhor: 'menos' });
  assert.strictEqual(g, 'Com metade conectada, muda +0,3\u00a0em 100 (entre +0,2 e +0,4), para pior.');
  assert.doesNotMatch(js, /de 39 em 8/);
});

test('números: a nota do custo explica as ruas laterais', () => {
  assert.match(html, /Parece estranho, mas no modelo as ruas laterais encurtam um pouco a viagem\. Ainda não conferimos por quê\./);
});
