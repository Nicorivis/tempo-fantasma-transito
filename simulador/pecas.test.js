// Testes das peças comuns do site: menu único (menu.js), ícones (icones.js), gráficos (graficos.js) e glossário (glossario.js).
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const paginasHtml = fs.readdirSync(__dirname).filter((f) => f.endsWith('.html'));

const Menu = require('./menu.js');
const Junto = require('./junto.js');
const Icones = require('./icones.js');
const Graficos = require('./graficos.js');
const Glossario = require('./glossario.js');
const { AVISO } = require('./nucleo.js');

// ---------------------------------------------------------------------------
// Documento de mentira: o mínimo de DOM que menu.js e glossario.js usam.
// Seletores aceitos: tag, .classe, [atributo], [atributo="valor"], combinados e separados por vírgula.
function criarDocumento() {
  const doc = { activeElement: null, ouvintes: {} };
  function Elemento(tag) {
    this.tagName = tag.toUpperCase();
    this.atributos = {};
    this.filhos = [];
    this.parentNode = null;
    this.ouvintes = {};
    this.texto = '';
    this.ownerDocument = doc;
  }
  Elemento.prototype = {
    setAttribute(n, v) { this.atributos[n] = String(v); },
    getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.atributos, n) ? this.atributos[n] : null; },
    hasAttribute(n) { return Object.prototype.hasOwnProperty.call(this.atributos, n); },
    removeAttribute(n) { delete this.atributos[n]; },
    get id() { return this.getAttribute('id') || ''; },
    set id(v) { this.setAttribute('id', v); },
    get className() { return this.getAttribute('class') || ''; },
    set className(v) { this.setAttribute('class', v); },
    get hidden() { return this.hasAttribute('hidden'); },
    set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); },
    get classList() {
      const el = this;
      const lista = () => el.className.split(/\s+/).filter(Boolean);
      return {
        add(c) { if (!lista().includes(c)) el.className = lista().concat(c).join(' '); },
        remove(c) { el.className = lista().filter((x) => x !== c).join(' '); },
        contains(c) { return lista().includes(c); },
      };
    },
    get children() { return this.filhos.filter((f) => f instanceof Elemento); },
    get firstChild() { return this.filhos[0] || null; },
    get nextSibling() { const p = this.parentNode; return p && p.filhos ? p.filhos[p.filhos.indexOf(this) + 1] || null : null; },
    get textContent() { return this.filhos.length ? this.filhos.map((f) => f.textContent).join('') : this.texto; },
    set textContent(v) { this.filhos.forEach((f) => { f.parentNode = null; }); this.filhos = []; this.texto = String(v); },
    appendChild(f) { if (f.parentNode) f.parentNode.removeChild(f); if (this.texto) { this.filhos.push(texto(this.texto)); this.texto = ''; } f.parentNode = this; this.filhos.push(f); return f; },
    insertBefore(f, ref) { if (!ref) return this.appendChild(f); if (f.parentNode) f.parentNode.removeChild(f); f.parentNode = this; this.filhos.splice(this.filhos.indexOf(ref), 0, f); return f; },
    removeChild(f) { this.filhos.splice(this.filhos.indexOf(f), 1); f.parentNode = null; return f; },
    replaceChild(novo, velho) { this.insertBefore(novo, velho); this.removeChild(velho); return velho; },
    addEventListener(t, fn) { (this.ouvintes[t] = this.ouvintes[t] || []).push(fn); },
    removeEventListener(t, fn) { this.ouvintes[t] = (this.ouvintes[t] || []).filter((x) => x !== fn); },
    focus() { doc.activeElement = this; },
    contains(outro) { for (let e = outro; e; e = e.parentNode) if (e === this) return true; return false; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) { const r = []; descer(this, (e) => { if (casa(e, sel)) r.push(e); }); return r; },
  };
  function texto(t) { return { textContent: t, parentNode: null }; }
  function descer(raiz, fn) { for (const f of raiz.children) { fn(f); descer(f, fn); } }
  function casaUm(e, s) {
    const m = /^([a-z0-9]*)((?:\.[\w-]+)*)((?:\[[\w-]+(?:="[^"]*")?\])*)$/i.exec(s.trim());
    if (!m) throw new Error('seletor não suportado no teste: ' + s);
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const c of m[2].split('.').filter(Boolean)) if (!e.classList.contains(c)) return false;
    for (const a of m[3].match(/\[[^\]]+\]/g) || []) {
      const [, n, v] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(a);
      if (!e.hasAttribute(n) || (v !== undefined && e.getAttribute(n) !== v)) return false;
    }
    return true;
  }
  function casa(e, sel) { return sel.split(',').some((s) => casaUm(e, s)); }

  doc.createElement = (tag) => new Elemento(tag);
  doc.createTextNode = (t) => texto(t);
  doc.documentElement = new Elemento('html');
  doc.body = new Elemento('body');
  doc.documentElement.appendChild(doc.body);
  doc.documentElement.parentNode = doc;
  doc.querySelector = (s) => doc.documentElement.querySelector(s);
  doc.querySelectorAll = (s) => doc.documentElement.querySelectorAll(s);
  doc.getElementById = (id) => doc.documentElement.querySelectorAll('[id="' + id + '"]')[0] || null;
  doc.addEventListener = (t, fn) => { (doc.ouvintes[t] = doc.ouvintes[t] || []).push(fn); };
  doc.removeEventListener = (t, fn) => { doc.ouvintes[t] = (doc.ouvintes[t] || []).filter((x) => x !== fn); };
  // evento que sobe do alvo até o documento, como no navegador
  doc.disparar = (alvo, tipo, extra) => {
    const ev = Object.assign({ type: tipo, target: alvo, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.parado = true; } }, extra);
    for (let e = alvo; e && !ev.parado; e = e.parentNode) (e.ouvintes && e.ouvintes[tipo] || []).slice().forEach((fn) => fn.call(e, ev));
    return ev;
  };
  return doc;
}

// ---------------------------------------------------------------------------
// Menu único
test('menu: cada rota da página única (Junto.ROTAS) está no menu, com o mesmo arquivo', () => {
  for (const [rota, arquivo] of Object.entries(Junto.ROTAS)) {
    const p = Menu.PAGINAS.find((x) => x.rota === rota);
    assert.ok(p, rota);
    assert.equal(p.arquivo, arquivo, rota);
  }
});

test('menu: junto.js lê a lista do menu; fora dela só ficam as páginas que abrem sozinhas (artigo e Fontes)', () => {
  const dentro = Menu.PAGINAS.filter((p) => !p.foraDoTudo);
  assert.deepEqual(Object.keys(Junto.ROTAS).sort(), dentro.map((p) => p.rota).sort());
  assert.deepEqual(Menu.PAGINAS.filter((p) => p.foraDoTudo).map((p) => p.rota).sort(), ['artigo', 'fontes']);
});

// Início é só um atalho para o artigo (Tarefa 10): fica fora do menu, como tudo.html.
const FORA_DO_MENU = ['tudo.html', 'inicio.html'];

test('menu: cada arquivo do menu existe, e toda página está no menu (menos tudo.html e o atalho Início)', () => {
  for (const p of Menu.PAGINAS) assert.ok(fs.existsSync(path.join(__dirname, p.arquivo)), p.arquivo);
  for (const f of paginasHtml.filter((x) => !FORA_DO_MENU.includes(x))) assert.ok(Menu.PAGINAS.some((p) => p.arquivo === f), 'falta no menu: ' + f);
});

test('menu: todas as páginas atuais mais artigo e Fontes, cada uma num dos quatro grupos', () => {
  const rotas = Menu.PAGINAS.map((p) => p.rota);
  assert.equal(new Set(rotas).size, rotas.length);
  assert.ok(rotas.includes('artigo') && rotas.includes('fontes'));
  for (const p of Menu.PAGINAS) {
    assert.ok(['Ler', 'Experimentar', 'Medir', 'Sobre'].includes(p.grupo), p.rota);
    assert.match(p.arquivo, /^[a-z-]+\.html$/);
    assert.ok(p.titulo && p.titulo.trim(), p.rota);
  }
  assert.equal(Menu.PAGINAS.length, Object.keys(Junto.ROTAS).length + 2);
});

