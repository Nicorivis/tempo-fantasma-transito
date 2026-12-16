// Testes do artigo vivo (artigo.html e artigo.js): a entrada do site para quem chega pelo LinkedIn.
// As 11 partes do desenho, números lidos dos arquivos gerados, mini-cenas que começam paradas e respeitam
// quem pede menos movimento, o AVISO junto de cada cena e gráfico simulado, e nada que mande avançar.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SO_PRIVADO } = require('./so-privado.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const TF = require('./nucleo.js');
const R = require('./numeros-resultados.js');
const D = require('./dados-reais.js');
const G = require('./graficos.js');
const MC = require('./modelo-cena.js');
const Menu = require('./menu.js');
const A = require('./artigo.js');
const CD = require('./causas-dados.js');
const C = require('./causas.js');

const html = ler('artigo.html');
const DADOS = { numeros: R, reais: D, causas: CD };
const PARTES = ['abertura', 'semaforo', 'reacao', 'estrada', 'onda-real', 'e-se', 'outros', 'diferente', 'nao-sabemos', 'prefeituras', 'experimentar'];
// Partes com resultado (medido ou simulado): nenhum número escrito à mão, só os que vêm dos dados.
const DE_RESULTADO = ['semaforo', 'reacao', 'estrada', 'onda-real', 'e-se', 'nao-sabemos'];
const MARCACOES = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR', 'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];
const MANDA = /avance|arranque|arrancar rápido|saia antes|acelere|pode ir/i;

function secao(id) {
  const m = new RegExp('<section[^>]*\\bid="' + id + '"[\\s\\S]*?</section>').exec(html);
  assert.ok(m, 'falta a parte ' + id);
  return m[0];
}
function semTags(s) { return s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' '); }
// <span data-numero="..."> com os atributos e o texto escrito na página
function spans(trecho) {
  return [...trecho.matchAll(/<span([^>]*\bdata-numero="([^"]+)"[^>]*)>([^<]*)<\/span>/g)].map((m) => {
    const atributos = {};
    for (const a of m[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) atributos[a[1]] = a[2] === undefined ? '' : a[2];
    return { caminho: m[2], atributos, texto: m[3] };
  });
}
// marcação esperada para um caminho: a do item medido (dados-reais.js), a do estudo das causas (causas-dados.js,
// a do item ou a do bloco em volta) ou a do modelo (modelo-cena.js)
function marcacaoEsperada(caminho) {
  const p = caminho.split('.');
  if (p[0] === 'causas') return C.marcacaoDe(CD, p.slice(1).join('.'));
  return p[0] === 'reais' ? D[p[1]].marcacao : MC.MARCACAO;
}
// número do estudo das causas medido na rua (rua, registro ou modelo estatístico sobre dado de rua), pelo tipo do bloco
// Tipo do dado de causas-dados.js (rua, registro, modelo estatístico...) e o selo que o trecho deve mostrar.
// Só dado de rua leva "Medido na rua"; registro oficial e modelo sobre medição de rua têm selo próprio (não sobem).
function tipoDaCausa(caminho) {
  const p = caminho.split('.');
  const bloco = p[0] === 'causas' ? MC.ler(CD, p.slice(1, 3).join('.')) : null;
  return bloco ? bloco.tipo : null;
}
function causaMedida(caminho) { return tipoDaCausa(caminho) === 'rua'; }
const SELO_DA_CAUSA = {
  rua: /<span class="selo-medido">[^<]*Medido na rua<\/span>/,
  'modelo estatístico': /<span class="selo-dado">Modelo sobre medição de rua<\/span>/,
  registro: /<span class="selo-dado">Registro oficial<\/span>/
};

