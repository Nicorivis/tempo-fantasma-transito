// Testes da página única (tudo.html) e da ponte que cada página usa dentro dela (junto.js).
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const J = require('./junto.js');
const Menu = require('./menu.js');
const tudo = ler('tudo.html');
// As páginas que abrem sozinhas, fora de tudo.html (artigo e Fontes, foraDoTudo em menu.js), não entram na página única.
const fora = Menu.PAGINAS.filter((p) => p.foraDoTudo).map((p) => p.arquivo);
// Início virou só um atalho para o artigo e saiu do menu (Tarefa 10 do artigo vivo): também não entra.
const ATALHOS = ['inicio.html'];
const paginas = fs.readdirSync(__dirname).filter((f) => f.endsWith('.html') && f !== 'tudo.html' && !fora.includes(f) && !ATALHOS.includes(f));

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

// Clique num link dentro de uma tela de tudo.html: devolve o que a ponte fez com ele.
function clicar(href, alvo) {
  const j = janelaFalsa(J.NOME), postados = [];
  let ouvinte = null;
  j.document.addEventListener = (t, fn) => { if (t === 'click') ouvinte = fn; };
  j.parent.postMessage = (m) => postados.push(m);
  J.ligar(j);
  const a = { target: alvo || '', rel: '', getAttribute: () => href };
  const ev = { target: { closest: () => a }, button: 0, defaultPrevented: false, preventDefault() { ev.defaultPrevented = true; } };
  ouvinte(ev);
  return { a, ev, postados };
}

test('ponte: artigo e Fontes abrem por cima de tudo.html, na mesma aba; outro site abre em aba nova', () => {
  for (const href of ['artigo.html', 'fontes.html', './fontes.html', 'fontes.html#guia', 'artigo.html#experimentar']) {
    const { a, ev, postados } = clicar(href);
    assert.equal(a.target, '_top', href);
    assert.equal(ev.defaultPrevented, false, href + ': o navegador segue o link');
    assert.deepEqual(postados, [], href);
  }
  for (const href of ['https://exemplo.org/', '../docs/painel/index.html', 'dados.html']) {
    assert.equal(clicar(href).a.target, '_blank', href);
  }
  assert.deepEqual(clicar('pico.html').postados, [{ irPara: 'pico' }]);
  assert.equal(clicar('#parte').a.target, '', 'âncora da própria tela fica como está');
  assert.equal(clicar('fontes.html', '_self').a.target, '_self', 'alvo escrito na página é respeitado');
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

test('página única: notebook de 768 px de altura vê o aviso inteiro, preso ao pé do menu', () => {
  const largo = /@media \(min-width: 1180px\) \{([\s\S]*?)\n  \}/.exec(tudo);
  assert.ok(largo);
  const nota = /\.nota \{([^}]*)\}/.exec(largo[1]);
  assert.ok(nota);
  assert.match(nota[1], /position: sticky/);
  assert.match(nota[1], /bottom: -16px/); // o mesmo que o padding de baixo do .menu
  assert.match(nota[1], /background: var\(--cartao\)/); // os links que rolam passam por baixo
});

test('página única: todas as telas pedem o núcleo pelo mesmo endereço, e ele baixa uma vez só', () => {
  // Endereços diferentes (nucleo.js?v=atraso, ?v=media...) faziam o navegador baixar o mesmo arquivo 4 vezes.
  // Quando o núcleo mudar, troque o endereço em todas as páginas juntas.
  const enderecos = {};
  for (const p of paginas) {
    const m = /<script src="(nucleo\.js[^"]*)"><\/script>/.exec(ler(p));
    if (m) enderecos[p] = m[1];
  }
  assert.ok(Object.keys(enderecos).length >= 7);
  assert.equal(new Set(Object.values(enderecos)).size, 1, JSON.stringify(enderecos));
});
