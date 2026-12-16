// Testes da página "O que trava o trânsito" (causas.html e causas.js), Tarefa 3 das cenas novas.
// Todo número da página vem de causas-dados.js por <span data-numero>, com a marcação ao lado; nenhuma pizza junta
// partes de bases diferentes (a fatia do tempo fantasma é tabela por adesão); nada manda avançar; nada vem da rede.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const D = require('./causas-dados.js');
const Causas = require('./causas.js');
const Graficos = require('./graficos.js');
const Menu = require('./menu.js');
const TF = require('./nucleo.js');
const MC = require('./modelo-cena.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const html = ler('causas.html');
const js = ler('causas.js');
const MARCACOES = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];
const SECOES = ['o-todo', 'cidade', 'o-que-muda', 'outros-paises', 'geometria', 'nosso-foco', 'falta-no-brasil'];

const secoes = [...html.matchAll(/<section id="([a-z-]+)"[^>]*>([\s\S]*?)<\/section>/g)].map((m) => ({ id: m[1], corpo: m[2] }));
const spans = (trecho) => [...trecho.matchAll(/<span data-numero="([^"]+)"([^>]*)>([^<]*)<\/span>/g)].map((m) => ({ caminho: m[1], atributos: m[2], texto: m[3] }));
const semTags = (s) => s.replace(/<[^>]+>/g, ' ');
// número escrito à mão: algarismo fora de nome de via (I-880, I-94, M25, A5), que sai antes da conferência
const VIA = /\b[A-Z]-?\d+\b/g;
const NUMERO = /\d/;

// ---------------------------------------------------------------- estrutura
test('causas.html: as sete seções na ordem, cada uma com o título h2 que já diz a conclusão', () => {
  assert.deepEqual(secoes.map((s) => s.id), SECOES);
  for (const s of secoes) {
    const h2 = /<h2 id="t-([a-z-]+)">([\s\S]*?)<\/h2>/.exec(s.corpo);
    assert.ok(h2, s.id + ': título h2');
    assert.equal(h2[1], s.id, s.id + ': o título tem o id da seção');
    assert.ok(s.corpo.indexOf('<h2') < 40, s.id + ': o título abre a seção');
    assert.ok(semTags(h2[2]).trim().length > 25, s.id + ': título com a conclusão, não só um rótulo');
  }
});

test('causas.html: está no menu único, no grupo Ler, logo depois de Os números', () => {
  const i = Menu.PAGINAS.findIndex((p) => p.rota === 'causas');
  assert.ok(i >= 0, 'rota causas no menu');
  assert.deepEqual(Menu.PAGINAS[i], { rota: 'causas', arquivo: 'causas.html', titulo: 'O que trava', grupo: 'Ler' });
  assert.equal(Menu.PAGINAS[i - 1].rota, 'numeros');
  assert.match(html, /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, 'causas'\);\s*if \(window\.Causas\) window\.Causas\.montar\(window\);/);
  assert.match(html, /<a href="causas\.html" aria-current="page">O que trava<\/a>/);
});

// ---------------------------------------------------------------- números
test('causas.html: todo data-numero resolve num número de CausasDados e tem marcação da lista', () => {
  const todos = spans(html);
  assert.ok(todos.length >= 40, 'números na página: ' + todos.length);
  for (const s of todos) {
    const x = Causas.ler(D, s.caminho);
    assert.equal(typeof x, 'number', s.caminho + ' não resolve num número');
    assert.ok(Number.isFinite(x), s.caminho);
    const m = Causas.marcacaoDe(D, s.caminho);
    assert.ok(MARCACOES.some((k) => m === k || m === k + ' sobre HIPÓTESE'), s.caminho + ': ' + m);
  }
});