// ------------------------------------------------------------ as 11 partes
test('artigo: as 11 partes do desenho, nesta ordem, cada uma com id estável e título', () => {
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const ids = [...main.matchAll(/<section[^>]*\bid="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, PARTES);
  for (const id of PARTES) assert.match(secao(id), /<h[12][ >]/, id + ' sem título');
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, 'um título principal só');
  assert.match(secao('abertura'), /<h1[ >]/);
  assert.match(secao('abertura'), /<a [^>]*href="#e-se"[^>]*>Pular para os resultados<\/a>/);
});

test('artigo: cabeçalho com o menu, rodapé com Fontes e o AVISO, sem fetch e só com arquivos do próprio site', () => {
  const pos = (m) => { const i = html.indexOf(m); assert.ok(i >= 0, 'falta ' + m); return i; };
  const ordem = ['<header class="cabecalho"', '<nav class="topo"', '</header>', '<main', '</main>', '<footer class="rodape"'];
  for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), ordem[k - 1] + ' antes de ' + ordem[k]);
  const rodape = html.slice(html.indexOf('<footer class="rodape"'), html.indexOf('</footer>'));
  assert.match(rodape, /<a href="fontes\.html">Fontes<\/a>/);
  assert.ok(rodape.includes('<p class="aviso" data-aviso>' + TF.AVISO + '</p>'));
  assert.doesNotMatch(html + ler('artigo.js'), /fetch\(|XMLHttpRequest/);
  assert.doesNotMatch(html, /<script src="(https?:)?\/\/|<link [^>]*href="(https?:)?\/\//, 'nada de fora');
  const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  for (const f of ['nucleo.js', 'estrada.js', 'menu.js', 'icones.js', 'glossario.js', 'graficos.js', 'modelo-cena.js', 'numeros-resultados.js', 'dados-reais.js', 'causas-dados.js', 'causas.js', 'artigo.js']) {
    assert.ok(src.includes(f), 'carrega ' + f);
  }
  for (const f of src) assert.ok(fs.existsSync(path.join(__dirname, f)), f);
  assert.ok(src.indexOf('artigo.js') > src.indexOf('dados-reais.js'), 'os dados entram antes do artigo');
  assert.ok(src.indexOf('artigo.js') > src.indexOf('causas-dados.js'), 'os dados das causas entram antes do artigo');
  assert.ok(src.indexOf('artigo.js') > src.indexOf('causas.js'), 'causas.js (marcação de cada número das causas) entra antes do artigo');
  assert.match(html, /if \(window\.Artigo\) window\.Artigo\.montar\(window\);/, 'sem artigo.js a página segue com o texto');
});

// ------------------------------------------------------------ números
test('artigo: nenhum número escrito à mão nas partes de resultado; os spans com data-numero começam com "–"', () => {
  const todos = spans(html);
  assert.ok(todos.length >= 20, 'só ' + todos.length + ' números lidos dos dados');
  for (const s of todos) assert.equal(s.texto, '–', s.caminho);
  for (const id of DE_RESULTADO) {
    const sem = semTags(secao(id).replace(/<span[^>]*\bdata-numero="[^"]*"[^>]*>[^<]*<\/span>/g, ' '))
      .replace(/\b(I-80|I-24|NGSIM)\b/g, ' ');
    const m = /[^\s]*\d[^\s]*/.exec(sem);
    assert.ok(!m, id + ': número escrito à mão: "' + (m && m[0]) + '"');
  }
});

test('artigo: todo data-numero existe nos dados (numeros-resultados.js, dados-reais.js ou causas-dados.js) e tem casas definidas', () => {
  for (const s of spans(html)) {
    const x = MC.ler(DADOS, s.caminho);
    assert.ok(typeof x === 'number' && isFinite(x), s.caminho + ' não existe nos dados');
    const p = s.caminho.split('.');
    assert.ok(p[0] === 'numeros' || p[0] === 'reais' || p[0] === 'causas', s.caminho);
    // causas: as casas que o número tem no próprio dado, como na página "O que trava"
    const casasPadrao = p[0] === 'numeros' ? MC.casasDe(R, p.slice(1).join('.'), x) : p[0] === 'causas' ? 0 : null;
    assert.ok('data-casas' in s.atributos || casasPadrao !== null, s.caminho + ': sem data-casas');
  }
});

test('artigo: cada número fica num trecho que diz a marcação dele (a do dado medido ou a do modelo)', () => {
  const blocos = [...html.matchAll(/<(p|li|figcaption)\b[^>]*>([\s\S]*?)<\/\1>/g)];
  for (const s of spans(html)) {
    const b = blocos.find((m) => m[2].includes('data-numero="' + s.caminho + '"'));
    assert.ok(b, s.caminho + ': fora de <p>, <li> ou <figcaption>');
    assert.ok(semTags(b[2]).includes(marcacaoEsperada(s.caminho)), s.caminho + ': sem "' + marcacaoEsperada(s.caminho) + '" no trecho');
  }
});

test('artigo: medido e simulado separados: parte com número simulado mostra o AVISO; parte com número medido, o selo "Medido na rua"', () => {
  for (const id of PARTES) {
    const s = secao(id), lista = spans(s);
    if (lista.some((x) => x.caminho.startsWith('numeros.'))) assert.ok(s.includes('data-aviso>' + TF.AVISO + '<'), id + ': número simulado sem o AVISO');
    if (lista.some((x) => x.caminho.startsWith('reais.') || causaMedida(x.caminho))) assert.match(s, /<span class="selo-medido">[^<]*Medido na rua<\/span>/, id + ': número medido sem o selo');
  }
});

// documento de mentira com os spans do artigo: só o que preencherNumeros usa
function docDosSpans() {
  const els = spans(html).map((s) => {
    const at = Object.assign({}, s.atributos);
    return {
      caminho: s.caminho, textContent: s.texto,
      getAttribute: (n) => (n in at ? at[n] : null), hasAttribute: (n) => n in at, setAttribute: (n, v) => { at[n] = String(v); }, at
    };
  });
  return { els, doc: { querySelectorAll: (sel) => (sel === '[data-numero]' ? els : []) } };
}

test('Artigo.preencherNumeros: valor com vírgula decimal e a marcação em data-marcacao', () => {
  const { els, doc } = docDosSpans();
  const n = A.preencherNumeros(doc, DADOS);
  assert.equal(n, els.length);
  for (const e of els) {
    assert.match(e.textContent, /^[−+]?\d{1,3}(\.\d{3})*(,\d+)?$/, e.caminho + ': ' + e.textContent);
    assert.equal(e.at['data-marcacao'], marcacaoEsperada(e.caminho), e.caminho);
    assert.ok(MARCACOES.some((m) => e.at['data-marcacao'].startsWith(m)), e.caminho);
  }
  // os mesmos números de "Os números" e das cenas: mesma conta, mesmo arredondamento
  const um = els.find((e) => e.caminho === 'numeros.cenas.semaforo.condicoes.v30.casas.hoje.carros.media');
  assert.ok(um, 'o artigo mostra os carros por verde de hoje');
  assert.equal(um.textContent, MC.formatar(R.cenas.semaforo.condicoes.v30.casas.hoje.carros.media, 1));
});

test('Artigo.preencherNumeros: escala, sinal, casas e caminho que falta (fica o traço)', () => {
  const at = { 'data-numero': 'reais.batidasPrf.resumo.brasil.parte', 'data-escala': '100', 'data-casas': '1' };
  const el = { textContent: '–', getAttribute: (n) => (n in at ? at[n] : null), hasAttribute: (n) => n in at, setAttribute: (n, v) => { at[n] = v; } };
  const at2 = { 'data-numero': 'numeros.nao.existe', 'data-casas': '1' };
  const el2 = { textContent: '–', getAttribute: (n) => (n in at2 ? at2[n] : null), hasAttribute: (n) => n in at2, setAttribute: (n, v) => { at2[n] = v; } };
  const at3 = { 'data-numero': 'numeros.cenas.semaforo.condicoes.v30.casas.aviso100.carros.dif', 'data-sinal': '' };
  const el3 = { textContent: '–', getAttribute: (n) => (n in at3 ? at3[n] : null), hasAttribute: (n) => n in at3, setAttribute: (n, v) => { at3[n] = v; } };
  const n = A.preencherNumeros({ querySelectorAll: () => [el, el2, el3] }, DADOS);
  assert.equal(n, 2);
  assert.equal(el.textContent, MC.formatar(D.batidasPrf.resumo.brasil.parte * 100, 1));
  assert.equal(at['data-marcacao'], D.batidasPrf.marcacao);
  assert.equal(el2.textContent, '–');
  assert.equal(el3.textContent, MC.formatar(R.cenas.semaforo.condicoes.v30.casas.aviso100.carros.dif, 1, { sinal: true }));
  assert.equal(A.preencherNumeros({ querySelectorAll: () => [el] }, {}), 0, 'sem dados, nada muda');
});

// Tarefa 8 (cenas novas): o artigo lê também os números do estudo das causas (causas-dados.js), com a marcação do item
// (ou do bloco em volta) e as casas que o número tem no dado, como a página "O que trava".
test('Artigo.preencherNumeros: número de causas-dados.js com a marcação dele e as casas do dado', () => {
  const at = { 'data-numero': 'causas.pizzas.i880.fatias.0.valor' };
  const el = { textContent: '–', getAttribute: (n) => (n in at ? at[n] : null), hasAttribute: (n) => n in at, setAttribute: (n, v) => { at[n] = v; } };
  const at2 = { 'data-numero': 'causas.pizzas.nao-existe.fatias.0.valor' };
  const el2 = { textContent: '–', getAttribute: (n) => (n in at2 ? at2[n] : null), hasAttribute: (n) => n in at2, setAttribute: (n, v) => { at2[n] = v; } };
  assert.equal(A.preencherNumeros({ querySelectorAll: () => [el, el2] }, DADOS), 1);
  const x = MC.ler(CD, 'pizzas.i880.fatias.0.valor');
  assert.equal(el.textContent, MC.formatar(x, 1));
  assert.equal(at['data-marcacao'], C.marcacaoDe(CD, 'pizzas.i880.fatias.0.valor'));
  assert.equal(at['data-marcacao'], 'CONFIRMADO (texto)');
  assert.equal(el2.textContent, '–', 'caminho que falta: fica o traço');
  // sem causas-dados.js na página, o número fica no traço
  const at3 = { 'data-numero': 'causas.pizzas.i880.fatias.0.valor' };
  const el3 = { textContent: '–', getAttribute: (n) => (n in at3 ? at3[n] : null), hasAttribute: (n) => n in at3, setAttribute: (n, v) => { at3[n] = v; } };
  assert.equal(A.preencherNumeros({ querySelectorAll: () => [el3] }, { numeros: R, reais: D }), 0);
  assert.equal(el3.textContent, '–');
});

// Revisão final: a lista "O mundo simula muito" usa as mesmas marcações do ESTUDO (linhas do contador, do CIRCLES e
// de Gunter) e da nota 03.
test('artigo: a lista do que outros fizeram tem as marcações do ESTUDO para as mesmas fontes', SO_PRIVADO, () => {
  const lista = /<ul class="outros-lista">([\s\S]*?)<\/ul>/.exec(html)[1];
  const item = (inicio) => {
    const m = [...lista.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => semTags(x[1]).replace(/\s+/g, ' ').replace(/ ([,.;])/g, '$1')).find((t) => t.trim().startsWith(inicio));
    assert.ok(m, inicio);
    return m;
  };
  const estudo = fs.readFileSync(path.join(__dirname, '..', 'docs', 'ESTUDO.md'), 'utf8');
  assert.match(estudo, /\| \*\*Contador regressivo no vermelho\*\* \|[^\n]*\*\*CONFIRMADO \(texto\)\*\*; evidência mista: RUA REAL, PISTA e SIMULADOR DE DIREÇÃO/);
  assert.match(estudo, /\| \*\*CIRCLES, MegaVanderTest\*\*[^\n]*\*\*CONFIRMADO \(texto\)\*\* para os 52%/);
  assert.match(estudo, /\| Gunter et al\. \|[^\n]*\*\*CONFIRMADO \(texto\)\*\*\. PISTA OU ANEL DE TESTE/);
  const contador = item('Contador regressivo');
  assert.match(contador, /CONFIRMADO \(texto\), rua, pista e simulador de direção\./);
  assert.doesNotMatch(contador, /SÓ TRECHO/);
  assert.match(item('Carros automatizados na rodovia'), /CONFIRMADO \(texto\), rua\./);
  assert.match(item('Piloto automático adaptativo de série'), /CONFIRMADO \(texto\), pista ou anel de teste\./);
});

// Revisão final: o gráfico do semáforo conta carros, mas o item das motos soma motos e carros; a legenda avisa.
test('artigo: com o item das motos no gráfico do semáforo, a legenda diz que a conta soma motos e carros', () => {
  const figs = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m) => m[0]).filter((f) => /data-itens="[^"]*motos30/.test(f));
  assert.ok(figs.length >= 1);
  for (const f of figs) assert.match(f, /<figcaption>[\s\S]*Com motos, a conta soma motos e carros que passam\.[\s\S]*<\/figcaption>/);
  assert.match(ler('cruzamento.html'), /Com motos, a conta soma motos e carros que passam\./, 'a mesma frase da tela do cruzamento');
});

