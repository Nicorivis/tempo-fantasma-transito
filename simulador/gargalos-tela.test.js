// Testes das telas das cenas E e F: "Fila dupla" (fila-dupla.html, Tarefa 6) e "No gargalo" (gargalo.html, Tarefa 7).
// A página segue o modelo das outras cenas (modelo-cena.js): resumo em 3 linhas, a cena vista de cima, os controles,
// o cartão do resultado, o gráfico dos cenários com tabela, a leitura e o rodapé com o AVISO. Os números do cartão,
// do gráfico e da leitura vêm de gargalos-resultados.js por data-numero; nenhum é escrito à mão. Os controles rodam
// aqui com um documento de mentira (dublê), como em cruzamentos-tela.test.js.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');
const GR = require('./gargalos-resultados.js');
const G = require('./graficos.js');
const Menu = require('./menu.js');
const Junto = require('./junto.js');
const MC = require('./modelo-cena.js');
const AV = require('./avenida.js');
const GG = require('./gargalo.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // o worktree grava CRLF
const existe = (nome) => fs.existsSync(path.join(__dirname, nome));
// Só o texto que a pessoa lê: sem <script>, <style> e comentários.
const visivel = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
const texto = (h) => visivel(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
// Nada manda avançar, arrancar ou entrar (CTB, art. 252; regra do projeto). A mesma régua de cruzamentos-tela.test.js.
const MANDA = /avance|avancem|arranque|arrancar rápido|saia antes|acelere|pode ir\b|pode entrar|pode avançar|entre agora|entre já|hora de entrar|siga em frente|vá agora/i;

const ARQ = 'fila-dupla.html';
const CENA = GR.cenas.filaDupla;
// Parâmetros que a página escreve (data-parametro): da cena E (AV.CENA_E), senão do PADRAO da avenida.
const parametro = (caminho) => { const x = MC.ler(AV.CENA_E, caminho); return x === undefined ? MC.ler(AV.PADRAO, caminho) : x; };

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
    const m = GR.cenas[p[1]].medidas.find((q) => q.chave === p[4]);
    assert.ok(m, 'medida de ' + caminho);
    return Math.abs(x) < 0.5 * Math.pow(10, -m.casas) ? m.casas + 1 : m.casas;
  }
  return 0;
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
function abrir(arquivo, opcoes) {
  opcoes = opcoes || {};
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
  const espiao = Object.assign({}, AV, { criarAvenida: (op) => { criados.push(op); return AV.criarAvenida(op); } });
  const espiaoGargalo = Object.assign({}, GG, { criar: (op) => { criados.push(op); return GG.criar(op); } });
  const janela = {
    document: doc, devicePixelRatio: 1, innerHeight: 800, innerWidth: 360,
    matchMedia: (q) => ({ matches: !!opcoes.reduz && /prefers-reduced-motion: reduce/.test(q), addEventListener() {} }), addEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '', color: '#000' }),
    TempoFantasma: TF, GargalosResultados: GR, ModeloCena: MC, Graficos: G, AvenidaFantasma: espiao, Gargalo: espiaoGargalo,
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
const segundosDoRelogio = (s) => { const m = /(\d+):(\d\d)/.exec(String(s)); assert.ok(m, 'relógio: ' + s); return 60 * Number(m[1]) + Number(m[2]); };

// ------------------------------------------------------------ menu, página única e ligações
test('menu: Fila dupla entra em Experimentar, logo depois de Na avenida', () => {
  const i = Menu.PAGINAS.findIndex((p) => p.rota === 'avenida');
  assert.ok(i >= 0);
  assert.deepEqual(Menu.PAGINAS[i + 1], { rota: 'fila-dupla', arquivo: 'fila-dupla.html', titulo: 'Fila dupla', grupo: 'Experimentar' });
  assert.equal(Junto.ROTAS['fila-dupla'], 'fila-dupla.html');
  assert.equal(Junto.rotaDe('fila-dupla.html'), 'fila-dupla');
});

test('tudo.html leva à cena Fila dupla', () => {
  assert.ok(ler('tudo.html').includes('<a href="#fila-dupla" data-pagina="fila-dupla.html">Fila dupla</a>'));
});

// ------------------------------------------------------------ a página
test(`${ARQ}: existe e, sem CSS, a ordem é cabeçalho, título, em 3 linhas, cena, cartão, gráfico, leitura e rodapé`, () => {
  assert.ok(existe(ARQ), ARQ);
  const html = ler(ARQ);
  const pos = (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, ARQ + ': falta ' + marca); return i; };
  const ordem = ['<header class="cabecalho"', '<h1', 'class="em-tres-linhas"', '<canvas id="cena"', 'class="cartao-resultado"', 'data-grafico', '<section class="secao"', '</main>', '<footer class="rodape"'];
  for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), ordem[k - 1] + ' antes de ' + ordem[k]);
  assert.match(html, /<nav class="topo"[^>]*>\s*<a href="tudo\.html#fila-dupla">/, 'o menu escrito leva à página única, nesta tela');
});

test(`${ARQ}: em 3 linhas diz o que é, o que mostra e o que ainda não sabemos, sem número`, () => {
  const t = bloco(ler(ARQ), 'em-tres-linhas', 'ul');
  const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(itens.length, 3);
  assert.match(itens[0], /^<strong>O que é:<\/strong>/);
  assert.match(itens[1], /^<strong>O que mostra:<\/strong>/);
  assert.match(itens[2], /^<strong>O que ainda não sabemos:<\/strong>/);
  assert.doesNotMatch(t, /\d/);
});

