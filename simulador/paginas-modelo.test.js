// Testes do modelo de página nas demais páginas (artigo vivo, Tarefa 8): câmera, Os números, cronômetro, mapa,
// página única, versão técnica e Início. Cabeçalho com o menu único, resumo "em 3 linhas" onde há conteúdo,
// rodapé com Fontes e o AVISO. Início vira atalho para o artigo. Os números ganha o gráfico de faixas com todos
// os cenários da situação escolhida. O mapa e a página única seguem a lista do menu único (menu.js).
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SO_PRIVADO } = require('./so-privado.js');
const TF = require('./nucleo.js');
const R = require('./numeros-resultados.js');
const G = require('./graficos.js');
const Menu = require('./menu.js');
const J = require('./junto.js');
const MC = require('./modelo-cena.js');
const N = require('./numeros.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const MANDA = /avance|arranque|arrancar rápido|saia antes|acelere|pode ir/i;

// páginas com o menu único (menu.js + modelo-cena.js); tres: tem o resumo "em 3 linhas"
const PAGINAS = {
  'camera.html': { rota: 'camera', tres: true },
  'numeros.html': { rota: 'numeros', tres: true },
  'causas.html': { rota: 'causas', tres: true, semSimulado: true }, // O que trava: só estudos publicados, nada do simulador
  'index.html': { rota: 'tecnica', tres: true },
  'mapa.html': { rota: 'mapa' },
  'inicio.html': { rota: 'inicio', atalho: true } // só leva ao artigo: fora do menu único desde a Tarefa 10
};

function posicao(html, arquivo) {
  return (marca) => { const i = html.indexOf(marca); assert.ok(i >= 0, arquivo + ': falta ' + marca); return i; };
}
function bloco(html, abre, fecha) {
  const i = html.indexOf(abre);
  assert.ok(i >= 0, 'falta ' + abre);
  return html.slice(i, html.indexOf(fecha, i) + fecha.length);
}
function emTresLinhas(html, arquivo) {
  const t = bloco(html, '<ul class="em-tres-linhas"', '</ul>');
  const itens = [...t.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(itens.length, 3, arquivo);
  assert.match(itens[0], /^<strong>O que é:<\/strong>/, arquivo);
  assert.match(itens[1], /^<strong>O que mostra:<\/strong>/, arquivo);
  assert.match(itens[2], /^<strong>O que ainda não sabemos:<\/strong>/, arquivo);
  assert.doesNotMatch(t, /\d/, arquivo + ': nenhum número escrito à mão no resumo');
  assert.doesNotMatch(t, MANDA, arquivo);
  return t;
}

for (const [arquivo, info] of Object.entries(PAGINAS)) {
  const html = ler(arquivo);

  test(`${arquivo}: cabeçalho com o nome do site e o menu antes do conteúdo; rodapé com Fontes e o AVISO depois`, () => {
    const pos = posicao(html, arquivo);
    const ordem = ['<header class="cabecalho"', '<nav class="topo"', '</header>', '<main', '<h1', '</main>', '<footer class="rodape"'];
    for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), arquivo + ': ' + ordem[k - 1] + ' antes de ' + ordem[k]);
    const cab = bloco(html, '<header class="cabecalho"', '</header>');
    assert.match(cab, /<a class="nome-site" href="[a-z-]+\.html">/, 'nome do site leva de volta');
    assert.match(cab, /<nav class="topo" aria-label="Páginas do projeto">\s*<a href="tudo\.html#[a-z-]+">/, 'sem JS, o menu de links continua');
    const r = bloco(html, '<footer class="rodape"', '</footer>');
    assert.match(r, /<a href="fontes\.html">Fontes<\/a>/);
    const av = /<p class="aviso" data-aviso>([^<]*)<\/p>/.exec(r);
    if (info.semSimulado) {
      // página sem número simulado: o AVISO genérico faria descontar dado de rua como simulação; fica a nota de escopo
      assert.ok(!av && !html.includes('data-aviso'), arquivo + ': sem AVISO numa página sem simulação');
      assert.match(r, /<p class="aviso" data-escopo>[^<]*não do simulador/, arquivo + ': nota de escopo no rodapé');
      return;
    }
    assert.ok(av, arquivo + ': AVISO no rodapé');
    assert.equal(av[1], TF.AVISO);
  });

  test(`${arquivo}: monta o menu único; sem fetch; só scripts do próprio site`, () => {
    assert.doesNotMatch(html, /fetch\(|XMLHttpRequest/);
    assert.doesNotMatch(html, /<script src="(https?:)?\/\//, 'nada de fora');
    const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
    for (const f of ['menu.js', 'icones.js', 'modelo-cena.js']) assert.ok(src.includes(f), arquivo + ' carrega ' + f);
    for (const f of src) assert.ok(fs.existsSync(path.join(__dirname, f)), f);
    const chamada = /if \(window\.ModeloCena\) window\.ModeloCena\.montar\(window, '([a-z-]+)'\)/.exec(html);
    assert.ok(chamada, arquivo + ': monta o modelo, e sem modelo-cena.js a página segue');
    assert.equal(chamada[1], info.rota);
    if (info.atalho) assert.ok(!Menu.PAGINAS.some((p) => p.rota === info.rota || p.arquivo === arquivo), arquivo + ': atalho fora do menu');
    else assert.equal(Menu.PAGINAS.find((p) => p.rota === info.rota).arquivo, arquivo);
    assert.doesNotMatch(html, /acc50|ACC de fábrica/, 'acc50 fica fora das telas');
  });

  if (info.tres) {
    test(`${arquivo}: em 3 linhas logo depois do título diz o que é, o que mostra e o que ainda não sabemos`, () => {
      emTresLinhas(html, arquivo);
      const pos = posicao(html, arquivo);
      assert.ok(pos('<h1') < pos('<ul class="em-tres-linhas"'));
    });
  }
}

// ------------------------------------------------------------ Início: atalho para o artigo
test('inicio.html: atalho curto para o artigo (título, uma frase e o link), sem número escrito à mão', () => {
  const html = ler('inicio.html');
  const main = bloco(html, '<main', '</main>');
  assert.equal((main.match(/<h1[ >]/g) || []).length, 1);
  assert.equal((main.match(/<p[ >]/g) || []).length, 1, 'uma frase só');
  assert.doesNotMatch(main, /<section|<table|<h2/, 'nada além do atalho');
  assert.match(main, /<a [^>]*href="artigo\.html"[^>]*>/, 'link para o artigo');
  assert.doesNotMatch(main.replace(/<[^>]*>/g, ''), /\d/, 'nenhum número escrito à mão'); // o texto, sem as tags (h1)
  assert.doesNotMatch(main, MANDA);
  assert.match(html, /<a class="nome-site" href="artigo\.html">/);
});

// ------------------------------------------------------------ Mapa e página única seguem o menu único
test('mapa.html: toda página do menu único aparece no mapa, com o mesmo nome do menu', () => {
  const main = bloco(ler('mapa.html'), '<main', '</main>');
  for (const p of Menu.PAGINAS) {
    if (p.arquivo === 'mapa.html') continue; // a página em que a pessoa já está
    assert.ok(main.includes('<a href="' + p.arquivo + '"><strong>' + p.titulo + '</strong>'), 'falta no mapa: ' + p.titulo + ' (' + p.arquivo + ')');
  }
  assert.doesNotMatch(main, /href="tudo\.html#/, 'cada parada leva à própria página');
});

test('mapa.html: a linha dos documentos privados continua no formato que montar_publico.py tira', SO_PRIVADO, () => {
  const html = ler('mapa.html');
  assert.match(html, /<section class="linha l4"[\s\S]*?<\/section>/);
  const sem = html.replace(/\s*<section class="linha l4".*?<\/section>/s, '');
  assert.doesNotMatch(sem, /github\.com/);
  assert.ok(html.includes(' Os documentos longos ficam no repositório privado do GitHub.'));
});

test('tudo.html: toda página do menu único tem lugar na página única, com o nome do menu', () => {
  const tudo = ler('tudo.html');
  const nav = bloco(tudo, '<nav class="menu"', '</nav>');
  for (const p of Menu.PAGINAS) {
    if (p.foraDoTudo) {
      // abre sozinha, fora dos quadros: a janela inteira troca de página
      assert.ok(nav.includes('<a href="' + p.arquivo + '" target="_top">' + p.titulo + '</a>'), 'falta: ' + p.titulo);
    } else {
      assert.ok(nav.includes('data-pagina="' + p.arquivo + '"'), 'falta: ' + p.titulo);
    }
  }
  // na lista "Mais", o nome é o do menu único
  const resto = bloco(tudo, '<div class="resto"', '</div>');
  for (const m of resto.matchAll(/<a href="#([a-z-]+)" data-pagina="([a-z-]+\.html)">([^<]+)<\/a>/g)) {
    assert.equal(m[3], Menu.PAGINAS.find((p) => p.arquivo === m[2]).titulo, m[2]);
  }
});

// ------------------------------------------------------------ Cronômetro: arquivo único, com o modelo escrito nele
test('cronometro.html: cabeçalho, em 3 linhas e rodapé com Fontes, sem nenhum arquivo de fora', () => {
  const html = ler('cronometro.html');
  const pos = posicao(html, 'cronometro.html');
  const ordem = ['<header class="cabecalho"', '</header>', '<main', '<h1', '<ul class="em-tres-linhas"', '</main>', '<footer class="rodape"'];
  for (let k = 1; k < ordem.length; k++) assert.ok(pos(ordem[k - 1]) < pos(ordem[k]), ordem[k - 1] + ' antes de ' + ordem[k]);
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"/, 'arquivo único: abre no celular sem internet');
  const cab = bloco(html, '<header class="cabecalho"', '</header>');
  assert.match(cab, /<a class="nome-site" href="artigo\.html" target="_top">/);
  assert.match(cab, /<a href="mapa\.html" target="_top">/, 'caminho para as outras páginas');
  const r = bloco(html, '<footer class="rodape"', '</footer>');
  assert.match(r, /<a href="fontes\.html" target="_top">Fontes<\/a>/);
  assert.match(r, /não simula nada/, 'sem dado simulado, o rodapé diz que é medição');
  const t = emTresLinhas(html, 'cronometro.html');
  assert.match(t, /nunca dirigindo/i, 'só parado na calçada');
  // dentro de tudo.html o menu de lá basta; medindo, nada empurra os botões
  assert.ok(html.includes("window.name === '" + J.NOME + "'"), 'reconhece a página única pelo nome do quadro');
  assert.match(html, /\.junto \.cabecalho[^{]*\{[^}]*display: none/);
  assert.match(html, /\.medindo \.cabecalho[^{]*\{[^}]*display: none/);
});

// Revisão final: o cronômetro não carrega junto.js (arquivo único). Dentro de tudo.html, os links do rodapé para telas
// que ficam DENTRO da página única (Os números, Mapa) não podem trocar a aba inteira: viram { irPara } para tudo.html,
// como junto.js faz nos outros quadros. Fontes (e o artigo) continuam abrindo por cima de tudo.
test('cronometro.html: dentro de tudo.html, o rodapé leva às telas da página única, não troca a aba', () => {
  const vm = require('node:vm');
  const html = ler('cronometro.html');
  const r = bloco(html, '<footer class="rodape"', '</footer>');
  const dentro = Menu.PAGINAS.filter((p) => !p.foraDoTudo);
  const links = [...r.matchAll(/<a\b([^>]*)>/g)].map((m) => ({
    href: /href="([^"]+)"/.exec(m[1])[1], topo: /target="_top"/.test(m[1]), tela: (/data-tela="([^"]+)"/.exec(m[1]) || [])[1]
  }));
  const daPagina = links.filter((a) => dentro.some((p) => p.arquivo === a.href));
  assert.ok(daPagina.length >= 2, 'Os números e Mapa no rodapé');
  for (const a of daPagina) assert.equal(a.tela, dentro.find((p) => p.arquivo === a.href).rota, a.href + ': data-tela com a rota da tela');
  // o script em linha, rodado como dentro de tudo.html: o clique vira mensagem para a página única
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((c) => c.includes(J.NOME));
  assert.ok(script, 'script que reconhece a página única');
  const rodar = (nome) => {
    const ouvintes = [], mensagens = [], classes = new Set();
    const janela = { name: nome, parent: { postMessage: (m) => mensagens.push(m) } };
    janela.window = janela;
    janela.document = { documentElement: { classList: { add: (c) => classes.add(c) } }, addEventListener: (t, f) => { if (t === 'click') ouvintes.push(f); } };
    vm.runInNewContext(script, janela);
    const clicar = (a, extra) => {
      const alvo = { closest: (sel) => (/a\[data-tela\]/.test(sel) && a.tela ? { getAttribute: (n) => (n === 'data-tela' ? a.tela : null) } : null) };
      const ev = Object.assign({ target: alvo, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }, extra);
      ouvintes.forEach((f) => f(ev));
      return ev.defaultPrevented;
    };
    return { classes, mensagens, clicar };
  };
  const junto = rodar(J.NOME);
  assert.ok(junto.classes.has('junto'));
  for (const a of daPagina) {
    assert.equal(junto.clicar(a), true, a.href + ': não troca a aba');
    assert.equal(JSON.stringify(junto.mensagens.pop()), JSON.stringify({ irPara: a.tela })); // objeto de outro contexto (vm)
  }
  assert.equal(junto.clicar(daPagina[0], { ctrlKey: true }), false, 'Ctrl+clique abre noutra aba, como sempre');
  const fontes = links.find((a) => a.href === 'fontes.html');
  assert.ok(fontes && fontes.topo && !fontes.tela, 'Fontes abre por cima de tudo');
  assert.equal(junto.clicar(fontes), false);
  // sozinho (fora de tudo.html), nada muda: os links abrem a página
  const so = rodar('');
  assert.equal(so.classes.size, 0);
  assert.equal(so.clicar(daPagina[0]), false);
  assert.equal(so.mensagens.length, 0);
});

// ------------------------------------------------------------ Os números: todos os cenários de cada situação
test('numeros.html: o gráfico de faixas com todos os cenários, depois dos dados e antes do script da tela', () => {
  const html = ler('numeros.html');
  const fig = bloco(html, '<figure class="grafico" id="figCenarios"', '</figure>');
  assert.match(fig, /<div class="grafico-corpo" id="cenarios"[^>]*>[^<]+</, 'sem JS, um texto no lugar do gráfico');
  assert.match(fig, /<figcaption/);
  const src = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  assert.ok(src.indexOf('nucleo.js') >= 0 && src.indexOf('nucleo.js') < src.indexOf('graficos.js'), 'graficos.js lê o AVISO de nucleo.js');
  assert.ok(src.indexOf('graficos.js') < src.indexOf('numeros.js'));
  assert.ok(src.indexOf('numeros-resultados.js') < src.indexOf('numeros.js'));
  assert.match(ler('numeros.js'), /function pintar\(\) \{[\s\S]*?desenharCenarios\(\);/, 'troca de situação refaz o gráfico');
});

test('números: cada situação mostra todos os cenários gravados, com a faixa de 95% do arquivo', () => {
  const nomes = Object.fromEntries(R.ajudas);
  for (const [k, c] of Object.entries(R.cenas)) {
    for (const [ck, cond] of Object.entries(c.condicoes)) {
      for (const m of c.medidas) {
        const r = N.cenariosDaSituacao(R, k, ck, m.chave);
        const vistos = r.series.map((s) => s.chave).concat(r.fora.map((f) => f.chave));
        for (const a of Object.keys(cond.casas)) {
          if (a === 'hoje' || a === 'acc50') assert.ok(!vistos.includes(a), k + '/' + ck + ': ' + a + ' fica de fora');
          else assert.ok(vistos.includes(a), k + '/' + ck + '/' + m.chave + ': falta ' + a);
        }
        for (const s of r.series) {
          const q = cond.casas[s.chave][m.chave];
          assert.equal(s.media, q.dif);
          assert.deepEqual(s.ic, [q.de, q.ate]);
          assert.ok(s.ic[0] <= s.media && s.media <= s.ic[1], s.nome);
          assert.equal(s.tipo, 'simulado');
          assert.equal(s.marcacao, MC.MARCACAO);
          assert.ok(s.nome && !/undefined/.test(s.nome), s.chave);
          if (nomes[s.chave]) assert.equal(s.nome, nomes[s.chave]);
        }
        for (const f of r.fora) assert.ok(f.motivo && !/undefined/.test(f.motivo), f.chave);
        // Fortaleza só onde ninguém está distraído: a medida de lá já inclui os distraídos (decisão do controlador)
        const forta = r.series.some((s) => s.chave === 'fortaleza');
        if (c.condicoes[ck].casas.fortaleza) assert.equal(forta, ck === 'd0', k + '/' + ck);
      }
    }
  }
});

test('números: o gráfico de cenários sai com faixa, tabela e AVISO, e os nomes da avenida dizem o que foi desligado', () => {
  const av = N.cenariosDaSituacao(R, 'avenida', 'q600', 'viagem');
  assert.ok(av.series.some((s) => s.nome === 'Sem ônibus parando na faixa'));
  assert.equal(av.semBase, false);
  // rua que trava hoje: sem a média de hoje, nenhuma diferença; o motivo não repete "sem média"
  const cheia = N.cenariosDaSituacao(R, 'avenida', 'q700', 'viagem');
  if (!R.cenas.avenida.condicoes.q700.casas.hoje.viagem) {
    assert.equal(cheia.semBase, true);
    assert.equal(cheia.series.length, 0);
  }
  for (const f of cheia.fora) assert.doesNotMatch(f.motivo, /sem média.*sem média/);
  for (const [k, ck] of [['semaforo', 'v30'], ['estrada', 'muitoPesado'], ['avenida', 'q600'], ['corredor', 'ondaVerde'], ['cruzamento', 'vg2']]) {
    const m = R.cenas[k].medidas[0];
    const r = N.cenariosDaSituacao(R, k, ck, m.chave);
    assert.ok(r.series.length >= 4, k);
    const g = G.faixas(r.series, { titulo: 't', unidade: 'u', melhor: m.melhor, casas: m.casas, largura: 340 });
    assert.match(g.svg, /^<svg/);
    assert.match(g.tabela, /<table class="tabela-grafico">/);
    assert.ok(g.svg.includes('Simulação') && g.tabela.includes(TF.AVISO), 'AVISO no gráfico e na tabela');
  }
  // estrada: os cenários novos (poucos conectados e aviso antigo) entram; o ACC não
  const est = N.cenariosDaSituacao(R, 'estrada', 'pesado', 'quase').series.map((s) => s.chave);
  for (const a of ['conectados1', 'conectados2', 'conectados5', 'conectados10', 'aviso50', 'avisoFreada50']) assert.ok(est.includes(a), a);
  assert.ok(!est.includes('acc50'));
});

// ------------------------------------------------------------ revisão cruzada (Tarefa 13): pendências da Tarefa 8
test('números: os dados têm situação em que hoje trava, e nela o gráfico não mostra diferença (o teste nunca fica vazio)', () => {
  const travadas = [];
  for (const [k, c] of Object.entries(R.cenas)) {
    for (const [ck, cc] of Object.entries(c.condicoes)) {
      for (const m of c.medidas) if (!(cc.casas.hoje && cc.casas.hoje[m.chave])) travadas.push([k, ck, m.chave]);
    }
  }
  assert.ok(travadas.length >= 1, 'nenhuma situação em que hoje trava: o caso semBase deixou de ser testado');
  for (const [k, ck, mc] of travadas) {
    const r = N.cenariosDaSituacao(R, k, ck, mc);
    assert.equal(r.semBase, true, k + '/' + ck + '/' + mc);
    assert.equal(r.series.length, 0, k + '/' + ck + '/' + mc);
  }
});

test('números: a lista dos cenários fora do gráfico fica dentro do try (um erro nela não quebra a seção)', () => {
  const js = ler('numeros.js');
  const f = js.slice(js.indexOf('function desenharCenarios'), js.indexOf('opcoes($(\'cena\')'));
  const iTry = f.indexOf('try {');
  assert.ok(iTry > 0, 'desenharCenarios tem try');
  assert.ok(f.indexOf('cenariosDaSituacao(') > iTry, 'cenariosDaSituacao dentro do try');
  assert.ok(f.indexOf("$('cenariosFora')") > iTry, '#cenariosFora escrito dentro do try');
  assert.match(f.slice(f.indexOf('catch')), /textContent = '[^']+'/, 'no erro, uma frase de reserva no lugar do gráfico');
});

test('versão técnica: um AVISO só no fim da página (o do rodapé), sem outro logo antes dele', () => {
  const h = ler('index.html');
  assert.doesNotMatch(h, /<p class="aviso" data-aviso><\/p>\s*<\/main>/, 'dois AVISOs seguidos: o do fim do <main> e o do rodapé');
  assert.match(h, /<footer class="rodape">\s*<p class="aviso" data-aviso>/);
});