// Revisão final: a mediana de Hamburgo conta só as mensagens que chegaram em até 10 s. As que ficaram de fora
// (38%, cerca de 35 min depois; docs/dados/hamburgo.md) vão junto, no artigo e no LinkedIn, para o aviso não parecer
// mais viável do que o dado mostra.
test('artigo: a mediana de Hamburgo vem com as mensagens que chegaram cerca de 35 min depois', () => {
  const blocos = [...html.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].filter((m) => m[2].includes('reais.reacaoHamburgo.resumo.mediana'));
  assert.ok(blocos.length >= 1);
  for (const b of blocos) {
    assert.match(semTags(b[2]), /contando só as mensagens que chegaram em até dez segundos;\s+–\s+de\s+–\s+chegaram mais de meia hora depois, na mediana/);
    assert.match(b[2], /data-numero="reais\.reacaoHamburgo\.resumo\.atrasadasMaisDe10s" data-casas="0"/);
    assert.match(b[2], /data-numero="reais\.reacaoHamburgo\.resumo\.mensagensTotal" data-casas="0"/);
  }
  // os números vêm do mesmo resumo de docs/dados/hamburgo.md
  const h = D.reacaoHamburgo.resumo;
  assert.ok(h.atrasadasMaisDe10s > 0 && h.atrasadasMaisDe10s < h.mensagensTotal);
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'hamburgo.md'), 'utf8').includes(MC.formatar(h.atrasadasMaisDe10s, 0) + ' de ' + MC.formatar(h.mensagensTotal, 0)));
});

// Revisão final: as reações padrão do modelo são ESCOLHA DO PROJETO, ajustadas a estudos de rua de vários países
// (nucleo.js, ORIGEM_PARAMETROS): Izmir, Varsóvia, Greenshields (EUA), Arlington, Erzurum. Não são "as dos EUA".
test('textos: Fortaleza é comparada às reações padrão do modelo, não a "reações dos EUA"', SO_PRIVADO, () => {
  const raiz = path.join(__dirname, '..');
  const arquivos = ['simulador/artigo.html', 'docs/ARTIGO-LINKEDIN.md', 'docs/ESTUDO.md', 'docs/projeto-pdf/projeto.html'];
  for (const rel of arquivos) {
    const t = fs.readFileSync(path.join(raiz, rel), 'utf8');
    assert.doesNotMatch(t, /reações dos EUA|no lugar das dos EUA/, rel);
    assert.match(semTags(t), /reações padrão do modelo, ajustadas a estudos de rua de fora do Brasil/, rel);
  }
  // e é isso mesmo que nucleo.js diz da origem das reações padrão
  const reacoes = TF.ORIGEM_PARAMETROS.filter((l) => /^Reação ao (verde|carro da frente) \(/.test(l[0]));
  assert.equal(reacoes.length, 2);
  for (const l of reacoes) assert.match(l[3], /^ESCOLHA DO PROJETO \(ajustado\)/, l[0]);
});

// Região viva (aria-live) precisa existir na árvore de acessibilidade antes de mudar, ou o leitor de tela não anuncia:
// nenhuma regra de CSS põe display: none numa classe usada por elemento com aria-live (vazio, ele só some da vista).
test('CSS: nenhuma região viva (aria-live) some da árvore de acessibilidade com display: none', () => {
  const classes = new Set();
  for (const f of fs.readdirSync(__dirname).filter((n) => n.endsWith('.html'))) {
    for (const m of ler(f).matchAll(/<[a-z]+\b[^>]*\baria-live\b[^>]*>/g)) {
      const c = /class="([^"]*)"/.exec(m[0]);
      if (c) c[1].split(/\s+/).filter(Boolean).forEach((x) => classes.add(x));
    }
  }
  assert.ok(classes.has('mini-estado'), 'o estado das mini-cenas do artigo é região viva');
  for (const css of ['comum.css', 'numeros.css']) {
    for (const m of ler(css).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      if (!/display:\s*none/.test(m[2])) continue;
      for (const c of classes) assert.ok(!new RegExp('\\.' + c + '(?![\\w-])').test(m[1]), css + ': display: none em .' + c + ' (região viva): ' + m[1].trim());
    }
  }
});

// Cada gráfico de barras roda sozinho: um dado que falta derruba só aquele gráfico, e ele fica com o texto de reserva.
test('Artigo.desenharBarras: sem a medida das quase paradas, os gráficos da reação e da onda ainda saem', () => {
  const reserva = '<p>texto de reserva</p>';
  const els = ['reacao', 'quase', 'onda'].map((nome) => ({ nome, innerHTML: reserva, clientWidth: 340, getAttribute: (n) => (n === 'data-barras' ? nome : null) }));
  const doc = { querySelectorAll: (sel) => (sel === '[data-barras]' ? els : []) };
  const reais = Object.assign({}, D);
  delete reais.quaseParamI80;
  const n = A.desenharBarras(doc, { reais, numeros: R }, G);
  assert.equal(n, 2);
  for (const e of els) {
    if (e.nome === 'quase') assert.equal(e.innerHTML, reserva, 'o gráfico que falhou fica com o texto da página');
    else assert.match(e.innerHTML, /^<svg /, e.nome);
  }
});