// Sem JS vale o <nav class="topo"> escrito na página: ele traz a mesma lista do menu único (O artigo, Fontes e o
// cronômetro inclusive), na mesma ordem e com os mesmos nomes. Antes da lista pode vir um link para tudo.html.
test('menu: o <nav class="topo"> escrito em cada página é a lista do menu único, com a página atual marcada', () => {
  const esperado = Menu.PAGINAS.map((p) => p.arquivo + ' ' + p.titulo);
  const comNav = paginasHtml.filter((f) => ler(f).includes('<nav class="topo"'));
  assert.ok(comNav.length >= 12, 'páginas com o menu escrito: ' + comNav.join(', '));
  for (const f of comNav) {
    const h = ler(f);
    const nav = h.slice(h.indexOf('<nav class="topo"'), h.indexOf('</nav>', h.indexOf('<nav class="topo"')));
    const links = [...nav.matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
    assert.equal(links.length, (nav.match(/<a /g) || []).length, f + ': todo link do menu no mesmo formato');
    const lista = links.filter((m, i) => !(i === 0 && /^tudo\.html(#[a-z-]+)?$/.test(m[1])));
    assert.deepEqual(lista.map((m) => m[1] + ' ' + m[3]), esperado, f);
    const atual = links.filter((m) => m[2]).map((m) => m[1]);
    const daPagina = Menu.PAGINAS.some((p) => p.arquivo === f);
    assert.deepEqual(atual, daPagina ? [f] : [], f + ': página atual marcada');
  }
});

test('menu: nenhuma página leva ao atalho Início; o nome do site leva ao artigo', () => {
  for (const f of paginasHtml) {
    const h = ler(f);
    assert.doesNotMatch(h, /href="inicio\.html"/, f);
    assert.doesNotMatch(h, /href="tudo\.html#inicio"/, f + ': a tela Início saiu da página única');
    const nome = /<a class="nome-site" href="([^"]+)"/.exec(h);
    if (nome) assert.equal(nome[1], 'artigo.html', f);
  }
});

test('menu: toda página que carrega junto.js carrega menu.js antes', () => {
  for (const f of paginasHtml) {
    const h = ler(f), j = h.indexOf('<script src="junto.js">');
    if (j < 0) continue;
    const m = h.indexOf('<script src="menu.js"></script>');
    assert.ok(m >= 0 && m < j, f);
  }
});

function paginaComNav(classe) {
  const doc = criarDocumento();
  const nav = doc.createElement('nav');
  nav.className = classe;
  const a = doc.createElement('a'); a.setAttribute('href', 'tudo.html'); a.textContent = 'Tudo junto';
  nav.appendChild(a);
  doc.body.appendChild(nav);
  const main = doc.createElement('main'); doc.body.appendChild(main);
  return { doc, nav, main };
}

test('menu: montar troca o <nav class="menu"> da página pelo menu único, com a página atual marcada', () => {
  const { doc, nav, main } = paginaComNav('menu');
  const novo = Menu.montar(doc, 'estrada');
  assert.ok(novo);
  assert.equal(nav.parentNode, null, 'o menu antigo sai da página');
  assert.equal(doc.body.children[0], novo, 'o novo fica no mesmo lugar');
  assert.equal(doc.body.children[1], main);
  assert.equal(novo.tagName, 'NAV');
  assert.ok(novo.getAttribute('aria-label'));
  const links = novo.querySelectorAll('a');
  assert.deepEqual(links.map((a) => a.getAttribute('href')), Menu.PAGINAS.map((p) => p.arquivo));
  const atuais = links.filter((a) => a.getAttribute('aria-current') === 'page');
  assert.equal(atuais.length, 1);
  assert.equal(atuais[0].getAttribute('href'), 'estrada.html');
  for (const g of ['Ler', 'Experimentar', 'Medir', 'Sobre']) assert.ok(novo.textContent.includes(g), g);
});

test('menu: no celular é um botão "Menu" com aria-expanded, que abre, fecha e fecha com Esc', () => {
  const { doc } = paginaComNav('menu');
  const novo = Menu.montar(doc, 'semaforo');
  const botao = novo.querySelector('button');
  assert.equal(botao.textContent.trim(), 'Menu');
  assert.equal(botao.getAttribute('type'), 'button');
  assert.equal(botao.getAttribute('aria-expanded'), 'false');
  const lista = doc.getElementById(botao.getAttribute('aria-controls'));
  assert.ok(lista && novo.contains(lista), 'aria-controls aponta para a lista');
  doc.disparar(botao, 'click');
  assert.equal(botao.getAttribute('aria-expanded'), 'true');
  doc.disparar(botao, 'click');
  assert.equal(botao.getAttribute('aria-expanded'), 'false');
  doc.disparar(botao, 'click');
  const link = lista.querySelector('a');
  link.focus();
  doc.disparar(link, 'keydown', { key: 'Escape' });
  assert.equal(botao.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.activeElement, botao, 'o foco volta ao botão');
});

test('menu: também troca o <nav class="topo"> das páginas de hoje; sem menu na página, não faz nada', () => {
  const { doc, nav } = paginaComNav('topo');
  assert.ok(Menu.montar(doc, 'pico'));
  assert.equal(nav.parentNode, null);
  const vazio = criarDocumento();
  assert.equal(Menu.montar(vazio, 'pico'), null);
  const { doc: d2 } = paginaComNav('menu');
  const n2 = Menu.montar(d2, 'rota-que-nao-existe');
  assert.equal(n2.querySelectorAll('[aria-current="page"]').length, 0);
});

// ---------------------------------------------------------------------------
// Ícones
test('ícones: a lista de nomes', () => {
  assert.deepEqual(Icones.NOMES, ['semaforo', 'carro', 'moto', 'onibus', 'celular', 'conectado', 'onda', 'medido', 'simulado', 'fonte', 'relogio', 'alerta', 'autonomo']);
});

test('ícones: com rótulo é imagem com <title>; sem rótulo fica escondido do leitor de tela; nada de cor fixa', () => {
  for (const n of Icones.NOMES) {
    const com = Icones.svg(n, 'Rótulo de ' + n), sem = Icones.svg(n);
    for (const s of [com, sem]) {
      assert.match(s, /^<svg [^>]*viewBox="0 0 24 24"/, n);
      assert.match(s, /stroke="currentColor"/, n);
      assert.doesNotMatch(s, /(fill|stroke)="#/, n);
      assert.doesNotMatch(s, /style=/, n);
      assert.match(s, /<\/svg>$/, n);
      assert.match(s, /<(path|circle|rect|line|polyline)\b/, n);
    }
    assert.match(com, /role="img"/, n);
    assert.match(com, new RegExp('<title>Rótulo de ' + n + '</title>'), n);
    assert.doesNotMatch(com, /aria-hidden/, n);
    assert.match(sem, /aria-hidden="true"/, n);
    assert.doesNotMatch(sem, /role="img"|<title>/, n);
  }
});

test('ícones: rótulo escapado e nome desconhecido dá erro', () => {
  assert.match(Icones.svg('carro', 'a < b & "c"'), /<title>a &lt; b &amp; &quot;c&quot;<\/title>/);
  assert.throws(() => Icones.svg('dragao'), /dragao/);
});

// ---------------------------------------------------------------------------
// Gráficos
const linhasDaTabela = (t) => (t.match(/<tbody>([\s\S]*?)<\/tbody>/) || [, ''])[1].match(/<tr>/g) || [];
// AVISO desenhado (fora do <title> e do <desc>): as linhas de classe g-aviso, juntas
const avisoDesenhado = (s) => [...s.matchAll(/<text\b[^>]*class="g-aviso"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ');
const textosDoSvg = (s) => [...s.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[0]);

const cenarios = [
  { nome: 'Hoje', media: 12.34, ic: [11.02, 13.56], tipo: 'simulado', marcacao: 'ESTIMATIVA' },
  { nome: 'Aviso em 50% dos carros', media: 10.5, ic: [9.75, 11.25], tipo: 'simulado', marcacao: 'ESTIMATIVA' },
  { nome: 'Fila medida <NGSIM>', media: 13.1, ic: [12.4, 13.8], tipo: 'medido', marcacao: 'CONFIRMADO (texto)' },
];

test('gráficos: faixas devolve SVG acessível e tabela com uma linha por cenário', () => {
  const { svg, tabela } = Graficos.faixas(cenarios, { unidade: 's', titulo: 'Tempo para a fila sair', melhor: 'menos' });
  assert.match(svg, /^<svg [^>]*role="img"/);
  assert.match(svg, /<title[^>]*>Tempo para a fila sair<\/title>/);
  assert.match(svg, /<desc[^>]*>[^<]*12,3[^<]*<\/desc>/);
  assert.equal(linhasDaTabela(tabela).length, cenarios.length);
  assert.match(tabela, /^<table[\s\S]*<caption>[\s\S]*Tempo para a fila sair/);
  assert.match(tabela, /12,3/);
  assert.match(tabela, /11,0 a 13,6/, 'o intervalo aparece na tabela');
  assert.doesNotMatch(tabela, /\d\.\d/, 'vírgula decimal, nunca ponto');
  assert.doesNotMatch(svg.replace(/<[^>]+>/g, ' '), /\d\.\d/, 'texto do SVG com vírgula');
  assert.match(tabela, /Medido na rua/);
  assert.match(tabela, /Simulado/);
  assert.match(tabela, /CONFIRMADO \(texto\)/);
  assert.match(tabela + svg, /Fila medida &lt;NGSIM&gt;/, 'nome escapado');
  assert.doesNotMatch(tabela + svg, /<NGSIM>/);
  assert.match(svg, /menor/i, 'diz que lado é melhor');
});

test('gráficos: AVISO quando há dado simulado, e só nesse caso', () => {
  const sim = Graficos.faixas(cenarios, { unidade: 's', titulo: 'T', melhor: 'menos' });
  const avisoXml = AVISO.replace(/&/g, '&amp;');
  assert.ok(sim.tabela.includes(avisoXml), 'tabela');
  const palavras = AVISO.split(' ');
  assert.ok(palavras.every((p) => sim.svg.includes(p)), 'SVG mostra o AVISO inteiro');
  assert.equal(avisoDesenhado(sim.svg), AVISO, 'AVISO inteiro no desenho');
  const med = Graficos.faixas(cenarios.filter((c) => c.tipo === 'medido'), { unidade: 's', titulo: 'T', melhor: 'menos' });
  assert.ok(!med.svg.includes('não mede o trânsito real') && !med.tabela.includes('não mede o trânsito real'));
});

test('gráficos: medido e simulado se distinguem por forma e legenda, não só por cor; texto nunca na cor da série', () => {
  const { svg } = Graficos.faixas(cenarios, { unidade: 's', titulo: 'T', melhor: 'menos' });
  assert.match(svg, /class="g-legenda"/);
  assert.match(svg, />Medido na rua</);
  assert.match(svg, />Simulado</);
  assert.match(svg, /<rect [^>]*class="[^"]*g-marca-2/, 'medido: quadrado');
  assert.match(svg, /<circle [^>]*class="[^"]*g-marca-1/, 'simulado: círculo');
  for (const t of textosDoSvg(svg)) assert.doesNotMatch(t, /g-marca|g-traco|serie/, t);
  const um = Graficos.faixas(cenarios.slice(0, 2), { unidade: 's', titulo: 'T', melhor: 'mais' });
  assert.doesNotMatch(um.svg, /class="g-legenda"/, 'um tipo só: sem legenda');
  assert.match(um.svg, /maior/i);
});

test('gráficos: distribuição (histograma) com tabela de classes que soma tudo', () => {
  const valores = [0.6, 0.8, 0.9, 1.0, 1.0, 1.1, 1.2, 1.3, 1.5, 1.9, 2.4, 3.1];
  const { svg, tabela } = Graficos.distribuicao(valores, { unidade: 's', titulo: 'Reação de cada motorista', tipo: 'medido', passo: 0.5, marcacao: 'CONFIRMADO (texto)' });
  assert.match(svg, /^<svg [^>]*role="img"/);
  assert.match(svg, /<title[^>]*>Reação de cada motorista<\/title>/);
  assert.match(svg, /<desc[^>]*>[^<]*12 valores/);
  const linhas = linhasDaTabela(tabela);
  assert.equal(linhas.length, 6, 'classes de 0,5 a 3,5 s');
  const contagens = [...tabela.matchAll(/<td class="n">(\d+)<\/td>/g)].map((m) => Number(m[1]));
  assert.equal(contagens.reduce((a, b) => a + b, 0), valores.length);
  assert.match(tabela, /0,5 a 1,0/);
  assert.match(tabela, /CONFIRMADO \(texto\)/);
  assert.doesNotMatch(svg + tabela, /não mede o trânsito real/, 'medido: sem AVISO');
  assert.doesNotMatch(svg, /class="g-legenda"/, 'uma série: sem legenda');
  const sim = Graficos.distribuicao(valores, { unidade: 's', titulo: 'T', tipo: 'simulado' });
  assert.ok(sim.svg.replace(/<[^>]+>/g, ' ').includes('não mede o trânsito real'));
  assert.ok(linhasDaTabela(sim.tabela).length >= 2);
});

test('gráficos: linhas com legenda para duas séries ou mais e tabela por ponto', () => {
  const series = [
    { nome: 'Hoje', pontos: [[0, 30], [10, 22.5], [20, 18]], tipo: 'simulado' },
    { nome: 'Com aviso', pontos: [[0, 30], [10, 25], [20, 24.25]], tipo: 'simulado' },
  ];
  const { svg, tabela } = Graficos.linhas(series, { titulo: 'Velocidade média', unidadeX: 's', unidadeY: 'km/h' });
  assert.match(svg, /^<svg [^>]*role="img"/);
  assert.match(svg, /<title[^>]*>Velocidade média<\/title>/);
  assert.equal((svg.match(/<path [^>]*class="[^"]*g-traco-/g) || []).length, 2);
  assert.match(svg, /class="g-legenda"/);
  assert.equal(linhasDaTabela(tabela).length, 3, 'um x por linha');
  assert.match(tabela, /22,5/);
  assert.match(tabela, /24,3/);
  assert.ok(svg.replace(/<[^>]+>/g, ' ').includes('não mede o trânsito real'));
  for (const t of textosDoSvg(svg)) assert.doesNotMatch(t, /g-marca|g-traco|serie/, t);
  const uma = Graficos.linhas(series.slice(0, 1), { titulo: 'T', unidadeX: 's', unidadeY: 'km/h' });
  assert.doesNotMatch(uma.svg, /class="g-legenda"/);
  const muitas = Array.from({ length: 6 }, (_, i) => ({ nome: 'S' + i, pontos: [[0, i]], tipo: 'simulado' }));
  assert.throws(() => Graficos.linhas(muitas, { titulo: 'T' }), /5/);
  assert.doesNotThrow(() => Graficos.linhas(muitas.slice(0, 5), { titulo: 'T' }));
});

// Em linhas a cor é da série (posição); o tipo vai na forma, igual em todo gráfico:
// simulado = traço cheio e círculo no fim; medido = traço tracejado e quadrado no fim, também na chave da legenda.
test('gráficos: linhas com medido e simulado misturados: medido tracejado e com quadrado, mesmo na primeira posição', () => {
  const series = [
    { nome: 'Fila medida', pontos: [[0, 30], [10, 21], [20, 17]], tipo: 'medido' },
    { nome: 'Fila simulada', pontos: [[0, 30], [10, 22.5], [20, 18]], tipo: 'simulado' },
  ];
  const { svg, tabela } = Graficos.linhas(series, { titulo: 'Velocidade', unidadeX: 's', unidadeY: 'km/h' });
  const itens = [...svg.matchAll(/<g class="g-item">([\s\S]*?)<\/g>/g)].map((m) => m[1]);
  assert.equal(itens.length, 2);
  const [med, sim] = itens;
  assert.match(med, /<path [^>]*class="g-traco-1"[^>]*stroke-dasharray=/, 'medido: traço tracejado');
  assert.match(med, /<rect [^>]*class="[^"]*g-marca-1/, 'medido: quadrado no fim, na cor da série');
  assert.doesNotMatch(med, /<circle/, 'medido: nunca círculo');
  assert.doesNotMatch(sim, /stroke-dasharray/, 'simulado: traço cheio');
  assert.match(sim, /<circle [^>]*class="[^"]*g-marca-2/, 'simulado: círculo no fim');
  assert.doesNotMatch(sim, /<rect/, 'simulado: nunca quadrado');
  // a chave da legenda repete o traço e a forma de cada tipo
  const legenda = (svg.match(/<g class="g-legenda">([\s\S]*?)<\/g>/) || [, ''])[1];
  assert.match(legenda, /<line [^>]*class="g-traco-1"[^>]*stroke-dasharray=/, 'chave do medido tracejada');
  assert.match(legenda, /<rect [^>]*class="[^"]*g-marca-1/, 'chave do medido com quadrado');
  assert.doesNotMatch(legenda.split('Fila medida')[1] || '', /stroke-dasharray/, 'chave do simulado com traço cheio');
  assert.match(legenda, /<circle [^>]*class="[^"]*g-marca-2/, 'chave do simulado com círculo');
  assert.match(legenda, /Fila medida · Medido na rua/);
  assert.match(legenda, /Fila simulada · Simulado/);
  assert.match(tabela, /km\/h\), medido na rua/);
  assert.ok(svg.replace(/<[^>]+>/g, ' ').includes('não mede o trânsito real'), 'há simulado: AVISO');
  // só medido: tracejado e quadrado também, e sem AVISO
  const soMedido = Graficos.linhas(series.slice(0, 1), { titulo: 'T', unidadeY: 'km/h' });
  assert.match(soMedido.svg, /<path [^>]*g-traco-1[^>]*stroke-dasharray=/);
  assert.match(soMedido.svg, /<rect [^>]*g-marca-1/);
  assert.doesNotMatch(soMedido.svg, /não mede o trânsito real/);
});