test('causas.html: nenhum número solto nas seções; os spans de número começam com "–"', () => {
  for (const s of spans(html)) assert.equal(s.texto, '–', s.caminho + ': o span começa com o traço');
  const topo = html.slice(html.indexOf('<main'), html.indexOf('<section'));
  for (const trecho of [topo].concat(secoes.map((s) => s.corpo))) {
    const sem = semTags(trecho.replace(/<span data-numero="[^"]+"[^>]*>–<\/span>/g, ' ')).replace(VIA, ' ');
    const linhas = sem.split('\n').filter((l) => NUMERO.test(l));
    assert.deepEqual(linhas.map((l) => l.trim()), [], 'número escrito à mão');
  }
});

test('causas.html: cada número traz a sua marcação na mesma seção', () => {
  for (const s of secoes) {
    const marcas = [...s.corpo.matchAll(/<span class="marca">([^<]+)<\/span>/g)].map((m) => m[1]);
    for (const n of spans(s.corpo)) {
      const m = Causas.marcacaoDe(D, n.caminho);
      assert.ok(marcas.includes(m), s.id + ': falta a marcação ' + m + ' de ' + n.caminho);
    }
  }
});

test('causas: ler aceita o id no lugar da posição nas listas, e caminho que não existe dá undefined', () => {
  assert.equal(Causas.ler(D, 'barras.tempo-de-viagem.itens.0.de'), -7);
  assert.equal(Causas.ler(D, 'pizzas.i880.fatias.0.valor'), 47.4);
  assert.equal(Causas.ler(D, 'fatiaDoFoco.perfis.metropole.arranqueNoTotal.centro'), 1);
  assert.equal(Causas.ler(D, 'barras.nao-existe.itens.0.valor'), undefined);
  assert.equal(Causas.ler(D, 'pizzas.i880.constructor'), undefined, 'não sobe no protótipo');
  assert.equal(Causas.marcacaoDe(D, 'barras.tempo-de-viagem.itens.0.valor'), 'ESTIMATIVA', 'o valor escolhido da barra é conta nossa');
  assert.equal(Causas.marcacaoDe(D, 'barras.tempo-de-viagem.itens.0.de'), 'SÓ TRECHO');
  assert.equal(Causas.marcacaoDe(D, 'fatiaDoFoco.perfis.cidade-media.porAdesao.1.de'), 'INFERÊNCIA sobre HIPÓTESE');
  assert.equal(Causas.marcacaoDe(D, 'pizzas.frota-brasil.fatias.0.contagem'), 'CONFIRMADO (texto)');
  assert.equal(Causas.formatar(0.35), '0,35');
  assert.equal(Causas.formatar(133826988), '133.826.988');
  assert.equal(Causas.formatar(-25, { absoluto: true }), '25');
});

// ---------------------------------------------------------------- gráficos
const nomesNaPagina = [...html.matchAll(/data-causas="([a-z0-9-]+)"/g)].map((m) => m[1]);

test('causas: cada gráfico da página existe e sai com desenho e tabela, no celular e no computador, sem AVISO', () => {
  assert.ok(nomesNaPagina.length >= 12, 'gráficos na página: ' + nomesNaPagina.length);
  assert.equal(new Set(nomesNaPagina).size, nomesNaPagina.length, 'cada gráfico uma vez');
  for (const nome of nomesNaPagina) {
    assert.ok(Causas.GRAFICOS[nome], 'gráfico desconhecido: ' + nome);
    for (const largura of [340, 760]) {
      const g = Causas.desenhar(nome, D, Graficos, largura);
      assert.match(g.svg, /^<svg /, nome);
      assert.match(g.tabela, /^<table class="tabela-grafico">/, nome + ': tabela alternativa');
      assert.ok(!g.svg.includes(TF.AVISO) && !g.tabela.includes(TF.AVISO), nome + ': nada aqui é simulado');
      assert.doesNotMatch(g.svg + g.tabela, /NaN|undefined/, nome);
    }
  }
});

test('causas: rótulos de % da pizza do mesmo lado não se sobrepõem, nem no celular de 300 px', () => {
  for (const nome of nomesNaPagina.filter((n) => Causas.GRAFICOS[n].tipo === 'pizza')) {
    for (const largura of [300, 320, 375]) {
      const svg = Causas.desenhar(nome, D, Graficos, largura).svg;
      const lista = svg.slice(0, svg.indexOf('<path class="g-chave'));
      const rot = [...lista.matchAll(/<text x="[\d.]+" y="([\d.]+)" class="g-texto"( text-anchor="end")?>[\d.,]+%<\/text>/g)]
        .map((m) => ({ y: Number(m[1]), lado: m[2] ? -1 : 1 }));
      for (const lado of [1, -1]) {
        const ys = rot.filter((r) => r.lado === lado).map((r) => r.y).sort((a, b) => a - b);
        for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 16, nome + ' a ' + largura + ' px: ' + ys.join(', '));
      }
    }
  }
});