// ------------------------------------------------------------ mini-cenas
// contexto 2D que aceita qualquer chamada e anota cada uma (nome e argumentos): o desenho roda inteiro, sem navegador
function ctxDeMentira() {
  const chamadas = [];
  const ctx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : (...args) => { chamadas.push([k, args]); return { width: 0 }; }),
    set: (o, k, v) => { o[k] = v; return true; }
  });
  return { ctx, chamadas };
}
function cenaDeMentira(opcoes) {
  opcoes = opcoes || {};
  const ouvintes = {};
  const botao = { textContent: 'Começar', atributos: {}, addEventListener: (t, f) => { (ouvintes[t] = ouvintes[t] || []).push(f); }, setAttribute(n, v) { this.atributos[n] = v; }, clicar: () => (ouvintes.click || []).forEach((f) => f({})) };
  const principal = ctxDeMentira();
  const canvas = { clientWidth: 340, clientHeight: 190, width: 0, height: 0, getContext: () => principal.ctx };
  // a tira espaço-tempo (só na figura da estrada): outro canvas, com o desenho anotado à parte
  const tira = opcoes.tira ? Object.assign({ clientWidth: 340, clientHeight: 150, width: 0, height: 0 }, ctxDeMentira()) : null;
  if (tira) tira.getContext = () => tira.ctx;
  const estado = { textContent: '' };
  const el = {
    querySelector: (s) => (/data-tira/.test(s) && !/:not/.test(s) ? tira : /canvas/.test(s) ? canvas : /button/.test(s) ? botao : /data-estado/.test(s) ? estado : null),
    getAttribute: () => null
  };
  return { el, botao, estado, tira, principal };
}
function janelaDeMentira(opcoes) {
  opcoes = opcoes || {};
  let fila = [], agora = 0, obs = null;
  const janela = {
    devicePixelRatio: 1,
    matchMedia: (q) => ({ matches: !!opcoes.reduz && /prefers-reduced-motion:\s*reduce/.test(q) }),
    requestAnimationFrame: (fn) => { fila.push(fn); return fila.length; },
    cancelAnimationFrame: () => {}
  };
  if (opcoes.observador !== false) {
    janela.IntersectionObserver = function (cb) { obs = { cb, alvos: [] }; this.observe = (e) => obs.alvos.push(e); this.disconnect = () => {}; };
  }
  return {
    janela,
    quadros(n) { for (let i = 0; i < n; i++) { const f = fila; fila = []; agora += 1000 / 60; f.forEach((fn) => fn(agora)); } },
    tela(visivel) { obs.cb(obs.alvos.map((alvo) => ({ target: alvo, isIntersecting: visivel, intersectionRatio: visivel ? 1 : 0 }))); },
    observados: () => (obs ? obs.alvos.length : 0)
  };
}

for (const tipo of ['semaforo', 'anel']) {
  test(`mini-cena (${tipo}): começa parada e devolve tocar, pausar e estado`, () => {
    const j = janelaDeMentira(), c = cenaDeMentira();
    const m = A.miniCena(c.el, { tipo, cenario: 'hoje', janela: j.janela });
    for (const f of ['tocar', 'pausar', 'estado']) assert.equal(typeof m[f], 'function', f);
    j.quadros(20);
    assert.equal(m.estado().andando, false);
    assert.equal(m.estado().tempo, 0);
    assert.equal(j.observados(), 1, 'observa quando aparece na tela');
  });

  test(`mini-cena (${tipo}): com prefers-reduced-motion, não anda sem toque, nem quando aparece na tela`, () => {
    const j = janelaDeMentira({ reduz: true }), c = cenaDeMentira();
    const m = A.miniCena(c.el, { tipo, cenario: 'hoje', janela: j.janela });
    j.tela(true);
    j.quadros(30);
    assert.equal(m.estado().andando, false);
    assert.equal(m.estado().tempo, 0);
    c.botao.clicar(); // a pessoa tocou em "Começar"
    j.quadros(30);
    assert.equal(m.estado().andando, true);
    assert.ok(m.estado().tempo > 0);
    j.tela(false);
    j.tela(true); // volta à tela: quem pede menos movimento não vê a cena andar sozinha
    j.quadros(5);
    assert.equal(m.estado().andando, false);
  });

  test(`mini-cena (${tipo}): sem pedido de menos movimento, anda quando aparece e para quando sai da tela`, () => {
    const j = janelaDeMentira(), c = cenaDeMentira();
    const m = A.miniCena(c.el, { tipo, cenario: 'hoje', janela: j.janela });
    j.tela(true);
    j.quadros(20);
    assert.equal(m.estado().andando, true);
    const t = m.estado().tempo;
    assert.ok(t > 0);
    j.tela(false);
    j.quadros(20);
    assert.equal(m.estado().andando, false);
    assert.equal(m.estado().tempo, t, 'fora da tela, o tempo da cena não corre');
    j.tela(true);
    j.quadros(5);
    assert.equal(m.estado().andando, true, 'volta a andar quando aparece de novo');
    c.botao.clicar(); // a pessoa pausou
    j.tela(false); j.tela(true);
    j.quadros(5);
    assert.equal(m.estado().andando, false, 'quem pausou continua pausado');
  });
}

test('mini-cena: sem IntersectionObserver, só anda com o toque', () => {
  const j = janelaDeMentira({ observador: false }), c = cenaDeMentira();
  const m = A.miniCena(c.el, { tipo: 'semaforo', cenario: 'hoje', janela: j.janela });
  j.quadros(10);
  assert.equal(m.estado().andando, false);
  m.tocar();
  j.quadros(10);
  assert.equal(m.estado().andando, true);
  m.pausar();
  assert.equal(m.estado().andando, false);
});

test('mini-cena: cenário e tipo desconhecidos dão erro; acc50 fica fora', () => {
  const j = janelaDeMentira();
  assert.throws(() => A.miniCena(cenaDeMentira().el, { tipo: 'avenida', cenario: 'hoje', janela: j.janela }));
  assert.throws(() => A.miniCena(cenaDeMentira().el, { tipo: 'semaforo', cenario: 'nada', janela: j.janela }));
  assert.throws(() => A.miniCena(cenaDeMentira().el, { tipo: 'anel', cenario: 'acc50', janela: j.janela }));
  assert.doesNotThrow(() => A.miniCena(cenaDeMentira().el, { tipo: 'semaforo', cenario: 'conectados50', janela: j.janela }));
});

test('artigo: cada mini-cena na página tem botão Começar, canvas descrito e o AVISO junto', () => {
  const figuras = [...html.matchAll(/<figure class="mini-cena"[\s\S]*?<\/figure>/g)].map((m) => m[0]);
  assert.equal(figuras.length, 2, 'semáforo e estrada');
  const tipos = figuras.map((f) => /data-mini-cena="([a-z]+)"/.exec(f)[1]);
  assert.deepEqual(tipos, ['semaforo', 'anel']);
  for (const f of figuras) {
    assert.match(f, /<button type="button" class="principal" data-comecar>Começar<\/button>/);
    assert.match(f, /<canvas [^>]*role="img" aria-label="[^"]{30,}"/);
    assert.ok(f.includes('data-aviso>' + TF.AVISO + '<'), 'AVISO junto da mini-cena');
  }
  assert.ok(html.indexOf('data-mini-cena="semaforo"') > html.indexOf('id="semaforo"'));
  assert.ok(html.indexOf('data-mini-cena="anel"') > html.indexOf('id="estrada"'));
});