test(`${ARQ}: todo data-numero resolve para um número de gargalos-resultados.js`, () => {
  const html = ler(ARQ);
  const tags = [...html.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => atributos(m[0]));
  assert.ok(tags.length >= 8);
  for (const a of tags) {
    assert.equal(a['data-fonte'], 'gargalos', a['data-numero'] + ': data-fonte gargalos');
    const x = MC.ler(GR, a['data-numero']);
    assert.ok(typeof x === 'number' && Number.isFinite(x), 'caminho sem número: ' + a['data-numero']);
    assert.ok(!('data-casas' in a), 'casas vêm da medida: ' + a['data-numero']);
  }
  // sem JS, só o traço: nenhum número à mão
  for (const m of html.matchAll(/data-numero="[^"]*"[^>]*>([^<]*)</g)) assert.equal(m[1], '–', m[0]);
  assert.match(html, /<script src="gargalos-resultados\.js"/);
});

test(`${ARQ}: todo parâmetro escrito pela página (data-parametro) existe em AV.CENA_E ou no PADRAO da avenida`, () => {
  const html = ler(ARQ);
  const achados = [...html.matchAll(/data-parametro="([^"]+)"[^>]*>([^<]*)</g)];
  assert.ok(achados.length >= 2, 'as distâncias da van vêm de avenida.js');
  for (const m of achados) {
    const x = parametro(m[1]);
    assert.ok(typeof x === 'number' && Number.isFinite(x), m[1]);
    assert.equal(m[2], '–', 'sem JS, o traço: ' + m[1]);
  }
});

test(`${ARQ}: cartão com o número do arquivo, marcação, selo Simulado, fonte e AVISO`, () => {
  const c = bloco(ler(ARQ), 'cartao-resultado', 'section');
  assert.match(c, /class="numero"[^>]*>\s*<span data-numero="cenas\.filaDupla\.cenarios\.[A-Za-z0-9]+\.[a-zA-Z]+\.media" data-fonte="gargalos"/, 'o número grande vem do arquivo');
  assert.match(c, /class="marcacao"[^>]*>[^<]*ESTIMATIVA/);
  assert.match(c, /class="selo-simulado"/);
  assert.match(c, /experimentos-gargalos\.js/, 'fonte do número');
  const av = /<p class="aviso-cartao" data-aviso>([^<]*)<\/p>/.exec(c);
  assert.ok(av, 'AVISO no cartão');
  assert.equal(av[1], TF.AVISO);
  // as quatro medidas pedidas: viagem contra a base, passaram pelo meio, espera de quem cruza, cruzamento bloqueado
  const campos = [...c.matchAll(/data-campo="([^"]+)"/g)].map((m) => m[1]);
  for (const k of ['viagem.contraBase.dif', 'passaramNoMeio.media', 'esperaTravessia.media', 'caixaBloqueada.media', 'concluidos.media']) assert.ok(campos.includes(k), k);
  // os números do cartão, preenchidos como o modelo faz, com as casas da medida
  const els = [...c.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => { const a = atributos(m[0]); return { a, textContent: '', getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a }; });
  MC.preencherNumeros({ querySelectorAll: () => els }, { gargalos: GR });
  for (const e of els) {
    const caminho = e.a['data-numero'], x = MC.ler(GR, caminho);
    const t = G.num(x, casasEsperadas(caminho, x));
    assert.equal(e.textContent, ('data-sinal' in e.a && Number(x.toFixed(casasEsperadas(caminho, x))) > 0 ? '+' : '') + t, caminho);
  }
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
  for (const a of html.matchAll(/<([a-z]+)\b[^>]*\sdata-aviso\b[^>]*>([^<]*)<\/\1>/g)) assert.equal(a[2], TF.AVISO, 'AVISO escrito igual ao de nucleo.js');
  assert.ok((html.match(/\sdata-aviso\b/g) || []).length >= 4);
});

test(`${ARQ}: o gráfico mostra a espera de quem cruza em cinco cenários, com tabela e AVISO`, () => {
  const html = ler(ARQ);
  const tags = [...html.matchAll(/<div [^>]*data-grafico[^>]*>/g)].map((m) => atributos(m[0]));
  assert.equal(tags.length, 1, 'um gráfico de cenários');
  const a = tags[0];
  assert.equal(a['data-fonte'], 'gargalos');
  assert.equal(a['data-cena'], 'filaDupla');
  assert.equal(a['data-medida'], 'esperaTravessia');
  assert.equal(a['data-itens'], 'nao0|perto0|perto20|perto40|meio0');
  const g = { a, innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a };
  assert.equal(MC.desenharGraficos({ querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) }, null, G, null, GR), 1);
  assert.match(g.innerHTML, /<table class="tabela-grafico">/);
  assert.ok(g.innerHTML.includes(TF.AVISO), 'AVISO no gráfico');
  for (const k of a['data-itens'].split('|')) assert.ok(g.innerHTML.includes(CENA.cenarios[k].nome.replace(/&/g, '&amp;')), k);
  assert.match(html, /data-grafico[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
});

test(`${ARQ}: sem fetch nem XMLHttpRequest; dados por <script src>, na ordem certa, nada de fora`, () => {
  const html = ler(ARQ);
  assert.doesNotMatch(html, /fetch\(|fetch\b|XMLHttpRequest/);
  assert.doesNotMatch(html, /<script src="(https?:)?\/\/|<link [^>]*href="(https?:)?\/\//);
  const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  for (const f of ['menu.js', 'junto.js', 'icones.js', 'nucleo.js', 'corredor.js', 'avenida.js', 'graficos.js', 'glossario.js', 'gargalos-resultados.js', 'modelo-cena.js']) {
    assert.ok(src.includes(f), ARQ + ' carrega ' + f);
    assert.ok(existe(f), f);
  }
  assert.ok(src.indexOf('nucleo.js') < src.indexOf('corredor.js') && src.indexOf('corredor.js') < src.indexOf('avenida.js'), 'avenida.js usa nucleo.js e corredor.js');
  assert.ok(src.indexOf('nucleo.js') < src.indexOf('graficos.js'));
  const chamada = /ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
  assert.ok(chamada);
  assert.equal(chamada[1], 'fila-dupla');
  assert.match(html, /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, '/);
});

test(`${ARQ}: os controles ficam em grupos com rótulo e ícone`, () => {
  const html = ler(ARQ);
  const grupos = [...html.matchAll(/<div class="grupo[^"]*" role="group" aria-label="([^"]+)">/g)];
  assert.ok(grupos.length >= 3);
  for (const g of grupos) {
    const depois = html.slice(g.index + g[0].length, g.index + g[0].length + 200);
    assert.match(depois, /^\s*<span><span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>[^<]+<\/span>/, g[1]);
  }
  for (const m of html.matchAll(/data-icone="([a-z]+)"/g)) assert.ok(require('./icones.js').NOMES.includes(m[1]), m[1]);
  assert.ok(grupos.some((g) => g[1] === 'Fila dupla'));
  assert.ok(grupos.some((g) => g[1] === 'Param no meio se faltar espaço'));
});

test(`${ARQ}: nenhuma palavra manda avançar, arrancar ou entrar; nenhum artigo do CTB; nada de celular nem de "18%"`, () => {
  const html = ler(ARQ).replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(html, MANDA, 'no texto e nas frases do script');
  assert.doesNotMatch(html, /\bart(igo)?\.?\s*\d/i, 'nenhum número de artigo do CTB');
  assert.doesNotMatch(html, /celular/i, 'nada sobre celular nesta cena');
  assert.doesNotMatch(html, /18\s*%/);
});

test(`${ARQ}: nenhum número solto no resumo, no cartão, na legenda do gráfico e na leitura`, () => {
  const html = ler(ARQ);
  // "faixa de 95%" é a definição da faixa (como "Intervalo de 95%" nas outras cenas), não um resultado
  const semVivos = (s) => s.replace(/<span [^>]*data-(?:numero|parametro|nome-cenario|nome-base)[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '');
  const partes = [bloco(html, 'em-tres-linhas', 'ul'), bloco(html, 'cartao-resultado', 'section'), /<figcaption[\s\S]*?<\/figcaption>/.exec(html)[0], bloco(html, 'passos', 'ol')];
  for (const p of partes) assert.doesNotMatch(semVivos(p), /\d/, semVivos(p).slice(0, 160));
  // e nenhum número de resultado escrito à mão em lugar nenhum do texto visível
  const t = ' ' + visivel(html).replace(/<span [^>]*data-numero[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '') + ' ';
  for (const [k, c] of Object.entries(CENA.cenarios)) {
    for (const m of CENA.medidas) {
      const q = c[m.chave];
      for (const x of [q.media, q.de, q.ate].concat(q.contraBase ? [q.contraBase.dif, q.contraBase.de, q.contraBase.ate] : [])) {
        const s = G.num(Math.abs(x), m.casas);
        if (!/,/.test(s) && Math.abs(x) < 10) continue; // 0, 1, 4... aparecem como nome de opção
        assert.ok(!new RegExp('[^\\d,.]' + s.replace(/[.,]/g, '\\$&') + '[^\\d,]').test(t), k + '.' + m.chave + ': ' + s + ' escrito à mão');
      }
    }
  }
});

test(`${ARQ}: textos das fontes: Washington mede infrações; a Universidade da Flórida não é reproduzida`, () => {
  const ps = paragrafos(ler(ARQ));
  const wash = ps.filter((p) => /Washington/.test(p));
  assert.ok(wash.length >= 1, 'parágrafo de Washington');
  for (const p of wash) { assert.match(p, /infrações/); assert.match(p, /SÓ TRECHO/); assert.match(p, /não tempo/); }
  const flor = ps.filter((p) => /Flórida/.test(p));
  assert.ok(flor.length >= 1, 'parágrafo da Universidade da Flórida');
  for (const p of flor) {
    assert.match(p, /SÓ TRECHO/);
    assert.match(p, /SIMULAÇÃO/);
    assert.match(p, /não reproduz/);
    assert.match(p, /rede de quadras/);
  }
  // zona de carga: se a entrega sai da faixa, é o cenário "Nenhuma"
  assert.ok(ps.some((p) => /zona de carga/i.test(p) && /“Nenhuma”/.test(p)), 'zona de carga = cenário Nenhuma');
});

test(`${ARQ}: a van fica a hora toda; o bloqueio só pesa com a fila de baixo no cruzamento; o aviso do projeto não tira a van`, () => {
  const t = texto(ler(ARQ));
  assert.match(t, /a hora toda/);
  assert.match(t, /entrega curta/);
  assert.match(t, /a medir/);
  assert.match(t, /o bloqueio quase não atrasa quem cruza/, 'achado da Tarefa 3, passo 4');
  assert.doesNotMatch(t, /quase ninguém bloqueia/);
  assert.match(t, /fila de baixo/);
  const ps = paragrafos(ler(ARQ));
  const projeto = ps.filter((p) => /não tira a van da faixa/.test(p));
  assert.equal(projeto.length, 1, 'ligação com o projeto');
  assert.match(projeto[0], /já aconteceu/);
  assert.match(projeto[0], /INFERÊNCIA/);
  assert.match(t, /nada manda entrar no cruzamento/i);
  // "perto de metade" é HIPÓTESE; a média da viagem conta só quem saiu (INFERÊNCIA)
  assert.ok(ps.some((p) => /metade/.test(p) && /HIPÓTESE/.test(p)), '"perto de metade" com HIPÓTESE');
  assert.ok(ps.some((p) => /só quem saiu/.test(p) && /INFERÊNCIA/.test(p)), 'viagem só de quem saiu');
  // todo parágrafo com teto ou 2/3 traz "nenhum teste de rua" (regra das cenas E e F)
  for (const p of ps.filter((x) => /\bteto\b|2\/3/.test(x))) assert.match(p, /nenhum teste de rua/, p);
});

// ------------------------------------------------------------ controles e cena ao vivo
test(`${ARQ}: começa parada; anda só depois de "Começar"; Pausar para`, () => {
  const p = abrir(ARQ);
  const b = p.doc.querySelector('button[class="principal"]');
  assert.ok(b, 'botão principal');
  assert.match(b.textContent || /<button class="principal"[^>]*>([^<]+)</.exec(p.html)[1], /Começar/);
  assert.equal(p.quadros.length, 0, 'nenhum quadro pedido antes de Começar');
  assert.equal(p.criados.length, 1, 'o modelo da cena é criado parado');
  const op = p.criados[0];
  assert.equal(op.travessia, true, 'com a rua que cruza');
  const antes = segundosDoRelogio(p.porId.cTempo.textContent);
  b.click();
  assert.ok(p.quadros.length >= 1, 'Começar pede quadros');
  rodarQuadros(p, 3);
  assert.ok(p.quadros.length >= 1, 'continua andando');
  assert.ok(segundosDoRelogio(p.porId.cTempo.textContent) > antes, 'o relógio da cena andou');
  b.click();
  rodarQuadros(p, 1);
  assert.equal(p.quadros.length, 0, 'Pausar para de pedir quadros');
  assert.match(p.html, /IntersectionObserver/, 'para quando sai da tela');
});

test(`${ARQ}: com prefers-reduced-motion, Começar avança aos saltos, sem animação`, () => {
  assert.match(ler(ARQ), /prefers-reduced-motion: reduce/);
  const p = abrir(ARQ, { reduz: true });
  const b = p.doc.querySelector('button[class="principal"]');
  assert.match(b.textContent, /Avançar um minuto/);
  const antes = segundosDoRelogio(p.porId.cTempo.textContent);
  b.click();
  assert.equal(p.quadros.length, 0, 'sem animação');
  assert.equal(segundosDoRelogio(p.porId.cTempo.textContent) - antes, 60, 'um salto de um minuto');
  assert.match(p.porId.estadoVivo.textContent, /Relógio da cena/);
});

test(`${ARQ}: os contadores ficam fora do desenho: cruzamento bloqueado (min) e esperando na rua que cruza (carros)`, () => {
  const html = ler(ARQ);
  const cont = [...html.matchAll(/<div [^>]*data-contador[^>]*>/g)];
  assert.ok(cont.length >= 2);
  const canvas = html.indexOf('<canvas id="cena"');
  const fimCanvas = html.indexOf('</canvas>', canvas);
  for (const c of cont) assert.ok(c.index > fimCanvas, 'contador fora do canvas');
  assert.match(html, /<dt>Cruzamento bloqueado<\/dt>/);
  assert.match(html, /<dt>Esperando na rua que cruza<\/dt>/);
  const p = abrir(ARQ);
  p.botao('data-bloqueiam', '40').click();
  p.doc.querySelector('button[class="principal"]').click();
  rodarQuadros(p, 30);
  assert.match(p.porId.cBloq.textContent, /^\d+(,\d)? min$/);
  assert.match(p.porId.cFila.textContent, /^\d+ carros?$/);
  for (const id of ['cBloq', 'cFila', 'cMeio', 'cTempo']) assert.doesNotMatch(String(p.porId[id].textContent), /NaN|undefined|Infinity/, id);
});

test(`${ARQ}: chaves "Fila dupla" e "Param no meio se faltar espaço"; Perto do semáforo com 40% mostra perto40`, () => {
  const p = abrir(ARQ);
  const op = () => p.criados[p.criados.length - 1];
  assert.deepEqual(p.botoes.filter((b) => 'data-fila' in b.attrs).map((b) => b.attrs['data-fila']), ['nao', 'perto', 'meio']);
  assert.deepEqual(p.botoes.filter((b) => 'data-bloqueiam' in b.attrs).map((b) => b.attrs['data-bloqueiam']), ['0', '10', '20', '40']);
  assert.match(p.html, /data-fila="nao"[^>]*>Nenhuma</);
  assert.match(p.html, /data-fila="perto"[^>]*>Perto do semáforo</);
  assert.match(p.html, /data-fila="meio"[^>]*>No meio da quadra</);
  for (const v of ['0', '10', '20', '40']) assert.match(p.html, new RegExp('data-bloqueiam="' + v + '"[^>]*>' + v + '%<'));
  p.botao('data-fila', 'perto').click();
  p.botao('data-bloqueiam', '40').click();
  assert.ok(p.cartao().length >= 5);
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.filaDupla.cenarios.perto40.')), p.cartao().join(' '));
  assert.deepEqual([op().filaDupla, op().bloqueiam, op().travessia], ['perto', 0.4, true]);
  assert.deepEqual(p.ligados('data-fila'), ['perto']);
  assert.deepEqual(p.ligados('data-bloqueiam'), ['40']);
  const nome = p.els.find((e) => e.hasAttribute('data-nome-cenario'));
  assert.equal(nome.textContent, CENA.cenarios.perto40.nome);
  const grande = p.els.find((e) => e.getAttribute('data-campo') === 'passaramNoMeio.media');
  assert.equal(grande.textContent, G.num(CENA.cenarios.perto40.passaramNoMeio.media, 0));
  // a base não tem diferença para ela mesma
  p.botao('data-fila', 'nao').click();
  p.botao('data-bloqueiam', '0').click();
  assert.ok(p.cartao().every((c) => c.startsWith('cenas.filaDupla.cenarios.' + CENA.base + '.')));
  assert.ok(p.els.find((e) => e.hasAttribute('data-so-com-base')).hidden);
});

test(`${ARQ}: as 12 combinações têm cenário gerado, e a cena ao vivo usa as opções dele`, () => {
  const p = abrir(ARQ);
  const op = () => p.criados[p.criados.length - 1];
  let n = 0;
  for (const f of ['nao', 'perto', 'meio']) {
    for (const b of ['0', '10', '20', '40']) {
      p.botao('data-fila', f).click();
      p.botao('data-bloqueiam', b).click();
      const k = f + b;
      assert.ok(Object.prototype.hasOwnProperty.call(CENA.cenarios, k), 'cenário gerado: ' + k);
      assert.ok(p.cartao().every((c) => c.startsWith('cenas.filaDupla.cenarios.' + k + '.')), k);
      const o = CENA.cenarios[k].opcoes;
      assert.deepEqual([op().filaDupla, op().bloqueiam, op().travessia], [o.filaDupla, o.bloqueiam, o.travessia], k);
      assert.equal(p.els.find((e) => e.hasAttribute('data-so-com-base')).hidden, k === CENA.base, k);
      n++;
    }
  }
  assert.equal(n, Object.keys(CENA.cenarios).length);
});

test(`${ARQ}: Recomeçar e Outros motoristas criam uma rodada nova, parada`, () => {
  const p = abrir(ARQ);
  const n = p.criados.length;
  p.botao('id', 'btRecomecar').click();
  assert.equal(p.criados.length, n + 1);
  assert.equal(p.criados[n].semente, p.criados[n - 1].semente, 'Recomeçar repete os motoristas');
  p.botao('id', 'btOutros').click();
  assert.equal(p.criados.length, n + 2);
  assert.notEqual(p.criados[n + 1].semente, p.criados[n].semente, 'Outros motoristas troca a semente');
  assert.equal(p.quadros.length, 0, 'continua parada');
});

// ============================================================ "No gargalo" (gargalo.html), Tarefa 7 das cenas E e F
// A queda de capacidade num gargalo de rodovia. O teto de cerca de 2/3 nunca aparece sem "nenhum teste de rua chegou a
// esse teto com informação ao motorista"; a "metade da queda" é sempre "e se" (NÃO ENCONTRADO).
const ARQ_G = 'gargalo.html';
const CENA_G = GR.cenas.gargalo;
const QUEDAS = ['queda15', 'toda', 'queda8', 'metade', 'nenhuma'];
// casas: as da medida (casasEsperadas) ou, fora das medidas (teto, semQuedaMenos), as de data-casas
const casasG = (caminho, a, x) => (('data-casas' in a) ? Number(a['data-casas']) : casasEsperadas(caminho, x));
const ehMedida = (caminho) => { const p = caminho.split('.'); return p[0] === 'cenas' && p[2] === 'cenarios' && GR.cenas[p[1]].medidas.some((m) => m.chave === p[4]); };
// Relógio da estrada na tela: "1 h 05 min".
const minutosDoRelogio = (s) => { const m = /(\d+) h (\d\d) min/.exec(String(s)); assert.ok(m, 'relógio: ' + s); return 60 * Number(m[1]) + Number(m[2]); };
// Parágrafos, itens de lista e legendas de figura do texto visível, sem as marcas.
const trechos = (html) => [...visivel(html).matchAll(/<(p|li|figcaption)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

test('menu: No gargalo entra em Experimentar, logo depois de Na estrada', () => {
  const i = Menu.PAGINAS.findIndex((p) => p.rota === 'estrada');
  assert.ok(i >= 0);
  assert.deepEqual(Menu.PAGINAS[i + 1], { rota: 'gargalo', arquivo: 'gargalo.html', titulo: 'No gargalo', grupo: 'Experimentar' });
  assert.equal(Junto.ROTAS.gargalo, 'gargalo.html');
  assert.equal(Junto.rotaDe('gargalo.html'), 'gargalo');
});

test('tudo.html leva à cena No gargalo', () => {
  assert.ok(ler('tudo.html').includes('<a href="#gargalo" data-pagina="gargalo.html">No gargalo</a>'));
});

test(`${ARQ_G}: existe e, sem CSS, a ordem é cabeçalho, título, em 3 linhas, cena, curvas, cartão, teto, gráfico, leitura e rodapé`, () => {
  assert.ok(existe(ARQ_G), ARQ_G);
  const html = ler(ARQ_G);
  const pos = (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, ARQ_G + ': falta ' + marca); return i; };
  const ordem = ['<header class="cabecalho"', '<h1', 'class="em-tres-linhas"', '<canvas id="cena"', '<canvas id="curvas"', 'class="cartao-resultado"', 'class="caixa-teto"', 'data-grafico', '<section class="secao"', '</main>', '<footer class="rodape"'];
  for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), ordem[k - 1] + ' antes de ' + ordem[k]);
  assert.match(html, /<nav class="topo"[^>]*>\s*<a href="tudo\.html#gargalo">/, 'o menu escrito leva à página única, nesta tela');
  assert.match(html, /<a href="gargalo\.html" aria-current="page">No gargalo<\/a>/);
});

test(`${ARQ_G}: em 3 linhas diz o que é, o que mostra e o que ainda não sabemos, sem número`, () => {
  const t = bloco(ler(ARQ_G), 'em-tres-linhas', 'ul');
  const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(itens.length, 3);
  assert.match(itens[0], /^<strong>O que é:<\/strong>/);
  assert.match(itens[1], /^<strong>O que mostra:<\/strong>/);
  assert.match(itens[2], /^<strong>O que ainda não sabemos:<\/strong>/);
  assert.doesNotMatch(t, /\d/);
});

test(`${ARQ_G}: todo data-numero resolve para um número de gargalos-resultados.js; data-casas só fora das medidas`, () => {
  const html = ler(ARQ_G);
  const tags = [...html.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => atributos(m[0]));
  assert.ok(tags.length >= 10);
  for (const a of tags) {
    assert.equal(a['data-fonte'], 'gargalos', a['data-numero'] + ': data-fonte gargalos');
    const x = MC.ler(GR, a['data-numero']);
    assert.ok(typeof x === 'number' && Number.isFinite(x), 'caminho sem número: ' + a['data-numero']);
    if (ehMedida(a['data-numero'])) assert.ok(!('data-casas' in a), 'casas vêm da medida: ' + a['data-numero']);
    else if (a['data-numero'] !== 'sorteios') assert.ok('data-casas' in a, 'fora das medidas, data-casas: ' + a['data-numero']);
  }
  for (const m of html.matchAll(/data-numero="[^"]*"[^>]*>([^<]*)</g)) assert.equal(m[1], '–', m[0]);
  assert.match(html, /<script src="gargalos-resultados\.js"/);
});

test(`${ARQ_G}: todo parâmetro escrito pela página (data-parametro) existe em Gargalo.PADRAO`, () => {
  const html = ler(ARQ_G);
  const achados = [...html.matchAll(/data-parametro="([^"]+)"[^>]*>([^<]*)</g)];
  assert.ok(achados.length >= 3, 'capacidade, demanda e limiar vêm de gargalo.js');
  for (const m of achados) {
    const x = MC.ler(GG.PADRAO, m[1]);
    assert.ok(typeof x === 'number' && Number.isFinite(x), m[1]);
    assert.equal(m[2], '–', 'sem JS, o traço: ' + m[1]);
  }
});

test(`${ARQ_G}: cartão com fila no pico, minutos até sumir, "sem queda, menos" com faixa, marcação, selo, fonte e AVISO`, () => {
  const c = bloco(ler(ARQ_G), 'cartao-resultado', 'section');
  assert.match(c, /class="numero"[^>]*>\s*<span data-numero="cenas\.gargalo\.cenarios\.toda\.filaNoPico\.media" data-fonte="gargalos"/, 'o número grande vem do arquivo');
  assert.match(c, /class="marcacao"[^>]*>[^<]*ESTIMATIVA/);
  assert.match(c, /class="selo-simulado"/);
  assert.match(c, /experimentos-gargalos\.js/, 'fonte do número');
  const av = /<p class="aviso-cartao" data-aviso>([^<]*)<\/p>/.exec(c);
  assert.ok(av, 'AVISO no cartão');
  assert.equal(av[1], TF.AVISO);
  const campos = [...c.matchAll(/data-campo="([^"]+)"/g)].map((m) => m[1]);
  for (const k of ['filaNoPico.media', 'filaNoPico.de', 'filaNoPico.ate', 'minutosAteSumir.media', 'semQuedaMenos.media', 'semQuedaMenos.de', 'semQuedaMenos.ate', 'vazaoNaFila.media']) assert.ok(campos.includes(k), k);
  const els = [...c.matchAll(/<[a-z0-9]+\s[^>]*data-numero=[^>]*>/g)].map((m) => { const a = atributos(m[0]); return { a, textContent: '', getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a }; });
  MC.preencherNumeros({ querySelectorAll: () => els }, { gargalos: GR });
  for (const e of els) {
    const caminho = e.a['data-numero'], x = MC.ler(GR, caminho);
    assert.equal(e.textContent, G.num(x, casasG(caminho, e.a, x)), caminho);
  }
});

test(`${ARQ_G}: a caixa do teto tem o texto combinado, com o número do arquivo`, () => {
  const html = ler(ARQ_G);
  const caixa = bloco(html, 'caixa-teto', 'aside');
  const exato = 'Teto teórico: <span data-numero="cenas.gargalo.cenarios.toda.teto" data-fonte="gargalos" data-casas="0">–</span>% menos fila no pico se a queda sumisse inteira (ESTIMATIVA, conta). Nenhum teste de rua chegou a esse teto com informação ao motorista.';
  assert.ok(caixa.replace(/\s+/g, ' ').includes(exato), caixa);
  const e = { a: { 'data-numero': 'cenas.gargalo.cenarios.toda.teto', 'data-fonte': 'gargalos', 'data-casas': '0' }, textContent: '' };
  e.getAttribute = (n) => (n in e.a ? e.a[n] : null); e.hasAttribute = (n) => n in e.a;
  MC.preencherNumeros({ querySelectorAll: () => [e] }, { gargalos: GR });
  assert.equal(e.textContent, G.num(CENA_G.cenarios.toda.teto, 0));
});

test(`${ARQ_G}: todo trecho com "teto" ou "2/3" diz que nenhum teste de rua chegou lá; a metade é "e se" e NÃO ENCONTRADO`, () => {
  const html = ler(ARQ_G);
  const ts = trechos(html);
  const comTeto = ts.filter((p) => /\bteto\b|2\/3/i.test(p));
  assert.ok(comTeto.length >= 2, 'a caixa e a leitura falam do teto');
  for (const p of comTeto) assert.match(p, /nenhum teste de rua/i, p);
  const metade = ts.filter((p) => /metade/i.test(p));
  assert.ok(metade.length >= 1, 'parágrafo da metade');
  for (const p of metade) { assert.match(p, /\be se\b/, p); assert.match(p, /NÃO ENCONTRADO/, p); }
  // no texto do script, o teto e o 2/3 também não aparecem soltos
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotMatch(m[1], /'[^']*\bteto\b[^']*'|2\/3/, 'frase do script com teto');
});

test(`${ARQ_G}: os textos obrigatórios: a queda medida, Anderson e Davis, o modelo de fila, as ondas e o link para Na estrada`, () => {
  const ts = trechos(ler(ARQ_G));
  const tem = (re, ...e) => { const p = ts.filter((x) => re.test(x)); assert.ok(p.length >= 1, String(re)); for (const r of e) assert.ok(p.some((x) => r.test(x)), String(re) + ' com ' + String(r)); };
  tem(/8% a 15%/, /CONFIRMADO \(resumo\)/, /RUA/);
  tem(/Anderson e Davis/, /CONFIRMADO \(resumo\)/, /três gargalos da Califórnia/, /Nem todo gargalo/);
  tem(/modelo de fila/, /aplica a queda medida, não a faz nascer/);
  tem(/alisar as ondas/, /consumo/, /emissão/, /segurança/, /não de tempo/, /INFERÊNCIA/);
  assert.match(ler(ARQ_G), /<a href="estrada\.html">as ondas que andam para trás na fila<\/a>/);
  // a vazão na fila sem queda é a capacidade sem queda (decisão do controlador)
  const html = ler(ARQ_G);
  const p = [...visivel(html).matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]).filter((x) => x.includes('data-numero="cenas.gargalo.cenarios.nenhuma.vazaoNaFila.media"'));
  assert.ok(p.length >= 1, 'a vazão na fila sem queda aparece na leitura');
  assert.ok(p.some((x) => /capacidade sem queda/.test(x)), 'e é explicada como a capacidade sem queda');
});

test(`${ARQ_G}: o AVISO de nucleo.js na cena, no cartão, no gráfico, na legenda e no rodapé, escrito também sem JS`, () => {
  const html = ler(ARQ_G);
  const r = html.slice(html.indexOf('<footer class="rodape"'));
  assert.match(r, /<a href="fontes\.html">Fontes<\/a>/);
  const av = /<p class="aviso" data-aviso>([^<]*)<\/p>/.exec(r);
  assert.ok(av, 'AVISO no rodapé');
  assert.equal(av[1], TF.AVISO);
  assert.match(html, /<p class="aviso-cena" data-aviso>/, 'AVISO junto da cena');
  assert.match(bloco(html, 'legenda', 'ul'), /<li data-aviso>/, 'AVISO na legenda do desenho');
  for (const a of html.matchAll(/<([a-z]+)\b[^>]*\sdata-aviso\b[^>]*>([^<]*)<\/\1>/g)) assert.equal(a[2], TF.AVISO, 'AVISO escrito igual ao de nucleo.js');
  assert.ok((html.match(/\sdata-aviso\b/g) || []).length >= 4);
});

test(`${ARQ_G}: o gráfico mostra a fila no pico nos cinco cenários, com tabela e AVISO`, () => {
  const html = ler(ARQ_G);
  const tags = [...html.matchAll(/<div [^>]*data-grafico[^>]*>/g)].map((m) => atributos(m[0]));
  assert.equal(tags.length, 1, 'um gráfico de cenários');
  const a = tags[0];
  assert.equal(a['data-fonte'], 'gargalos');
  assert.equal(a['data-cena'], 'gargalo');
  assert.equal(a['data-medida'], 'filaNoPico');
  assert.equal(a['data-itens'], 'queda15|toda|queda8|metade|nenhuma');
  const g = { a, innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in a ? a[n] : null), hasAttribute: (n) => n in a };
  assert.equal(MC.desenharGraficos({ querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) }, null, G, null, GR), 1);
  assert.match(g.innerHTML, /<table class="tabela-grafico">/);
  assert.ok(g.innerHTML.includes(TF.AVISO), 'AVISO no gráfico');
  for (const k of a['data-itens'].split('|')) assert.ok(g.innerHTML.includes(CENA_G.cenarios[k].nome.replace(/&/g, '&amp;')), k);
  assert.match(html, /data-grafico[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
});

test(`${ARQ_G}: as curvas acumuladas têm descrição em texto, e a legenda diz que a área entre elas é a espera`, () => {
  const html = ler(ARQ_G);
  const tag = /<canvas id="curvas"[^>]*>/.exec(html);
  assert.ok(tag, 'segundo canvas');
  const a = atributos(tag[0]);
  assert.equal(a.role, 'img');
  assert.match(a['aria-label'], /chegadas/i);
  assert.match(a['aria-label'], /saídas/i);
  assert.match(a['aria-label'], /espera/);
  const leg = bloco(html, 'legenda-curvas', 'ul');
  assert.match(texto(leg), /Chegadas/);
  assert.match(texto(leg), /Saídas/);
  assert.match(texto(leg), /A área entre as duas é a espera/);
});

test(`${ARQ_G}: sem fetch nem XMLHttpRequest; dados por <script src>, na ordem certa, nada de fora`, () => {
  const html = ler(ARQ_G);
  assert.doesNotMatch(html, /fetch\(|fetch\b|XMLHttpRequest/);
  assert.doesNotMatch(html, /<script src="(https?:)?\/\/|<link [^>]*href="(https?:)?\/\//);
  const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  for (const f of ['menu.js', 'junto.js', 'icones.js', 'nucleo.js', 'gargalo.js', 'graficos.js', 'glossario.js', 'gargalos-resultados.js', 'modelo-cena.js']) {
    assert.ok(src.includes(f), ARQ_G + ' carrega ' + f);
    assert.ok(existe(f), f);
  }
  assert.ok(src.indexOf('nucleo.js') < src.indexOf('gargalo.js'), 'gargalo.js usa nucleo.js');
  assert.ok(src.indexOf('nucleo.js') < src.indexOf('graficos.js'));
  const chamada = /ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
  assert.ok(chamada);
  assert.equal(chamada[1], 'gargalo');
  assert.match(html, /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, '/);
});

test(`${ARQ_G}: os controles ficam em grupos com rótulo e ícone; o tempo acelerado tem rótulo`, () => {
  const html = ler(ARQ_G);
  const grupos = [...html.matchAll(/<div class="grupo[^"]*" role="group" aria-label="([^"]+)">/g)];
  assert.ok(grupos.length >= 1);
  for (const g of grupos) {
    const depois = html.slice(g.index + g[0].length, g.index + g[0].length + 200);
    assert.match(depois, /^\s*<span><span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>[^<]+<\/span>/, g[1]);
  }
  for (const m of html.matchAll(/data-icone="([a-z]+)"/g)) assert.ok(require('./icones.js').NOMES.includes(m[1]), m[1]);
  assert.ok(grupos.some((g) => g[1] === 'Queda depois que a fila se forma'));
  assert.match(texto(html), /1 min da cena = 1 h na estrada/);
});

test(`${ARQ_G}: nenhuma palavra manda avançar, arrancar ou acelerar; nenhum artigo do CTB; nada de celular nem de "18%"`, () => {
  const html = ler(ARQ_G).replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(html, MANDA, 'no texto e nas frases do script');
  assert.doesNotMatch(html, /acelere/i);
  assert.doesNotMatch(html, /\bart(igo)?\.?\s*\d/i, 'nenhum número de artigo do CTB');
  assert.doesNotMatch(html, /celular/i, 'nada sobre celular nesta cena');
  assert.doesNotMatch(html, /18\s*%/);
});

test(`${ARQ_G}: nenhum número solto no resumo, no cartão, na legenda do gráfico, na caixa do teto e na leitura`, () => {
  const html = ler(ARQ_G);
  const semVivos = (s) => s.replace(/<span [^>]*data-(?:numero|parametro|nome-cenario)[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '');
  const partes = [bloco(html, 'em-tres-linhas', 'ul'), bloco(html, 'cartao-resultado', 'section'), bloco(html, 'caixa-teto', 'aside'), /<figcaption[\s\S]*?<\/figcaption>/.exec(html)[0], bloco(html, 'passos', 'ol')];
  for (const p of partes) assert.doesNotMatch(semVivos(p), /\d/, semVivos(p).slice(0, 160));
  const t = ' ' + visivel(html).replace(/<span [^>]*data-numero[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\b95%/g, '') + ' ';
  for (const [k, c] of Object.entries(CENA_G.cenarios)) {
    const valores = [];
    for (const m of CENA_G.medidas) {
      const q = c[m.chave];
      for (const x of [q.media, q.de, q.ate].concat(q.contraBase ? [q.contraBase.dif, q.contraBase.de, q.contraBase.ate] : [])) valores.push([m.chave, x, m.casas]);
    }
    valores.push(['teto', c.teto, 0]);
    for (const x of [c.semQuedaMenos.media, c.semQuedaMenos.de, c.semQuedaMenos.ate]) valores.push(['semQuedaMenos', x, 0]);
    for (const [nome, x, casas] of valores) {
      const s = G.num(Math.abs(x), casas);
      if (!/,/.test(s) && Math.abs(x) < 20) continue; // 0, 5, 8, 10, 15... aparecem como nome de opção
      assert.ok(!new RegExp('[^\\d,.]' + s.replace(/[.,]/g, '\\$&') + '[^\\d,]').test(t), k + '.' + nome + ': ' + s + ' escrito à mão');
    }
  }
});

// ------------------------------------------------------------ controles e cena ao vivo
test(`${ARQ_G}: começa parada; anda só depois de "Começar"; Pausar para`, () => {
  const p = abrir(ARQ_G);
  const b = p.doc.querySelector('button[class="principal"]');
  assert.ok(b, 'botão principal');
  assert.match(b.textContent || /<button class="principal"[^>]*>([^<]+)</.exec(p.html)[1], /Começar/);
  assert.equal(p.quadros.length, 0, 'nenhum quadro pedido antes de Começar');
  assert.equal(p.criados.length, 1, 'o modelo da cena é criado parado');
  assert.equal(p.criados[0].queda, CENA_G.cenarios[CENA_G.base].opcoes.queda, 'começa na queda de hoje');
  const antes = minutosDoRelogio(p.porId.cTempo.textContent);
  b.click();
  assert.ok(p.quadros.length >= 1, 'Começar pede quadros');
  rodarQuadros(p, 3);
  assert.ok(p.quadros.length >= 1, 'continua andando');
  assert.ok(minutosDoRelogio(p.porId.cTempo.textContent) > antes, 'o relógio da estrada andou');
  b.click();
  rodarQuadros(p, 1);
  assert.equal(p.quadros.length, 0, 'Pausar para de pedir quadros');
  assert.match(p.html, /IntersectionObserver/, 'para quando sai da tela');
});

test(`${ARQ_G}: com prefers-reduced-motion, Começar avança aos saltos de dez minutos, sem animação`, () => {
  assert.match(ler(ARQ_G), /prefers-reduced-motion: reduce/);
  const p = abrir(ARQ_G, { reduz: true });
  const b = p.doc.querySelector('button[class="principal"]');
  assert.match(b.textContent, /Avançar dez minutos/);
  const antes = minutosDoRelogio(p.porId.cTempo.textContent);
  b.click();
  assert.equal(p.quadros.length, 0, 'sem animação');
  assert.equal(minutosDoRelogio(p.porId.cTempo.textContent) - antes, 10, 'um salto de dez minutos');
  assert.match(p.porId.estadoVivo.textContent, /Relógio da estrada/);
});

test(`${ARQ_G}: os contadores ficam fora do desenho: fila agora, queda, fila acumulada no pico e vazão de saída`, () => {
  const html = ler(ARQ_G);
  const cont = [...html.matchAll(/<div [^>]*data-contador[^>]*>/g)];
  assert.ok(cont.length >= 4);
  const fimCanvas = html.indexOf('</canvas>', html.indexOf('<canvas id="cena"'));
  for (const c of cont) assert.ok(c.index > fimCanvas, 'contador fora do canvas');
  for (const dt of ['Fila agora', 'Queda', 'Fila acumulada no pico', 'Vazão de saída agora']) assert.match(html, new RegExp('<dt>' + dt + '</dt>'), dt);
  const p = abrir(ARQ_G);
  assert.match(p.porId.cFila.textContent, /^0 carros$/);
  assert.equal(p.porId.cQueda.textContent, 'Sem queda agora');
  p.botao('id', 'btPular').click();
  assert.equal(minutosDoRelogio(p.porId.cTempo.textContent), 60, 'Pular leva ao fim do pico');
  assert.ok(p.botao('id', 'btPular').disabled, 'depois do pico, Pular fica desligado');
  assert.match(p.porId.cFila.textContent, /^\d+ carros?$/);
  assert.ok(Number(/\d+/.exec(p.porId.cFila.textContent)[0]) > 50, 'no fim do pico há fila');
  assert.equal(p.porId.cQueda.textContent, 'Queda ligada');
  assert.match(p.porId.cAcumulada.textContent, /^\d+(\.\d{3})*,\d veíc·h$/);
  assert.match(p.porId.cVazao.textContent, /^\d{1,3}(\.\d{3})* carros\/h$/);
  assert.equal(p.porId.cCai.textContent, 'com fila, a vazão cai 10%');
  for (const id of ['cFila', 'cQueda', 'cAcumulada', 'cVazao', 'cTempo']) assert.doesNotMatch(String(p.porId[id].textContent), /NaN|undefined|Infinity/, id);
  // sem queda, nada liga, e a frase da queda some
  p.botao('data-queda', 'nenhuma').click();
  p.botao('id', 'btPular').click();
  assert.equal(p.porId.cQueda.textContent, 'Sem queda agora');
  assert.equal(p.porId.cCai.textContent, '');
});

test(`${ARQ_G}: a chave "Queda depois que a fila se forma" troca o cenário do cartão e o da cena ao vivo`, () => {
  const p = abrir(ARQ_G);
  const op = () => p.criados[p.criados.length - 1];
  assert.deepEqual(p.botoes.filter((b) => 'data-queda' in b.attrs).map((b) => b.attrs['data-queda']), QUEDAS);
  const rotulos = { queda15: '15%', toda: '10% (hoje)', queda8: '8%', metade: 'Metade (5%)', nenhuma: 'Sem queda' };
  for (const [k, r] of Object.entries(rotulos)) assert.match(p.html, new RegExp('data-queda="' + k + '"[^>]*>' + r.replace(/[()]/g, '\\$&') + '<'));
  assert.deepEqual(p.ligados('data-queda'), [CENA_G.base]);
  for (const k of QUEDAS) {
    p.botao('data-queda', k).click();
    assert.ok(p.cartao().length >= 8);
    assert.ok(p.cartao().every((c) => c.startsWith('cenas.gargalo.cenarios.' + k + '.')), k + ': ' + p.cartao().join(' '));
    assert.equal(op().queda, CENA_G.cenarios[k].opcoes.queda, k);
    assert.deepEqual(p.ligados('data-queda'), [k]);
    assert.equal(p.els.find((e) => e.hasAttribute('data-nome-cenario')).textContent, CENA_G.cenarios[k].nome);
    const grande = p.els.find((e) => e.getAttribute('data-campo') === 'filaNoPico.media');
    assert.equal(grande.textContent, G.num(CENA_G.cenarios[k].filaNoPico.media, 1));
    // "sem a queda, menos fila" não faz sentido no cenário sem queda
    assert.equal(p.els.find((e) => e.hasAttribute('data-so-com-queda')).hidden, k === 'nenhuma', k);
  }
});

test(`${ARQ_G}: Recomeçar e Outros motoristas criam uma rodada nova, parada; Pular volta a valer`, () => {
  const p = abrir(ARQ_G);
  const n = p.criados.length;
  p.botao('id', 'btPular').click();
  p.botao('id', 'btRecomecar').click();
  assert.equal(p.criados.length, n + 1);
  assert.equal(p.criados[n].semente, p.criados[n - 1].semente, 'Recomeçar repete os motoristas');
  assert.ok(!p.botao('id', 'btPular').disabled, 'rodada nova: dá para pular de novo');
  assert.equal(minutosDoRelogio(p.porId.cTempo.textContent), 0);
  p.botao('id', 'btOutros').click();
  assert.equal(p.criados.length, n + 2);
  assert.notEqual(p.criados[n + 1].semente, p.criados[n].semente, 'Outros motoristas troca a semente');
  assert.equal(p.quadros.length, 0, 'continua parada');
});

// ============================================================ Tarefa 8 das cenas E e F: integração
// O mapa, o artigo e a cópia privada levam às duas cenas; o mapa diz a pergunta que cada uma responde.
test('mapa.html: Fila dupla e No gargalo, interativas, com a pergunta que cada uma responde', () => {
  const mapa = ler('mapa.html');
  const main = mapa.slice(mapa.indexOf('<main'), mapa.indexOf('</main>'));
  const perguntas = {
    'fila-dupla.html': ['Fila dupla', 'por que uma van parada perto do semáforo trava a avenida?'],
    'gargalo.html': ['No gargalo', 'quanto do atraso na rodovia vem da queda de capacidade?'],
  };
  for (const [arquivo, [titulo, pergunta]] of Object.entries(perguntas)) {
    const li = new RegExp('<li><a href="' + arquivo.replace('.', '\\.') + '">([\\s\\S]*?)</a></li>').exec(main);
    assert.ok(li, 'falta o cartão de ' + arquivo + ' no mapa');
    assert.ok(Menu.PAGINAS.some((p) => p.arquivo === arquivo && p.titulo === titulo), arquivo + ' no menu único');
    assert.match(li[1], new RegExp('<strong>' + titulo + '</strong><em>interativo</em>'));
    assert.ok(li[1].includes('<span class="pergunta"><b>Responde:</b> ' + pergunta + '</span>'), arquivo + ': pergunta');
    assert.doesNotMatch(texto(li[1]), /\d/, arquivo + ': nenhum número escrito à mão no mapa');
    assert.doesNotMatch(texto(li[1]), MANDA);
  }
});

test('artigo: os cartões de Fila dupla e No gargalo em "Experimentar", sem número escrito à mão', () => {
  const art = ler('artigo.html');
  const ini = art.indexOf('<section id="experimentar"');
  const exp = art.slice(ini, art.indexOf('</section>', ini));
  for (const [arquivo, titulo] of [['fila-dupla.html', 'Fila dupla'], ['gargalo.html', 'No gargalo']]) {
    const c = new RegExp('<li><a href="' + arquivo.replace('.', '\\.') + '">([\\s\\S]*?)</a></li>').exec(exp);
    assert.ok(c, 'falta o cartão de ' + arquivo);
    assert.ok(Menu.PAGINAS.some((p) => p.arquivo === arquivo), arquivo + ' no menu único');
    assert.match(c[1], new RegExp('<strong>' + titulo + '</strong>'));
    assert.match(c[1], /<span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>/);
    assert.doesNotMatch(texto(c[1]), /\d/, arquivo + ': nenhum número escrito à mão');
    assert.doesNotMatch(texto(c[1]), MANDA);
  }
});

// ferramentas/montar_artefato.py não vai ao repositório público: lá, este teste pula.
const MONTAR_ARTEFATO = path.join(__dirname, '..', 'ferramentas', 'montar_artefato.py');
test('montar_artefato copia o modelo e os números das cenas E e F', { skip: !fs.existsSync(MONTAR_ARTEFATO) }, () => {
  const s = fs.readFileSync(MONTAR_ARTEFATO, 'utf8');
  for (const f of ['gargalo.js', 'gargalos-resultados.js', 'avenida.js']) assert.ok(s.includes('"' + f + '"'), f);
});

// Quinta rodada de Nielsen (curta, cenas E e F): frases que a revisão das Tarefas 6 e 7 deixou como menores.
const MARCACOES = /CONFIRMADO \((texto|resumo)\)|SÓ TRECHO|RELATO|AFIRMAÇÃO DE FORNECEDOR|ESTIMATIVA|INFERÊNCIA|HIPÓTESE|ESCOLHA DO PROJETO|NÃO ENCONTRADO/;
test('gargalo.html: a medida de Toronto e a queda de hoje trazem a marcação na própria frase', () => {
  const t = texto(ler(ARQ_G));
  for (const comeco of ['Cassidy e Bertini mediram', 'A queda de hoje é a da conta do estudo']) {
    const i = t.indexOf(comeco);
    assert.ok(i >= 0, comeco);
    const frase = t.slice(i).split(/;|\.(?:\s|$)/)[0]; // até o ponto e vírgula ou o fim da frase
    assert.match(frase, MARCACOES, comeco + ': frase sem marcação');
  }
});

test(`${ARQ}: a legenda do gráfico só compara cenários que estão no gráfico`, () => {
  const html = ler(ARQ);
  const fig = /data-itens="([^"]+)"[\s\S]*?<figcaption[^>]*>([\s\S]*?)<\/figcaption>/.exec(html);
  assert.ok(fig, 'gráfico com legenda');
  const itens = fig[1].split('|');
  assert.ok(!itens.includes('nao40'));
  assert.doesNotMatch(fig[2], /sem a van[^;.]*muita gente parando/i, 'a legenda fala de "sem a van, muita gente parando", que não está no gráfico');
});

// ============================================================ onda de correção final das cenas E e F
// O item 1 da leitura compara a vazão: com a demanda da cena, o número sem a van é a demanda; o corte de "perto de
// metade" vem da avenida saturada, lida do arquivo gerado.
test(`${ARQ}: o corte da vazão vem da avenida saturada, e "perto de metade" só vale se o arquivo der perto de metade`, () => {
  const li = [...visivel(ler(ARQ)).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]).find((x) => x.includes('HIPÓTESE') && /metade/.test(x));
  assert.ok(li, 'item da leitura com "perto de metade"');
  assert.ok(li.includes('data-numero="cenas.filaDupla.saturada.cortePerto.media"'), 'o corte vem de cenas.filaDupla.saturada');
  const t = li.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(t, /avenida saturada/);
  assert.match(t, /é a demanda, não o máximo/);
  assert.doesNotMatch(t, /um pouco menor/, 'o modelo não corta menos que a conta quando a avenida está saturada');
  assert.ok(CENA.saturada, 'gargalos-resultados.js sem saturada: rode node simulador/experimentos-gargalos.js 10');
  const corte = CENA.saturada.cortePerto.media;
  if (/perto de metade, como na conta/.test(t)) assert.ok(corte >= 40 && corte <= 60, `corte saturado ${corte}%`);
});

test(`${ARQ}: a porcentagem é de quem está disposto a parar no meio quando falta espaço, não de quem para`, () => {
  const t = texto(ler(ARQ));
  assert.doesNotMatch(t, /dez (motoristas )?parando no meio/);
  assert.match(t, /dispostos a parar no meio quando falta espaço/);
  assert.match(t, /só param no meio dele quando a fila do outro lado está cheia/);
  for (const c of Object.values(CENA.cenarios)) assert.doesNotMatch(c.nome, /bloqueia/, c.nome);
});

for (const arq of [ARQ, ARQ_G]) {
  test(`${arq}: todo item da leitura com número simulado traz a marcação`, () => {
    const html = ler(arq);
    const ol = html.slice(html.indexOf('id="t-ver"'), html.indexOf('</ol>', html.indexOf('id="t-ver"')));
    const itens = [...ol.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]).filter((x) => x.includes('data-numero'));
    assert.ok(itens.length >= 4);
    for (const x of itens) assert.match(x, MARCACOES, x.replace(/<[^>]+>/g, ' ').slice(0, 120));
  });
}

test(`${ARQ}: com prefers-reduced-motion, o fim da hora da cena é anunciado`, () => {
  const p = abrir(ARQ, { reduz: true });
  const b = p.doc.querySelector('button[class="principal"]');
  for (let i = 0; i < 90 && !/acabou/.test(p.porId.estadoVivo.textContent); i++) b.click();
  assert.match(p.porId.estadoVivo.textContent, /A hora da cena acabou\. Toque em Recomeçar/);
});

test(`${ARQ_G}: Pular desliga o próprio botão e leva o foco para Começar`, () => {
  const p = abrir(ARQ_G);
  let focado = null;
  p.porId.btComecar.focus = () => { focado = 'btComecar'; };
  p.botao('id', 'btPular').click();
  assert.ok(p.botao('id', 'btPular').disabled);
  assert.equal(focado, 'btComecar');
});

test(`${ARQ_G}: o cartão diz que o "menos fila" é se a queda deste cenário sumisse inteira`, () => {
  const c = texto(bloco(ler(ARQ_G), 'cartao-resultado', 'section'));
  assert.match(c, /Se a queda deste cenário sumisse inteira, com os mesmos sorteios, a fila no pico seria/);
});
