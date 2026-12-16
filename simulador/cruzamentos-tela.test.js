// Testes das cenas "Muitos ramos" (ramos.html) e "Na rotatória" (rotatoria.html), Tarefa 7 das cenas novas.
// As duas seguem o modelo de página das outras seis (modelo-cena.js): resumo em 3 linhas, a cena vista de cima, os
// controles, o cartão do resultado, o gráfico de todos os cenários com tabela, a leitura e o rodapé com o AVISO.
// Os números do cartão e do gráfico vêm de cruzamentos-resultados.js (e os do estudo, de causas-dados.js) por
// data-numero; nenhum é escrito à mão. Os controles rodam aqui com um documento de mentira (dublê).
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');
const CR = require('./cruzamentos-resultados.js');
const CD = require('./causas-dados.js');
const G = require('./graficos.js');
const Menu = require('./menu.js');
const Junto = require('./junto.js');
const MC = require('./modelo-cena.js');
const Ramos = require('./ramos.js');
const Rotatoria = require('./rotatoria.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // o worktree grava CRLF
const existe = (nome) => fs.existsSync(path.join(__dirname, nome));
// Só o texto que a pessoa lê: sem <script>, <style> e comentários.
const visivel = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
// Nada manda avançar, arrancar ou entrar (CTB, art. 252; regra do projeto).
const MANDA = /avance|avancem|arranque|arrancar rápido|saia antes|acelere|pode ir\b|pode entrar|pode avançar|entre agora|entre já|hora de entrar|siga em frente|vá agora/i;

const PAGINAS = {
  'ramos.html': { rota: 'ramos', cena: 'ramos', modelo: 'ramos.js', Modelo: Ramos, global: 'Ramos' },
  'rotatoria.html': { rota: 'rotatoria', cena: 'rotatoria', modelo: 'rotatoria.js', Modelo: Rotatoria, global: 'Rotatoria' }
};
const FONTES = { cruzamentos: CR, causas: CD };

function atributos(tag) {
  const a = {};
  for (const m of tag.matchAll(/\s([a-z][a-z0-9-]*)(?:="([^"]*)")?/g)) a[m[1]] = m[2] === undefined ? '' : m[2];
  return a;
}
function bloco(html, classe, tag) {
  const i = html.indexOf('class="' + classe + '"');
  assert.ok(i >= 0, 'falta ' + classe);
  const ini = html.lastIndexOf('<' + tag, i);
  const fim = html.indexOf('</' + tag + '>', i);
  return html.slice(ini, fim + tag.length + 3);
}
// casas como em Os números: as da medida, mais uma quando o arredondado daria zero
function casasEsperadas(caminho, x) {
  const p = caminho.split('.');
  if (p[0] === 'cenas' && p[2] === 'cenarios') {
    const m = CR.cenas[p[1]].medidas.find((q) => q.chave === p[4]);
    assert.ok(m, 'medida de ' + caminho);
    return Math.abs(x) < 0.5 * Math.pow(10, -m.casas) ? m.casas + 1 : m.casas;
  }
  return 0;
}

// ------------------------------------------------------------ dublê do navegador, para rodar o script da página
function elementoFalso(tag, attrs) {
  const e = {
    tagName: String(tag).toUpperCase(), attrs: Object.assign({}, attrs), ouvintes: {}, filhos: [], style: {},
    textContent: '', innerHTML: '', hidden: 'hidden' in (attrs || {}), disabled: 'disabled' in (attrs || {}),
    value: (attrs && attrs.value) || '', clientWidth: 360, clientHeight: 360, width: 300, height: 150,
    getAttribute: (n) => (Object.prototype.hasOwnProperty.call(e.attrs, n) ? e.attrs[n] : null),
    hasAttribute: (n) => Object.prototype.hasOwnProperty.call(e.attrs, n),
    setAttribute(n, v) { e.attrs[n] = String(v); },
    removeAttribute(n) { delete e.attrs[n]; },
    addEventListener(t, fn) { (e.ouvintes[t] = e.ouvintes[t] || []).push(fn); },
    disparar(t) { (e.ouvintes[t] || []).forEach((fn) => fn({ type: t, target: e, preventDefault() {} })); },
    click() { if (!e.disabled) e.disparar('click'); },
    appendChild(f) { e.filhos.push(f); return f; },
    getBoundingClientRect: () => ({ top: 0, bottom: 360, left: 0, right: 360, width: 360, height: 360 }),
    getContext: () => contexto(),
    scrollIntoView() {}, focus() {}
  };
  e.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  return e;
}
function contexto() {
  return new Proxy({}, {
    get: (a, k) => (k in a ? a[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}),
    set: (a, k, v) => { a[k] = v; return true; }
  });
}
function casa(el, sel) {
  return sel.split(',').some((parte) => {
    const m = /^\s*([a-z0-9]*)((?:\[[a-z-]+(?:="[^"]*")?\])*)\s*$/.exec(parte);
    if (!m) throw new Error('seletor não previsto no dublê: ' + sel);
    if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
    for (const a of m[2].matchAll(/\[([a-z-]+)(?:="([^"]*)")?\]/g)) {
      if (!el.hasAttribute(a[1])) return false;
      if (a[2] !== undefined && el.getAttribute(a[1]) !== a[2]) return false;
    }
    return true;
  });
}
function abrir(arquivo) {
  const html = ler(arquivo);
  const corpo = html.slice(html.indexOf('<body'));
  const els = [...corpo.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<([a-z][a-z0-9]*)(\s[^>]*)?>/g)].map((m) => elementoFalso(m[1], atributos(m[2] || '')));
  const porId = {};
  els.forEach((e) => { if (e.attrs.id) porId[e.attrs.id] = e; });
  const quadros = [];
  const doc = {
    els, body: elementoFalso('body', {}), documentElement: elementoFalso('html', {}),
    getElementById: (id) => porId[id] || null,
    querySelectorAll: (sel) => els.filter((e) => casa(e, sel)),
    querySelector: (sel) => els.find((e) => casa(e, sel)) || null,
    createElement: (t) => elementoFalso(t, {}), addEventListener() {}, hidden: false
  };
  const criados = [];
  const P = PAGINAS[arquivo];
  const espiao = Object.assign({}, P.Modelo, { criar: (op) => { criados.push(op); return P.Modelo.criar(op); } });
  const janela = {
    document: doc, devicePixelRatio: 1, innerHeight: 800, innerWidth: 360,
    matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '', color: '#000' }),
    TempoFantasma: TF, CruzamentosResultados: CR, CausasDados: CD, ModeloCena: MC, Graficos: G,
    requestAnimationFrame: (fn) => { quadros.push(fn); return quadros.length; }, cancelAnimationFrame() {}
  };
  janela[P.global] = espiao;
  const codigo = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join('\n;\n');
  new Function('window', 'document', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'getComputedStyle', codigo)(
    janela, doc, janela.requestAnimationFrame, janela.cancelAnimationFrame, () => 0, () => {}, janela.getComputedStyle);
  const botoes = els.filter((e) => e.tagName === 'BUTTON');
  return {
    html, doc, els, porId, criados, quadros, janela, botoes,
    botao: (attr, valor) => { const b = botoes.find((x) => x.attrs[attr] === valor); assert.ok(b, 'botão ' + attr + '=' + valor); return b; },
    ligados: (attr) => botoes.filter((b) => attr in b.attrs && b.attrs['aria-pressed'] === 'true').map((b) => b.attrs[attr]),
    cartao: () => els.filter((e) => e.hasAttribute('data-campo')).map((e) => e.getAttribute('data-numero'))
  };
}
// Roda os quadros pedidos, como o navegador faria, por "segundos" de relógio.
function rodarQuadros(p, segundos) {
  let agora = 1000;
  for (let i = 0; i < segundos * 10 && p.quadros.length; i++) {
    const fila = p.quadros.splice(0);
    agora += 100;
    fila.forEach((fn) => fn(agora));
  }
}

// ------------------------------------------------------------ menu, página única e ligações
test('menu: Muitos ramos e Na rotatória entram em Experimentar, logo depois de No cruzamento', () => {
  const i = Menu.PAGINAS.findIndex((p) => p.rota === 'cruzamento');
  assert.deepEqual(Menu.PAGINAS[i + 1], { rota: 'ramos', arquivo: 'ramos.html', titulo: 'Muitos ramos', grupo: 'Experimentar' });
  assert.deepEqual(Menu.PAGINAS[i + 2], { rota: 'rotatoria', arquivo: 'rotatoria.html', titulo: 'Na rotatória', grupo: 'Experimentar' });
  assert.equal(Junto.ROTAS.ramos, 'ramos.html');
  assert.equal(Junto.ROTAS.rotatoria, 'rotatoria.html');
  assert.equal(Junto.rotaDe('ramos.html'), 'ramos');
  assert.equal(Junto.rotaDe('rotatoria.html'), 'rotatoria');
});

test('tudo.html, mapa.html e o artigo levam às duas cenas novas', () => {
  const tudo = ler('tudo.html');
  assert.ok(tudo.includes('<a href="#ramos" data-pagina="ramos.html">Muitos ramos</a>'));
  assert.ok(tudo.includes('<a href="#rotatoria" data-pagina="rotatoria.html">Na rotatória</a>'));
  const mapa = ler('mapa.html');
  assert.ok(mapa.includes('<a href="ramos.html"><strong>Muitos ramos</strong>'));
  assert.ok(mapa.includes('<a href="rotatoria.html"><strong>Na rotatória</strong>'));
  const art = ler('artigo.html');
  const exp = art.slice(art.indexOf('<section id="experimentar"'), art.indexOf('</section>', art.indexOf('<section id="experimentar"')));
  assert.ok(exp.includes('<a href="ramos.html">') && exp.includes('<a href="rotatoria.html">'));
});

// ferramentas/conferir_telas.mjs e montar_artefato.py não vão ao repositório público: lá, estes dois testes pulam.
const CONFERIR_TELAS = path.join(__dirname, '..', 'ferramentas', 'conferir_telas.mjs');
const MONTAR_ARTEFATO = path.join(__dirname, '..', 'ferramentas', 'montar_artefato.py');
test('conferir_telas confere que os contadores não cobrem o desenho', { skip: !fs.existsSync(CONFERIR_TELAS) }, () => {
  const s = fs.readFileSync(CONFERIR_TELAS, 'utf8');
  assert.match(s, /\[data-contador\]/);
  assert.match(s, /contador cobre o desenho/);
});

test('montar_artefato copia os modelos e os números das cenas novas', { skip: !fs.existsSync(MONTAR_ARTEFATO) }, () => {
  const s = fs.readFileSync(MONTAR_ARTEFATO, 'utf8');
  for (const f of ['ramos.js', 'rotatoria.js', 'cruzamentos-resultados.js']) assert.ok(s.includes('"' + f + '"'), f);
});

// ------------------------------------------------------------ modelo-cena.js com os números das cenas novas
test('modelo: data-fonte="cruzamentos" lê cruzamentos-resultados.js com as casas da medida', () => {
  const el = (attrs) => ({ attrs, textContent: '', getAttribute: (n) => (n in attrs ? attrs[n] : null), hasAttribute: (n) => n in attrs });
  const a = el({ 'data-numero': 'cenas.rotatoria.cenarios.colados.viagem.contraBase.dif', 'data-fonte': 'cruzamentos', 'data-sinal': '' });
  const b = el({ 'data-numero': 'cenas.rotatoria.cenarios.longe.anelParado.media', 'data-fonte': 'cruzamentos' });
  const c = el({ 'data-numero': 'sorteios', 'data-fonte': 'cruzamentos' });
  const d = el({ 'data-numero': 'barras.pontos-de-conflito.itens.3.valor', 'data-fonte': 'causas' });
  const e = el({ 'data-numero': 'cenas.ramos.cenarios.semaforo4.atraso.contraBase.dif', 'data-fonte': 'cruzamentos' });
  const doc = { querySelectorAll: (s) => (s === '[data-numero]' ? [a, b, c, d, e] : []) };
  assert.equal(MC.preencherNumeros(doc, { cruzamentos: CR, causas: CD }), 4);
  assert.equal(a.textContent, '+' + G.num(CR.cenas.rotatoria.cenarios.colados.viagem.contraBase.dif, 1));
  assert.equal(b.textContent, G.num(CR.cenas.rotatoria.cenarios.longe.anelParado.media, 3), 'uma casa a mais quando daria zero');
  assert.equal(c.textContent, String(CR.sorteios));
  assert.equal(d.textContent, '168', 'causas-dados.js: item da lista achado pelo id');
  assert.equal(e.textContent, '', 'a base não tem diferença: fica o que estava');
  assert.equal(MC.ler(CD, 'barras.pontos-de-conflito.itens.1.valor'), 32);
  assert.equal(MC.ler(CD, 'barras.__proto__'), undefined);
});

test('modelo: gráfico com data-fonte="cruzamentos" desenha barras dos cenários, com tabela e AVISO', () => {
  const attrs = { 'data-grafico': '', 'data-fonte': 'cruzamentos', 'data-cena': 'ramos', 'data-medida': 'atraso', 'data-itens': 'pare4|semaforo4|semaforo6|semaforo6Fechado', 'data-unidade': 's', 'data-titulo': 'x' };
  const g = { attrs, innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in attrs ? attrs[n] : null), hasAttribute: (n) => n in attrs };
  const s = MC.seriesCruzamentos(CR, g);
  assert.deepEqual(s.map((x) => x.nome), ['pare4', 'semaforo4', 'semaforo6', 'semaforo6Fechado'].map((k) => CR.cenas.ramos.cenarios[k].nome));
  for (const x of s) { assert.equal(x.tipo, 'simulado'); assert.match(x.marcacao, /ESTIMATIVA/); assert.ok(Number.isFinite(x.valor)); }
  const doc = { querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) };
  assert.equal(MC.desenharGraficos(doc, null, G, CR), 1, 'sem numeros-resultados.js, o gráfico das cenas novas sai');
  assert.match(g.innerHTML, /^<svg[\s\S]*<\/svg><div class="rolagem"><table class="tabela-grafico">/);
  assert.ok(g.innerHTML.includes(TF.AVISO));
  assert.ok(g.innerHTML.includes(G.num(CR.cenas.ramos.cenarios.semaforo6.atraso.media, 1)));
});

// Cenas Fila dupla e No gargalo: gargalos-resultados.js, lido só aqui (o arquivo é gerado na Tarefa 5 das cenas E e F).
const GR = () => require('./gargalos-resultados.js');
const elemento = (attrs) => ({ attrs, textContent: '', innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in attrs ? attrs[n] : null), hasAttribute: (n) => n in attrs });