test('gráficos: barras com valor na ponta, tabela e a mesma regra de medido e simulado', () => {
  const itens = [
    { nome: 'Batidas traseiras', valor: 28328, tipo: 'medido', marcacao: 'CONFIRMADO (texto)' },
    { nome: 'Ganho do aviso', valor: 1.25, tipo: 'simulado', marcacao: 'ESTIMATIVA' },
  ];
  const { svg, tabela } = Graficos.barras(itens, { titulo: 'Exemplo', unidade: '', casas: 0 });
  assert.match(svg, /^<svg [^>]*role="img"/);
  assert.match(svg, /<title[^>]*>Exemplo<\/title>/);
  assert.equal(linhasDaTabela(tabela).length, 2);
  assert.match(tabela, /28\.328/, 'milhar com ponto');
  assert.match(svg, />28\.328</, 'valor na ponta da barra');
  assert.match(svg, /class="g-legenda"/);
  assert.ok(svg.replace(/<[^>]+>/g, ' ').includes('não mede o trânsito real'));
  for (const t of textosDoSvg(svg)) assert.doesNotMatch(t, /g-marca|g-traco|serie/, t);
  const dec = Graficos.barras([{ nome: 'x', valor: 1.25, tipo: 'medido' }], { titulo: 'T', unidade: 's', casas: 1 });
  assert.match(dec.tabela, /1,3|1,2/);
});

