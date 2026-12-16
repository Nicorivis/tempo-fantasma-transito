// Testes do modelo de página das seis cenas (artigo vivo, Tarefa 7): cabeçalho com o menu único, resumo
// "em 3 linhas", a cena, os controles, o cartão de resultado, o gráfico de todos os cenários, o texto de leitura
// e o rodapé com Fontes e o AVISO. Os números do cartão e do gráfico vêm de numeros-resultados.js (o mesmo
// arquivo de "Os números"); um teste confere cada um.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');
const R = require('./numeros-resultados.js');
const D = require('./dados-reais.js');
const G = require('./graficos.js');
const Menu = require('./menu.js');
const MC = require('./modelo-cena.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git

// arquivo -> rota do menu único e o que marca a cena (o primeiro desenho da página)
const CENAS = {
  'cruzamento.html': { rota: 'semaforo', cena: '<canvas id="cena"' },
  'duas-vias.html': { rota: 'cruzamento', cena: '<canvas id="cenaHoje"' },
  'estrada.html': { rota: 'estrada', cena: '<canvas id="cena"' },
  'corredor.html': { rota: 'corredor', cena: '<canvas id="cena"' },
  'avenida.html': { rota: 'avenida', cena: '<canvas id="cena"' },
  'pico.html': { rota: 'pico', cena: 'id="destaques"' }
};

// Os números escreve uma diferença assim (simulador/numeros.js): sinal só se o arredondado for maior que zero,
// sinal de menos de verdade e uma casa a mais quando o arredondado daria zero.
function casasComoOsNumeros(x, casas) { return Math.abs(x) < 0.5 * Math.pow(10, -casas) ? casas + 1 : casas; }
function comoOsNumeros(x, casas, sinal) {
  const t = G.num(x, casas);
  return (sinal && Number(x.toFixed(casas)) > 0 ? '+' : '') + t;
}

// atributos de uma tag: <span data-numero="a.b" data-casas="1"> -> { 'data-numero': 'a.b', 'data-casas': '1' }
function atributos(tag) {
  const a = {};
  for (const m of tag.matchAll(/\s([a-z-]+)(?:="([^"]*)")?/g)) a[m[1]] = m[2] === undefined ? '' : m[2];
  return a;
}
// Elemento de mentira com o mínimo que modelo-cena.js usa.
function elemento(attrs, largura) {
  const e = {
    attrs, textContent: '', innerHTML: '', clientWidth: largura === undefined ? 700 : largura,
    getAttribute: (n) => (Object.prototype.hasOwnProperty.call(attrs, n) ? attrs[n] : null),
    hasAttribute: (n) => Object.prototype.hasOwnProperty.call(attrs, n)
  };
  return e;
}
// Documento de mentira: cada tag com um atributo data-* que o modelo procura vira um elemento.
function documento(html, largura) {
  const els = [...html.matchAll(/<[a-z0-9]+\s[^>]*data-(?:numero|aviso|icone|grafico)[^>]*>/g)].map((m) => elemento(atributos(m[0]), largura));
  return {
    els,
    querySelectorAll(sel) {
      const a = /^\[([a-z-]+)\]$/.exec(sel);
      if (!a) throw new Error('seletor não previsto no dublê: ' + sel);
      return els.filter((e) => e.hasAttribute(a[1]));
    }
  };
}
function bloco(html, classe, tag) {
  const i = html.indexOf('class="' + classe + '"');
  assert.ok(i >= 0, 'falta ' + classe);
  const ini = html.lastIndexOf('<' + tag, i);
  const fim = html.indexOf('</' + tag + '>', i);
  return html.slice(ini, fim);
}

for (const [arquivo, info] of Object.entries(CENAS)) {
  const html = ler(arquivo);

  test(`${arquivo}: sem CSS, a ordem é cabeçalho, título, em 3 linhas, cena, cartão, gráfico, leitura e rodapé`, () => {
    const pos = (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, arquivo + ': falta ' + marca); return i; };
    const ordem = ['<header class="cabecalho"', '<h1', 'class="em-tres-linhas"', info.cena, 'class="cartao-resultado"', 'data-grafico', '<section class="secao"', '<footer class="rodape"'];
    for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), arquivo + ': ' + ordem[k - 1] + ' antes de ' + ordem[k]);
    assert.ok(html.lastIndexOf('<section class="secao"') < pos('<footer class="rodape"'), 'todo texto de leitura antes do rodapé');
    assert.ok(pos('</main>') < pos('<footer class="rodape"'));
  });

  test(`${arquivo}: em 3 linhas diz o que é, o que mostra e o que ainda não sabemos`, () => {
    const t = bloco(html, 'em-tres-linhas', 'ul');
    const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.equal(itens.length, 3, arquivo);
    assert.match(itens[0], /^<strong>O que é:<\/strong>/);
    assert.match(itens[1], /^<strong>O que mostra:<\/strong>/);
    assert.match(itens[2], /^<strong>O que ainda não sabemos:<\/strong>/);
    assert.doesNotMatch(t, /\d/, 'nenhum número escrito à mão no resumo');
  });

  test(`${arquivo}: o número do cartão é o mesmo de numeros-resultados.js, com marcação, fonte e AVISO`, () => {
    const c = bloco(html, 'cartao-resultado', 'section');
    const doc = documento(c);
    const numeros = doc.els.filter((e) => e.hasAttribute('data-numero'));
    assert.ok(numeros.length >= 1, 'o cartão tem número');
    assert.match(c, /class="numero"[^>]*>\s*<span data-numero=/, 'o número grande vem do arquivo');
    MC.preencherNumeros(doc, { numeros: R, reais: D });
    for (const e of numeros) {
      const caminho = e.getAttribute('data-numero');
      assert.match(caminho, /^cenas\./, caminho);
      const x = MC.ler(R, caminho);
      assert.equal(typeof x, 'number', caminho);
      assert.ok(Number.isFinite(x), caminho);
      // as casas seguem a medida no arquivo (nada fixo na página), como em Os números
      assert.ok(!e.hasAttribute('data-casas'), 'casas vêm da medida, não da página: ' + caminho);
      let casas;
      if (/^cenas\.\w+\.condicoes\.\w+\.casas\./.test(caminho)) {
        const medida = caminho.split('.')[6];
        const m = R.cenas[caminho.split('.')[1]].medidas.find((q) => q.chave === medida);
        assert.ok(m, 'medida de ' + caminho);
        casas = casasComoOsNumeros(x, m.casas);
      } else {
        assert.match(caminho, /^cenas\.\w+\.dias$/, 'fora das medidas, só o número de sorteios: ' + caminho);
        assert.ok(Number.isInteger(x));
        casas = 0;
      }
      const esperado = comoOsNumeros(e.hasAttribute('data-absoluto') ? Math.abs(x) : x, casas, e.hasAttribute('data-sinal'));
      assert.equal(e.textContent, esperado, caminho);
      assert.match(c, new RegExp('data-numero="' + caminho.replace(/\./g, '\\.') + '"[^>]*>–<'), 'sem JS, só o traço: nenhum número à mão');
    }
    assert.match(c, /class="marcacao"[^>]*>[^<]*ESTIMATIVA/, 'marcação');
    assert.match(c, /class="selo-simulado"/);
    assert.match(c, /<a href="numeros\.html">/, 'link para a fonte do número');
    assert.match(c, /data-aviso/);
  });

  test(`${arquivo}: o rodapé tem Fontes e o AVISO de nucleo.js, escrito também sem JS`, () => {
    const r = html.slice(html.indexOf('<footer class="rodape"'));
    assert.match(r, /<a href="fontes\.html">Fontes<\/a>/);
    const av = /<p class="aviso" data-aviso>([^<]*)<\/p>/.exec(r);
    assert.ok(av, 'AVISO no rodapé');
    assert.equal(av[1], TF.AVISO);
  });

  test(`${arquivo}: sem fetch nem XMLHttpRequest; dados por <script src>, na ordem certa`, () => {
    assert.doesNotMatch(html, /fetch\(|XMLHttpRequest/);
    const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
    for (const f of ['menu.js', 'icones.js', 'nucleo.js', 'graficos.js', 'glossario.js', 'numeros-resultados.js', 'modelo-cena.js']) {
      assert.ok(src.includes(f), arquivo + ' carrega ' + f);
      assert.ok(fs.existsSync(path.join(__dirname, f)), f);
    }
    assert.ok(src.indexOf('nucleo.js') < src.indexOf('graficos.js'), 'graficos.js lê o AVISO de nucleo.js');
    assert.doesNotMatch(html, /<script src="(https?:)?\/\//, 'nada de fora');
    const chamada = /ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
    assert.ok(chamada, 'a página monta o modelo');
    assert.equal(chamada[1], info.rota);
    assert.equal(Menu.PAGINAS.find((p) => p.rota === info.rota).arquivo, arquivo);
    assert.match(html, /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, '/, 'sem modelo-cena.js, a página segue');
  });

  test(`${arquivo}: o gráfico mostra todos os cenários da cena, com faixa, tabela e AVISO`, () => {
    const doc = documento(html, 700);
    const alvos = doc.els.filter((e) => e.hasAttribute('data-grafico'));
    assert.equal(alvos.length, 1, 'um gráfico de cenários');
    const g = alvos[0];
    const cena = R.cenas[g.getAttribute('data-cena')];
    assert.ok(cena, 'cena ' + g.getAttribute('data-cena'));
    const series = MC.series(R, g);
    assert.ok(series.length >= 4, 'vários cenários');
    for (const s of series) {
      assert.equal(s.tipo, 'simulado');
      assert.ok(Number.isFinite(s.media) && Number.isFinite(s.ic[0]) && Number.isFinite(s.ic[1]), s.nome);
      assert.ok(s.ic[0] <= s.media && s.media <= s.ic[1], s.nome);
      assert.match(s.marcacao, /ESTIMATIVA/);
    }
    const itens = g.getAttribute('data-itens').split('|').map((x) => x.split('=')[0]);
    // todos os cenários da situação principal entram, menos "hoje" (a base da diferença) e o acc50 (fora das telas)
    const principal = g.getAttribute('data-condicao');
    const lista = (info.rota === 'pico' ? ['aviso100', 'conectados25', 'conectados50', 'conectados100'] : Object.keys(cena.condicoes[principal].casas))
      .filter((k) => k !== 'hoje' && k !== 'acc50');
    for (const k of lista) assert.ok(itens.some((x) => x.split(':')[1] === k), arquivo + ': falta ' + k);
    const desenho = MC.desenharGraficos(doc, R, G);
    assert.equal(desenho, 1);
    assert.match(g.innerHTML, /^<svg[\s\S]*<\/svg><div class="rolagem"><table class="tabela-grafico">/);
    const medida = cena.medidas.find((q) => q.chave === g.getAttribute('data-medida'));
    assert.ok(medida, 'medida do gráfico');
    assert.ok(!g.hasAttribute('data-casas'), 'casas do gráfico vêm da medida');
    assert.ok(g.innerHTML.includes(G.num(series[0].media, medida.casas)), 'número com vírgula, com as casas da medida');
    for (const s of series) assert.ok(g.innerHTML.includes(s.nome.replace(/&/g, '&amp;')), s.nome);
    assert.ok(g.innerHTML.includes(TF.AVISO), 'AVISO no gráfico');
    assert.match(html, /data-grafico[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
  });

  test(`${arquivo}: os controles ficam em grupos com rótulo e ícone`, () => {
    const grupos = [...html.matchAll(/<div class="grupo[^"]*" role="group" aria-label="([^"]+)">/g)];
    assert.ok(grupos.length >= 1, arquivo);
    for (const g of grupos) {
      const depois = html.slice(g.index + g[0].length, g.index + g[0].length + 200);
      assert.match(depois, /^\s*<span><span class="icone-lugar" data-icone="[a-z]+" aria-hidden="true"><\/span>[^<]+<\/span>/, arquivo + ': ' + g[1]);
    }
    for (const m of html.matchAll(/data-icone="([a-z]+)"/g)) assert.ok(require('./icones.js').NOMES.includes(m[1]), m[1]);
  });
}

test('modelo: sem os arquivos de dados, de gráficos ou do menu, a página não quebra', () => {
  const html = ler('cruzamento.html');
  const doc = documento(html);
  const vazio = { document: doc };
  assert.doesNotThrow(() => MC.montar(vazio, 'semaforo'));
  // só com o AVISO e sem dados nem gráficos: os números ficam no traço, o gráfico fica com o texto
  assert.doesNotThrow(() => MC.montar({ document: doc, TempoFantasma: TF }, 'semaforo'));
  for (const e of doc.els.filter((x) => x.hasAttribute('data-numero'))) assert.equal(e.textContent, '');
  assert.equal(doc.els.find((x) => x.hasAttribute('data-grafico')).innerHTML, '');
  // com tudo, o gráfico aparece
  const tudo = MC.montar({ document: doc, TempoFantasma: TF, NumerosTempoFantasma: R, Graficos: G, DadosReais: D }, 'semaforo');
  assert.deepEqual(tudo.erros, []);
  assert.match(doc.els.find((x) => x.hasAttribute('data-grafico')).innerHTML, /<svg/);
});

test('modelo: um caminho que não existe nos dados deixa o traço e não quebra', () => {
  const doc = { els: [], querySelectorAll: () => [] };
  const e = elemento({ 'data-numero': 'cenas.nada.condicoes.x', 'data-casas': '1' });
  doc.querySelectorAll = (s) => (s === '[data-numero]' ? [e] : []);
  assert.equal(MC.preencherNumeros(doc, { numeros: R }), 0);
  assert.equal(e.textContent, '');
  assert.equal(MC.ler(R, 'cenas.semaforo.condicoes.v30.casas.hoje.carros.media'), 14.41);
  assert.equal(MC.ler(R, 'cenas.__proto__'), undefined);
});

test('modelo: formatar como Os números (vírgula, sinal de menos de verdade, zero sem sinal)', () => {
  assert.equal(MC.formatar(0.535, 1, { sinal: true }), '+0,5');
  assert.equal(MC.formatar(-1.948, 1, { sinal: true }), '−1,9');
  assert.equal(MC.formatar(-1.948, 1, { sinal: true, absoluto: true }), '+1,9');
  assert.equal(MC.formatar(-1.948, 1, { absoluto: true }), '1,9');
  assert.equal(MC.formatar(0.004, 1, { sinal: true }), '0,0');
  assert.equal(MC.formatar(1234.5, 1), '1.234,5');
});

test('cenas: acc50 fica fora de toda cena até o autor decidir a regra do motorista com ACC', () => {
  for (const f of Object.keys(CENAS)) {
    const h = ler(f);
    assert.doesNotMatch(h, /acc50|ACC de fábrica/, f);
  }
});

test('cenas: o aviso tem efeito medido no modelo; nenhuma cena diz que ainda não foi medido ou que quase nunca toca', () => {
  for (const f of Object.keys(CENAS)) assert.doesNotMatch(ler(f), /efeito ainda não medido|quase nunca toca/i, f);
  const est = ler('estrada.html');
  for (const p of ['pesado', 'muitoPesado']) {
    assert.ok(est.includes('data-numero="cenas.estrada.condicoes.' + p + '.casas.aviso50.quase.dif"'), 'o efeito do aviso vem do arquivo: ' + p);
  }
});

test('cenas: nada manda avançar nem pede pressa', () => {
  for (const f of Object.keys(CENAS)) {
    const h = ler(f);
    const resumo = bloco(h, 'em-tres-linhas', 'ul') + bloco(h, 'cartao-resultado', 'section');
    assert.doesNotMatch(resumo, /avance|arranque|arrancar rápido|saia antes|acelere|pode ir/i, f);
  }
});

test('cruzamento: Fortaleza vem com a ressalva da distração contada duas vezes e os números de dados-reais.js', () => {
  const h = ler('cruzamento.html');
  const nota = /<p class="limites" id="notaReacoes">([\s\S]*?)<\/p>/.exec(h);
  assert.ok(nota, 'nota das reações');
  assert.match(nota[1], /já inclui quem estava distraído/);
  assert.match(nota[1], /ninguém distraído/);
  assert.match(nota[1], /data-numero="reacaoFortaleza\.valores\.0\.media" data-fonte="reais"/);
  assert.match(nota[1], /CONFIRMADO \(texto\)/);
  // no gráfico, Fortaleza só pela linha "ninguém distraído"
  const g = /data-itens="([^"]+)"/.exec(h)[1].split('|');
  assert.ok(g.some((x) => x.startsWith('d0:fortaleza')));
  assert.ok(!g.some((x) => x.startsWith('v30:fortaleza')));
  // e o número da nota é o de dados-reais.js
  const doc = documento(nota[0]);
  MC.preencherNumeros(doc, { numeros: R, reais: D });
  assert.equal(doc.els[0].textContent, G.num(D.reacaoFortaleza.valores[0].media, 1));
});

// ------------------------------------------------------------ estrada: controles novos, com dublês
function abrirEstrada() {
  const html = ler('estrada.html');
  const E0 = require('./estrada.js');
  const criados = [];
  const E = Object.assign({}, E0, { criarAnel: (op) => { criados.push(op); return E0.criarAnel(op); } });
  const ctx = new Proxy({}, { get: (a, k) => (k in a ? a[k] : (k === 'measureText' ? () => ({ width: 10 }) : () => {})), set: (a, k, v) => { a[k] = v; return true; } });
  function el(attrs) {
    const e = {
      attrs: attrs || {}, style: {}, dataset: {}, ouvintes: {}, filhos: [], textContent: '', innerHTML: '', className: '', clientWidth: 900, width: 0, height: 0, disabled: false,
      getContext: () => ctx, getBoundingClientRect: () => ({ top: 0, bottom: 400, left: 0, width: 900 }),
      setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute: (k) => (k in e.attrs ? e.attrs[k] : null),
      addEventListener(t, fn) { (e.ouvintes[t] = e.ouvintes[t] || []).push(fn); }, appendChild(f) { e.filhos.push(f); return f; },
      click() { (e.ouvintes.click || []).forEach((fn) => fn({ target: e })); }
    };
    return e;
  }
  const porId = {};
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) porId[m[1]] = el({ id: m[1] });
  const botoes = [...html.matchAll(/<button type="button"([^>]*)>/g)].map((m) => el(atributos(m[1])));
  const doc = {
    body: el(), getElementById: (id) => porId[id], createElement: () => el(), createTextNode: (t) => ({ textContent: t }),
    querySelectorAll: (s) => { const a = /^\[([a-z-]+)\]$/.exec(s); return a ? botoes.filter((b) => a[1] in b.attrs) : []; },
    addEventListener() {}
  };
  const janela = { FreadaFantasma: E, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), addEventListener() {} };
  const codigo = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join('\n');
  new Function('window', 'document', 'location', 'setTimeout', 'requestAnimationFrame', 'getComputedStyle', codigo)(
    janela, doc, { hash: '' }, () => 0, () => 0, () => ({ color: '#000' }));
  return {
    criados, botoes,
    clicar: (attr, valor) => botoes.find((b) => b.attrs[attr] === valor).click(),
    ligados: (attr) => botoes.filter((b) => attr in b.attrs && b.attrs['aria-pressed'] === 'true').map((b) => b.attrs[attr])
  };
}

test('estrada: o seletor "poucos conectados" tem 1, 2, 5 e 10% e troca o cenário da pista da direita', () => {
  const p = abrirEstrada();
  const poucos = p.botoes.filter((b) => 'data-poucos' in b.attrs).map((b) => b.attrs['data-poucos']);
  assert.deepEqual(poucos, ['conectados1', 'conectados2', 'conectados5', 'conectados10']);
  for (const k of poucos) {
    p.clicar('data-poucos', k);
    const [hoje, outra] = p.criados.slice(-2);
    assert.equal(hoje.fracaoConectados || 0, 0);
    assert.equal(outra.fracaoConectados, require('./estrada.js').CENARIOS[k].fracaoConectados, k);
    assert.deepEqual(p.ligados('data-poucos'), [k]);
    assert.deepEqual(p.ligados('data-cenario'), [], 'só um cenário ligado de cada vez');
  }
  p.clicar('data-cenario', 'conectados100');
  assert.deepEqual(p.ligados('data-poucos'), []);
  assert.deepEqual(p.ligados('data-cenario'), ['conectados100']);
  assert.equal(p.criados[p.criados.length - 1].fracaoConectados, 1);
});

test('estrada: o aviso da cena usa o gatilho \'queda\' (queda de velocidade à frente)', () => {
  const p = abrirEstrada();
  p.clicar('data-cenario', 'aviso50');
  const outra = p.criados[p.criados.length - 1];
  assert.equal(outra.gatilho, 'queda');
  assert.equal(outra.fracaoAviso, 0.5);
  assert.equal(outra.fracaoAcc || 0, 0);
  assert.ok(!p.criados.some((o) => o.gatilho === 'freada'), 'a cena não usa o aviso antigo');
});

// ------------------------------------------------------------ revisão cruzada (Tarefa 13): pendências das Tarefas 4b e 7
// Só o texto que a pessoa lê: sem os <script> e sem comentários.
const visivel = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');

for (const arquivo of Object.keys(CENAS)) {
  test(`${arquivo}: todo data-numero da página resolve para um número e todo AVISO escrito é o de nucleo.js`, () => {
    const html = ler(arquivo);
    const doc = documento(html);
    const numeros = doc.els.filter((e) => e.hasAttribute('data-numero'));
    assert.ok(numeros.length >= 1, arquivo);
    for (const e of numeros) {
      const reais = e.getAttribute('data-fonte') === 'reais';
      const x = MC.ler(reais ? D : R, e.getAttribute('data-numero'));
      assert.ok(typeof x === 'number' && Number.isFinite(x), arquivo + ': caminho sem número: ' + e.getAttribute('data-numero'));
      if (reais) assert.ok(/<script src="dados-reais\.js"/.test(html), arquivo + ' carrega dados-reais.js');
    }
    const avisos = [...html.matchAll(/<([a-z]+)\b[^>]*\sdata-aviso\b[^>]*>([^<]*)<\/\1>/g)];
    assert.ok(avisos.length >= 2, arquivo + ': AVISO no cartão e no rodapé');
    for (const a of avisos) assert.equal(a[2], TF.AVISO, arquivo + ': AVISO escrito diferente do de nucleo.js');
  });

  test(`${arquivo}: nenhum número de resultado arredondado à mão ("uns 15") no texto`, () => {
    const t = visivel(ler(arquivo)).replace(/<[^>]+>/g, ' ');
    // a única exceção é a conta do tamanho da fila no pico, presa aos parâmetros no teste do pico
    const achados = [...t.matchAll(/\buns \d[\d.,]*(?: \S+)?/g)].map((m) => m[0]).filter((s) => !/^uns 180 m\.?$/.test(s));
    assert.deepEqual(achados, [], arquivo);
  });
}

test('estrada: a nota do aviso diz que as quase paradas "caem"; no arquivo, a diferença é negativa nos dois trânsitos', () => {
  const nota = /<p class="nota-aviso" id="notaAviso">([\s\S]*?)<\/p>/.exec(ler('estrada.html'))[1];
  assert.match(nota, /as quase paradas caem <span data-numero="cenas\.estrada\.condicoes\.pesado\.casas\.aviso50\.quase\.dif" data-absoluto>/);
  // o número vem sem sinal (data-absoluto): se uma rodada nova der diferença positiva, a frase mentiria
  for (const p of ['pesado', 'muitoPesado']) assert.ok(R.cenas.estrada.condicoes[p].casas.aviso50.quase.dif < 0, p);
});

test('estrada: a narração do aviso não repete "aviso"', () => {
  const h = ler('estrada.html');
  assert.doesNotMatch(h, /Aviso no celular: o aviso tocou/);
  assert.match(h, /narrar\('Aviso no celular: tocou, e ' \+ /);
});

test('cruzamento: "O que este modelo não tem" não diz mais "sem motos"; os autônomos atrasam a fila, como no arquivo', () => {
  const h = ler('cruzamento.html');
  const naoTem = /<strong>O que este modelo não tem:<\/strong>([\s\S]*?)<\/p>/.exec(h)[1];
  assert.doesNotMatch(naoTem, /sem motos/);
  assert.match(naoTem, /motos/, 'diz como as motos entram');
  const nota = /<p class="limites" id="notaReacoes">([\s\S]*?)<\/p>/.exec(h)[1];
  assert.doesNotMatch(nota, /não aceleram/);
  const cam = 'cenas.semaforo.condicoes.v30.casas.autonomos50.carros.dif';
  assert.match(nota, new RegExp('atrasam a saída[^.]*<span data-numero="' + cam.replace(/\./g, '\\.') + '" data-absoluto>–</span> carros? a menos'));
  assert.ok(MC.ler(R, cam) < 0, 'no arquivo, os autônomos sem conexão passam menos carros');
});

test('cruzamento: o valor de Fortaleza leva o selo "Medido na rua", e a faixa dos sorteios traz a ressalva da distração', () => {
  const h = ler('cruzamento.html');
  const nota = /<p class="limites" id="notaReacoes">([\s\S]*?)<\/p>/.exec(h)[1];
  const i = nota.indexOf('reacaoFortaleza.valores.1.media');
  assert.match(nota.slice(i, i + 400), /<span class="selo-medido">Medido na rua<\/span>/);
  const faixa = /getElementById\('sorteiosFaixa'\)\.textContent = faixaDeCarros[^\n]*/.exec(h)[0];
  assert.match(faixa, /cfg\.reacoes === 'fortaleza'[^;]*já incluem os distraídos/);
  assert.match(faixa, /cfg\.distraidos > 0/, 'a ressalva só quando há distraídos sorteados por cima');
});

test('cruzamento: a demora do dado de Hamburgo vem de dados-reais.js', () => {
  const h = ler('cruzamento.html');
  assert.match(h, /mensagem chegou <span data-numero="reacaoHamburgo\.resumo\.mediana" data-fonte="reais" data-casas="1">–<\/span> s depois/);
});

test('pico: a abertura e as notas leem os números dos arquivos gerados; o tamanho da fila sai dos parâmetros', () => {
  const h = ler('pico.html');
  const abertura = /<p class="abertura">([\s\S]*?)<\/p>/.exec(h)[1];
  const cam = 'cenas.semaforo.condicoes.v30.casas.hoje.carros.media';
  assert.match(abertura, new RegExp('Se há (\\d+) carros à sua frente e passam em média <span data-numero="' + cam.replace(/\./g, '\\.') + '">–</span> por verde'));
  const frente = Number(/Se há (\d+) carros à sua frente/.exec(abertura)[1]);
  assert.equal(frente, TF.PARAMETROS_PADRAO.pico.carrosAFrente);
  assert.match(abertura, /o vermelho e mais dois ciclos inteiros/);
  assert.equal(Math.floor(frente / MC.ler(R, cam)), 2, '"mais dois ciclos inteiros" vale com o número do arquivo');
  assert.match(h, /passam <span data-numero="cenas\.semaforo\.condicoes\.cheia\.casas\.hoje\.carros\.media">–<\/span> carros por verde em qualquer/);
  assert.match(h, /chega <span data-numero="reacaoHamburgo\.resumo\.mediana" data-fonte="reais" data-casas="1">–<\/span> s depois/);
  const fila = /Uma fila de (\d+) carros tem uns (\d+) m/.exec(h);
  const g = TF.PARAMETROS_PADRAO.geometria;
  assert.equal(Number(fila[1]), TF.PARAMETROS_PADRAO.pico.carrosAFrente);
  assert.equal(Number(fila[2]), Number(fila[1]) * (g.comprimento + g.s0));
  assert.match(h, /números redondos/, 'o exemplo de 15 por verde é exemplo, não resultado');
});

test('cruzamento: o parágrafo de abertura não repete a frase do "O que é" (Nielsen, terceira rodada)', () => {
  const h = ler('cruzamento.html');
  const depois = h.slice(h.indexOf('</ul>', h.indexOf('class="em-tres-linhas"')));
  const abertura = /<p[^>]*>([\s\S]*?)<\/p>/.exec(depois)[1];
  assert.doesNotMatch(abertura, /Cada motorista espera ver o carro da frente andar/);
  assert.match(abertura, /Aperte <strong>Abrir o sinal<\/strong>/);
});

test('estrada: o parágrafo de abertura não repete o número de carros do "O que é" (Nielsen, terceira rodada)', () => {
  const h = ler('estrada.html');
  const abertura = /<p class="abertura">([\s\S]*?)<\/p>/.exec(h)[1];
  assert.doesNotMatch(abertura, /100 carros|cem carros/);
  assert.match(abertura, /o último carro segue o primeiro/);
  assert.match(bloco(h, 'em-tres-linhas', 'ul'), /cem carros/);
  assert.equal(require('./estrada.js').criarAnel({ semente: 1, periodo: 'muitoPesado' }).carros().length, 100, '"cem carros" do resumo');
});