test('modelo: data-fonte="gargalos" lê gargalos-resultados.js com as casas da medida', () => {
  const R = GR();
  const a = elemento({ 'data-numero': 'cenas.gargalo.cenarios.toda.filaNoPico.media', 'data-fonte': 'gargalos' });
  const b = elemento({ 'data-numero': 'cenas.filaDupla.cenarios.perto20.caixaBloqueada.contraBase.dif', 'data-fonte': 'gargalos', 'data-sinal': '' });
  const c = elemento({ 'data-numero': 'cenas.gargalo.cenarios.toda.teto', 'data-fonte': 'gargalos', 'data-casas': '1' });
  const d = elemento({ 'data-numero': 'cenas.ramos.cenarios.pare4.atraso.media', 'data-fonte': 'cruzamentos' });
  const doc = { querySelectorAll: (s) => (s === '[data-numero]' ? [a, b, c, d] : []) };
  assert.equal(MC.preencherNumeros(doc, { gargalos: R, cruzamentos: CR }), 4);
  assert.equal(a.textContent, G.num(R.cenas.gargalo.cenarios.toda.filaNoPico.media, 1));
  const dif = R.cenas.filaDupla.cenarios.perto20.caixaBloqueada.contraBase.dif;
  assert.equal(b.textContent, MC.formatar(dif, MC.casasCruzamentos(R, 'cenas.filaDupla.cenarios.perto20.caixaBloqueada.contraBase.dif', dif), { sinal: true }));
  assert.equal(c.textContent, '66,7');
  assert.equal(d.textContent, G.num(CR.cenas.ramos.cenarios.pare4.atraso.media, 1), 'a fonte cruzamentos segue igual');
});

