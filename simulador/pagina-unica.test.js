// Testes da página única (tudo.html) e da ponte que cada página usa dentro dela (junto.js).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8');
const J = require('./junto.js');
const tudo = ler('tudo.html');
const paginas = fs.readdirSync(__dirname).filter((f) => f.endsWith('.html') && f !== 'tudo.html');

test('página única: toda página do simulador tem um lugar no menu, e só uma vez', () => {
  const noMenu = [...tudo.matchAll(/<a href="#([a-z-]+)" data-pagina="([a-z-]+\.html)"/g)];
  assert.deepEqual(noMenu.map((m) => m[2]).sort(), [...paginas].sort());
  assert.equal(new Set(noMenu.map((m) => m[1])).size, paginas.length);
  for (const m of noMenu) assert.equal(J.ROTAS[m[1]], m[2], m[1]);
  assert.equal(Object.keys(J.ROTAS).length, paginas.length);
});

test('página única: toda página carrega a ponte, menos o cronômetro, que é arquivo único', () => {
  for (const p of paginas) {
    const temPonte = /<script src="junto\.js"><\/script>[\s\S]*<\/head>/.test(ler(p));
    assert.equal(temPonte, p !== 'cronometro.html', p);
  }
});

test('página única: o menu de cada página leva a ela', () => {
  for (const p of paginas.filter((x) => x !== 'cronometro.html')) {
    assert.match(ler(p), /<nav class="topo"[^>]*>\s*<a href="tudo\.html(#[a-z-]+)?">/, p);
  }
});

test('ponte: link entre páginas vira troca de tela; o resto não', () => {
  assert.equal(J.rotaDe('pico.html'), 'pico');
  assert.equal(J.rotaDe('./cruzamento.html'), 'semaforo');
  assert.equal(J.rotaDe('tudo.html#cronometro'), 'cronometro');
  assert.equal(J.rotaDe('tudo.html'), 'semaforo');
  for (const h of ['#parte', 'https://github.com/x/pico.html', '../docs/painel/index.html', 'dados.html', 'javascript:alert(1)', 'tudo.html#constructor', '', null]) {
    assert.equal(J.rotaDe(h), null, String(h));
  }
});

test('ponte: endereço desconhecido cai na tela inicial, sem erro', () => {
  assert.equal(J.rotaDoHash('#pico'), 'pico');
  for (const h of ['', '#', '#nada', '#__proto__', '#toString']) assert.equal(J.rotaDoHash(h), 'semaforo', h);
});

// janela de mentira, o mínimo que a ponte usa
function janelaFalsa(nome) {
  const ouvintes = {}, chamados = [];
  const pai = {};
  const j = {
    name: nome, parent: pai, ouvintes, chamados,
    document: { documentElement: { classList: { add: (c) => { j.classe = c; } } }, createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} },
    requestAnimationFrame: (fn) => chamados.push(fn), cancelAnimationFrame() {},
    addEventListener: (t, fn) => { ouvintes[t] = fn; },
  };
  return j;
}

test('ponte: só liga dentro de tudo.html; em outra moldura o menu continua', () => {
  const fora = janelaFalsa('moldura-do-site'); J.ligar(fora);
  assert.equal(fora.classe, undefined);
  const dentro = janelaFalsa(J.NOME); J.ligar(dentro);
  assert.equal(dentro.classe, 'junto');
});

test('ponte: tela escondida para de animar e retoma quando volta', () => {
  const j = janelaFalsa(J.NOME); J.ligar(j);
  const diz = (visivel, source) => j.ouvintes.message({ source, data: { visivel } });
  diz(false, j.parent);
  j.requestAnimationFrame(() => {});
  const id = j.requestAnimationFrame(() => {}); j.cancelAnimationFrame(id);
  assert.equal(j.chamados.length, 0);
  diz(true, {}); // recado de estranho não vale
  assert.equal(j.chamados.length, 0);
  diz(true, j.parent);
  assert.equal(j.chamados.length, 1);
});

test('página única: sem rede e com o aviso de simulação', () => {
  assert.match(tudo, /connect-src 'none'/);
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(tudo));
  assert.ok(tudo.includes(require('./nucleo.js').AVISO));
});