test('causas: nenhuma pizza sai da fatia do tempo fantasma; pizza só das pizzas do estudo, cada uma com a sua base', () => {
  const ids = D.pizzas.map((p) => p.id);
  const pizzas = nomesNaPagina.filter((n) => Causas.GRAFICOS[n].tipo === 'pizza');
  assert.ok(pizzas.length >= 2);
  for (const n of pizzas) {
    const g = Causas.GRAFICOS[n];
    assert.ok(ids.includes(g.origem), n + ': pizza de ' + g.origem);
    const p = D.pizzas.find((x) => x.id === g.origem);
    assert.ok(Causas.desenhar(n, D, Graficos, 640).tabela.includes('Base: ' + p.base), n + ': a base aparece');
  }
  for (const n of pizzas) assert.doesNotMatch(Causas.GRAFICOS[n].origem, /fatiaDoFoco|perfis|elos|noCruzamento/, n + ': a fatia do foco não vira pizza');
  // na seção do foco: tabela por adesão, nenhum gráfico de pizza
  const foco = secoes.find((s) => s.id === 'nosso-foco').corpo;
  assert.doesNotMatch(foco, /data-causas="pizza/);
  assert.match(foco, /<table/);
  // I-880 e FHWA lado a lado no começo
  const todo = secoes.find((s) => s.id === 'o-todo').corpo;
  const par = /<div class="par-graficos">([\s\S]*?)<\/div>\s*<p/.exec(todo);
  assert.ok(par, 'par de pizzas');
  assert.ok(par[1].indexOf('data-causas="pizza-i880"') >= 0 && par[1].indexOf('data-causas="pizza-fhwa-eua"') >= 0);
});

// O tipo da evidência não sobe: só dado de rua leva "Medido na rua"; registro oficial e modelo estatístico sobre
// medição de rua têm selo e tipo de gráfico próprios (revisão final das cenas novas).
const SELO_DO_TIPO = {
  rua: '<span class="selo-medido">Medido na rua</span>',
  registro: '<span class="selo-dado">Registro oficial</span>',
  'modelo estatístico': '<span class="selo-dado">Modelo sobre medição de rua</span>'
};
test('causas: o selo de cada gráfico segue o tipo do dado, e só dado de rua sai como "Medido na rua"', () => {
  assert.equal(Causas.tipoGrafico('rua'), 'medido');
  assert.equal(Causas.tipoGrafico('registro'), 'registro');
  assert.equal(Causas.tipoGrafico('modelo estatístico'), 'modelo');
  const figuras = [...html.matchAll(/<figure class="grafico">\s*<div class="grafico-corpo" data-causas="([a-z0-9-]+)"[^>]*>[^<]*<\/div>\s*<figcaption>([\s\S]*?)<\/figcaption>/g)];
  assert.equal(figuras.length, nomesNaPagina.length, 'cada gráfico com a sua legenda');
  for (const [, nome, legenda] of figuras) {
    const G = Causas.GRAFICOS[nome];
    const lista = G.tipo === 'pizza' ? D.pizzas : D.barras;
    const dado = (lista || []).find((x) => x.id === G.origem.replace(/^pizza-/, ''));
    const tipos = new Set(dado ? [dado.tipo].concat((dado.itens || []).map((i) => i.tipo)).filter(Boolean) : []);
    for (const [tipo, selo] of Object.entries(SELO_DO_TIPO)) {
      if (dado && dado.tipo === tipo) assert.ok(legenda.includes(selo), nome + ': falta o selo de ' + tipo);
      if (!tipos.has(tipo)) assert.ok(!legenda.includes(selo), nome + ': selo de ' + tipo + ' sem dado desse tipo');
    }
    const g = Causas.desenhar(nome, D, Graficos, 640);
    if (!tipos.has('rua')) assert.doesNotMatch(g.svg + g.tabela, /Medido na rua/, nome + ': nada de rua aqui');
  }
});

// As notas novas ficam em "Causas da lentidão no trânsito" e também numeram de 01: na tela, "causas, nota 0N", como
// na página Fontes (montar_fontes.nome_da_nota). "nota 06" ou "nota 14" sem pasta são as de "Tempo fantasma no trânsito".
const NOTA_SEM_PASTA = /(?<!causas, )\bnotas? 0[1-5]\b/;
test('causas: as notas montadas pelos gráficos e a lista do que falta dizem de que pasta é cada nota', () => {
  const textos = Object.keys(Causas.GRAFICOS).map((n) => Causas.GRAFICOS[n].montar(D).nota).concat([semTags(Causas.listaFalta(D))]);
  for (const t of textos) assert.doesNotMatch(t, NOTA_SEM_PASTA, t);
  assert.doesNotMatch(semTags(html), NOTA_SEM_PASTA);
  assert.doesNotMatch(textos.join(' ') + semTags(html), /ESTUDO-CAUSAS|research_notes|docs\//, 'nada de caminho que não vai ao público');
});

test('causas: no nosso foco, a tabela vai por adesão (1, 10, 50 e 100%) com INFERÊNCIA e HIPÓTESE marcadas', () => {
  const foco = secoes.find((s) => s.id === 'nosso-foco').corpo;
  const tabela = /<table[\s\S]*?<\/table>/.exec(foco)[0];
  const linhas = [...tabela.matchAll(/<tr>\s*<th scope="row">([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
  assert.equal(linhas.length, 4);
  const adesoes = linhas.map((l) => Causas.ler(D, spans(l)[0].caminho));
  assert.deepEqual(adesoes, [1, 10, 50, 100]);
  assert.match(tabela, /<span class="marca">INFERÊNCIA<\/span>/);
  assert.match(tabela, /<span class="marca">INFERÊNCIA sobre HIPÓTESE<\/span>/);
  for (const l of linhas) {
    const cs = spans(l).map((s) => s.caminho);
    assert.ok(cs.some((c) => c.startsWith('fatiaDoFoco.perfis.metropole.porAdesao.')), 'metrópole');
    assert.ok(cs.some((c) => c.startsWith('fatiaDoFoco.perfis.cidade-media.porAdesao.')), 'cidade média');
  }
});

test('causas: o que falta no Brasil lista cada lacuna com NÃO ENCONTRADO, e cada número de fora com a sua marcação', () => {
  const lista = Causas.listaFalta(D);
  const itens = lista.match(/<li>/g) || [];
  assert.equal(itens.length, D.faltaNoBrasil.length);
  assert.equal((lista.match(/<span class="marca">NÃO ENCONTRADO<\/span><\/li>/g) || []).length, D.faltaNoBrasil.length);
  for (const item of D.faltaNoBrasil) {
    for (const a of item.achados || []) {
      const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const marca = a.marcacao + (a.sobre ? ' sobre ' + a.sobre : '');
      assert.ok(lista.includes('<span class="achado">' + esc(a.trecho) + '</span> <span class="marca">' + marca + '</span>'), a.trecho);
    }
  }
  assert.match(html, /<ul class="falta" data-falta>/);
});

// ---------------------------------------------------------------- segurança e rede
test('causas.html: nada manda avançar; a seção do foco diz que nada manda avançar e que quem decide é o motorista', () => {
  const texto = semTags(html.slice(html.indexOf('<main'), html.indexOf('</main>')) + js + Causas.listaFalta(D));
  const sem = texto.replace(/nada manda avançar/gi, '');
  assert.doesNotMatch(sem, /\bavanc|\bavanç|arranque rápido|arrancar rápido|saia antes|acelere|pode ir\b|pode seguir|\bsiga\b/i);
  const foco = semTags(secoes.find((s) => s.id === 'nosso-foco').corpo);
  assert.match(foco, /nada manda avançar/i);
  assert.match(foco, /quem decide é o motorista/i);
  assert.match(foco, /celular/i, 'nada de mexer no celular dirigindo');
});

test('causas.html e causas.js: sem fetch, sem rede de fora, dados por <script src>', () => {
  for (const t of [html, js]) {
    assert.doesNotMatch(t, /fetch\(|XMLHttpRequest/);
    assert.doesNotMatch(t, /<script src="(https?:)?\/\//);
    assert.doesNotMatch(t, /<link [^>]*href="https?:/);
  }
  const src = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  for (const f of ['menu.js', 'junto.js', 'nucleo.js', 'icones.js', 'glossario.js', 'graficos.js', 'modelo-cena.js', 'causas-dados.js', 'causas.js']) {
    assert.ok(src.includes(f), 'carrega ' + f);
  }
  assert.ok(src.indexOf('causas-dados.js') < src.indexOf('causas.js'));
  assert.match(html, /connect-src 'none'/);
});

// As cenas "Muitos ramos" e "Na rotatória" chegam na Tarefa 7: enquanto o arquivo não existe, a página só cita o nome
// (link para página que não existe quebra o site). Quando existir, o link tem de estar lá.
test('causas.html: a geometria cita as duas cenas e liga a cada uma assim que ela existir', () => {
  const geo = secoes.find((s) => s.id === 'geometria').corpo;
  for (const [arquivo, nome] of [['ramos.html', 'Muitos ramos'], ['rotatoria.html', 'Na rotatória']]) {
    assert.ok(geo.includes(nome), 'cita ' + nome);
    if (fs.existsSync(path.join(__dirname, arquivo))) assert.ok(geo.includes('href="' + arquivo + '"'), 'liga a ' + arquivo);
    else assert.ok(!geo.includes('href="' + arquivo + '"'), arquivo + ' ainda não existe');
  }
});

// ---------------------------------------------------------------- montar, num documento de mentira
function documentoDe(pagina) {
  const els = [];
  for (const m of pagina.matchAll(/<(span|div|ul|p)\b([^>]*\b(?:data-numero|data-causas|data-falta|data-aviso|data-nota-de)\b[^>]*)>([\s\S]*?)<\/\1>/g)) {
    const at = {};
    for (const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) at[a[1]] = a[2] === undefined ? '' : a[2];
    els.push({
      atributos: at, textContent: m[3], innerHTML: m[3], clientWidth: 600,
      getAttribute(n) { return n in this.atributos ? this.atributos[n] : null; },
      hasAttribute(n) { return n in this.atributos; },
      setAttribute(n, v) { this.atributos[n] = String(v); }
    });
  }
  return {
    els,
    querySelectorAll(sel) { const a = /^\[([\w-]+)\]$/.exec(sel); return a ? els.filter((e) => e.hasAttribute(a[1])) : []; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
}

test('causas: montar preenche os números, os gráficos, as notas e a lista, sem erro', () => {
  const doc = documentoDe(html);
  const janela = { document: doc, CausasDados: D, Graficos, TempoFantasma: TF, ModeloCena: MC, console: { warn() {} } };
  assert.deepEqual(MC.montar(janela, 'causas').erros, [], 'peças comuns: menu, glossário, ícones e AVISO');
  const r = Causas.montar(janela);
  assert.deepEqual(r.erros, []);
  for (const e of doc.querySelectorAll('[data-numero]')) assert.notEqual(e.textContent, '–', e.getAttribute('data-numero'));
  for (const e of doc.querySelectorAll('[data-numero]')) assert.ok(e.getAttribute('data-marcacao'), 'data-marcacao');
  for (const e of doc.querySelectorAll('[data-causas]')) {
    assert.match(e.innerHTML, /^<svg /, e.getAttribute('data-causas'));
    assert.match(e.innerHTML, /<details class="tabela-causas"><summary>Ver os números em tabela<\/summary><div class="rolagem"><table class="tabela-grafico">/, 'a tabela, fechada, rola de lado no celular');
  }
  for (const e of doc.querySelectorAll('[data-nota-de]')) assert.ok(e.textContent.trim(), 'nota de ' + e.getAttribute('data-nota-de'));
  assert.equal((doc.querySelector('[data-falta]').innerHTML.match(/<li>/g) || []).length, D.faltaNoBrasil.length);
  assert.equal(doc.querySelector('[data-aviso]'), null, 'nada simulado nesta página: sem o AVISO genérico');
  // sem os dados, a página fica com o texto escrito nela e não quebra
  const vazio = documentoDe(html);
  const r2 = Causas.montar({ document: vazio, Graficos, TempoFantasma: TF, ModeloCena: MC, console: { warn() {} } });
  assert.deepEqual(r2.erros, []);
  assert.ok(vazio.querySelectorAll('[data-numero]').every((e) => e.textContent === '–'));
});

test('causas: um gráfico com dado quebrado não derruba os outros', () => {
  const doc = documentoDe(html);
  const quebrado = JSON.parse(JSON.stringify(D));
  quebrado.pizzas.find((p) => p.id === 'i880').fatias[0].valor = 10; // soma longe de 100: a pizza recusa
  const r = Causas.montar({ document: doc, CausasDados: quebrado, Graficos, TempoFantasma: TF, ModeloCena: MC, console: { warn() {} } });
  assert.equal(r.erros.length, 1);
  assert.match(r.erros[0], /pizza-i880/);
  const i880 = doc.querySelectorAll('[data-causas]').find((e) => e.getAttribute('data-causas') === 'pizza-i880');
  assert.doesNotMatch(i880.innerHTML, /<svg/, 'fica o texto de reserva');
  assert.ok(doc.querySelectorAll('[data-causas]').filter((e) => /^<svg/.test(e.innerHTML)).length >= nomesNaPagina.length - 1);
});