test('modelo: gráfico com data-fonte="gargalos" desenha barras dos cenários, com tabela e AVISO', () => {
  const R = GR();
  const g = elemento({ 'data-grafico': '', 'data-fonte': 'gargalos', 'data-cena': 'gargalo', 'data-medida': 'filaNoPico', 'data-itens': 'toda|metade|nenhuma', 'data-titulo': 'x' });
  const s = MC.seriesCruzamentos(R, g);
  assert.deepEqual(s.map((x) => x.nome), ['toda', 'metade', 'nenhuma'].map((k) => R.cenas.gargalo.cenarios[k].nome));
  const doc = { querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) };
  assert.equal(MC.desenharGraficos(doc, null, G, null, R), 1, 'sem os outros arquivos, o gráfico do gargalo sai');
  assert.match(g.innerHTML, /^<svg[\s\S]*<\/svg><div class="rolagem"><table class="tabela-grafico">/);
  assert.ok(g.innerHTML.includes(TF.AVISO));
  assert.ok(g.innerHTML.includes(G.num(R.cenas.gargalo.cenarios.nenhuma.filaNoPico.media, 1)));
});

test('modelo: montar passa gargalos-resultados.js (window.GargalosResultados) aos números e ao gráfico', () => {
  const R = GR();
  const n = elemento({ 'data-numero': 'cenas.gargalo.cenarios.toda.filaNoPico.media', 'data-fonte': 'gargalos' });
  const g = elemento({ 'data-grafico': '', 'data-fonte': 'gargalos', 'data-cena': 'filaDupla', 'data-medida': 'viagem', 'data-itens': 'nao0|perto0|meio0' });
  const doc = { querySelectorAll: (q) => (q === '[data-numero]' ? [n] : q === '[data-grafico]' ? [g] : []) };
  const r = MC.montar({ document: doc, TempoFantasma: TF, Graficos: G, GargalosResultados: R }, 'gargalo');
  assert.deepEqual(r.erros, []);
  assert.equal(n.textContent, G.num(R.cenas.gargalo.cenarios.toda.filaNoPico.media, 1));
  assert.match(g.innerHTML, /<svg/);
});

