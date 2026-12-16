// Testes da página "Semáforo que se ajusta" (sinal-ajusta.html, Tarefa 8 do corredor com transversais).
// A página segue o modelo das cenas (modelo-cena.js, como fila-dupla.html): resumo em 3 linhas, a cena vista de cima,
// os controles, o cartão do resultado, o gráfico dos cenários com tabela, a leitura e o rodapé com o AVISO. Os números
// do cartão, do gráfico e da leitura vêm de sinal-ajusta-resultados.js por data-numero (data-fonte="sinal-ajusta");
// nenhum é escrito à mão. Os controles rodam aqui com um documento de mentira (dublê), como em gargalos-tela.test.js.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');
const SR = require('./sinal-ajusta-resultados.js');
const G = require('./graficos.js');
const Menu = require('./menu.js');
const Junto = require('./junto.js');
const MC = require('./modelo-cena.js');
const AV = require('./avenida.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // o worktree grava CRLF
const existe = (nome) => fs.existsSync(path.join(__dirname, nome));
// Só o texto que a pessoa lê: sem <script>, <style> e comentários.
const visivel = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
// Nada manda avançar, arrancar ou entrar (CTB, art. 252; regra do projeto). A mesma régua de cruzamentos-tela.test.js.
const MANDA = /avance|avancem|arranque|arrancar rápido|saia antes|acelere|pode ir\b|pode entrar|pode avançar|entre agora|entre já|hora de entrar|siga em frente|vá agora/i;

const ARQ = 'sinal-ajusta.html';
const CENA = SR.cenas.sinalAjusta;
const DEMANDAS = Object.keys(CENA.condicoes);
const CENARIOS = Object.keys(CENA.condicoes[DEMANDAS[0]].cenarios);
const ORDEM = ['fixoHoje', 'fixoAviso', 'fixoProposto', 'coordenadoHoje', 'coordenadoAviso', 'coordenadoProposto', 'atuadoHoje', 'atuadoAviso', 'atuadoProposto'];
// Os data-numero que corredor.html tinha antes desta tarefa: o link novo não muda nenhum número.
const NUMEROS_DO_CORREDOR = [
  'cenas.corredor.condicoes.ondaVerde.casas.aviso100.atraso.dif', 'cenas.corredor.condicoes.ondaVerde.casas.hoje.atraso.media',
  'cenas.corredor.condicoes.ondaVerde.casas.aviso100.atraso.de', 'cenas.corredor.condicoes.ondaVerde.casas.aviso100.atraso.ate',
  'cenas.corredor.condicoes.ondaVerde.casas.conectados100.atraso.dif', 'cenas.corredor.dias'
];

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
// Parágrafos (e itens de lista) do texto visível, sem as marcas.
const paragrafos = (html) => [...visivel(html).matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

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
    get: (a, k) => (k in a ? a[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : () => {}),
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
function abrir(opcoes) {
  opcoes = opcoes || {};
  const html = ler(ARQ);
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
  const espiao = Object.assign({}, AV, { criarAvenida: (op) => { criados.push(op); return AV.criarAvenida(op); } });
  const janela = {
    document: doc, devicePixelRatio: 1, innerHeight: 800, innerWidth: 360,
    matchMedia: (q) => ({ matches: !!opcoes.reduz && /prefers-reduced-motion: reduce/.test(q), addEventListener() {} }), addEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '', color: '#000' }),
    TempoFantasma: TF, SinalAjustaResultados: SR, ModeloCena: MC, Graficos: G, AvenidaFantasma: espiao,
    requestAnimationFrame: (fn) => { quadros.push(fn); return quadros.length; }, cancelAnimationFrame() {}
  };
  const codigo = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join('\n;\n');
  new Function('window', 'document', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'getComputedStyle', codigo)(
    janela, doc, janela.requestAnimationFrame, janela.cancelAnimationFrame, () => 0, () => {}, janela.getComputedStyle);
  const botoes = els.filter((e) => e.tagName === 'BUTTON');
  return {
    html, doc, els, porId, criados, quadros, janela, botoes,
    botao: (attr, valor) => { const b = botoes.find((x) => x.attrs[attr] === valor); assert.ok(b, 'botão ' + attr + '=' + valor); return b; },
    ligados: (attr) => botoes.filter((b) => attr in b.attrs && b.attrs['aria-pressed'] === 'true').map((b) => b.attrs[attr]),
    cartao: () => els.filter((e) => e.hasAttribute('data-campo') || e.hasAttribute('data-campo-demanda')).map((e) => e.getAttribute('data-numero'))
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
const segundosDoRelogio = (s) => { const m = /(\d+):(\d\d)/.exec(String(s)); assert.ok(m, 'relógio: ' + s); return 60 * Number(m[1]) + Number(m[2]); };

// ------------------------------------------------------------ menu, página única e ligações
test('menu: Semáforo que se ajusta entra em Experimentar, logo depois de No corredor', () => {
  const i = Menu.PAGINAS.findIndex((p) => p.rota === 'corredor');
  assert.ok(i >= 0);
  assert.deepEqual(Menu.PAGINAS[i + 1], { rota: 'sinal-ajusta', arquivo: 'sinal-ajusta.html', titulo: 'Semáforo que se ajusta', grupo: 'Experimentar' });
  assert.equal(Junto.ROTAS['sinal-ajusta'], 'sinal-ajusta.html');
  assert.equal(Junto.rotaDe('sinal-ajusta.html'), 'sinal-ajusta');
});

test('tudo.html leva à página Semáforo que se ajusta, logo depois de No corredor', () => {
  const t = ler('tudo.html');
  const corredor = t.indexOf('<a href="#corredor" data-pagina="corredor.html">No corredor</a>');
  const nova = t.indexOf('<a href="#sinal-ajusta" data-pagina="sinal-ajusta.html">Semáforo que se ajusta</a>');
  assert.ok(corredor >= 0 && nova > corredor, 'na lista "Mais", depois de No corredor');
});

test('o <nav class="topo"> de todas as páginas leva a Semáforo que se ajusta, logo depois de No corredor', () => {
  const paginas = fs.readdirSync(__dirname).filter((f) => f.endsWith('.html') && ler(f).includes('<nav class="topo"'));
  assert.ok(paginas.length >= 12);
  for (const f of paginas) {
    const h = ler(f);
    const nav = h.slice(h.indexOf('<nav class="topo"'), h.indexOf('</nav>', h.indexOf('<nav class="topo"')));
    assert.match(nav, /<a href="corredor\.html"( aria-current="page")?>No corredor<\/a>\n\s*<a href="sinal-ajusta\.html"( aria-current="page")?>Semáforo que se ajusta<\/a>/, f);
  }
  assert.match(ler(ARQ), /<a href="sinal-ajusta\.html" aria-current="page">Semáforo que se ajusta<\/a>/);
});

test('corredor.html: um parágrafo leva a Semáforo que se ajusta, e os números da página são os de antes', () => {
  const html = ler('corredor.html');
  const ps = paragrafos(html);
  const p = ps.filter((x) => x.includes('Com duas faixas, carros entrando pelas ruas laterais e semáforo que se ajusta: veja Semáforo que se ajusta'));
  assert.equal(p.length, 1, 'o parágrafo do link');
  assert.match(html, /<a href="sinal-ajusta\.html">Semáforo que se ajusta<\/a>/);
  assert.deepEqual([...html.matchAll(/data-numero="([^"]+)"/g)].map((m) => m[1]), NUMEROS_DO_CORREDOR);
});

// ------------------------------------------------------------ a página
test(`${ARQ}: existe e, sem CSS, a ordem é cabeçalho, título, em 3 linhas, cena, cartão, gráfico, leitura e rodapé`, () => {
  assert.ok(existe(ARQ), ARQ);
  const html = ler(ARQ);
  const pos = (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, ARQ + ': falta ' + marca); return i; };
  const ordem = ['<header class="cabecalho"', '<h1', 'class="em-tres-linhas"', '<canvas id="cena"', 'class="cartao-resultado"', 'data-grafico', '<section class="secao"', '</main>', '<footer class="rodape"'];
  for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), ordem[k - 1] + ' antes de ' + ordem[k]);
  assert.match(html, /<nav class="topo"[^>]*>\s*<a href="tudo\.html#sinal-ajusta">/, 'o menu escrito leva à página única, nesta tela');
});

test(`${ARQ}: o resumo em 3 linhas: o aviso encurta a largada, o semáforo que se ajusta corta o verde para rua vazia, um não exclui o outro`, () => {
  const t = bloco(ler(ARQ), 'em-tres-linhas', 'ul');
  const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  assert.equal(itens.length, 3);
  assert.match(itens[0], /aviso/i);
  assert.match(itens[0], /largada/);
  assert.match(itens[1], /semáforo que se ajusta/i);
  assert.match(itens[1], /verde/);
  assert.match(itens[1], /rua vazia/);
  assert.match(itens[2], /um não exclui o outro/i);
  assert.doesNotMatch(t, /\d/, 'sem número no resumo');
});

test(`${ARQ}: todo data-numero resolve para um número de sinal-ajusta-resultados.js`, () => {
  const html = ler(ARQ);
  const tags = [...html.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => atributos(m[0]));
  assert.ok(tags.length >= 12, 'números do cartão e da leitura');
  for (const a of tags) {
    assert.equal(a['data-fonte'], 'sinal-ajusta', a['data-numero'] + ': data-fonte sinal-ajusta');
    const x = MC.ler(SR, a['data-numero']);
    assert.ok(typeof x === 'number' && Number.isFinite(x), 'caminho sem número: ' + a['data-numero']);
    assert.ok(!('data-casas' in a), 'casas vêm da medida: ' + a['data-numero']);
  }
  // sem JS, só o traço: nenhum número à mão
  for (const m of html.matchAll(/data-numero="[^"]*"[^>]*>([^<]*)</g)) assert.equal(m[1], '–', m[0]);
  assert.match(html, /<script src="sinal-ajusta-resultados\.js"/);
});

test(`${ARQ}: os campos do cartão existem em todo cenário e em toda demanda (os do atuado, só nos atuados)`, () => {
  const html = ler(ARQ);
  const c = bloco(html, 'cartao-resultado', 'section');
  const campos = [...c.matchAll(/<[a-z0-9]+\s[^>]*data-campo="[^"]*"[^>]*>/g)].map((m) => atributos(m[0]));
  assert.ok(campos.length >= 8);
  const nomes = campos.map((a) => a['data-campo']);
  for (const k of ['atrasoTotal.media', 'atrasoTotal.contraBase.dif', 'atrasoAvenida.media', 'esperaTransversal.media', 'paradas.media', 'cicloMedio.media']) assert.ok(nomes.includes(k), k);
  for (const d of DEMANDAS) {
    for (const k of CENARIOS) {
      for (const a of campos) {
        if (k.startsWith('fixo') && a['data-campo'].startsWith('cicloMedio')) continue;
        const caminho = `cenas.sinalAjusta.condicoes.${d}.cenarios.${k}.${a['data-campo']}`;
        const x = MC.ler(SR, caminho);
        assert.ok(typeof x === 'number' && Number.isFinite(x), caminho);
      }
    }
  }
  // o ciclo médio fica num trecho que some no tempo fixo, e a diferença contra a base some na própria base
  assert.match(c, /<span data-so-atuados>[^<]*<span data-numero="[^"]*cicloMedio\.media"/);
  assert.match(c, /<span data-so-com-base>/);
});

test(`${ARQ}: cartão com o número do arquivo, marcação, selo Simulado, fonte e AVISO`, () => {
  const c = bloco(ler(ARQ), 'cartao-resultado', 'section');
  assert.match(c, /class="numero"[^>]*>\s*<span data-numero="cenas\.sinalAjusta\.condicoes\.[a-z]+\.cenarios\.[A-Za-z]+\.atrasoTotal\.media" data-fonte="sinal-ajusta"/, 'o número grande vem do arquivo');
  assert.match(c, /class="marcacao"[^>]*>[^<]*ESTIMATIVA/);
  assert.match(c, /class="selo-simulado"/);
  assert.match(c, /experimentos-sinal-ajusta\.js/, 'fonte do número');
  const av = /<p class="aviso-cartao" data-aviso>([^<]*)<\/p>/.exec(c);
  assert.ok(av, 'AVISO no cartão');
  assert.equal(av[1], TF.AVISO);
});

test(`${ARQ}: o AVISO de nucleo.js na cena, no cartão, no gráfico, na legenda e no rodapé, escrito também sem JS`, () => {
  const html = ler(ARQ);
  const r = html.slice(html.indexOf('<footer class="rodape"'));
  assert.match(r, /<a href="fontes\.html">Fontes<\/a>/);
  const av = /<p class="aviso" data-aviso>([^<]*)<\/p>/.exec(r);
  assert.ok(av, 'AVISO no rodapé');
  assert.equal(av[1], TF.AVISO);
  assert.match(html, /<p class="aviso-cena" data-aviso>/, 'AVISO junto da cena');
  assert.match(bloco(html, 'legenda', 'ul'), /<li data-aviso>/, 'AVISO na legenda do desenho');
  assert.match(bloco(html, 'secao', 'section'), /<p class="aviso-cena" data-aviso>/, 'AVISO perto dos números da leitura');
  for (const a of html.matchAll(/<([a-z]+)\b[^>]*\sdata-aviso\b[^>]*>([^<]*)<\/\1>/g)) assert.equal(a[2], TF.AVISO, 'AVISO escrito igual ao de nucleo.js');
  assert.ok((html.match(/\sdata-aviso\b/g) || []).length >= 5);
  assert.equal(SR.aviso, TF.AVISO, 'o arquivo de números traz o mesmo AVISO');
});

test(`${ARQ}: o gráfico mostra o atraso das duas ruas nos nove cenários, agrupados por controle, com tabela e AVISO`, () => {
  const html = ler(ARQ);
  const tags = [...html.matchAll(/<div [^>]*data-grafico[^>]*>/g)].map((m) => atributos(m[0]));
  assert.equal(tags.length, 1, 'um gráfico de cenários');
  const a = tags[0];
  assert.equal(a['data-fonte'], 'sinal-ajusta');
  assert.equal(a['data-cena'], 'sinalAjusta');
  assert.equal(a['data-medida'], 'atrasoTotal');
  assert.ok(DEMANDAS.includes(a['data-condicao']), 'uma demanda do arquivo');
  assert.equal(a['data-itens'], ORDEM.join('|'));
  for (const d of DEMANDAS) {
    const g = { a: Object.assign({}, a, { 'data-condicao': d }), innerHTML: '', clientWidth: 700 };
    g.getAttribute = (n) => (n in g.a ? g.a[n] : null);
    g.hasAttribute = (n) => n in g.a;
    assert.equal(MC.desenharGraficos({ querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) }, null, G, null, null, SR), 1, d);
    assert.match(g.innerHTML, /<table class="tabela-grafico">/);
    assert.ok(g.innerHTML.includes(TF.AVISO), 'AVISO no gráfico');
    for (const k of ORDEM) assert.ok(g.innerHTML.includes(CENA.condicoes[d].cenarios[k].nome.replace(/&/g, '&amp;')), d + '.' + k);
  }
  assert.match(html, /data-grafico[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
});

test(`${ARQ}: sem fetch nem XMLHttpRequest; dados por <script src>, na ordem certa, nada de fora`, () => {
  const html = ler(ARQ);
  assert.doesNotMatch(html, /fetch\(|fetch\b|XMLHttpRequest/);
  assert.doesNotMatch(html, /<script src="(https?:)?\/\/|<link [^>]*href="(https?:)?\/\//);
  assert.doesNotMatch(html, /https?:\/\//, 'nenhum endereço de fora');
  const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  for (const f of ['menu.js', 'junto.js', 'icones.js', 'nucleo.js', 'corredor.js', 'avenida.js', 'graficos.js', 'glossario.js', 'sinal-ajusta-resultados.js', 'modelo-cena.js']) {
    assert.ok(src.includes(f), ARQ + ' carrega ' + f);
    assert.ok(existe(f), f);
  }
  assert.ok(src.indexOf('nucleo.js') < src.indexOf('corredor.js') && src.indexOf('corredor.js') < src.indexOf('avenida.js'), 'avenida.js usa nucleo.js e corredor.js');
  assert.ok(src.indexOf('sinal-ajusta-resultados.js') < src.indexOf('modelo-cena.js'));
  const chamada = /ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
  assert.ok(chamada);
  assert.equal(chamada[1], 'sinal-ajusta');
});

test(`${ARQ}: os controles ficam em grupos com rótulo e ícone: controle, ajuda e rua que cruza`, () => {
  const html = ler(ARQ);
  const grupos = [...html.matchAll(/<div class="grupo[^"]*" role="group" aria-label="([^"]+)">/g)];
  assert.ok(grupos.length >= 3);
  for (const g of grupos) {
    const depois = html.slice(g.index + g[0].length, g.index + g[0].length + 200);
    assert.match(depois, /^\s*<span><span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>[^<]+<\/span>/, g[1]);
  }
  for (const m of html.matchAll(/data-icone="([a-z]+)"/g)) assert.ok(require('./icones.js').NOMES.includes(m[1]), m[1]);
  for (const nome of ['Controle do semáforo', 'Ajuda ao motorista', 'Rua que cruza']) assert.ok(grupos.some((g) => g[1] === nome), nome);
  const valores = (attr) => [...html.matchAll(new RegExp('<button type="button" ' + attr + '="([a-z]+)"', 'g'))].map((m) => m[1]);
  assert.deepEqual(valores('data-controle'), ['fixo', 'coordenado', 'atuado']);
  assert.deepEqual(valores('data-ajuda'), ['hoje', 'aviso', 'proposto']);
  assert.deepEqual(valores('data-demanda'), DEMANDAS);
});

test(`${ARQ}: nada de "inteligente" nem de "substitui"; o controle se chama "semáforo que se ajusta (atuado)"`, () => {
  const html = ler(ARQ);
  assert.doesNotMatch(html, /inteligente/i);
  assert.doesNotMatch(html, /substitu/i);
  assert.match(visivel(html), /semáforo que se ajusta \(atuado\)/i);
});

test(`${ARQ}: todo "25%" ou "66%" vem com AFIRMAÇÃO DE FORNECEDOR ou SÓ TRECHO, depois das avaliações independentes`, () => {
  const html = ler(ARQ);
  const ps = paragrafos(html);
  const fornecedor = ps.filter((p) => /\b(25|66)\s*%/.test(p));
  assert.ok(fornecedor.length >= 1, 'o parágrafo das avaliações reais');
  for (const p of fornecedor) {
    assert.match(p, /AFIRMAÇÃO DE FORNECEDOR|SÓ TRECHO/, p.slice(0, 160));
    // as avaliações independentes vêm antes, no mesmo parágrafo, com os casos de piora
    const i10 = p.search(/10\s*%\s*a\s*20\s*%/), i25 = p.search(/\b(25|66)\s*%/);
    assert.ok(i10 >= 0 && i10 < i25, 'de 10% a 20% antes de 25% a 66%: ' + p.slice(0, 160));
    assert.match(p, /pior/);
    assert.match(p, /INFERÊNCIA/);
  }
  assert.doesNotMatch(visivel(html).replace(/<[^>]+>/g, ' '), /\b25\s*%\s*dos carros/, 'o proposto se escreve sem 25%, para não se confundir com o número de quem vende');
});

test(`${ARQ}: nenhuma palavra manda avançar, arrancar ou entrar; o aviso só conta o que já aconteceu`, () => {
  const html = ler(ARQ).replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(html, MANDA, 'no texto e nas frases do script');
  assert.doesNotMatch(html, /\bart(igo)?\.?\s*\d/i, 'nenhum número de artigo do CTB');
  const ps = paragrafos(html);
  assert.ok(ps.some((p) => /o sinal abriu/.test(p) && /não prevê/.test(p) && /contagem regressiva/.test(p) && /motorista decide/.test(p)), 'o aviso não prevê o verde');
});

test(`${ARQ}: textos fixos: o que o modelo não tem, privacidade do laço e o custo "a preencher"`, () => {
  const ps = paragrafos(ler(ARQ));
  const limites = ps.filter((p) => /^O que este modelo não tem/.test(p));
  assert.equal(limites.length, 1, 'parágrafo "O que este modelo não tem"');
  for (const r of [/adaptativo de rede/, /conversão à esquerda/, /pedestres/, /detector/, /falh/, /sem quadra/]) assert.match(limites[0], r);
  const priv = ps.filter((p) => /laço/.test(p) && /conta carros/.test(p));
  assert.ok(priv.length >= 1, 'parágrafo de privacidade');
  assert.ok(priv.some((p) => /não guarda/.test(p) && /placa/.test(p) && /rosto/.test(p) && /rota/.test(p)), 'nada de placa, rosto ou rota');
  assert.ok(ps.some((p) => /nuvem/.test(p) && /“a preencher”/.test(p)), 'custo de ligar o semáforo à nuvem: a preencher');
});

test(`${ARQ}: parâmetros do atuado vêm de AV.CONTROLE (data-parametro), com o traço sem JS`, () => {
  const html = ler(ARQ);
  const achados = [...html.matchAll(/data-parametro="([^"]+)"[^>]*>([^<]*)</g)];
  assert.ok(achados.length >= 6, 'laço, passagem, mínimos e máximos');
  for (const m of achados) {
    const x = MC.ler(AV.CONTROLE, m[1]);
    assert.ok(typeof x === 'number' && Number.isFinite(x), m[1]);
    assert.equal(m[2], '–', 'sem JS, o traço: ' + m[1]);
  }
});

test(`${ARQ}: as três hipóteses do desenho, com o texto do arquivo e o veredito preenchido pela página`, () => {
  const html = ler(ARQ);
  const p = abrir();
  for (const h of SR.hipoteses) {
    assert.ok(html.includes(h.texto), h.chave + ': texto igual ao do arquivo');
    const el = p.els.find((e) => e.getAttribute('data-veredito') === h.chave);
    assert.ok(el, h.chave + ': lugar do veredito');
    assert.equal(el.textContent, h.veredito, h.chave);
  }
  for (const m of html.matchAll(/data-veredito="[^"]*"[^>]*>([^<]*)</g)) assert.equal(m[1], '–', 'sem JS, o traço');
});

test(`${ARQ}: nenhum número solto no resumo, no cartão, na legenda do gráfico e na leitura`, () => {
  const html = ler(ARQ);
  // "faixa de 95%" é a definição da faixa, não um resultado
  const semVivos = (s) => s.replace(/<span [^>]*data-(?:numero|parametro|nome-cenario|nome-demanda|veredito)[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '');
  const partes = [bloco(html, 'em-tres-linhas', 'ul'), bloco(html, 'cartao-resultado', 'section'), /<figcaption[\s\S]*?<\/figcaption>/.exec(html)[0], bloco(html, 'passos', 'ol')];
  for (const p of partes) assert.doesNotMatch(semVivos(p), /\d/, semVivos(p).slice(0, 160));
});

// ------------------------------------------------------------ a cena ao vivo e os controles
test(`${ARQ}: a cena abre parada, com uma avenida do cenário escolhido e o cartão do mesmo cenário`, () => {
  const p = abrir();
  assert.equal(p.criados.length, 1, 'uma avenida ao abrir');
  assert.equal(p.quadros.length, 0, 'parada: nenhum quadro pedido antes de Começar');
  assert.equal(p.porId.btComecar.textContent, 'Começar');
  const op = p.criados[0];
  const d = p.ligados('data-demanda')[0], ctl = p.ligados('data-controle')[0], aj = p.ligados('data-ajuda')[0];
  const k = ctl + aj[0].toUpperCase() + aj.slice(1);
  const c = CENA.condicoes[d].cenarios[k];
  assert.ok(c, 'cenário ligado: ' + d + '.' + k);
  assert.equal(op.travessia, true);
  assert.equal(op.travessiaPorHora, CENA.condicoes[d].porHora);
  for (const [nome, v] of Object.entries(c.opcoes)) assert.equal(op[nome], v, nome);
  for (const caminho of p.cartao()) assert.ok(caminho.startsWith('cenas.sinalAjusta.condicoes.' + d + '.'), caminho);
  assert.ok(p.cartao().some((x) => x === `cenas.sinalAjusta.condicoes.${d}.cenarios.${k}.atrasoTotal.media`));
  const nome = p.els.find((e) => e.hasAttribute('data-nome-cenario'));
  assert.equal(nome.textContent, c.nome);
  assert.ok(op.medido <= 1800, 'rodada curta no navegador');
});

test(`${ARQ}: cada botão troca a avenida, o cartão e o gráfico para o cenário escolhido`, () => {
  const p = abrir();
  for (const d of DEMANDAS) {
    p.botao('data-demanda', d).click();
    for (const ctl of ['fixo', 'coordenado', 'atuado']) {
      p.botao('data-controle', ctl).click();
      for (const aj of ['hoje', 'aviso', 'proposto']) {
        p.botao('data-ajuda', aj).click();
        const k = ctl + aj[0].toUpperCase() + aj.slice(1), c = CENA.condicoes[d].cenarios[k];
        const op = p.criados[p.criados.length - 1];
        assert.equal(op.controle, c.opcoes.controle, k);
        assert.equal(op.fracaoAviso || 0, c.opcoes.fracaoAviso || 0, k);
        assert.equal(op.fracaoConectados || 0, c.opcoes.fracaoConectados || 0, k);
        assert.equal(op.travessiaPorHora, CENA.condicoes[d].porHora, k);
        assert.deepEqual(p.ligados('data-controle'), [ctl]);
        assert.deepEqual(p.ligados('data-ajuda'), [aj]);
        assert.deepEqual(p.ligados('data-demanda'), [d]);
        assert.ok(p.cartao().includes(`cenas.sinalAjusta.condicoes.${d}.cenarios.${k}.atrasoTotal.media`), k);
        const base = p.els.find((e) => e.hasAttribute('data-so-com-base'));
        assert.equal(base.hidden, k === CENA.base, k + ': a diferença contra a base some na própria base');
        const ciclo = p.els.find((e) => e.hasAttribute('data-so-atuados'));
        assert.equal(ciclo.hidden, ctl === 'fixo', k + ': o ciclo médio só nos atuados');
        const g = p.els.find((e) => e.hasAttribute('data-grafico'));
        assert.equal(g.getAttribute('data-condicao'), d, 'o gráfico segue a demanda');
      }
    }
  }
});

test(`${ARQ}: Começar anda a cena e conta o relógio; Recomeçar volta ao começo`, () => {
  const p = abrir();
  p.porId.btComecar.click();
  assert.equal(p.porId.btComecar.textContent, 'Pausar');
  rodarQuadros(p, 3);
  const t = segundosDoRelogio(p.porId.cTempo.textContent);
  assert.ok(t > 0, 'o relógio andou: ' + p.porId.cTempo.textContent);
  p.porId.btRecomecar.click();
  assert.equal(segundosDoRelogio(p.porId.cTempo.textContent), 0);
});

test(`${ARQ}: com movimento reduzido, o botão avança um minuto por toque, sem animação`, () => {
  const p = abrir({ reduz: true });
  assert.equal(p.porId.btComecar.textContent, 'Avançar um minuto');
  p.porId.btComecar.click();
  assert.equal(p.quadros.length, 0);
  assert.equal(segundosDoRelogio(p.porId.cTempo.textContent), 60);
});

test(`${ARQ}: os contadores ficam fora do desenho, embaixo dele`, () => {
  const html = ler(ARQ);
  const quadro = bloco(html, 'cena-quadro', 'div');
  assert.doesNotMatch(quadro, /data-contador/);
  assert.ok(html.indexOf('class="contadores"') > html.indexOf('class="cena-quadro"'));
  assert.ok((html.match(/data-contador/g) || []).length >= 3);
});

// ------------------------------------------------------------ onda de correção final
test(`${ARQ}: quando a cena acaba, o botão vira "Ver de novo" e recomeça, com e sem movimento reduzido`, () => {
  const r = abrir({ reduz: true });
  for (let i = 0; i < 40 && r.porId.btComecar.textContent !== 'Ver de novo'; i++) r.porId.btComecar.click();
  assert.equal(r.porId.btComecar.textContent, 'Ver de novo', 'movimento reduzido: o fim da cena');
  const antes = r.criados.length;
  r.porId.btComecar.click();
  assert.equal(r.criados.length, antes + 1, 'movimento reduzido: uma avenida nova');
  assert.equal(segundosDoRelogio(r.porId.cTempo.textContent), 0);
  assert.equal(r.porId.btComecar.textContent, 'Avançar um minuto');

  const p = abrir();
  p.botao('data-vel', '10').click();
  p.porId.btComecar.click();
  rodarQuadros(p, 200);
  assert.equal(p.porId.btComecar.textContent, 'Ver de novo', 'com animação: o fim da cena');
  const n = p.criados.length;
  p.porId.btComecar.click();
  assert.equal(p.criados.length, n + 1, 'com animação: uma avenida nova');
  assert.equal(p.porId.btComecar.textContent, 'Pausar', 'com animação: recomeça andando');
});

test(`${ARQ}: a regra do veredito não é dada como registrada no desenho; a página diz quando ela foi escrita`, () => {
  const ps = paragrafos(ler(ARQ));
  assert.ok(!ps.some((p) => /regra de cada veredito foram registradas no desenho/.test(p)), 'a regra não estava no desenho');
  assert.ok(ps.some((p) => /hipóteses foram registradas no desenho antes de rodar \(HIPÓTESE\)/.test(p) &&
    /regra de cada veredito foi escrita no gerador antes da rodada completa/.test(p) && /ESCOLHA DO PROJETO/.test(p)));
});

test(`${ARQ}: H2 não confirmada traz o porquê; o verde e o ciclo do tempo fixo vêm de AV.PADRAO (data-padrao)`, () => {
  const html = ler(ARQ);
  const achados = [...html.matchAll(/data-padrao="([^"]+)"[^>]*>([^<]*)</g)];
  assert.deepEqual(achados.map((m) => m[1]).sort(), ['semaforo.ciclo', 'semaforo.verde']);
  for (const m of achados) assert.equal(m[2], '–', 'sem JS, o traço: ' + m[1]);
  const p = abrir();
  const h2 = SR.hipoteses.find((h) => h.chave === 'H2');
  const porque = p.els.find((e) => e.getAttribute('data-por-que') === 'H2');
  assert.ok(porque, 'o porquê de H2');
  assert.equal(porque.hidden, h2.veredito === 'confirmada', 'só aparece se H2 não se confirmou');
  const v = p.els.filter((e) => e.hasAttribute('data-padrao'));
  assert.deepEqual(v.map((e) => e.textContent).sort(), [String(AV.PADRAO.semaforo.ciclo), String(AV.PADRAO.semaforo.verde)].sort());
  const txt = paragrafos(html).find((t) => /Não se confirmou porque/.test(t));
  assert.ok(txt, 'frase do porquê');
  assert.match(txt, /ESCOLHA DO PROJETO/);
  assert.match(txt, /INFERÊNCIA/);
  assert.match(txt, /RESULTADOS-SINAL-AJUSTA\.md/);
});

test(`${ARQ}: a janela fixa da rua que cruza é ESCOLHA DO PROJETO; só o efeito no ganho é INFERÊNCIA`, () => {
  const ps = paragrafos(ler(ARQ));
  const p = ps.find((t) => /^O semáforo que se ajusta corta o verde/.test(t));
  assert.ok(p);
  assert.match(p, /a mesma janela com pouca ou com muita gente \(ESCOLHA DO PROJETO\)/);
  assert.match(p, /o ganho é grande aqui por causa disso \(INFERÊNCIA\)/);
});

test(`${ARQ}: a luz da avenida e a da rua que cruza têm formas e legendas separadas`, () => {
  const leg = bloco(ler(ARQ), 'legenda', 'ul');
  assert.match(leg, /Luz da avenida/);
  assert.match(leg, /Luz da rua que cruza/);
  assert.doesNotMatch(leg, /Luz do semáforo \(vermelho, amarelo ou verde\)/);
});

test(`${ARQ}: o ACS Lite não vira "CONFIRMADO" de piora em Gahanna; é material do próprio programa, não independente`, () => {
  const ps = paragrafos(ler(ARQ));
  assert.ok(!ps.some((p) => /Gahanna/.test(p)), 'Gahanna só aparece ligada a piora numa INFERÊNCIA da nota');
  const lim = ps.find((p) => /^O que este modelo não tem/.test(p));
  assert.match(lim, /ACS Lite/);
  assert.match(lim, /não independente/);
});

test(`${ARQ}: o texto visível não cita arquivos que não vão ao público (estudo, desenho)`, () => {
  const txt = visivel(ler(ARQ)).replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(txt, /docs\/ESTUDO\.md/);
  assert.doesNotMatch(txt, /desenho, (risco|decisão)/);
});

// ============================================================ Tarefa 9 do corredor com transversais: integração
// O artigo, o mapa e a cópia privada levam à página nova; o mapa diz a pergunta que ela responde. Nenhum número
// escrito à mão nos cartões, nada que mande avançar e nada de "inteligente".
const textoDe = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// A frase do porquê de H2 é fixa na página e os números ao lado vêm do arquivo gerado: se uma rodada nova
// inverter a relação, a página diria o contrário dos próprios números. O teste prende a frase aos números.
test(`${ARQ}: a frase "só perde para o coordenado" do porquê de H2 bate com os números gerados`, () => {
  const t = visivel(ler(ARQ));
  const c = CENA.condicoes.muita.cenarios;
  if (/Ele só perde para o coordenado/.test(t)) {
    assert.ok(c.atuadoHoje.atrasoAvenida.media > c.coordenadoHoje.atrasoAvenida.media,
      `isolado ${c.atuadoHoje.atrasoAvenida.media} s contra coordenado ${c.coordenadoHoje.atrasoAvenida.media} s: rode node simulador/experimentos-sinal-ajusta.js 8 e reescreva a frase`);
    assert.ok(c.atuadoHoje.atrasoAvenida.media < c.fixoHoje.atrasoAvenida.media, 'o isolado também perderia do tempo fixo: a frase não vale');
  }
  // "não saturam": a espera de quem atravessa no tempo fixo fica perto da de pouca demanda (menos de 1,5 vez)
  const pouca = CENA.condicoes.pouca.cenarios.fixoHoje.esperaTransversal.media, muita = c.fixoHoje.esperaTransversal.media;
  assert.ok(muita < 1.5 * pouca, `espera na rua que cruza: ${pouca} s com pouca, ${muita} s com muita demanda`);
});

test('artigo: o cartão de Semáforo que se ajusta em "Experimentar" leva à página do menu, com frase curta sem número', () => {
  const art = ler('artigo.html');
  const ini = art.indexOf('<section id="experimentar"');
  const exp = art.slice(ini, art.indexOf('</section>', ini));
  const c = /<li><a href="sinal-ajusta\.html">([\s\S]*?)<\/a><\/li>/.exec(exp);
  assert.ok(c, 'falta o cartão de sinal-ajusta.html no artigo');
  assert.ok(Menu.PAGINAS.some((p) => p.arquivo === 'sinal-ajusta.html' && p.grupo === 'Experimentar'), 'no menu único');
  assert.match(c[1], /<strong>Semáforo que se ajusta<\/strong>/);
  assert.match(c[1], /<span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>/);
  const frase = /<\/strong><span>([\s\S]*?)<\/span>/.exec(c[1]);
  assert.ok(frase, 'frase do cartão');
  assert.ok(textoDe(frase[1]).split(' ').length <= 20, 'frase curta');
  assert.doesNotMatch(textoDe(c[1]), /\d/, 'nenhum número escrito à mão no cartão');
  assert.doesNotMatch(textoDe(c[1]), MANDA);
  assert.doesNotMatch(textoDe(c[1]), /inteligente|substitu/i);
});

test('mapa.html: Semáforo que se ajusta, interativo, com a pergunta que responde', () => {
  const mapa = ler('mapa.html');
  const main = mapa.slice(mapa.indexOf('<main'), mapa.indexOf('</main>'));
  const li = /<li><a href="sinal-ajusta\.html">([\s\S]*?)<\/a><\/li>/.exec(main);
  assert.ok(li, 'falta o cartão de sinal-ajusta.html no mapa');
  assert.match(li[1], /<strong>Semáforo que se ajusta<\/strong><em>interativo<\/em>/);
  assert.ok(li[1].includes('<span class="pergunta"><b>Responde:</b> aviso, semáforo que se ajusta ou os dois: o que tira mais atraso num corredor?</span>'),
    'a pergunta do mapa');
  assert.doesNotMatch(textoDe(li[1]), /\d/, 'nenhum número escrito à mão no mapa');
  assert.doesNotMatch(textoDe(li[1]), MANDA);
  assert.doesNotMatch(textoDe(li[1]), /inteligente|substitu/i);
});

// ferramentas/montar_artefato.py não vai ao repositório público: lá, este teste pula.
const MONTAR_ARTEFATO_SA = path.join(__dirname, '..', 'ferramentas', 'montar_artefato.py');
test('montar_artefato copia os números e o modelo da página Semáforo que se ajusta', { skip: !fs.existsSync(MONTAR_ARTEFATO_SA) }, () => {
  const s = fs.readFileSync(MONTAR_ARTEFATO_SA, 'utf8');
  for (const f of ['sinal-ajusta-resultados.js', 'avenida.js', 'modelo-cena.js']) assert.ok(s.includes('"' + f + '"'), f);
});