// Parte 4 do desenho: "mini-anel da estrada e diagrama espaço-tempo com a onda voltando".
test('artigo: a figura da estrada tem o diagrama espaço-tempo, descrito, com a onda voltando e o AVISO', () => {
  const f = /<figure class="mini-cena" data-mini-cena="anel"[\s\S]*?<\/figure>/.exec(html)[0];
  const canvases = [...f.matchAll(/<canvas ([^>]*)>/g)].map((m) => m[1]);
  assert.equal(canvases.length, 2, 'o anel e a tira');
  assert.doesNotMatch(canvases[0], /data-tira/, 'o anel vem primeiro');
  assert.match(canvases[1], /\bdata-tira\b/);
  assert.match(canvases[1], /role="img"/);
  const rotulo = /aria-label="([^"]+)"/.exec(canvases[1])[1];
  assert.match(rotulo, /espaço-tempo/);
  assert.match(rotulo, /para trás/);
  const legenda = semTags(/<figcaption>([\s\S]*?)<\/figcaption>/.exec(f)[1]);
  assert.match(legenda, /espaço-tempo/, 'a legenda explica a tira');
  assert.match(legenda, /para trás/, 'a legenda diz que a onda volta');
  assert.ok(f.includes('data-aviso>' + TF.AVISO + '<'));
  assert.match(ler('comum.css'), /\.mini-cena canvas\.tira\b/, 'a tira tem altura própria');
});

test('mini-cena (anel): desenha a tira espaço-tempo com o histórico do motor, de "2 min atrás" a "agora"', () => {
  const j = janelaDeMentira(), c = cenaDeMentira({ tira: true });
  A.miniCena(c.el, { tipo: 'anel', cenario: 'hoje', janela: j.janela });
  const textos = () => c.tira.chamadas.filter((x) => x[0] === 'fillText').map((x) => x[1][0]);
  assert.ok(textos().includes('agora'), 'parada, a tira já mostra os eixos');
  const retangulos = () => c.tira.chamadas.filter((x) => x[0] === 'rect').length;
  assert.equal(retangulos(), 0, 'pista arrumada: ainda sem histórico');
  j.tela(true);
  j.quadros(20);
  const janelaSeg = require('./estrada.js').PADRAO.historico;
  assert.ok(textos().includes(Math.round(janelaSeg / 60) + ' min atrás'), 'o rótulo do começo sai do parâmetro: ' + textos().join(' | '));
  // depois do aquecimento, a tira tem um ponto por carro a cada amostra guardada (bem mais de mil)
  assert.ok(retangulos() > 1000, 'tira sem o histórico: ' + retangulos() + ' pontos');
  // nada vai para o canvas do anel
  assert.equal(c.principal.chamadas.filter((x) => x[0] === 'fillText' && x[1][0] === 'agora').length, 0);
});

test('mini-cena (semaforo): sem tira na figura, nada muda', () => {
  const j = janelaDeMentira(), c = cenaDeMentira();
  const m = A.miniCena(c.el, { tipo: 'semaforo', cenario: 'hoje', janela: j.janela });
  j.tela(true);
  j.quadros(20);
  assert.equal(m.estado().andando, true);
});

// ------------------------------------------------------------ gráficos
test('artigo: gráfico da reação só com dado medido; a demora de Hamburgo não entra como reação', () => {
  const g = A.GRAFICOS.reacao(D);
  assert.ok(g.series.length >= 2);
  for (const s of g.series) { assert.equal(s.tipo, 'medido'); assert.ok(MARCACOES.some((m) => s.marcacao.startsWith(m)), s.nome); }
  assert.ok(!g.series.some((s) => /Hamburgo/.test(s.nome)), 'Hamburgo mede a demora do dado aberto, não a reação');
  const out = G.barras(g.series, g.opcoes);
  assert.ok(!out.svg.includes(TF.AVISO), 'medido: sem AVISO');
});

test('artigo: gráficos da estrada põem o medido na I-80 ao lado do simulado, com o AVISO', () => {
  for (const nome of ['onda', 'quase']) {
    const g = A.GRAFICOS[nome](D, R);
    const tipos = new Set(g.series.map((s) => s.tipo));
    assert.ok(tipos.has('medido') && tipos.has('simulado'), nome);
    for (const s of g.series) assert.ok(typeof s.valor === 'number' && isFinite(s.valor), nome + ': ' + s.nome);
    const out = G.barras(g.series, g.opcoes);
    assert.ok(out.svg.includes(TF.AVISO.split('.')[0]), nome + ': AVISO no desenho');
    assert.ok(out.tabela.includes(TF.AVISO), nome + ': AVISO na tabela');
  }
});

test('artigo: todo gráfico simulado e toda mini-cena estão numa <figure> com o AVISO', () => {
  const figuras = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m) => m[0]);
  const graficos = [...html.matchAll(/\bdata-(grafico|barras)\b/g)];
  assert.ok(graficos.length >= 5, 'só ' + graficos.length + ' gráficos');
  for (const f of figuras) {
    const barras = /data-barras="([a-z]+)"/.exec(f);
    const simulado = /data-grafico|data-mini-cena/.test(f) || (barras && A.GRAFICOS[barras[1]](D, R).series.some((s) => s.tipo === 'simulado'));
    if (simulado) assert.ok(f.includes('data-aviso>' + TF.AVISO + '<'), 'figura sem AVISO: ' + f.slice(0, 80));
  }
  for (const m of html.matchAll(/data-barras="([a-z]+)"/g)) assert.ok(A.GRAFICOS[m[1]], m[1]);
});

test('artigo: o resumo de todos os cenários sai com faixa, e Fortaleza só pela linha sem distraídos', () => {
  const divs = [...html.matchAll(/<div ([^>]*\bdata-grafico[^>]*)>/g)].map((m) => m[1]);
  assert.ok(divs.length >= 2, 'um gráfico com faixa para o semáforo e um para a estrada');
  for (const d of divs) {
    const at = {};
    for (const a of d.matchAll(/([\w-]+)="([^"]*)"/g)) at[a[1]] = a[2];
    const el = { getAttribute: (n) => (n in at ? at[n] : null) };
    const s = MC.series(R, el);
    assert.equal(s.length, at['data-itens'].split('|').length, 'todo item existe nos números: ' + at['data-itens']);
    for (const x of s) assert.ok(x.ic[0] <= x.media && x.media <= x.ic[1], x.nome);
  }
  for (const m of html.matchAll(/data-(?:numero|itens)="([^"]*fortaleza[^"]*)"/g)) {
    for (const parte of m[1].split('|').filter((p) => /fortaleza/.test(p))) {
      assert.ok(/^d0:fortaleza|condicoes\.d0\.casas\.fortaleza/.test(parte), 'Fortaleza fora da linha sem distraídos: ' + parte);
    }
  }
});

// ------------------------------------------------------------ texto
test('artigo: nenhuma palavra que mande avançar ou arrancar', () => {
  for (const [nome, texto] of [['artigo.html', html], ['artigo.js', ler('artigo.js')]]) {
    for (const p of ['arranque', 'arrancar rápido', 'saia antes', 'avance']) assert.ok(!texto.toLowerCase().includes(p), nome + ': "' + p + '"');
    assert.doesNotMatch(texto, MANDA, nome);
  }
});