// Página "O que trava" (Tarefa 3 das cenas novas): conta do projeto e fórmula de manual não são medição na rua
// nem simulação. Terceiro tipo, com forma própria (losango), sem o selo "Medido na rua" e sem o AVISO.
test('gráficos: conta é um terceiro tipo, nem medido na rua nem simulado, com losango e sem AVISO', () => {
  assert.equal(Graficos.TIPOS.conta.nome, 'Conta, não medição');
  const so = Graficos.barras([{ nome: 'Cruzamento de 4 ramos', valor: 32, tipo: 'conta', marcacao: 'ESTIMATIVA' }], { titulo: 'T', casas: 0 });
  const texto = so.svg.replace(/<[^>]+>/g, ' ');
  assert.match(texto, /Conta, não medição\./);
  assert.doesNotMatch(texto + so.tabela, /Medido na rua|Simulado|não mede o trânsito real/);
  assert.match(so.tabela, /<td>Conta, não medição<\/td>/);
  assert.match(so.svg, /class="g-marca-3"/, 'cor própria do tipo');
  const mix = Graficos.faixas([
    { nome: 'Fórmula', media: 10, ic: [7, 22], tipo: 'conta' },
    { nome: 'Rua', media: 12, ic: [9, 15], tipo: 'medido' }
  ], { titulo: 'T', unidade: '%' });
  assert.match(mix.svg, /class="g-legenda"/);
  assert.match(mix.svg, />Conta, não medição</);
  assert.match(mix.svg, />Medido na rua</);
  assert.doesNotMatch(mix.svg, />Simulado</, 'a legenda só traz os tipos que estão no gráfico');
  assert.match(mix.svg, /<path class="g-marca-3 g-anel" d="M[^"]*Z" fill="currentColor"\/>/, 'conta: losango');
  assert.doesNotMatch(mix.svg + mix.tabela, /não mede o trânsito real/);
  // sem mudança para quem já usava: medido e simulado juntos continuam com as duas chaves de sempre
  const antigo = Graficos.faixas(cenarios, { titulo: 'T' });
  assert.doesNotMatch(antigo.svg, /Conta, não medição/);
});

// Revisão final das cenas novas: registro oficial (frota da Senatran, semáforos ligados a uma central) e modelo
// estatístico sobre medição de rua (I-880) não são "Medido na rua": cada um tem nome, cor e forma próprios.
test('gráficos: registro oficial e modelo sobre medição de rua são tipos próprios, sem o selo de rua e sem AVISO', () => {
  assert.equal(Graficos.TIPOS.registro.nome, 'Registro oficial');
  assert.equal(Graficos.TIPOS.modelo.nome, 'Modelo sobre medição de rua');
  for (const [tipo, nome] of [['registro', 'Registro oficial'], ['modelo', 'Modelo sobre medição de rua']]) {
    const so = Graficos.barras([{ nome: 'Singapura', valor: 100, tipo, marcacao: 'CONFIRMADO (resumo)' }], { titulo: 'T', casas: 0 });
    const texto = so.svg.replace(/<[^>]+>/g, ' ');
    assert.match(texto, new RegExp(nome + '\\.'));
    assert.doesNotMatch(texto + so.tabela, /Medido na rua|Simulado|não mede o trânsito real/, tipo);
    assert.match(so.tabela, new RegExp('<td>' + nome + '</td>'));
  }
  const mix = Graficos.faixas([
    { nome: 'Registro', media: 10, ic: [7, 22], tipo: 'registro' },
    { nome: 'Modelo', media: 12, ic: [9, 15], tipo: 'modelo' },
    { nome: 'Rua', media: 11, ic: [8, 14], tipo: 'medido' },
    { nome: 'Conta', media: 13, ic: [9, 16], tipo: 'conta' }
  ], { titulo: 'T', unidade: '%' });
  for (const n of ['Registro oficial', 'Modelo sobre medição de rua', 'Medido na rua', 'Conta, não medição']) assert.match(mix.svg, new RegExp('>' + n + '<'));
  // quatro formas diferentes: quadrado (rua), losango (conta), triângulo para cima (registro) e para baixo (modelo)
  const formas = new Set([...mix.svg.matchAll(/<(rect|path|circle) class="g-marca-(\d) g-anel"/g)].map((m) => m[1] + m[2]));
  assert.ok(formas.size >= 4, [...formas].join(' '));
  assert.notEqual(Graficos.TIPOS.registro.cor, Graficos.TIPOS.modelo.cor);
  for (const t of ['simulado', 'medido', 'conta']) {
    assert.notEqual(Graficos.TIPOS.registro.cor, Graficos.TIPOS[t].cor);
    assert.notEqual(Graficos.TIPOS.modelo.cor, Graficos.TIPOS[t].cor);
  }
});