// ------------------------------------------------------------ as duas páginas
for (const [arquivo, info] of Object.entries(PAGINAS)) {
  test(`${arquivo}: existe e, sem CSS, a ordem é cabeçalho, título, em 3 linhas, cena, cartão, gráfico, leitura e rodapé`, () => {
    assert.ok(existe(arquivo), arquivo);
    const html = ler(arquivo);
    const pos = (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, arquivo + ': falta ' + marca); return i; };
    const ordem = ['<header class="cabecalho"', '<h1', 'class="em-tres-linhas"', '<canvas id="cena"', 'class="cartao-resultado"', 'data-grafico', '<section class="secao"', '</main>', '<footer class="rodape"'];
    for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), arquivo + ': ' + ordem[k - 1] + ' antes de ' + ordem[k]);
  });

  test(`${arquivo}: em 3 linhas diz o que é, o que mostra e o que ainda não sabemos, sem número`, () => {
    const t = bloco(ler(arquivo), 'em-tres-linhas', 'ul');
    const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.equal(itens.length, 3);
    assert.match(itens[0], /^<strong>O que é:<\/strong>/);
    assert.match(itens[1], /^<strong>O que mostra:<\/strong>/);
    assert.match(itens[2], /^<strong>O que ainda não sabemos:<\/strong>/);
    assert.doesNotMatch(t, /\d/);
  });

  test(`${arquivo}: todo data-numero resolve para um número de cruzamentos-resultados.js ou de causas-dados.js`, () => {
    const html = ler(arquivo);
    const tags = [...html.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => atributos(m[0]));
    assert.ok(tags.length >= 5, arquivo);
    for (const a of tags) {
      assert.ok(['cruzamentos', 'causas'].includes(a['data-fonte']), a['data-numero'] + ': data-fonte cruzamentos ou causas');
      const x = MC.ler(FONTES[a['data-fonte']], a['data-numero']);
      assert.ok(typeof x === 'number' && Number.isFinite(x), 'caminho sem número: ' + a['data-numero']);
      if (a['data-fonte'] === 'cruzamentos') assert.ok(!('data-casas' in a), 'casas vêm da medida: ' + a['data-numero']);
    }
    // sem JS, só o traço: nenhum número à mão
    for (const m of html.matchAll(/data-numero="[^"]*"[^>]*>([^<]*)</g)) assert.equal(m[1], '–', m[0]);
    for (const f of ['cruzamentos-resultados.js', 'causas-dados.js']) {
      if (tags.some((a) => (f === 'causas-dados.js') === (a['data-fonte'] === 'causas'))) assert.match(html, new RegExp('<script src="' + f.replace('.', '\\.') + '"'), 'carrega ' + f);
    }
  });

  test(`${arquivo}: todo parâmetro escrito pela página (data-parametro) existe no PADRAO do modelo`, () => {
    const html = ler(arquivo);
    for (const m of html.matchAll(/data-parametro="([^"]+)"[^>]*>([^<]*)</g)) {
      const x = MC.ler(info.Modelo.PADRAO, m[1]);
      assert.ok(typeof x === 'number' && Number.isFinite(x), m[1]);
      assert.equal(m[2], '–', 'sem JS, o traço: ' + m[1]);
    }
  });

  test(`${arquivo}: cartão com o número do arquivo, marcação, selo Simulado, fonte e AVISO`, () => {
    const c = bloco(ler(arquivo), 'cartao-resultado', 'section');
    assert.match(c, /class="numero"[^>]*>\s*<span data-numero="cenas\.[a-z]+\.cenarios\.[A-Za-z0-9]+\.[a-zA-Z]+\.media" data-fonte="cruzamentos"/, 'o número grande vem do arquivo');
    assert.match(c, /class="marcacao"[^>]*>[^<]*ESTIMATIVA/);
    assert.match(c, /class="selo-simulado"/);
    assert.match(c, /experimentos-cruzamentos\.js/, 'fonte do número');
    const av = /<p class="aviso-cartao" data-aviso>([^<]*)<\/p>/.exec(c);
    assert.ok(av, 'AVISO no cartão');
    assert.equal(av[1], TF.AVISO);
    // os números do cartão, preenchidos como o modelo faz, com as casas da medida
    const els = [...c.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => { const a = atributos(m[0]); return { a, textContent: '', getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a }; });
    MC.preencherNumeros({ querySelectorAll: () => els }, FONTES);
    for (const e of els) {
      const caminho = e.a['data-numero'], x = MC.ler(FONTES[e.a['data-fonte']], caminho);
      if (e.a['data-fonte'] !== 'cruzamentos') continue;
      const t = G.num(x, casasEsperadas(caminho, x));
      assert.equal(e.textContent, ('data-sinal' in e.a && Number(x.toFixed(casasEsperadas(caminho, x))) > 0 ? '+' : '') + t, caminho);
    }
  });

  test(`${arquivo}: o rodapé tem Fontes e o AVISO de nucleo.js, escrito também sem JS`, () => {
    const html = ler(arquivo);
    const r = html.slice(html.indexOf('<footer class="rodape"'));
    assert.match(r, /<a href="fontes\.html">Fontes<\/a>/);
    const av = /<p class="aviso" data-aviso>([^<]*)<\/p>/.exec(r);
    assert.ok(av);
    assert.equal(av[1], TF.AVISO);
    for (const a of html.matchAll(/<([a-z]+)\b[^>]*\sdata-aviso\b[^>]*>([^<]*)<\/\1>/g)) assert.equal(a[2], TF.AVISO, 'AVISO escrito igual ao de nucleo.js');
  });

  test(`${arquivo}: o gráfico mostra todos os cenários da cena, com tabela e AVISO`, () => {
    const html = ler(arquivo);
    const tags = [...html.matchAll(/<div [^>]*data-grafico[^>]*>/g)].map((m) => atributos(m[0]));
    assert.equal(tags.length, 1, 'um gráfico de cenários');
    const a = tags[0];
    assert.equal(a['data-fonte'], 'cruzamentos');
    assert.equal(a['data-cena'], info.cena);
    const cena = CR.cenas[info.cena];
    assert.deepEqual(a['data-itens'].split('|').sort(), Object.keys(cena.cenarios).sort(), 'todos os cenários');
    const g = { a, innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a };
    assert.equal(MC.desenharGraficos({ querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) }, null, G, CR), 1);
    assert.match(g.innerHTML, /<table class="tabela-grafico">/);
    assert.ok(g.innerHTML.includes(TF.AVISO), 'AVISO no gráfico');
    for (const k of Object.keys(cena.cenarios)) assert.ok(g.innerHTML.includes(cena.cenarios[k].nome.replace(/&/g, '&amp;')), k);
    assert.match(html, /data-grafico[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
  });

  test(`${arquivo}: sem fetch nem XMLHttpRequest; dados por <script src>, na ordem certa, nada de fora`, () => {
    const html = ler(arquivo);
    assert.doesNotMatch(html, /fetch\(|XMLHttpRequest/);
    assert.doesNotMatch(html, /<script src="(https?:)?\/\/|<link [^>]*href="(https?:)?\/\//);
    const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
    for (const f of ['menu.js', 'junto.js', 'icones.js', 'nucleo.js', info.modelo, 'graficos.js', 'glossario.js', 'cruzamentos-resultados.js', 'modelo-cena.js']) {
      assert.ok(src.includes(f), arquivo + ' carrega ' + f);
      assert.ok(existe(f), f);
    }
    assert.ok(src.indexOf('nucleo.js') < src.indexOf(info.modelo), 'o modelo usa nucleo.js');
    assert.ok(src.indexOf('nucleo.js') < src.indexOf('graficos.js'));
    const chamada = /ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
    assert.ok(chamada);
    assert.equal(chamada[1], info.rota);
    assert.match(html, /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, '/);
  });

  test(`${arquivo}: os controles ficam em grupos com rótulo e ícone`, () => {
    const html = ler(arquivo);
    const grupos = [...html.matchAll(/<div class="grupo[^"]*" role="group" aria-label="([^"]+)">/g)];
    assert.ok(grupos.length >= 3, arquivo);
    for (const g of grupos) {
      const depois = html.slice(g.index + g[0].length, g.index + g[0].length + 200);
      assert.match(depois, /^\s*<span><span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>[^<]+<\/span>/, g[1]);
    }
    for (const m of html.matchAll(/data-icone="([a-z]+)"/g)) assert.ok(require('./icones.js').NOMES.includes(m[1]), m[1]);
  });

  test(`${arquivo}: nenhuma palavra manda avançar, arrancar ou entrar (no texto e nas frases do script)`, () => {
    const html = ler(arquivo).replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(html, MANDA);
    assert.doesNotMatch(html, /celular/i, 'nada sobre celular nesta cena');
  });

  test(`${arquivo}: nenhum número solto no resumo, no cartão, na legenda do gráfico e na leitura`, () => {
    const html = ler(arquivo);
    // "faixa de 95%" é a definição da faixa (como "Intervalo de 95%" nas outras cenas), não um resultado
    const semVivos = (s) => s.replace(/<span [^>]*data-(?:numero|parametro|nome-cenario|nome-base)[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '');
    const partes = [bloco(html, 'em-tres-linhas', 'ul'), bloco(html, 'cartao-resultado', 'section'), /<figcaption[\s\S]*?<\/figcaption>/.exec(html)[0], bloco(html, 'passos', 'ol')];
    for (const p of partes) assert.doesNotMatch(semVivos(p), /\d/, semVivos(p).slice(0, 120));
    // e nenhum número de resultado escrito à mão em lugar nenhum do texto visível
    const t = ' ' + visivel(html).replace(/<span [^>]*data-numero[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '') + ' ';
    const cena = CR.cenas[info.cena];
    for (const [k, c] of Object.entries(cena.cenarios)) {
      for (const m of cena.medidas) {
        const q = c[m.chave];
        for (const x of [q.media, q.de, q.ate].concat(q.contraBase ? [q.contraBase.dif, q.contraBase.de, q.contraBase.ate] : [])) {
          const s = G.num(Math.abs(x), m.casas);
          if (!/,/.test(s) && Math.abs(x) < 10) continue; // 0, 1, 4... aparecem como nome de opção
          assert.ok(!new RegExp('[^\\d,.]' + s.replace(/[.,]/g, '\\$&') + '[^\\d,]').test(t), k + '.' + m.chave + ': ' + s + ' escrito à mão');
        }
      }
    }
  });

  test(`${arquivo}: começa parada; anda só depois de "Começar"`, () => {
    const p = abrir(arquivo);
    const b = p.doc.querySelector('button[class="principal"]');
    assert.ok(b, 'botão principal');
    assert.match(b.textContent || /<button class="principal"[^>]*>([^<]+)</.exec(p.html)[1], /Começar/);
    assert.equal(p.quadros.length, 0, 'nenhum quadro pedido antes de Começar');
    assert.equal(p.criados.length, 1, 'o modelo da cena é criado parado');
    b.click();
    assert.ok(p.quadros.length >= 1, 'Começar pede quadros');
    rodarQuadros(p, 3);
    assert.ok(p.quadros.length >= 1, 'continua andando');
    b.click();
    rodarQuadros(p, 1);
    assert.equal(p.quadros.length, 0, 'Pausar para de pedir quadros');
    assert.ok(Number.isFinite(Number(String(p.porId.cTempo.textContent).replace(/\D/g, ''))), 'relógio da cena');
  });

  test(`${arquivo}: com prefers-reduced-motion, Começar avança aos saltos, sem animação`, () => {
    const html = ler(arquivo);
    assert.match(html, /prefers-reduced-motion: reduce/);
    assert.match(html, /IntersectionObserver/, 'para quando sai da tela');
  });

  test(`${arquivo}: os contadores ficam fora do desenho, cada um marcado com data-contador`, () => {
    const html = ler(arquivo);
    const cont = [...html.matchAll(/<div [^>]*data-contador[^>]*>/g)];
    assert.ok(cont.length >= 2);
    const canvas = html.indexOf('<canvas id="cena"');
    const fimCanvas = html.indexOf('</canvas>', canvas);
    for (const c of cont) assert.ok(c.index > fimCanvas, 'contador fora do canvas');
    assert.match(html, /<p class="aviso-cena" data-aviso>/, 'AVISO junto dos contadores ao vivo');
  });
}

// ------------------------------------------------------------ Muitos ramos: controles
test('ramos.html: chave de ramos e de controle; no 6, só semáforo; o cartão segue o cenário', () => {
  const p = abrir('ramos.html');
  const op = () => p.criados[p.criados.length - 1];
  assert.deepEqual(p.botoes.filter((b) => 'data-ramos' in b.attrs).map((b) => b.attrs['data-ramos']), ['4', '6', '6f']);
  assert.deepEqual(p.botoes.filter((b) => 'data-controle' in b.attrs).map((b) => b.attrs['data-controle']), ['pare', 'semaforo']);
  p.botao('data-ramos', '4').click();
  p.botao('data-controle', 'pare').click();
  assert.deepEqual([op().ramos, op().controle, op().fechado], [4, 'pare', null]);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.ramos.cenarios.pare4.')), p.cartao().join(' '));
  p.botao('data-controle', 'semaforo').click();
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.ramos.cenarios.semaforo4.')));
  const comBase = p.els.find((e) => e.hasAttribute('data-so-com-base'));
  assert.ok(comBase.hidden, 'a base não tem diferença para ela mesma');
  p.botao('data-controle', 'pare').click();
  p.botao('data-ramos', '6').click();
  assert.deepEqual([op().ramos, op().controle, op().fechado], [6, 'semaforo', null]);
  assert.ok(p.botao('data-controle', 'pare').disabled, 'no 6, PARE desligado');
  assert.deepEqual(p.ligados('data-controle'), ['semaforo']);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.ramos.cenarios.semaforo6.')));
  assert.equal(comBase.hidden, false);
  p.botao('data-ramos', '6f').click();
  assert.deepEqual([op().ramos, op().controle, op().fechado], [6, 'semaforo', CR.cenas.ramos.cenarios.semaforo6Fechado.opcoes.fechado]);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.ramos.cenarios.semaforo6Fechado.')));
  const nome = p.els.find((e) => e.hasAttribute('data-nome-cenario'));
  assert.equal(nome.textContent, CR.cenas.ramos.cenarios.semaforo6Fechado.nome);
  p.botao('data-ramos', '4').click();
  assert.equal(p.botao('data-controle', 'pare').disabled, false);
  // o número do cartão foi escrito com o valor do arquivo
  const grande = p.els.find((e) => e.getAttribute('data-campo') === 'atraso.media');
  assert.equal(grande.textContent, G.num(CR.cenas.ramos.cenarios[p.cartao()[0].split('.')[3]].atraso.media, 1));
  // o mapa de calor liga e desliga
  const calor = p.botoes.filter((b) => 'data-calor' in b.attrs);
  assert.equal(calor.length, 2);
  p.botao('data-calor', 'sim').click();
  assert.deepEqual(p.ligados('data-calor'), ['sim']);
  p.botao('data-calor', 'nao').click();
  assert.deepEqual(p.ligados('data-calor'), ['nao']);
});

test('ramos.html: os contadores de brecha e de verde útil, e a faixa cinza do tempo perdido em cada troca', () => {
  const p = abrir('ramos.html');
  assert.ok(p.porId.cEspera && p.porId.cVerde, 'contadores "tempo esperando brecha" e "verde útil neste ciclo"');
  assert.match(p.html, /Tempo parado na linha esperando brecha/);
  assert.match(p.html, /Verde útil neste ciclo/);
  assert.ok(p.porId.fita, 'a fita do ciclo');
  assert.match(p.html, /data-parametro="semaforo\.perdidoPorEstagio"/, 'o tempo perdido em cada troca vem de ramos.js');
  p.botao('data-ramos', '6').click();
  p.doc.querySelector('button[class="principal"]').click();
  rodarQuadros(p, 20);
  assert.match(p.porId.cVerde.textContent, /%/);
  assert.match(p.porId.cEspera.textContent, /s/);
  p.botao('data-ramos', '4').click();
  p.botao('data-controle', 'pare').click();
  assert.doesNotMatch(p.porId.cVerde.textContent, /\d/, 'com PARE não há ciclo');
});

// ------------------------------------------------------------ Na rotatória: controles
test('rotatoria.html: o deslizador "saem sem seta" tem 0, 25, 50 e 57,5% e muda o cenário mostrado', () => {
  const p = abrir('rotatoria.html');
  const d = p.porId.semSeta;
  assert.ok(d, 'deslizador #semSeta');
  assert.equal(d.attrs.type, 'range');
  assert.deepEqual([d.attrs.min, d.attrs.max, d.attrs.step, d.attrs.value], ['0', '3', '1', '0']);
  assert.match(p.html, /data-valores="0\|0\.25\|0\.5\|0\.575"/);
  const esperado = ['colados', 'coladosSemSeta25', 'coladosSemSeta50', 'coladosSemSeta575'];
  const rotulo = ['0%', '25%', '50%', '57,5%'];
  for (let i = 0; i < 4; i++) {
    d.value = String(i);
    d.disparar('input');
    assert.ok(p.cartao().every((c) => c.startsWith('cenas.rotatoria.cenarios.' + esperado[i] + '.')), esperado[i] + ': ' + p.cartao().join(' '));
    assert.equal(p.criados[p.criados.length - 1].semSeta, [0, 0.25, 0.5, 0.575][i]);
    assert.equal(p.porId.oSemSeta.textContent, rotulo[i]);
  }
  const nome = p.els.find((e) => e.hasAttribute('data-nome-cenario'));
  assert.equal(nome.textContent, CR.cenas.rotatoria.cenarios.coladosSemSeta575.nome);
});

test('rotatoria.html: vizinhos, dosador, só à direita e seta esquecida mudam a cena; o cartão mostra o cenário gerado', () => {
  const p = abrir('rotatoria.html');
  const op = () => p.criados[p.criados.length - 1];
  assert.deepEqual(p.botoes.filter((b) => 'data-vizinhos' in b.attrs).map((b) => b.attrs['data-vizinhos']), ['nenhum', 'colados', 'longe']);
  assert.equal(op().vizinhos, 'colados', 'começa com os vizinhos colados');
  p.botao('data-vizinhos', 'nenhum').click();
  assert.equal(op().vizinhos, 'nenhum');
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.rotatoria.cenarios.nenhum.')));
  assert.ok(p.els.find((e) => e.hasAttribute('data-so-com-base')).hidden);
  p.botao('data-vizinhos', 'longe').click();
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.rotatoria.cenarios.longe.')));
  p.botao('data-vizinhos', 'colados').click();
  p.botao('data-dosador', 'sim').click();
  assert.equal(op().dosador, true);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.rotatoria.cenarios.coladosDosador.')));
  p.botao('data-dosador', 'nao').click();
  p.botao('data-direita', 'sim').click();
  assert.equal(op().soDireita, true);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.rotatoria.cenarios.coladosSoDireita.')));
  // combinação sem cenário gerado: o cartão avisa que mostra o mais perto
  p.botao('data-dosador', 'sim').click();
  const nota = p.porId.notaCenario;
  assert.equal(nota.hidden, false, 'combinação fora dos cenários gerados');
  p.botao('data-dosador', 'nao').click();
  p.botao('data-direita', 'nao').click();
  assert.equal(nota.hidden, true);
  p.botao('data-esquecida', 'sim').click();
  assert.ok(op().setaEsquecida > 0, 'seta esquecida ligada');
  p.botao('data-esquecida', 'nao').click();
  assert.equal(op().setaEsquecida, 0);
});

test('rotatoria.html: contadores de anel parado, brecha desperdiçada e entrada que passa fome; texto de Cachoeiro e da seta', () => {
  const p = abrir('rotatoria.html');
  for (const id of ['cAnel', 'cBrechas', 'cSemSeta', 'cFome', 'cTempo']) assert.ok(p.porId[id], id);
  assert.match(p.html, /minutos de anel parado/i);
  assert.match(p.html, /entrada que passa fome/i);
  assert.match(p.html, /brecha desperdiçada/i);
  assert.ok(visivel(p.html).includes('inspirada num trevo de Cachoeiro de Itapemirim (ES), sem copiar o desenho'));
  const t = visivel(p.html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(t, /“o carro à frente sinalizou saída” é só informação/);
  assert.match(t, /nada manda entrar/);
  p.doc.querySelector('button[class="principal"]').click();
  rodarQuadros(p, 30);
  assert.match(p.porId.cAnel.textContent, /min/);
  assert.doesNotMatch(p.porId.cAnel.textContent + p.porId.cBrechas.textContent + p.porId.cFome.textContent, /NaN|undefined|Infinity/);
});