test('artigo: o que não pode aparecer (acc50, aviso por queda sem efeito, Hamburgo como reação)', () => {
  assert.doesNotMatch(html, /acc50|ACC de fábrica/, 'acc50 espera a decisão do autor');
  assert.doesNotMatch(html, /efeito ainda não medido/i, 'o aviso por queda tem efeito no modelo');
  const blocos = [...html.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].filter((m) => m[2].includes('reais.reacaoHamburgo'));
  assert.ok(blocos.length >= 1, 'a demora de Hamburgo aparece no artigo');
  for (const b of blocos) assert.match(semTags(b[2]), /não é a reação do motorista/, 'Hamburgo sem a frase');
});

// Surpresa 3 de docs/ARTIGO-LINKEDIN.md: no modelo o conectado também anda mais perto do da frente, e é daí que
// vem boa parte do ganho. O artigo não pode creditar tudo à informação.
test('artigo: e-se diz que boa parte do ganho dos conectados vem de andar mais perto, com o número só com a informação', () => {
  const s = secao('e-se');
  const titulo = semTags(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(s)[1]);
  assert.match(titulo, /mais perto/, 'o título não pode creditar o ganho dos conectados só à informação: ' + titulo);
  const so = 'numeros.cenas.avenida.condicoes.soInfo.casas.conectados50.viagem.dif';
  const tudo = 'numeros.cenas.avenida.condicoes.q600.casas.conectados50.viagem.dif';
  const bloco = [...s.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]).find((b) => b.includes('data-numero="' + so + '"'));
  assert.ok(bloco, 'falta o ganho dos conectados só com a informação (' + so + ')');
  assert.ok(bloco.includes('data-numero="' + tudo + '"'), 'ao lado do ganho com a automação (' + tudo + ')');
  const t = semTags(bloco);
  assert.match(t, /mais perto do da frente/);
  assert.match(t, /não de saber antes/);
  assert.match(t, /mais da metade/);
  assert.ok(t.includes(MC.MARCACAO), 'com a marcação');
  // "mais da metade" tem de valer nos dados de agora
  const a = MC.ler(DADOS, so), b = MC.ler(DADOS, tudo);
  assert.ok(b < 0 && a < 0, 'os dois encurtam a viagem');
  assert.ok(1 - a / b > 0.5, 'a parte que vem de andar mais perto: ' + (1 - a / b).toFixed(2));
  // a mesma condição de trânsito nas duas linhas
  assert.equal(R.cenas.avenida.condicoes.soInfo.casas.hoje.viagem.media, R.cenas.avenida.condicoes.q600.casas.hoje.viagem.media);
});

// Veio de entrada-telas.test.js: o texto do Início antigo (três degraus, ACC) mora agora no artigo.
test('artigo: não promete carro que dirige sozinho, não usa milhas e não manda abrir caminho de arquivo', () => {
  assert.ok(!/define o destino/.test(html), 'o ACC só cuida da velocidade e da distância');
  for (const m of html.matchAll(/\d+ mph/g)) assert.match(html.slice(m.index, m.index + 40), /km\/h/, m[0] + ' sem km/h ao lado');
  assert.ok(!/docs\/ESTUDO\.md/.test(html), 'visitante não sabe abrir caminho de arquivo');
  assert.match(secao('e-se'), /você continua dirigindo/i);
  assert.match(secao('diferente'), /CTB, art\. 252/, 'nada de celular na mão ao volante');
  assert.match(secao('diferente'), /placa/);
  assert.match(secao('onda-real'), /reais\.batidasPrf/, 'as batidas traseiras da PRF voltam');
});

test('artigo: para prefeituras, "o que podemos fazer juntos", com HIPÓTESE, custo a preencher e contato a preencher', () => {
  const s = secao('prefeituras');
  assert.match(s, /o que podemos fazer juntos/i);
  for (const ideia of ['minutos devolvidos', 'câmera própria']) {
    const b = [...s.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].find((m) => m[2].includes(ideia));
    assert.ok(b, 'falta: ' + ideia);
    assert.match(b[2], /HIPÓTESE/, ideia + ' sem HIPÓTESE');
  }
  assert.match(semTags(s), /custo[^.]*a preencher/i);
  const contato = /<a ([^>]*data-contato[^>]*)>([\s\S]*?)<\/a>/.exec(s);
  assert.ok(contato, 'link de contato');
  assert.match(contato[1], /href="#contato-a-preencher"/);
  assert.match(contato[2], /LinkedIn/);
  assert.match(contato[2], /a preencher/);
  assert.doesNotMatch(s, /mailto:|tel:|@/, 'contato só pelo perfil do LinkedIn, nunca e-mail ou telefone');
  assert.doesNotMatch(s, /oferecemos pronto/i);
});