test('gráficos: faixas aceita item só com a faixa (sem ponto) e item só com o ponto (sem faixa)', () => {
  const g = Graficos.faixas([
    { nome: 'Só a faixa', ic: [4, 14], tipo: 'conta', marcacao: 'ESTIMATIVA' },
    { nome: 'Só o ponto', media: -18, tipo: 'medido', marcacao: 'SÓ TRECHO' }
  ], { titulo: 'T', unidade: '%', casas: 0 });
  assert.doesNotMatch(g.svg + g.tabela, /NaN|undefined/);
  const linhas = [...g.tabela.matchAll(/<tr><th scope="row">[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  assert.equal(linhas.length, 2);
  assert.match(linhas[0], /<td class="n">—<\/td><td>4 a 14<\/td>/, 'sem ponto: traço no lugar da média');
  assert.match(linhas[1], /<td class="n">−18<\/td><td>—<\/td>/, 'sem faixa: traço no lugar da faixa');
  assert.match(g.svg, />4 a 14 %</, 'o rótulo da faixa sem ponto é a própria faixa');
  assert.equal((g.svg.match(/<path class="g-traco-/g) || []).length, 1, 'só um traço de faixa');
});

test('gráficos: faixas sem nenhum ponto não fala de ponto; casas de cada item valem mais que as de opcoes', () => {
  const g = Graficos.faixas([
    { nome: 'Arranque', ic: [7, 22], tipo: 'conta' },
    { nome: 'Aviso', ic: [4, 14], tipo: 'conta' }
  ], { titulo: 'T', unidade: '%', casas: 0, traco: 'do cruzamento folgado ao saturado' });
  assert.doesNotMatch(g.svg + g.tabela, /Ponto|Média/);
  assert.match(g.svg.replace(/<[^>]+>/g, ' '), /Traço: do cruzamento folgado ao saturado\./);
  assert.match(g.tabela, /<th scope="col">Cenário<\/th><th scope="col">Faixa \(%\)<\/th>/);
  const c = Graficos.faixas([
    { nome: 'Milão', media: -34.3, tipo: 'medido', casas: 1 },
    { nome: 'Singapura', media: -45, tipo: 'medido' }
  ], { titulo: 'T', unidade: '%', casas: 0 });
  assert.match(c.tabela, /−34,3/);
  assert.match(c.tabela, /<td class="n">−45<\/td>/);
});

test('gráficos: faixas com os nomes da página para o ponto, o traço e a coluna dos itens', () => {
  const g = Graficos.faixas([{ nome: 'Reprogramar', media: -10, ic: [-7, -25], tipo: 'medido' }],
    { titulo: 'T', unidade: '%', ponto: 'centro da faixa', traco: 'de um estudo a outro', item: 'Medida' });
  assert.match(g.svg.replace(/<[^>]+>/g, ' '), /Ponto: centro da faixa\. Traço: de um estudo a outro\./);
  assert.match(g.tabela, /<th scope="col">Medida<\/th><th scope="col">Centro da faixa \(%\)<\/th>/);
  const padrao = Graficos.faixas(cenarios, { titulo: 'T', unidade: 's' });
  assert.match(padrao.svg.replace(/<[^>]+>/g, ' '), /Ponto: média\. Traço: faixa de incerteza\./);
  assert.match(padrao.tabela, /<th scope="col">Cenário<\/th><th scope="col">Média \(s\)<\/th>/);
});

test('gráficos: largura escolhida pela página (celular), com título, legenda e AVISO quebrados para caber', () => {
  const largura = (s) => Number(/viewBox="0 0 (\d+) /.exec(s)[1]);
  assert.equal(largura(Graficos.faixas(cenarios, { titulo: 'T' }).svg), 640, 'padrão');
  const titulo = 'Tempo para a fila de dez carros sair do semáforo depois que o sinal abre';
  const chamadas = [
    Graficos.faixas(cenarios, { titulo, unidade: 's', melhor: 'menos', largura: 340 }),
    Graficos.barras([{ nome: 'a', valor: 1, tipo: 'medido' }, { nome: 'b', valor: 2, tipo: 'simulado' }], { titulo, largura: 340 }),
    Graficos.distribuicao([1, 2, 2, 3], { titulo, tipo: 'simulado', largura: 340 }),
    Graficos.linhas([1, 2, 3, 4].map((i) => ({ nome: 'Série número ' + i, pontos: [[0, i], [1, i + 1]], tipo: 'simulado' })), { titulo, largura: 340 }),
  ];
  for (const { svg } of chamadas) {
    assert.equal(largura(svg), 340);
    assert.ok((svg.match(/class="g-titulo"/g) || []).length >= 2, 'título longo em mais de uma linha');
    assert.equal(avisoDesenhado(svg), AVISO, 'AVISO inteiro no desenho');
    // nenhum texto começa fora do desenho, e o que começa à esquerda cabe numa linha estimada
    for (const m of svg.matchAll(/<text x="([\d.]+)"[^>]*>([^<]*)<\/text>/g)) {
      assert.ok(Number(m[1]) <= 340, m[0]);
      if (!/text-anchor/.test(m[0]) && /g-titulo|g-suave|g-aviso/.test(m[0])) assert.ok(Number(m[1]) + m[2].length * 6.2 <= 340 + 1, 'linha larga demais: ' + m[0]);
    }
  }
  assert.throws(() => Graficos.faixas(cenarios, { titulo: 'T', largura: 200 }), /largura/);
});

// Os nomes dos itens também quebram linha: no celular (300 px) cabem uns 35 caracteres, e os nomes reais passam disso.
// Usa os gráficos de cenários de todas as páginas (com numeros-resultados.js) e as barras do artigo (com dados-reais.js).
test('gráficos: nomes longos dos dados reais quebram linha no celular e não saem do desenho', () => {
  const MC = require('./modelo-cena.js');
  const Artigo = require('./artigo.js');
  const R = require('./numeros-resultados.js');
  const D = require('./dados-reais.js');
  const L = 300, LETRA_TEXTO = 7.4;
  const atributos = (tag) => {
    const a = {};
    for (const m of tag.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) a[m[1]] = m[2] === undefined ? '' : m[2].replace(/&amp;/g, '&');
    return { getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a };
  };
  const desenhos = [];
  for (const pagina of paginasHtml) {
    for (const m of ler(pagina).matchAll(/<div\b[^>]*\bdata-grafico\b[^>]*>/g)) {
      const el = atributos(m[0]);
      const s = MC.series(R, el);
      if (!s.length) continue;
      desenhos.push({ onde: pagina, s, g: Graficos.faixas(s, { titulo: el.getAttribute('data-titulo') || 'T', unidade: el.getAttribute('data-unidade') || '', largura: L }) });
    }
  }
  for (const nome of Object.keys(Artigo.GRAFICOS)) {
    const g = Artigo.GRAFICOS[nome](D, R);
    desenhos.push({ onde: 'artigo, barras ' + nome, s: g.series, g: Graficos.barras(g.series, Object.assign({}, g.opcoes, { largura: L })) });
  }
  assert.ok(desenhos.length >= 8, 'gráficos achados: ' + desenhos.length);
  assert.ok(desenhos.some(({ s }) => s.some((x) => x.nome.length > 40)), 'há nome longo para testar');
  for (const { onde, g } of desenhos) {
    for (const m of g.svg.matchAll(/<text x="([\d.]+)"[^>]*>([^<]*)<\/text>/g)) {
      if (/text-anchor/.test(m[0]) || !/g-texto|g-nome/.test(m[0])) continue;
      const fim = Number(m[1]) + m[2].length * LETRA_TEXTO;
      assert.ok(fim <= L + 1, onde + ': texto passa da largura (' + Math.round(fim) + ' > ' + L + '): ' + m[0]);
    }
    // nada se sobrepõe: as linhas de nome de itens diferentes ficam em y diferentes
    const ys = [...g.svg.matchAll(/<text x="[\d.]+" y="([\d.]+)" class="g-texto g-nome"/g)].map((m) => Number(m[1]));
    for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 16, onde + ': nomes encostados em y=' + ys[i]);
  }
});

// ---------------------------------------------------------------- pizza (rosca): partes de um mesmo todo
const partes = [
  { nome: 'Gargalo (demanda maior que a via)', valor: 40, marcacao: 'CONFIRMADO (texto)' },
  { nome: 'Incidentes', valor: 25, marcacao: 'CONFIRMADO (texto)' },
  { nome: 'Obras', valor: 15, marcacao: 'CONFIRMADO (resumo)' },
  { nome: 'Clima', valor: 17, marcacao: 'ESTIMATIVA' },
  { nome: 'Eventos <especiais>', valor: 3, marcacao: 'ESTIMATIVA' },
];
const opcoesPizza = { titulo: 'Causas do atraso', base: 'horas de atraso numa via (exemplo)', fonte: 'Exemplo de teste' };
const comValores = (valores) => valores.map((v, i) => ({ nome: 'Parte ' + String.fromCharCode(65 + i), valor: v, marcacao: 'ESTIMATIVA' }));
// Fatias desenhadas: classe de cor e os pontos do caminho
// (M x0 y0 A R R 0 g 1 x1 y1 L xi1 yi1 A r r 0 g 0 xi0 yi0 Z: arco de fora no sentido horário, arco de dentro de volta).
const fatiasDoSvg = (s) => [...s.matchAll(/<path class="g-fatia (g-marca-\d|g-outros)"[^>]*\bd="([^"]+)"/g)].map((m) => {
  const n = m[2].match(/-?[\d.]+/g).map(Number);
  return { classe: m[1], ini: [n[0], n[1]], fim: [n[7], n[8]], R: n[2], r: n[11], horario: n[6], dentroIni: [n[16], n[17]] };
});

test('gráficos: pizza só aceita partes de um mesmo todo (soma 100 ± 0,5, sem negativo, com base)', () => {
  assert.throws(() => Graficos.pizza(comValores([50, 49]), opcoesPizza), /99/, 'soma 99: erro');
  assert.doesNotThrow(() => Graficos.pizza(comValores([50, 50.3]), opcoesPizza), 'soma 100,3: passa');
  assert.doesNotThrow(() => Graficos.pizza(comValores([50, 49.5]), opcoesPizza), 'soma 99,5: passa');
  assert.throws(() => Graficos.pizza(comValores([50, 50.6]), opcoesPizza), /100,6/, 'soma 100,6: erro');
  assert.throws(() => Graficos.pizza(comValores([110, -10]), opcoesPizza), /negativ/);
  assert.throws(() => Graficos.pizza(comValores([50, 50]), { titulo: 'T', fonte: 'F' }), /base/, 'sem base: erro');
  assert.throws(() => Graficos.pizza(comValores([50, 50]), { titulo: 'T', base: '  ', fonte: 'F' }), /base/, 'base em branco: erro');
  assert.throws(() => Graficos.pizza([{ nome: 'x', valor: NaN }, { nome: 'y', valor: 100 }], opcoesPizza), /valor/);
  const copia = JSON.stringify(partes);
  Graficos.pizza(partes, opcoesPizza);
  assert.equal(JSON.stringify(partes), copia, 'não mexe nas fatias de quem chamou');
  const vazio = Graficos.pizza([], opcoesPizza);
  assert.match(vazio.svg, /<title[^>]*>Causas do atraso<\/title>/, 'lista vazia não quebra');
});

test('gráficos: pizza com mais de 6 fatias junta as menores em "Outros", cinza e no fim', () => {
  const oito = comValores([30, 20, 15, 12, 10, 6, 4, 3]);
  const { svg, tabela } = Graficos.pizza(oito, opcoesPizza);
  assert.deepEqual(fatiasDoSvg(svg).map((f) => f.classe), ['g-marca-1', 'g-marca-2', 'g-marca-3', 'g-marca-4', 'g-marca-5', 'g-outros']);
  assert.equal(linhasDaTabela(tabela).length, 7, '6 fatias e o total');
  assert.match(tabela, /<th scope="row">Outros \(Parte F, Parte G, Parte H\)<\/th><td class="n">13%<\/td>/, 'Outros é a soma das menores');
  assert.match(svg, /<desc[^>]*>[^<]*Outros: 13%/);
  assert.doesNotMatch(svg, /Parte F/, 'no desenho, só "Outros"');
  // a ordem dada vale mesmo quando uma das maiores vem depois de uma menor
  const fora = comValores([3, 30, 20, 15, 12, 10, 6, 4]);
  const r = Graficos.pizza(fora, opcoesPizza);
  assert.match(r.tabela, /Outros \(Parte A, Parte G, Parte H\)/);
  assert.match(r.tabela, /<tbody><tr><th scope="row">Parte B</, 'as que ficam mantêm a ordem dada');
  // seis fatias sem "Outros": só há 5 cores, então as duas menores viram "Outros" (nunca um "Outros" de uma fatia só)
  const seis = Graficos.pizza(comValores([30, 25, 20, 15, 6, 4]), opcoesPizza);
  assert.deepEqual(fatiasDoSvg(seis.svg).map((f) => f.classe), ['g-marca-1', 'g-marca-2', 'g-marca-3', 'g-marca-4', 'g-outros']);
  assert.match(seis.tabela, /Outros \(Parte E, Parte F\)<\/th><td class="n">10%/);
  // fatia que já se chama "Outros" fica cinza, no fim, e junta com as menores
  const comOutros = Graficos.pizza([{ nome: 'Outros', valor: 5 }].concat(comValores([40, 30, 25])), opcoesPizza);
  assert.deepEqual(fatiasDoSvg(comOutros.svg).map((f) => f.classe), ['g-marca-1', 'g-marca-2', 'g-marca-3', 'g-outros']);
  // cinza neutro: sem cor de série nem de estado do sinal
  assert.doesNotMatch(svg, /ambar|sinal|serie-6|g-marca-6/);
});

test('gráficos: pizza é rosca que começa às 12 h, em sentido horário, na ordem dada, com 2 px entre as fatias', () => {
  const { svg } = Graficos.pizza(partes, opcoesPizza);
  const fatias = fatiasDoSvg(svg);
  assert.deepEqual(fatias.map((f) => f.classe), ['g-marca-1', 'g-marca-2', 'g-marca-3', 'g-marca-4', 'g-marca-5'], 'paleta em ordem fixa');
  const { R, r } = fatias[0];
  assert.ok(r > 0 && r < R, 'rosca: furo no meio');
  assert.ok(fatias.every((f) => f.horario === 1), 'sentido horário');
  // centro: a primeira fatia começa 1 px à direita do raio das 12 h
  const cx = 320, cy = fatias[0].ini[1] + Math.sqrt(R * R - 1);
  assert.ok(Math.abs(fatias[0].ini[0] - (cx + 1)) <= 0.15, 'começa às 12 h: ' + fatias[0].ini);
  const angulo = ([x, y]) => (Math.atan2(x - cx, cy - y) + 2 * Math.PI) % (2 * Math.PI);
  const meiaFenda = Math.asin(1 / R);
  let acumulado = 0;
  fatias.forEach((f, i) => {
    const vao = (angulo(f.fim) - angulo(f.ini) + 2 * Math.PI) % (2 * Math.PI) + 2 * meiaFenda;
    assert.ok(Math.abs(vao - partes[i].valor / 100 * 2 * Math.PI) < 0.01, 'tamanho da fatia ' + i);
    assert.ok(Math.abs(angulo(f.ini) - meiaFenda - acumulado) < 0.01, 'fatia ' + i + ' começa onde a anterior acaba');
    acumulado += partes[i].valor / 100 * 2 * Math.PI;
    const prox = fatias[(i + 1) % fatias.length];
    const d = Math.hypot(prox.ini[0] - f.fim[0], prox.ini[1] - f.fim[1]);
    assert.ok(Math.abs(d - 2) < 0.25, 'vão de 2 px entre as fatias ' + i + ' e ' + (i + 1) + ': ' + d.toFixed(2));
  });
});

test('gráficos: rótulos da pizza em texto (nome e %), nunca na cor da série; fatia menor que 4% tem linha guia', () => {
  const { svg } = Graficos.pizza(partes, opcoesPizza);
  const textos = textosDoSvg(svg);
  for (const t of textos) assert.doesNotMatch(t, /g-marca|g-traco|g-outros|g-fatia|serie|fill=/, t);
  for (const p of partes) {
    const nome = p.nome.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    assert.ok(textos.some((t) => t.includes(nome) && t.includes(p.valor + '%')), 'nome e % de ' + p.nome);
    assert.ok(textos.some((t) => new RegExp('>' + p.valor + '%<').test(t)), '% junto da fatia ' + p.nome);
  }
  assert.equal((svg.match(/class="g-guia"/g) || []).length, 1, 'só a fatia de 3% tem linha guia');
  assert.equal((Graficos.pizza(comValores([96, 4]), opcoesPizza).svg.match(/class="g-guia"/g) || []).length, 0, '4% não é pequena');
  assert.equal((Graficos.pizza(comValores([97, 3]), opcoesPizza).svg.match(/class="g-guia"/g) || []).length, 1);
  // cada fatia com dica (title) para quem passa o mouse
  assert.match(svg, /<g class="g-item"><title>Incidentes: 25% \(CONFIRMADO \(texto\)\)<\/title><path class="g-fatia g-marca-2"/);
  // vírgula decimal
  const dec = Graficos.pizza(comValores([87.5, 12.5]), opcoesPizza);
  assert.match(dec.svg, />12,5%</);
  assert.doesNotMatch(dec.svg.replace(/<[^>]+>/g, ' ') + dec.tabela.replace(/<[^>]+>/g, ' '), /\d\.\d/);
});

test('gráficos: tabela da pizza com nome, %, marcação e a linha do total com a base; AVISO só se simulado', () => {
  const { svg, tabela } = Graficos.pizza(partes, opcoesPizza);
  assert.match(tabela, /^<table[\s\S]*<caption>Causas do atraso/);
  assert.equal(linhasDaTabela(tabela).length, partes.length + 1);
  assert.match(tabela, /<th scope="row">Gargalo \(demanda maior que a via\)<\/th><td class="n">40%<\/td><td>CONFIRMADO \(texto\)<\/td>/);
  assert.match(tabela, /Eventos &lt;especiais&gt;/);
  assert.match(tabela, /<th scope="row">Total \(horas de atraso numa via \(exemplo\)\)<\/th><td class="n">100%<\/td>/, 'linha do total com a base');
  assert.match(tabela, /Fonte: Exemplo de teste/);
  assert.match(svg, /horas de atraso numa via \(exemplo\)/, 'a base também no desenho');
  assert.match(svg, /Fonte: Exemplo de teste/);
  assert.ok(!svg.includes('não mede o trânsito real') && !tabela.includes('não mede o trânsito real'), 'sem simulado, sem AVISO');
  const sim = Graficos.pizza(partes, Object.assign({ simulado: true }, opcoesPizza));
  assert.equal(avisoDesenhado(sim.svg), AVISO, 'AVISO inteiro no desenho');
  assert.ok(sim.tabela.includes(AVISO.replace(/&/g, '&amp;')), 'AVISO na tabela');
  assert.match(sim.svg, /<desc[^>]*>[^<]*Simulado/);
  // soma dentro da tolerância: o total mostra a soma real
  assert.match(Graficos.pizza(comValores([50, 50.3]), opcoesPizza).tabela, /Total[^<]*<\/th><td class="n">100,3%/);
});

test('gráficos: pizza cabe em 280 px com nomes longos, sem rótulo cortado nem encostado', () => {
  const longas = [
    { nome: 'Gargalo: mais carros querendo passar do que a via comporta na hora de pico', valor: 46.2 },
    { nome: 'Incidentes (batidas, carro quebrado, pane na faixa da esquerda)', valor: 24.8 },
    { nome: 'Obras na pista e faixas fechadas por muito tempo', valor: 12 },
    { nome: 'Clima ruim', valor: 9.5 },
    { nome: 'Semáforo mal ajustado', valor: 3.5 },
    { nome: 'Eventos especiais', valor: 2.5 },
    { nome: 'Motivos que a fonte não classificou', valor: 1.5 },
  ];
  const titulo = 'O que causa as horas de atraso na estrada, segundo a soma de muitos estudos';
  for (const L of [280, 340, 640]) {
    const { svg } = Graficos.pizza(longas, Object.assign({}, opcoesPizza, { titulo, simulado: true, largura: L }));
    assert.equal(Number(/viewBox="0 0 (\d+) (\d+)"/.exec(svg)[1]), L);
    const alto = Number(/viewBox="0 0 \d+ (\d+)"/.exec(svg)[1]);
    assert.equal(avisoDesenhado(svg), AVISO);
    const LETRA = { 'g-titulo': 9.2, 'g-texto': 7.4, 'g-suave': 6.8, 'g-aviso': 6.8 };
    const caixas = [];
    for (const m of svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" class="([\w-]+)[^"]*"(?: text-anchor="(\w+)")?>([^<]*)<\/text>/g)) {
      const x = Number(m[1]), y = Number(m[2]), w = m[5].replace(/&\w+;/g, '_').length * LETRA[m[3]];
      const ini = m[4] === 'end' ? x - w : m[4] === 'middle' ? x - w / 2 : x;
      assert.ok(ini >= -1 && ini + w <= L + 1, L + ' px: texto cortado (' + Math.round(ini) + ' a ' + Math.round(ini + w) + '): ' + m[0]);
      assert.ok(y > 0 && y <= alto, L + ' px: texto fora da altura: ' + m[0]);
      caixas.push({ ini, fim: ini + w, y, t: m[0] });
    }
    // nenhum texto em cima de outro
    for (let i = 0; i < caixas.length; i++) {
      for (let j = i + 1; j < caixas.length; j++) {
        const a = caixas[i], b = caixas[j];
        const cruza = Math.abs(a.y - b.y) < 13 && a.ini < b.fim && b.ini < a.fim;
        assert.ok(!cruza, L + ' px: textos encostados:\n' + a.t + '\n' + b.t);
      }
    }
  }
  assert.throws(() => Graficos.pizza(longas, Object.assign({}, opcoesPizza, { largura: 200 })), /largura/);
});

test('gráficos: lista vazia não quebra', () => {
  for (const f of ['faixas', 'linhas', 'barras']) {
    const r = Graficos[f]([], { titulo: 'Vazio' });
    assert.match(r.svg, /<title[^>]*>Vazio<\/title>/, f);
    assert.equal(linhasDaTabela(r.tabela).length, 0, f);
  }
  assert.match(Graficos.distribuicao([], { titulo: 'Vazio' }).svg, /<title/);
});

// Paleta: as cinco cores da paleta categórica da skill dataviz que não são cor de estado do projeto
// (azul, laranja, verde-água, violeta, rosa). Saíram amarelo (#f2a600/#d28e05, quase o --ambar),
// verde (#008a17/#0aac23, verde de sinal) e vermelho (#ec4647/#eb6263, quase o --vermelho-sinal): decisão R5.
// Ordem nova porque verde-água ao lado do rosa falha na separação para daltonismo (deutan ΔE 4,4 no claro, 0,4 no escuro).
// Saída do validador da skill dataviz (scripts/validate_palette.js), rodado em 15/12/2026 sobre o fundo dos cartões
// de comum.css (--cartao: #F3F4F6 no claro, #1F2327 no escuro):
//
//   node validate_palette.js "#257de0,#f47230,#00b894,#6a4ce2,#ee7fac" --mode light --surface "#F3F4F6"
//     [PASS] Lightness band         all 5 inside L 0.43–0.78
//     [PASS] Chroma floor           all 5 >= 0.1
//     [PASS] CVD separation         worst adjacent #00b894↔#f47230 ΔE 12.6 (deutan) · tritan 20.5
//     [PASS] Normal-vision floor    worst adjacent #00b894↔#f47230 ΔE 28.1 (normal)
//     [WARN] Contrast vs surface    below 3:1 — relief required (visible labels or table view): [["#f47230",2.62],["#00b894",2.3],["#ee7fac",2.31]]
//     → ALL CHECKS PASS
//   node validate_palette.js "#338ced,#e76624,#00a888,#9887ef,#e24d8b" --mode dark --surface "#1F2327"
//     [PASS] Lightness band         all 5 inside L 0.48–0.7
//     [PASS] Chroma floor           all 5 >= 0.1
//     [PASS] CVD separation         worst adjacent #00a888↔#e76624 ΔE 12.8 (deutan) · tritan 10.0
//     [PASS] Normal-vision floor    worst adjacent #e24d8b↔#9887ef ΔE 20.1 (normal)
//     [PASS] Contrast vs surface    all 5 >= 3:1
//     → ALL CHECKS PASS
//   Três primeiras cores, todos os pares (--pairs all): claro CVD 12,6 e normal 23,0; escuro CVD 12,8 e normal 19,4. ALL CHECKS PASS.//
// O aviso de contraste no claro pede rótulo visível ou tabela: todo gráfico daqui traz os dois.
const PALETA_VALIDADA = {
  claro: ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac'],
  escuro: ['#338ced', '#e76624', '#00a888', '#9887ef', '#e24d8b'],
};

test('gráficos: paleta é a validada, na ordem fixa, e comum.css usa as mesmas cores', () => {
  assert.deepEqual(Graficos.PALETA, PALETA_VALIDADA);
  const css = ler('comum.css');
  PALETA_VALIDADA.claro.forEach((c, i) => {
    const re = new RegExp('--serie-' + (i + 1) + ':\\s*light-dark\\(' + c + ',\\s*' + PALETA_VALIDADA.escuro[i] + '\\)', 'i');
    assert.match(css, re, 'serie-' + (i + 1));
  });
  // só as cinco séries: nada de --serie-6 em diante
  assert.doesNotMatch(css, /--serie-[6-9]/);
  assert.doesNotMatch(css, /g-(marca|traco)-[6-9]/);
});

// Cor de estado não pinta série (decisão R5). Distância de matiz no OKLCH entre cada série, no claro e no escuro,
// e as cores de estado lidas de comum.css (--ambar, --verde-sinal, --vermelho-sinal). As cores tiradas da paleta
// da skill ficavam a 0,3 a 10,2 graus de uma cor de estado; as cinco que ficaram, a 18,4 graus ou mais.
function oklab(hex) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function matiz(hex) { const [, a, b] = oklab(hex); return (Math.atan2(b, a) * 180 / Math.PI + 360) % 360; }
function distanciaDeMatiz(h1, h2) { const d = Math.abs(matiz(h1) - matiz(h2)) % 360; return d > 180 ? 360 - d : d; }
const MATIZ_MINIMO = 15; // graus OKLCH; ESCOLHA DO PROJETO (separa as 3 cores tiradas das 5 que ficaram)

test('gráficos: nenhuma série tem a cor de um estado do sinal (âmbar, verde, vermelho)', () => {
  const css = ler('comum.css');
  const estados = {};
  for (const nome of ['ambar', 'verde-sinal', 'vermelho-sinal']) {
    const m = css.match(new RegExp('--' + nome + ':\\s*(#[0-9a-f]{6})', 'i'));
    assert.ok(m, '--' + nome + ' em comum.css');
    estados[nome] = m[1];
  }
  // o teste pega as cores que saíram (a paleta antiga falharia aqui)
  assert.ok(distanciaDeMatiz('#f2a600', estados.ambar) < MATIZ_MINIMO);
  assert.ok(distanciaDeMatiz('#0aac23', estados['verde-sinal']) < MATIZ_MINIMO);
  assert.ok(distanciaDeMatiz('#ec4647', estados['vermelho-sinal']) < MATIZ_MINIMO);
  for (const cor of Graficos.PALETA.claro.concat(Graficos.PALETA.escuro)) {
    for (const [nome, estado] of Object.entries(estados)) {
      const d = distanciaDeMatiz(cor, estado);
      assert.ok(d >= MATIZ_MINIMO, cor + ' está a ' + d.toFixed(1) + ' graus de --' + nome);
    }
  }
});

// Roda o validador da skill quando ele está nesta máquina (fica fora do repositório).
function acharValidador() {
  if (process.env.VALIDAR_PALETA) return process.env.VALIDAR_PALETA;
  const base = path.join(process.env.LOCALAPPDATA || '', 'Temp', 'claude', 'bundled-skills');
  try {
    for (const v of fs.readdirSync(base).sort().reverse()) {
      for (const h of fs.readdirSync(path.join(base, v))) {
        const p = path.join(base, v, h, 'dataviz', 'scripts', 'validate_palette.js');
        if (fs.existsSync(p)) return p;
      }
    }
  } catch (e) { /* sem a skill nesta máquina */ }
  return null;
}
const validador = acharValidador();

test('gráficos: a paleta passa no validador da skill dataviz, claro e escuro', { skip: validador ? false : 'validador da skill dataviz não encontrado nesta máquina' }, () => {
  const rodar = (cores, modo, fundo, extra) => execFileSync(process.execPath, [validador, cores.join(','), '--mode', modo, '--surface', fundo].concat(extra || []), { encoding: 'utf8' });
  for (const [modo, fundo, cores] of [['light', '#F3F4F6', PALETA_VALIDADA.claro], ['dark', '#1F2327', PALETA_VALIDADA.escuro]]) {
    assert.match(rodar(cores, modo, fundo), /ALL CHECKS PASS/, modo);
    assert.match(rodar(cores.slice(0, 3), modo, fundo, ['--pairs', 'all']), /ALL CHECKS PASS/, modo + ' todos os pares');
  }
});

// Cinza de "Outros" na pizza: a cor do texto (currentColor, que é --tinta) com Graficos.OPACIDADE_OUTROS sobre o cartão.
// Não é cor de série: lê como cinza de propósito (a skill dataviz reserva o cinza para "Outros"). Por isso as checagens
// de faixa de claridade e de croma do validador, feitas para as séries, falham nele e não contam. O que conta é separar
// das vizinhas no anel: a 5ª cor (antes) e a 1ª (depois, porque o anel fecha às 12 h).
// Com a opacidade antiga (.4: #9DA0A3 no claro, #6F7276 no escuro) falhava: claro CVD ΔE 3,5 (deutan) e visão normal 14,9;
// escuro CVD ΔE 3,6 (protan). Saída do validador da skill dataviz, rodado em 15/12/2026 com opacidade .7, todos os pares:
//
//   node validate_palette.js "#ee7fac,#5D6164,#257de0" --mode light --surface "#F3F4F6" --pairs all
//     [PASS] Lightness band         all 3 inside L 0.43–0.78
//     [FAIL] Chroma floor           below floor (reads gray): [["#5D6164",0.007]]
//     [PASS] CVD separation         worst all-pairs #257de0↔#ee7fac ΔE 13.1 (protan) · tritan 15.6
//     [PASS] Normal-vision floor    worst all-pairs #257de0↔#5D6164 ΔE 19.3 (normal)
//     [WARN] Contrast vs surface    below 3:1 — relief required (visible labels or table view): [["#ee7fac",2.31]]
//   node validate_palette.js "#e24d8b,#ACAEB1,#338ced" --mode dark --surface "#1F2327" --pairs all
//     [FAIL] Lightness band         outside band: [["#ACAEB1",0.75]]
//     [FAIL] Chroma floor           below floor (reads gray): [["#ACAEB1",0.005]]
//     [PASS] CVD separation         worst all-pairs #ACAEB1↔#e24d8b ΔE 10.1 (deutan) · tritan 14.5
//     [PASS] Normal-vision floor    worst all-pairs #338ced↔#ACAEB1 ΔE 19.9 (normal)
//     [PASS] Contrast vs surface    all 3 >= 3:1
//
// O cinza contra a rosa fica em ΔE 18,5 (claro) e 10,1 (escuro) para daltonismo, fora da faixa de aviso (6 a 8).
// O "FAIL" de croma é o cinza ser cinza; o de claridade no escuro (L 0,75, acima de 0,70) é o cinza ser mais claro que as séries,
// o único jeito de separar da rosa sem encostar no fundo escuro do cartão.
const CINZA_OUTROS_VALIDADO = { claro: '#5D6164', escuro: '#ACAEB1' };
// Cor que o navegador pinta: frente com opacidade alfa sobre o fundo
function misturar(frente, fundo, alfa) {
  const canal = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(canal(fundo, i) + alfa * (canal(frente, i) - canal(fundo, i))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
// Diferença de até 1 por canal: o arredondamento muda de navegador para navegador
function corPerto(hex, esperado) {
  const canal = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return [0, 1, 2].every((i) => Math.abs(canal(hex, i) - canal(esperado, i)) <= 1);
}
function cinzaOutros() {
  const css = ler('comum.css');
  const par = (nome) => {
    const m = css.match(new RegExp('--' + nome + ':\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)', 'i'));
    assert.ok(m, '--' + nome + ' em comum.css');
    return { claro: m[1], escuro: m[2] };
  };
  const tinta = par('tinta'), cartao = par('cartao'), op = Graficos.OPACIDADE_OUTROS;
  return { claro: misturar(tinta.claro, cartao.claro, op), escuro: misturar(tinta.escuro, cartao.escuro, op) };
}

test('gráficos: o cinza de "Outros" na pizza é o validado nos dois modos e vem de uma constante só', () => {
  const op = Graficos.OPACIDADE_OUTROS;
  assert.equal(typeof op, 'number', 'Graficos.OPACIDADE_OUTROS');
  const cinza = cinzaOutros();
  for (const modo of ['claro', 'escuro']) {
    assert.ok(corPerto(cinza[modo], CINZA_OUTROS_VALIDADO[modo]), modo + ': ' + cinza[modo] + ' não é o cinza validado ' + CINZA_OUTROS_VALIDADO[modo] + ' (rode o validador de novo)');
  }
  const { svg } = Graficos.pizza(comValores([30, 20, 15, 12, 10, 6, 4, 3]), opcoesPizza);
  const outros = [...svg.matchAll(/<path class="g-(?:fatia|chave) g-outros"[^>]*>/g)].map((m) => m[0]);
  assert.equal(outros.length, 2, 'a fatia e a amostra da lista');
  for (const p of outros) assert.ok(p.includes('fill="currentColor" fill-opacity="' + op + '"'), p);
  const opacidades = [...svg.matchAll(/fill-opacity="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(opacidades, [String(op), String(op)], 'só "Outros" tem opacidade, e é a da constante');
});

test('gráficos: o cinza de "Outros" separa da 5ª e da 1ª cor no validador da skill dataviz, claro e escuro', { skip: validador ? false : 'validador da skill dataviz não encontrado nesta máquina' }, () => {
  const cinza = cinzaOutros();
  for (const [modo, fundo, cores, c] of [['light', '#F3F4F6', PALETA_VALIDADA.claro, cinza.claro], ['dark', '#1F2327', PALETA_VALIDADA.escuro, cinza.escuro]]) {
    assert.match(c, /^#[0-9A-F]{6}$/, modo + ': cinza calculado');
    // o validador sai com código 1 pelo croma do cinza (esperado); a saída vem do mesmo jeito
    let saida;
    try {
      saida = execFileSync(process.execPath, [validador, [cores[4], c, cores[0]].join(','), '--mode', modo, '--surface', fundo, '--pairs', 'all'], { encoding: 'utf8' });
    } catch (e) {
      saida = String(e.stdout || '') + String(e.stderr || '');
    }
    assert.match(saida, /\[PASS\] CVD separation/, modo + '\n' + saida);
    assert.match(saida, /\[PASS\] Normal-vision floor/, modo + '\n' + saida);
  }
});

// ---------------------------------------------------------------------------
// Glossário
test('glossário: os termos combinados, cada um com termo e definição', () => {
  assert.deepEqual(Object.keys(Glossario.TERMOS).sort(), ['acc', 'autonomo', 'aviso', 'conectado', 'faixa', 'marcacao', 'medido', 'onda', 'queda', 'simulado', 'sorteio', 'tempo-fantasma'].sort());
  for (const [k, t] of Object.entries(Glossario.TERMOS)) {
    assert.ok(t.termo && t.termo.trim(), k);
    assert.ok(t.definicao && t.definicao.length > 30, k);
    assert.doesNotMatch(t.definicao, /arranque rápido|arrancar rápido|acelere|avance/i, k);
  }
  assert.ok(Glossario.TERMOS.simulado.definicao.includes('não mede o trânsito real'));
});

test('glossário: todo data-termo usado nas páginas existe', () => {
  for (const f of paginasHtml) {
    for (const m of ler(f).matchAll(/data-termo="([^"]*)"/g)) assert.ok(Glossario.TERMOS[m[1]], f + ': ' + m[1]);
  }
});

function paginaComTermos() {
  const doc = criarDocumento();
  const p = doc.createElement('p');
  const d1 = doc.createElement('dfn'); d1.setAttribute('data-termo', 'onda'); d1.textContent = 'onda de freada';
  const d2 = doc.createElement('dfn'); d2.setAttribute('data-termo', 'nao-existe'); d2.textContent = 'outro';
  const d3 = doc.createElement('dfn'); d3.setAttribute('data-termo', 'sorteio'); d3.textContent = 'sorteio';
  p.appendChild(d1); p.appendChild(d2); p.appendChild(d3);
  doc.body.appendChild(p);
  return { doc, d1, d2, d3 };
}

test('glossário: ligar transforma o <dfn> num botão que mostra a definição; Esc fecha e devolve o foco', () => {
  const { doc, d1, d2 } = paginaComTermos();
  Glossario.ligar(doc);
  const botao = d1.querySelector('button');
  assert.ok(botao, 'o dfn ganha um botão');
  assert.equal(botao.getAttribute('type'), 'button');
  assert.equal(botao.textContent, 'onda de freada', 'o texto continua o mesmo');
  assert.equal(botao.getAttribute('aria-expanded'), 'false');
  assert.equal(d2.querySelector('button'), null, 'termo desconhecido continua texto');
  assert.equal(d2.textContent, 'outro');

  botao.focus();
  doc.disparar(botao, 'click');
  assert.equal(botao.getAttribute('aria-expanded'), 'true');
  const caixa = doc.getElementById(botao.getAttribute('aria-controls'));
  assert.ok(caixa && !caixa.hidden, 'a definição aparece');
  assert.equal(caixa.getAttribute('role'), 'dialog');
  assert.ok(caixa.getAttribute('aria-label') || caixa.getAttribute('aria-labelledby'));
  assert.ok(caixa.textContent.includes(Glossario.TERMOS.onda.definicao));
  assert.equal(doc.activeElement, caixa, 'o foco vai para a definição');
  assert.equal(caixa.getAttribute('tabindex'), '-1');

  doc.disparar(caixa, 'keydown', { key: 'Escape' });
  assert.ok(caixa.hidden, 'Esc fecha');
  assert.equal(botao.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.activeElement, botao, 'o foco volta ao termo');
});

test('glossário: um aberto por vez, o botão Fechar fecha, e ligar duas vezes não duplica', () => {
  const { doc, d1, d3 } = paginaComTermos();
  Glossario.ligar(doc);
  Glossario.ligar(doc);
  assert.equal(d1.querySelectorAll('button').length, 1);
  const b1 = d1.querySelector('button'), b3 = d3.querySelector('button');
  doc.disparar(b1, 'click');
  doc.disparar(b3, 'click');
  const c1 = doc.getElementById(b1.getAttribute('aria-controls')), c3 = doc.getElementById(b3.getAttribute('aria-controls'));
  assert.ok(c1.hidden && !c3.hidden);
  const fechar = c3.querySelector('button');
  assert.ok(/Fechar/.test(fechar.textContent));
  doc.disparar(fechar, 'click');
  assert.ok(c3.hidden);
  assert.equal(doc.activeElement, b3);
  assert.notEqual(b1.getAttribute('aria-controls'), b3.getAttribute('aria-controls'));
});

// ---------------------------------------------------------------------------
// Estilos comuns
test('comum.css: classes novas das peças comuns', () => {
  const css = ler('comum.css');
  for (const c of ['.cabecalho', '.rodape', '.em-tres-linhas', '.cartao-resultado', '.selo-medido', '.selo-simulado', '.icone', '.menu-botao', '.menu-lista', '.grafico', '.termo']) {
    assert.ok(css.includes(c), c);
  }
  assert.match(css, /@media \(max-width: 819\.98px\)[\s\S]*\.menu-botao/, 'botão Menu só abaixo de 820 px');
  assert.match(css, /prefers-reduced-motion/);
});