test('artigo: os links de "Experimentar" levam a páginas do menu único, e todas as cenas estão lá', () => {
  const s = secao('experimentar');
  const hrefs = [...s.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  const arquivos = Menu.PAGINAS.map((p) => p.arquivo);
  assert.ok(hrefs.length >= 8);
  for (const h of hrefs) assert.ok(arquivos.includes(h), h + ' não está no menu');
  for (const p of Menu.PAGINAS.filter((x) => x.grupo === 'Experimentar')) assert.ok(hrefs.includes(p.arquivo), 'falta ' + p.titulo);
  assert.ok(hrefs.includes('fontes.html'));
});

// Tarefa 8 (cenas novas): as três páginas novas entram em "Experimentar", e "O que trava" ganha uma frase no texto.
test('artigo: "Experimentar" leva às páginas novas (das cenas novas e das cenas E e F), e a todas as de ler além do próprio artigo', () => {
  const s = secao('experimentar');
  const hrefs = [...s.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  // Tarefa 8 das cenas E e F: Fila dupla e No gargalo também; Tarefa 9 do corredor com transversais: Semáforo que se ajusta
  for (const nome of ['causas.html', 'ramos.html', 'rotatoria.html', 'fila-dupla.html', 'gargalo.html', 'sinal-ajusta.html']) {
    assert.ok(hrefs.includes(nome), 'falta ' + nome);
    assert.ok(Menu.PAGINAS.some((p) => p.arquivo === nome), nome + ' fora do menu único');
  }
  for (const p of Menu.PAGINAS.filter((x) => x.grupo === 'Ler' && x.rota !== 'artigo')) assert.ok(hrefs.includes(p.arquivo), 'falta ' + p.titulo);
  const cartao = /<li><a href="causas\.html">([\s\S]*?)<\/a><\/li>/.exec(s);
  assert.ok(cartao, 'cartão de "O que trava"');
  assert.match(cartao[1], /<strong>O que trava<\/strong>/);
  assert.match(cartao[1], /<span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>/);
  assert.doesNotMatch(semTags(cartao[1]), /\d/, 'nenhum número escrito à mão no cartão');
});

test('artigo: uma frase leva a "O que trava", com número lido de causas-dados.js e a marcação ao lado', () => {
  const partes = ['outros', 'nao-sabemos'].map(secao).join('\n');
  const blocos = [...partes.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]).filter((b) => /href="causas\.html"/.test(b));
  assert.ok(blocos.length >= 1, 'frase com link para causas.html em "outros" ou "nao-sabemos"');
  const b = blocos.find((x) => spans(x).some((sp) => sp.caminho.startsWith('causas.')));
  assert.ok(b, 'a frase traz um número lido de causas-dados.js');
  for (const sp of spans(b).filter((x) => x.caminho.startsWith('causas.'))) {
    assert.equal(sp.texto, '–');
    assert.ok(semTags(b).includes(marcacaoEsperada(sp.caminho)), sp.caminho + ': sem a marcação no trecho');
    const tipo = tipoDaCausa(sp.caminho);
    if (SELO_DA_CAUSA[tipo]) assert.match(b, SELO_DA_CAUSA[tipo], sp.caminho + ': sem o selo do tipo ' + tipo);
    if (tipo !== 'rua') assert.doesNotMatch(b, /selo-medido/, sp.caminho + ': ' + tipo + ' não é medido na rua');
  }
  assert.doesNotMatch(semTags(b), MANDA);
});

test('artigo: voz em primeira pessoa e títulos que dizem a conclusão', () => {
  assert.match(semTags(secao('abertura')), /\b(Fiz|Quis|Montei|Comecei)\b/);
  for (const id of PARTES.slice(1, -1)) {
    const t = /<h2[^>]*>([\s\S]*?)<\/h2>/.exec(secao(id))[1];
    assert.ok(semTags(t).trim().split(/\s+/).length >= 5, id + ': título curto demais para dizer a conclusão');
  }
});

// ------------------------------------------------------------ menu e telas
test('menu: "Entenda" (inicio.html) sai do menu e do mapa; inicio.html continua como atalho para o artigo', () => {
  assert.ok(!Menu.PAGINAS.some((p) => p.arquivo === 'inicio.html' || p.rota === 'inicio'));
  const mapa = ler('mapa.html');
  const main = mapa.slice(mapa.indexOf('<main'), mapa.indexOf('</main>'));
  assert.doesNotMatch(main, /href="inicio\.html"/);
  assert.doesNotMatch(ler('tudo.html'), /data-pagina="inicio\.html"/);
  assert.match(ler('inicio.html'), /<a [^>]*href="artigo\.html"/);
  assert.equal(Menu.PAGINAS.find((p) => p.rota === 'artigo').arquivo, 'artigo.html');
});

test('conferir_telas: confere também as páginas que abrem sozinhas (artigo e Fontes)', SO_PRIVADO, () => {
  const c = ler('../ferramentas/conferir_telas.mjs');
  assert.match(c, /foraDoTudo/);
  assert.match(c, /menu\.js/);
});

// ------------------------------------------------------------ revisão cruzada (Tarefa 13): pendências da Tarefa 10
test('artigo: o título da reação não diz que a medida de rua confirma o modelo (com Fortaleza, o modelo sai otimista)', () => {
  const t = semTags(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(secao('reacao'))[1]);
  assert.doesNotMatch(t, /confirma/);
  assert.match(t, /otimista/);
  // "otimista" vale nos dados de agora: com as reações de Fortaleza passam menos carros
  assert.ok(MC.ler(R, 'cenas.semaforo.condicoes.d0.casas.fortaleza.carros.dif') < 0);
});

test('artigo: o título do "E se" diz que andar mais perto foi medido na avenida', () => {
  const t = semTags(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(secao('e-se'))[1]);
  assert.match(t, /na avenida[^,;.]*mais perto|mais perto[^,;.]*na avenida/);
});

test('artigo: os números das mini-cenas escritos por extenso batem com os parâmetros do modelo', () => {
  const E = require('./estrada.js');
  // "cem carros" na pista circular do trânsito muito pesado
  assert.equal((html.match(/cem carros/g) || []).length, 2);
  assert.equal(E.criarAnel({ semente: 1, periodo: 'muitoPesado' }).carros().length, 100);
  // "verde de meio minuto": o verde padrão e a situação v30 do cartão
  assert.match(secao('semaforo'), /num verde de meio minuto/);
  assert.equal(TF.PARAMETROS_PADRAO.semaforo.verde, 30);
  assert.equal(R.cenas.semaforo.condicoes.v30.nome, 'Verde de 30 s');
  // "quatro vezes mais rápido": a velocidade do motor da pista circular em artigo.js
  assert.match(secao('estrada'), /corre quatro vezes mais rápido que o relógio/);
  assert.equal(Number(/function motorAnel[\s\S]*?velocidade: (\d+),/.exec(ler('artigo.js'))[1]), 4);
});

test('artigo: o texto do fim da mini-cena do semáforo diz que é simulação', () => {
  assert.match(ler('artigo.js'), /'Fim do verde: ' \+ sim\.resultado\(\)\.cruzaram \+ ' carros passaram \(simulação\)\.'/);
});

test('artigo: o gráfico da onda mostra a I-80 sem casa decimal e o modelo com uma, como no cartão da estrada', () => {
  const g = A.GRAFICOS.onda(D, R);
  assert.ok(Number.isInteger(D.ondaI80.resumo.mediana), 'a mediana da I-80 é inteira no arquivo');
  const medida = g.series.filter((s) => s.tipo === 'medido'), modelo = g.series.filter((s) => s.tipo === 'simulado');
  assert.ok(medida.length && modelo.length);
  for (const s of medida) assert.equal(s.casas, 0, s.nome);
  for (const s of modelo) assert.equal(s.casas, 1, s.nome);
  // o desenho e a tabela mostram o modelo com uma casa (21,6 km/h no cartão), não arredondado para o número da I-80
  const out = G.barras(g.series, g.opcoes);
  for (const s of modelo) {
    const t = MC.formatar(s.valor, 1);
    assert.ok(out.svg.includes('>' + t + ' km/h<'), 'desenho: ' + t);
    assert.ok(out.tabela.includes('>' + t + '<'), 'tabela: ' + t);
  }
  assert.ok(out.tabela.includes('>' + MC.formatar(D.ondaI80.resumo.mediana, 0) + '<'), 'tabela: I-80 inteira');
});

// Os números 4 de docs/MELHORIAS-SIMULACOES.md: o post do LinkedIn vira o resumo que leva ao artigo vivo, com os
// mesmos números do artigo (mesmos arquivos, mesma condição). Publicar continua dependendo do OK do autor.
test('LinkedIn: o resumo leva ao artigo vivo e cita os números do artigo, lidos dos mesmos arquivos', SO_PRIVADO, () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'ARTIGO-LINKEDIN.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(md.slice(0, 900), /precisa de novo OK/);
  assert.match(md, /\[o artigo vivo\]\(https:\/\/nicorivis\.github\.io\/tempo-fantasma-transito\/\)/);
  const v = (c, casas, op) => MC.formatar(MC.ler(/^(reacao|onda|quase|batidas)/.test(c) ? D : R, c), casas, op);
  const sem = 'cenas.semaforo.condicoes.', av = 'cenas.avenida.condicoes.', est = 'cenas.estrada.condicoes.';
  const F = R.cenas.estrada.faixaEntreModelos;
  const esperados = [
    '**' + v(sem + 'v30.casas.hoje.carros.media', 1) + '** carros por verde (' + R.cenas.semaforo.dias + ' sorteios)',
    'Com o aviso em todos os carros, **' + v(sem + 'v30.casas.aviso100.carros.dif', 1, { sinal: true }) + '** carro',
    'sem ninguém distraído, só **' + v(sem + 'd0.casas.aviso100.carros.dif', 1, { sinal: true }) + '**',
    'Com o atraso de Hamburgo, **' + v(sem + 'atraso2.casas.aviso100.carros.dif', 1, { sinal: true }) + '**',
    'passam **' + v(sem + 'd0.casas.fortaleza.carros.dif', 1, { absoluto: true }) + '** carros a menos',
    'com metade, **' + v(sem + 'v30.casas.conectados50.carros.dif', 1, { sinal: true }) + '** carros por verde; com todos, **' + v(sem + 'v30.casas.conectados100.carros.dif', 1, { sinal: true }) + '**',
    'a viagem fica **' + v(av + 'q600.casas.conectados50.viagem.dif', 1, { absoluto: true }) + ' s** mais curta',
    'só **' + v(av + 'soInfo.casas.conectados50.viagem.dif', 1, { absoluto: true }) + ' s**',
    '**' + v(est + 'muitoPesado.casas.hoje.quase.media', 1) + '%** dos carros quase param',
    'na I-80 foram ' + MC.formatar(D.quaseParamI80.valores[1].fracao * 100, 1) + '%',
    '**' + v(est + 'muitoPesado.casas.aviso50.quase.dif', 1, { absoluto: true }) + (Math.abs(R.cenas.estrada.condicoes.muitoPesado.casas.aviso50.quase.dif) >= 1.95 ? ' pontos' : ' ponto') + ' a menos**', // 2,0 pontos; 1,9 ponto
    '**' + F.conectados[0] + ' a ' + F.conectados[1] + ' pontos**',
    '**' + v('reacaoNgsim.resumo.mediana', 1) + ' s** depois do da frente, em ' + v('reacaoNgsim.resumo.casos', 0) + ' casos',
    '**' + v('ondaI80.resumo.mediana', 0) + ' km/h** na mediana',
    '**' + v('reacaoFortaleza.valores.0.media', 1) + ' s** para sair, e os seguintes, **' + v('reacaoFortaleza.valores.1.media', 1) + ' s**',
    '**' + v('batidasPrf.resumo.brasil.traseiras', 0) + '** batidas traseiras, **' + MC.formatar(D.batidasPrf.resumo.brasil.parte * 100, 1) + '%** dos acidentes, com **' + v('batidasPrf.resumo.brasil.mortos', 0) + '** mortos',
    '**' + v('reacaoHamburgo.resumo.mediana', 2) + ' s** depois',
    'contando só as mensagens que chegaram em até 10 s; **' + v('reacaoHamburgo.resumo.atrasadasMaisDe10s', 0) + '** de **' + v('reacaoHamburgo.resumo.mensagensTotal', 0) + '** chegaram cerca de 35 min depois'
  ];
  for (const e of esperados) assert.ok(md.includes(e), 'falta, com o número do artigo: ' + e);
  // os mesmos caminhos que o artigo usa
  for (const c of [av + 'q600.casas.conectados50.viagem.dif', av + 'soInfo.casas.conectados50.viagem.dif', sem + 'd0.casas.fortaleza.carros.dif']) {
    assert.ok(html.includes('data-numero="numeros.' + c + '"'), 'o artigo usa ' + c);
  }
  assert.doesNotMatch(md, /de 9,4 s para 3,8 s\.|Cerca de 60% vinha/, 'o número antigo da avenida, de outra rodada, saiu do texto');
  assert.ok(md.includes(TF.AVISO));
});

test('ESTUDO: a atualização do artigo vivo, no topo, cita os números gerados dos cenários novos', SO_PRIVADO, () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'ESTUDO.md'), 'utf8').replace(/\r\n/g, '\n');
  const i = md.indexOf('> **Atualização de 15/12/2026 (artigo vivo)');
  assert.ok(i > 0 && i < md.indexOf('## 1. Resumo'), 'bloco no topo do estudo');
  const b = md.slice(i, md.indexOf('\n\n', i));
  const v = (c, op) => MC.formatar(MC.ler(R, c), 1, op || { absoluto: true });
  const sem = 'cenas.semaforo.condicoes.', est = 'cenas.estrada.condicoes.muitoPesado.casas.', av = 'cenas.avenida.condicoes.';
  for (const e of [
    'passam ' + v(sem + 'd0.casas.fortaleza.carros.dif') + ' carros a menos',
    'sem conexão (reações dos robotáxis Waymo, CONFIRMADO (texto)), ' + v(sem + 'v30.casas.autonomos50.carros.dif') + ' carros a menos',
    'sobe ' + v(sem + 'v30.casas.motos30.carros.dif'),
    '1% conectado tira ' + v(est + 'conectados1.quase.dif') + ' pontos', '2%, ' + v(est + 'conectados2.quase.dif'),
    '5%, ' + v(est + 'conectados5.quase.dif'), '10%, ' + v(est + 'conectados10.quase.dif'),
    'fica ' + v(av + 'q600.casas.conectados50.viagem.dif') + ' s mais curta', 'só com a informação, ' + v(av + 'soInfo.casas.conectados50.viagem.dif') + ' s'
  ]) assert.ok(b.includes(e), 'falta: ' + e);
  assert.ok(MC.ler(R, sem + 'v30.casas.motos30.carros.dif') > 0 && MC.ler(R, sem + 'v30.casas.autonomos50.carros.dif') < 0);
  for (const m of ['SIMULAÇÃO', 'CONFIRMADO (texto)', 'ESCOLHA DO PROJETO']) assert.ok(b.includes(m), m);
  assert.match(b, /artigo\.html/);
  assert.match(b, /fontes\.html/);
});

test('documento do projeto (PDF): aponta para o artigo vivo e para Fontes, com o número de Fortaleza gerado', SO_PRIVADO, () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'docs', 'projeto-pdf', 'projeto.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(h, /<code>simulador\/artigo\.html<\/code>/);
  assert.match(h, /<code>simulador\/fontes\.html<\/code>/);
  assert.doesNotMatch(h, /<code>simulador\/inicio\.html<\/code>/, 'inicio.html só leva ao artigo');
  assert.doesNotMatch(h, /antes da decisão sobre patente/, 'a patente foi decidida em 11/12/2026');
  const p = /<p id="artigo-vivo">([\s\S]*?)<\/p>/.exec(h);
  assert.ok(p, 'parágrafo do artigo vivo');
  const n = MC.formatar(MC.ler(R, 'cenas.semaforo.condicoes.d0.casas.fortaleza.carros.dif'), 1, { absoluto: true });
  assert.ok(p[1].includes(n + ' carros a menos por verde'), 'Fortaleza: ' + n);
  assert.match(p[1], /SIMULAÇÃO/);
  assert.match(p[1], /CONFIRMADO/);
});

test('documento do projeto (PDF): o conectado anda mais perto do da frente, como no modelo (não "a mesma distância")', SO_PRIVADO, () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'docs', 'projeto-pdf', 'projeto.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.doesNotMatch(h, /mantém a mesma distância do humano/);
  assert.doesNotMatch(h, /tem 65 testes automáticos/, 'contagem velha');
  const num = (x) => String(x).replace('.', ',');
  const P = TF.PARAMETROS_PADRAO;
  assert.ok(h.includes('intervalo de ' + num(P.conectado.Tc) + ' s até o carro da frente, contra ' + num(P.humano.T) + ' s do motorista'), 'Tc e T do núcleo');
  assert.ok(P.conectado.Tc < P.humano.T);
});
