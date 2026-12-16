/* Gráficos do site, em SVG escrito à mão: sem biblioteca de fora.
   Cada função devolve { svg, tabela }: o desenho, com <title> e <desc>, e a mesma informação numa tabela HTML,
   para leitor de tela e para quem quer o número exato.
   Regras (skill dataviz): paleta validada em ordem fixa, um eixo só, legenda com 2 séries ou mais,
   texto sempre na cor do texto, medido e simulado distintos por forma e por legenda, nunca só por cor.
   Todo gráfico com dado simulado mostra o AVISO de nucleo.js, no desenho e na tabela.
   As cores ficam em comum.css (--serie-1 a --serie-5); sem o CSS, o desenho sai na cor do texto e continua legível.
   opcoes.largura: a página passa a largura do lugar onde o gráfico entra (no celular, cerca de 340),
   para o texto sair no tamanho certo em vez de encolher junto com o desenho. Padrão: 640. */
(function (raiz, fabrica) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var nucleo = node ? require('./nucleo.js') : raiz.TempoFantasma; // no navegador, nucleo.js vem antes deste arquivo
  var G = fabrica(nucleo && nucleo.AVISO);
  if (node) module.exports = G;
  else raiz.Graficos = G;
})(typeof self !== 'undefined' ? self : this, function (AVISO) {
  'use strict';

  // Paleta categórica da skill dataviz, só as cinco cores que não lembram um estado do sinal:
  // azul, laranja, verde-água, violeta e rosa, nesta ordem. Amarelo, verde e vermelho da skill ficaram de fora
  // (quase iguais a --ambar, --verde-sinal e --vermelho-sinal). Validada por scripts/validate_palette.js
  // sobre o fundo dos cartões (--cartao); a saída do validador e o teste de distância de matiz estão em pecas.test.js.
  var PALETA = {
    claro: ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac'],
    escuro: ['#338ced', '#e76624', '#00a888', '#9887ef', '#e24d8b']
  };
  var MAX_SERIES = PALETA.claro.length;
  // Medido e simulado: sempre a mesma forma, em todo gráfico. Simulado: círculo (e traço cheio, nas linhas);
  // medido: quadrado (e traço tracejado, nas linhas). Em faixas, barras e distribuição a cor também é do tipo
  // (1 simulado, 2 medido). Em linhas a cor é da série, pela posição; o tipo fica na forma e no nome da legenda.
  var TRACEJADO = '7 5'; // com a ponta redonda (1 px de cada lado), sobra um vão de 3 px
  // Conta: fórmula de manual ou conta do projeto sobre números publicados ("O que trava"), nem medição na rua nem
  // simulação. Losango, cor 3, sem o selo "Medido na rua" e sem o AVISO.
  // Registro oficial (frota, semáforos numa central) e modelo estatístico sobre medição de rua (I-880) também não
  // são "Medido na rua": triângulo para cima (cor 4) e para baixo (cor 5), sem o AVISO. O tipo da evidência não sobe.
  var TIPOS = {
    simulado: { cor: 1, nome: 'Simulado' },
    medido: { cor: 2, nome: 'Medido na rua' },
    modelo: { cor: 5, nome: 'Modelo sobre medição de rua' },
    registro: { cor: 4, nome: 'Registro oficial' },
    conta: { cor: 3, nome: 'Conta, não medição' }
  };
  var ORDEM_TIPOS = ['simulado', 'medido', 'modelo', 'registro', 'conta'];

  var LARGURA = 640, MINIMA = 280, MARGEM = 16;
  // Largura média de um caractere, por estilo (comum.css): para quebrar linha sem medir no navegador.
  var LETRA = { titulo: 9.2, texto: 7.4, suave: 6.8 };
  var contador = 0;

  // ---------------------------------------------------------------- texto e números
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 1234.5 -> '1.234,5'; vírgula decimal, ponto de milhar, sinal de menos de verdade
  function num(x, casas) {
    casas = casas === undefined ? 1 : casas;
    var s = Math.abs(x).toFixed(casas), partes = s.split('.');
    var inteiro = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var neg = x < 0 && Number(s) !== 0;
    return (neg ? '−' : '') + inteiro + (partes[1] ? ',' + partes[1] : '');
  }
  function comUnidade(t, unidade) { return unidade ? t + ' ' + unidade : t; }
  function r1(x) { return Math.round(x * 10) / 10; } // coordenadas com uma casa

  function tipoDe(s) { return s && typeof s.tipo === 'string' && Object.prototype.hasOwnProperty.call(TIPOS, s.tipo) ? s.tipo : 'simulado'; }
  function temSimulado(lista) { return lista.some(function (s) { return tipoDe(s) === 'simulado'; }); }
  function aviso() {
    if (!AVISO) throw new Error('graficos.js: carregue nucleo.js antes, para mostrar o AVISO da simulação');
    return AVISO;
  }

  // Quebra por palavra quando a linha passa de max caracteres; porFrase: cada frase começa numa linha nova (o AVISO).
  function quebrar(texto, max, porFrase) {
    var linhas = [];
    (porFrase ? String(texto).replace(/\.\s+/g, '.\n').split('\n') : [String(texto)]).forEach(function (frase) {
      var atual = '';
      frase.split(' ').forEach(function (p) {
        if (atual && (atual + ' ' + p).length > max) { linhas.push(atual); atual = p; } else atual = atual ? atual + ' ' + p : p;
      });
      if (atual) linhas.push(atual);
    });
    return linhas;
  }
  function cabe(L, estilo) { return Math.max(10, Math.floor((L - 2 * MARGEM) / LETRA[estilo])); }

  // ---------------------------------------------------------------- escala
  function bonito(x) {
    var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10 + 1e-9)), f = x / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }
  function casasDe(passo) {
    for (var k = 0; k < 6; k++) if (Math.abs(Number(passo.toFixed(k)) - passo) < 1e-9) return k;
    return 6;
  }
  function escala(min, max, alvo) {
    if (!(max > min)) { var d = Math.abs(min) || 1; min -= d / 2; max += d / 2; }
    var passo = bonito((max - min) / (alvo || 5));
    var de = Math.floor(min / passo + 1e-9) * passo, ate = Math.ceil(max / passo - 1e-9) * passo, marcas = [];
    for (var v = de; v <= ate + passo / 2; v += passo) marcas.push(Number(v.toFixed(10)));
    return { de: de, ate: ate, passo: passo, casas: casasDe(passo), marcas: marcas };
  }
  function mapa(e, x0, x1) { return function (v) { return x0 + (v - e.de) / (e.ate - e.de) * (x1 - x0); }; }
  // menos marcas quando o desenho é estreito: os números do eixo não se encostam
  function alvoMarcas(L, padrao) { return Math.max(2, Math.min(padrao, Math.floor((L - 2 * MARGEM) / 70))); }

  // ---------------------------------------------------------------- pedaços do SVG
  function texto(x, y, t, classe, ancora) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" class="' + classe + '"' + (ancora ? ' text-anchor="' + ancora + '"' : '') + '>' + esc(t) + '</text>';
  }
  // Ponto de um tipo: círculo para simulado, quadrado para medido, losango para conta, triângulo para cima para registro
  // e para baixo para modelo. Anel na cor do fundo para não se
  // perder sobre traços. cor: a cor do tipo (padrão) ou a da série (linhas); raio: meio lado do quadrado ou raio do círculo
  function marca(tipo, x, y, cor, raio) {
    var c = cor || TIPOS[tipo].cor, r = raio || 5;
    if (tipo === 'medido') return '<rect class="g-marca-' + c + ' g-anel" x="' + r1(x - r) + '" y="' + r1(y - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="2" fill="currentColor"/>';
    if (tipo === 'conta') {
      var d = r1(r * 1.35); // o losango, com a mesma área visual do quadrado
      return '<path class="g-marca-' + c + ' g-anel" d="M' + r1(x) + ' ' + r1(y - d) + 'L' + r1(x + d) + ' ' + r1(y) + 'L' + r1(x) + ' ' + r1(y + d) + 'L' + r1(x - d) + ' ' + r1(y) + 'Z" fill="currentColor"/>';
    }
    if (tipo === 'registro' || tipo === 'modelo') {
      var h = r * 1.5, sgn = tipo === 'registro' ? 1 : -1; // triângulo com a mesma área visual do quadrado
      return '<path class="g-marca-' + c + ' g-anel" d="M' + r1(x) + ' ' + r1(y - sgn * h) + 'L' + r1(x + h) + ' ' + r1(y + sgn * h * 0.8) + 'L' + r1(x - h) + ' ' + r1(y + sgn * h * 0.8) + 'Z" fill="currentColor"/>';
    }
    return '<circle class="g-marca-' + c + ' g-anel" cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" fill="currentColor"/>';
  }
  function tracejado(tipo) { return tipo === 'medido' ? ' stroke-dasharray="' + TRACEJADO + '"' : ''; }
  // Chave de uma linha na legenda: o mesmo traço (cheio ou tracejado) e a mesma forma do fim da linha.
  function chaveLinha(i, tipo, x, y) {
    return '<line class="g-traco-' + i + '"' + tracejado(tipo) + ' x1="' + r1(x) + '" x2="' + r1(x + 22) + '" y1="' + r1(y) + '" y2="' + r1(y) + '" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      marca(tipo, x + 22, y, i, 4);
  }

  // Título (quebrado em linhas), linha de explicação e legenda que corre e quebra linha. Devolve onde o gráfico começa.
  // itens da legenda: [{ chave: function (x, yMeio) -> svg, largura da chave, nome }]
  function topo(L, titulo, sub, itens) {
    var s = '', y = 0;
    quebrar(titulo, cabe(L, 'titulo')).forEach(function (l) { y += 22; s += texto(MARGEM, y, l, 'g-titulo'); });
    if (sub) { y += 4; quebrar(sub, cabe(L, 'suave')).forEach(function (l) { y += 18; s += texto(MARGEM, y, l, 'g-suave'); }); }
    if (itens && itens.length >= 2) {
      var x = MARGEM;
      y += 24;
      s += '<g class="g-legenda">';
      itens.forEach(function (it) {
        var w = it.largura + 8 + it.nome.length * LETRA.texto;
        if (x > MARGEM && x + w > L - MARGEM) { x = MARGEM; y += 22; }
        s += it.chave(x, y - 4) + texto(x + it.largura + 8, y, it.nome, 'g-texto');
        x += w + 20;
      });
      s += '</g>';
    }
    return { svg: s, y: y };
  }
  // Nome de cada item (faixas e barras): quebra por palavra para caber na largura, uma linha a cada LINHA_NOME px.
  // A linha do item cresce o que as linhas a mais ocupam.
  var LINHA_NOME = 16;
  function nomesQuebrados(L, series, nomeDe) {
    var max = cabe(L, 'texto');
    return series.map(function (s) { return quebrar(nomeDe(s), max); });
  }
  function alturaDosItens(nomes, linha) {
    return nomes.reduce(function (h, ls) { return h + linha + (ls.length - 1) * LINHA_NOME; }, 0);
  }
  function linhasDoNome(ls, y) {
    return ls.map(function (l, k) { return texto(MARGEM, y + k * LINHA_NOME, l, 'g-texto g-nome'); }).join('');
  }
  // Uma chave por tipo presente no gráfico (tp: tiposDe), na ordem fixa de ORDEM_TIPOS.
  function legendaTipos(tp) {
    return ORDEM_TIPOS.filter(function (t) { return tp[t]; }).map(function (t) {
      return { largura: 10, nome: TIPOS[t].nome, chave: function (x, y) { return marca(t, x + 5, y); } };
    });
  }
  function linhasAviso(L, y) {
    var ls = quebrar(aviso(), cabe(L, 'suave'), true), s = '';
    ls.forEach(function (l, i) { s += texto(MARGEM, y + i * 16, l, 'g-aviso'); });
    return { svg: s, altura: ls.length * 16 };
  }
  // Fecha o desenho: unidade do eixo, AVISO se houver simulado, e a altura total.
  function rodape(L, yBase, unidade, sim) {
    var s = unidade ? texto(L - MARGEM, yBase + 34, 'em ' + unidade, 'g-suave', 'end') : '';
    var av = sim ? linhasAviso(L, yBase + 60) : { svg: '', altura: 0 };
    return { svg: s + av.svg, altura: yBase + 44 + (sim ? av.altura + 16 : 0) };
  }
  function abrirSvg(L, altura, titulo, desc) {
    var id = 'grafico-' + (++contador);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="grafico-svg" viewBox="0 0 ' + L + ' ' + Math.ceil(altura) + '" width="100%" role="img" aria-labelledby="' + id + '-t ' + id + '-d">' +
      '<title id="' + id + '-t">' + esc(titulo) + '</title><desc id="' + id + '-d">' + esc(desc) + '</desc>';
  }
  // Grade vertical (valores no eixo de baixo), com as marcas da escala
  function eixoX(e, x, yTopo, yBase) {
    var s = '';
    e.marcas.forEach(function (v) {
      s += '<line class="g-grade" x1="' + r1(x(v)) + '" x2="' + r1(x(v)) + '" y1="' + r1(yTopo) + '" y2="' + r1(yBase) + '" stroke="currentColor" stroke-opacity=".15"/>';
      s += texto(x(v), yBase + 16, num(v, e.casas), 'g-suave', 'middle');
    });
    return s;
  }
  function larguraDe(opcoes) {
    var L = opcoes.largura === undefined ? LARGURA : Math.round(opcoes.largura);
    if (!(L >= MINIMA)) throw new Error('largura do gráfico: no mínimo ' + MINIMA + ' (pedida: ' + opcoes.largura + ')');
    return L;
  }

  // ---------------------------------------------------------------- tabela
  function tabela(titulo, cabecalho, linhas, simulado, nota) {
    var s = '<table class="tabela-grafico"><caption>' + esc(titulo) +
      (nota ? '<span class="tabela-nota"> ' + esc(nota) + '</span>' : '') +
      (simulado ? '<span class="tabela-aviso"> ' + esc(aviso()) + '</span>' : '') + '</caption><thead><tr>';
    cabecalho.forEach(function (c) { s += '<th scope="col">' + esc(c) + '</th>'; });
    s += '</tr></thead><tbody>';
    linhas.forEach(function (l) {
      s += '<tr><th scope="row">' + esc(l[0]) + '</th>';
      for (var i = 1; i < l.length; i++) s += l[i] && l[i].classe ? '<td class="' + l[i].classe + '">' + esc(l[i].t) + '</td>' : '<td>' + esc(l[i]) + '</td>';
      s += '</tr>';
    });
    return s + '</tbody></table>';
  }
  function comU(rotulo, unidade) { return unidade ? rotulo + ' (' + unidade + ')' : rotulo; }
  function fraseMelhor(melhor) { return melhor === 'menos' ? 'Quanto menor, melhor.' : melhor === 'mais' ? 'Quanto maior, melhor.' : ''; }
  function vazio(L, titulo) {
    var t = topo(L, titulo, '');
    return { svg: abrirSvg(L, t.y + 34, titulo, 'Sem dados.') + t.svg + texto(MARGEM, t.y + 24, 'Sem dados.', 'g-suave') + '</svg>', tabela: tabela(titulo, ['Item'], [], false) };
  }
  // unico: o tipo, quando o gráfico só tem um; mistura: mais de um tipo (então a legenda diz qual é qual)
  function tiposDe(series) {
    var t = {};
    series.forEach(function (s) { t[tipoDe(s)] = true; });
    var presentes = ORDEM_TIPOS.filter(function (k) { return t[k]; });
    var r = { mistura: presentes.length > 1, unico: presentes.length === 1 ? presentes[0] : null };
    ORDEM_TIPOS.forEach(function (k) { r[k] = !!t[k]; });
    return r;
  }
  // 'Medido na rua.', 'Simulado.' ou 'Conta, não medição.' quando há um tipo só; com mistura, a legenda diz
  function fraseTipo(tp) { return tp.unico ? TIPOS[tp.unico].nome + '.' : ''; }

  // ---------------------------------------------------------------- faixas: ponto com intervalo por cenário
  // series = [{ nome, media?, ic?: [lo, hi], tipo: 'medido' | 'simulado' | 'conta', marcacao?, casas? }]: cada item tem o ponto,
  // a faixa ou os dois. Sem ponto, o rótulo é a própria faixa; sem faixa, só o ponto. Na tabela, o que falta vira "—".
  // opcoes = { unidade, titulo, melhor: 'mais' | 'menos', casas? (1), zero? (true: a escala começa no zero), largura?,
  //            ponto? ('média'), traco? ('faixa de incerteza'), item? ('Cenário'): os nomes que a página dá a cada parte }
  function faixas(series, opcoes) {
    opcoes = opcoes || {};
    var L = larguraDe(opcoes), titulo = opcoes.titulo || '', u = opcoes.unidade || '', c = opcoes.casas === undefined ? 1 : opcoes.casas;
    if (!series || !series.length) return vazio(L, titulo);
    var ponto = opcoes.ponto || 'média', traco = opcoes.traco || 'faixa de incerteza';
    var tp = tiposDe(series), sim = tp.simulado;
    var temPonto = function (s) { return typeof s.media === 'number' && isFinite(s.media); };
    var temFaixa = function (s) { return !!s.ic && isFinite(s.ic[0]) && isFinite(s.ic[1]); };
    var valores = [];
    series.forEach(function (s) {
      if (temPonto(s)) valores.push(s.media);
      if (temFaixa(s)) valores.push(s.ic[0], s.ic[1]);
    });
    if (opcoes.zero !== false || !valores.length) valores.push(0);
    var e = escala(Math.min.apply(null, valores), Math.max.apply(null, valores), alvoMarcas(L, 5));
    var x = mapa(e, MARGEM, L - MARGEM - 72);
    var algumPonto = series.some(temPonto); // sem nenhum ponto, a explicação e a tabela não falam de ponto
    var sub = ((algumPonto ? 'Ponto: ' + ponto + '. ' : '') + 'Traço: ' + traco + '. ' + fraseMelhor(opcoes.melhor) + ' ' + fraseTipo(tp)).replace(/\s+/g, ' ').trim();
    var cab = topo(L, titulo, sub, tp.mistura ? legendaTipos(tp) : null);
    var y0 = cab.y + 22, LINHA = 46, nomes = nomesQuebrados(L, series, function (s) { return s.nome; });
    var base = y0 + alturaDosItens(nomes, LINHA);
    var itens = '', desc = [], linhas = [], yItem = y0;
    var comMarcacao = series.some(function (s) { return s.marcacao; });
    series.forEach(function (s, i) {
      var extra = (nomes[i].length - 1) * LINHA_NOME;
      var t = tipoDe(s), y = yItem + 14, yl = y + extra + 16, cor = TIPOS[t].cor;
      yItem += LINHA + extra;
      var p = temPonto(s), f = temFaixa(s), cs = s.casas === undefined ? c : s.casas;
      var m = p ? comUnidade(num(s.media, cs), u) : null, faixa = f ? num(s.ic[0], cs) + ' a ' + num(s.ic[1], cs) : null;
      var partes = [], xs = [];
      if (p) { partes.push(ponto + ' ' + m); xs.push(x(s.media)); }
      if (f) { partes.push(traco + ' de ' + comUnidade(faixa, u)); xs.push(x(s.ic[0]), x(s.ic[1])); }
      var dito = s.nome + ': ' + partes.join(', ');
      itens += '<g class="g-item"><title>' + esc(dito + '. ' + TIPOS[t].nome) + '</title>' +
        linhasDoNome(nomes[i], y) +
        (f ? '<path class="g-traco-' + cor + '" d="M' + r1(x(s.ic[0])) + ' ' + r1(yl - 4) + 'v8M' + r1(x(s.ic[0])) + ' ' + r1(yl) + 'H' + r1(x(s.ic[1])) + 'M' + r1(x(s.ic[1])) + ' ' + r1(yl - 4) + 'v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '') +
        (p ? marca(t, x(s.media), yl) : '') +
        texto(Math.max.apply(null, xs) + 10, yl + 4, p ? m : comUnidade(faixa, u), 'g-texto') + '</g>';
      desc.push(dito + ' (' + TIPOS[t].nome + ').');
      var l = [s.nome].concat(algumPonto ? [{ t: p ? num(s.media, cs) : '—', classe: 'n' }] : [], [f ? faixa : '—', TIPOS[t].nome]);
      if (comMarcacao) l.push(s.marcacao || 'a preencher');
      linhas.push(l);
    });
    var pe = rodape(L, base, u, sim);
    var svg = abrirSvg(L, pe.altura, titulo, sub + ' ' + desc.join(' ') + (sim ? ' ' + aviso() : '')) +
      cab.svg + eixoX(e, x, y0 - 6, base) + itens + pe.svg + '</svg>';
    var maiuscula = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    var colunas = [opcoes.item || 'Cenário'].concat(algumPonto ? [comU(maiuscula(ponto), u)] : [], [comU('Faixa', u), 'Tipo']);
    if (comMarcacao) colunas.push('Marcação');
    return { svg: svg, tabela: tabela(titulo, colunas, linhas, sim) };
  }

  // ---------------------------------------------------------------- barras: um valor por item
  // series = [{ nome, valor, tipo, marcacao?, casas? (a da série vale mais que a de opcoes) }];
  // opcoes = { unidade, titulo, casas? (1), melhor?, largura? }
  function barras(series, opcoes) {
    opcoes = opcoes || {};
    var L = larguraDe(opcoes), titulo = opcoes.titulo || '', u = opcoes.unidade || '', c = opcoes.casas === undefined ? 1 : opcoes.casas;
    if (!series || !series.length) return vazio(L, titulo);
    var tp = tiposDe(series), sim = tp.simulado;
    var vs = series.map(function (s) { return s.valor; }).concat(0);
    var e = escala(Math.min.apply(null, vs), Math.max.apply(null, vs), alvoMarcas(L, 5));
    var x = mapa(e, MARGEM + (e.de < 0 ? 64 : 0), L - MARGEM - 84);
    var sub = (fraseMelhor(opcoes.melhor) + ' ' + fraseTipo(tp)).trim();
    var cab = topo(L, titulo, sub, tp.mistura ? legendaTipos(tp) : null);
    var y0 = cab.y + 22, LINHA = 50;
    var nomes = nomesQuebrados(L, series, function (s) { return s.nome + (tp.mistura ? ' · ' + TIPOS[tipoDe(s)].nome : ''); });
    var base = y0 + alturaDosItens(nomes, LINHA);
    var itens = '', desc = [], linhas = [], yItem = y0;
    var comMarcacao = series.some(function (s) { return s.marcacao; });
    series.forEach(function (s, i) {
      var extra = (nomes[i].length - 1) * LINHA_NOME;
      var cs = s.casas === undefined ? c : s.casas;
      var t = tipoDe(s), y = yItem + 14, yb = y + extra + 8, cor = TIPOS[t].cor, v = comUnidade(num(s.valor, cs), u);
      yItem += LINHA + extra;
      var a = x(0), b = x(s.valor), esq = Math.min(a, b), larg = Math.abs(b - a), R = Math.min(4, larg);
      // ponta arredondada (4 px) do lado do valor; quadrada na linha do zero
      var d = s.valor >= 0
        ? 'M' + r1(esq) + ' ' + yb + 'H' + r1(esq + larg - R) + 'a' + R + ' ' + R + ' 0 0 1 ' + R + ' ' + R + 'V' + (yb + 20 - R) + 'a' + R + ' ' + R + ' 0 0 1 ' + (-R) + ' ' + R + 'H' + r1(esq) + 'Z'
        : 'M' + r1(esq + larg) + ' ' + yb + 'H' + r1(esq + R) + 'a' + R + ' ' + R + ' 0 0 0 ' + (-R) + ' ' + R + 'V' + (yb + 20 - R) + 'a' + R + ' ' + R + ' 0 0 0 ' + R + ' ' + R + 'H' + r1(esq + larg) + 'Z';
      itens += '<g class="g-item"><title>' + esc(s.nome + ': ' + v + '. ' + TIPOS[t].nome) + '</title>' +
        linhasDoNome(nomes[i], y) +
        '<path class="g-marca-' + cor + '" d="' + d + '" fill="currentColor"/>' +
        (s.valor >= 0 ? texto(b + 8, yb + 15, v, 'g-texto') : texto(b - 8, yb + 15, v, 'g-texto', 'end')) + '</g>';
      desc.push(s.nome + ': ' + v + ' (' + TIPOS[t].nome + ').');
      var l = [s.nome, { t: num(s.valor, cs), classe: 'n' }, TIPOS[t].nome];
      if (comMarcacao) l.push(s.marcacao || 'a preencher');
      linhas.push(l);
    });
    var pe = rodape(L, base, u, sim);
    var svg = abrirSvg(L, pe.altura, titulo, (sub ? sub + ' ' : '') + desc.join(' ') + (sim ? ' ' + aviso() : '')) +
      cab.svg + eixoX(e, x, y0 - 6, base) + itens + pe.svg + '</svg>';
    var colunas = ['Item', comU('Valor', u), 'Tipo'];
    if (comMarcacao) colunas.push('Marcação');
    return { svg: svg, tabela: tabela(titulo, colunas, linhas, sim) };
  }

  // ---------------------------------------------------------------- distribuição: histograma de uma série
  // valores = [números]; opcoes = { unidade, titulo, tipo: 'medido' | 'simulado', passo? (largura da classe), marcacao?, largura? }
  function distribuicao(valores, opcoes) {
    opcoes = opcoes || {};
    var L = larguraDe(opcoes), titulo = opcoes.titulo || '', u = opcoes.unidade || '', t = tipoDe(opcoes), sim = t === 'simulado';
    valores = (valores || []).filter(function (v) { return typeof v === 'number' && isFinite(v); });
    if (!valores.length) return vazio(L, titulo);
    var ord = valores.slice().sort(function (a, b) { return a - b; }), n = ord.length;
    var min = ord[0], max = ord[n - 1];
    var passo = opcoes.passo || bonito((max - min || 1) / Math.ceil(Math.log(n) / Math.LN2 + 1));
    var cc = casasDe(passo), inicio = Math.floor(min / passo + 1e-9) * passo;
    var k = Math.floor((max - inicio) / passo + 1e-9) + 1, cont = [];
    for (var i = 0; i < k; i++) cont.push(0);
    ord.forEach(function (v) { cont[Math.min(k - 1, Math.floor((v - inicio) / passo + 1e-9))]++; });
    var borda = function (j) { return Number((inicio + j * passo).toFixed(10)); };
    var mediana = n % 2 ? ord[(n - 1) / 2] : (ord[n / 2 - 1] + ord[n / 2]) / 2;
    var maisCheia = cont.indexOf(Math.max.apply(null, cont));
    var nota = TIPOS[t].nome + (opcoes.marcacao ? ', ' + opcoes.marcacao : '') + '.';
    var sub = nota + ' Quantos valores caem em cada faixa.';
    var cab = topo(L, titulo, sub);
    var y0 = cab.y + 22, alto = 180, base = y0 + alto;
    var ey = escala(0, Math.max.apply(null, cont) * 1.15, 4); // folga para o rótulo da classe mais cheia
    var y = function (v) { return base - v / ey.ate * alto; };
    var x0 = MARGEM + 36, x1 = L - MARGEM, slot = (x1 - x0) / k;
    var s = cab.svg;
    ey.marcas.forEach(function (v) {
      s += '<line class="g-grade" x1="' + x0 + '" x2="' + x1 + '" y1="' + r1(y(v)) + '" y2="' + r1(y(v)) + '" stroke="currentColor" stroke-opacity=".15"/>' +
        texto(x0 - 6, y(v) + 4, num(v, 0), 'g-suave', 'end');
    });
    var linhas = [], cor = TIPOS[t].cor, saltar = Math.max(1, Math.ceil(k / alvoMarcas(L, 10)));
    cont.forEach(function (q, j) {
      var faixa = num(borda(j), cc) + ' a ' + num(borda(j + 1), cc);
      linhas.push([faixa, { t: String(q), classe: 'n' }, { t: num(q / n * 100, 0) + '%', classe: 'p' }]);
      var bx = x0 + j * slot + 1, bw = Math.max(1, slot - 2), topoB = y(q), R = Math.min(4, bw / 2, base - topoB);
      // coluna com 2 px de fundo entre vizinhas; topo arredondado, base reta
      if (q > 0) {
        s += '<g class="g-item"><title>' + esc(comUnidade(faixa, u) + ': ' + q + (q === 1 ? ' valor' : ' valores')) + '</title>' +
          '<path class="g-marca-' + cor + '" d="M' + r1(bx) + ' ' + r1(base) + 'V' + r1(topoB + R) + 'a' + r1(R) + ' ' + r1(R) + ' 0 0 1 ' + r1(R) + ' ' + r1(-R) + 'H' + r1(bx + bw - R) + 'a' + r1(R) + ' ' + r1(R) + ' 0 0 1 ' + r1(R) + ' ' + r1(R) + 'V' + r1(base) + 'Z" fill="currentColor"/></g>';
      }
      if (j % saltar === 0 && (k - j) >= saltar) s += texto(x0 + j * slot, base + 16, num(borda(j), cc), 'g-suave', 'middle');
    });
    s += texto(x1, base + 16, num(borda(k), cc), 'g-suave', 'end');
    // rótulo só na classe mais cheia
    s += texto(x0 + (maisCheia + 0.5) * slot, y(cont[maisCheia]) - 6, String(cont[maisCheia]), 'g-texto', 'middle');
    s += '<line class="g-eixo" x1="' + x0 + '" x2="' + x1 + '" y1="' + base + '" y2="' + base + '" stroke="currentColor" stroke-opacity=".4"/>';
    var pe = rodape(L, base, u, sim);
    var desc = sub + ' ' + n + ' valores, de ' + comUnidade(num(min, cc + 1), u) + ' a ' + comUnidade(num(max, cc + 1), u) +
      '; mediana ' + comUnidade(num(mediana, cc + 1), u) + '. Faixa mais cheia: ' + comUnidade(num(borda(maisCheia), cc) + ' a ' + num(borda(maisCheia + 1), cc), u) +
      ', com ' + cont[maisCheia] + '.' + (sim ? ' ' + aviso() : '');
    return {
      svg: abrirSvg(L, pe.altura, titulo, desc) + s + pe.svg + '</svg>',
      tabela: tabela(titulo, [comU('Faixa', u), 'Quantidade', 'Parcela'], linhas, sim, nota)
    };
  }

  // ---------------------------------------------------------------- linhas: séries ao longo de x
  // series = [{ nome, pontos: [[x, y], ...], tipo }]; opcoes = { titulo, unidadeX, unidadeY, casas? (1), casasX? (0), largura? }
  function linhas(series, opcoes) {
    opcoes = opcoes || {};
    var L = larguraDe(opcoes), titulo = opcoes.titulo || '', ux = opcoes.unidadeX || '', uy = opcoes.unidadeY || '';
    var c = opcoes.casas === undefined ? 1 : opcoes.casas, cx = opcoes.casasX === undefined ? 0 : opcoes.casasX;
    if (!series || !series.length) return vazio(L, titulo);
    if (series.length > MAX_SERIES) throw new Error('no máximo ' + MAX_SERIES + ' séries por gráfico de linhas; junte em "outros" ou divida em vários gráficos');
    var tp = tiposDe(series), sim = tp.simulado;
    var xs = [], ys = [];
    series.forEach(function (s) { s.pontos.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var ex = escala(Math.min.apply(null, xs), Math.max.apply(null, xs), alvoMarcas(L, 6)), ey = escala(Math.min.apply(null, ys), Math.max.apply(null, ys), 4);
    var sub = ((uy ? 'Em ' + uy + '. ' : '') + fraseTipo(tp)).trim();
    var itensLegenda = series.map(function (se, i) {
      return { largura: 26, nome: se.nome + (tp.mistura ? ' · ' + TIPOS[tipoDe(se)].nome : ''), chave: function (x, y) { return chaveLinha(i + 1, tipoDe(se), x, y); } };
    });
    var cab = topo(L, titulo, sub, itensLegenda);
    var y0 = cab.y + 22, alto = 200, base = y0 + alto;
    var x0 = MARGEM + 44, x1 = L - MARGEM - 8;
    var X = mapa(ex, x0, x1), Y = function (v) { return base - (v - ey.de) / (ey.ate - ey.de) * alto; };
    var s = cab.svg;
    ey.marcas.forEach(function (v) {
      s += '<line class="g-grade" x1="' + x0 + '" x2="' + x1 + '" y1="' + r1(Y(v)) + '" y2="' + r1(Y(v)) + '" stroke="currentColor" stroke-opacity=".15"/>' +
        texto(x0 - 6, Y(v) + 4, num(v, ey.casas), 'g-suave', 'end');
    });
    ex.marcas.forEach(function (v) { s += texto(X(v), base + 16, num(v, ex.casas), 'g-suave', 'middle'); });
    var desc = [];
    series.forEach(function (se, i) {
      if (!se.pontos.length) return;
      var d = se.pontos.map(function (p, j) { return (j ? 'L' : 'M') + r1(X(p[0])) + ' ' + r1(Y(p[1])); }).join('');
      var ult = se.pontos[se.pontos.length - 1], t = tipoDe(se);
      // medido: traço tracejado e quadrado no fim; simulado: traço cheio e círculo (a cor é da série)
      s += '<g class="g-item"><title>' + esc(se.nome + ': termina em ' + comUnidade(num(ult[1], c), uy) + '. ' + TIPOS[t].nome) + '</title>' +
        '<path class="g-traco-' + (i + 1) + '"' + tracejado(t) + ' d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
        marca(t, X(ult[0]), Y(ult[1]), i + 1, 4) + '</g>';
      desc.push(se.nome + ' (' + TIPOS[tipoDe(se)].nome + '): de ' + comUnidade(num(se.pontos[0][1], c), uy) + ' a ' + comUnidade(num(ult[1], c), uy) + '.');
    });
    s += '<line class="g-eixo" x1="' + x0 + '" x2="' + x1 + '" y1="' + base + '" y2="' + base + '" stroke="currentColor" stroke-opacity=".4"/>';
    var pe = rodape(L, base, ux, sim);
    // tabela: uma linha por x, uma coluna por série
    var todosX = [];
    xs.forEach(function (v) { if (todosX.indexOf(v) < 0) todosX.push(v); });
    todosX.sort(function (a, b) { return a - b; });
    var tab = todosX.map(function (vx) {
      return [num(vx, cx)].concat(series.map(function (se) {
        var p = se.pontos.filter(function (q) { return q[0] === vx; })[0];
        return { t: p ? num(p[1], c) : '—', classe: 'n' };
      }));
    });
    var colunas = [comU('Ponto', ux)].concat(series.map(function (se) { return comU(se.nome, uy) + (tp.mistura ? ', ' + TIPOS[tipoDe(se)].nome.toLowerCase() : ''); }));
    return {
      svg: abrirSvg(L, pe.altura, titulo, sub + ' ' + desc.join(' ') + (sim ? ' ' + aviso() : '')) + s + pe.svg + '</svg>',
      tabela: tabela(titulo, colunas, tab, sim)
    };
  }

  // ---------------------------------------------------------------- pizza: rosca para partes de um mesmo todo
  // fatias = [{ nome, valor (em %), marcacao? }]; opcoes = { titulo, subtitulo?, base (o todo, em texto), fonte, simulado?, casas?, largura? }
  // Só aceita partes de um mesmo todo: a soma tem de dar 100 ± 0,5 (arredondamento da fonte), sem valor negativo, e a base
  // é obrigatória. Há 5 cores; as fatias que passam disso (as menores) viram "Outros", em cinza neutro e no fim, de modo que
  // o desenho tem no máximo 6 fatias. Uma fatia que já se chama "Outros" também fica cinza e junta com as menores.
  // Rosca que começa às 12 h, em sentido horário, na ordem dada; 2 px de vão entre as fatias (o fundo do cartão aparece).
  // Rótulos em texto, na cor do texto: o % junto da fatia (com linha guia se a fatia tem menos de 4%) e, embaixo,
  // a lista com a cor, o nome e o %. A skill dataviz prefere barras para comparar partes; a pizza fica para "do todo, quanto".
  var TOLERANCIA = 0.5, PEQUENA = 4, MEIA_FENDA = 1, NOME_OUTROS = 'Outros';
  // Cinza de "Outros": a cor do texto com esta opacidade sobre o cartão (#5D6164 no claro, #ACAEB1 no escuro).
  // Validado com scripts/validate_palette.js ao lado da 5ª e da 1ª cor, vizinhas no anel (saída em pecas.test.js).
  // Com .4 o cinza ficava perto demais da rosa para quem tem daltonismo (ΔE 3,5). Mudou? Rode o validador de novo.
  var OPACIDADE_OUTROS = 0.7;
  function ehOutros(nome) { return /^\s*outr[oa]s\s*$/i.test(String(nome)); }
  function juntarOutros(fatias) {
    var outros = fatias.filter(function (f) { return ehOutros(f.nome); });
    var cores = fatias.filter(function (f) { return !ehOutros(f.nome); });
    var sobra = Math.max(0, cores.length - MAX_SERIES);
    if (sobra === 1 && !outros.length) sobra = 2; // nunca um "Outros" com uma fatia só
    var menores = cores.map(function (f, i) { return { f: f, i: i }; })
      .sort(function (a, b) { return a.f.valor - b.f.valor || b.i - a.i; })
      .slice(0, sobra).map(function (x) { return x.f; });
    var ficam = cores.filter(function (f) { return menores.indexOf(f) < 0; });
    var juntas = outros.concat(cores.filter(function (f) { return menores.indexOf(f) >= 0; })); // na ordem dada
    if (!juntas.length) return ficam;
    var marcas = [];
    juntas.forEach(function (f) { var m = f.marcacao || 'a preencher'; if (marcas.indexOf(m) < 0) marcas.push(m); });
    var nomes = juntas.filter(function (f) { return !ehOutros(f.nome); }).map(function (f) { return f.nome; });
    return ficam.concat({
      nome: NOME_OUTROS, outros: true, nomeTabela: NOME_OUTROS + (nomes.length ? ' (' + nomes.join(', ') + ')' : ''),
      valor: juntas.reduce(function (s, f) { return s + f.valor; }, 0), marcacao: marcas.join(' / ')
    });
  }
  // Setor da rosca de a0 a a1 (radianos, sentido horário a partir das 12 h). Cada borda recua 1 px em paralelo ao raio,
  // para o vão entre fatias vizinhas ter 2 px por toda a espessura do anel.
  function setor(cx, cy, R, r, a0, a1) {
    var dR = Math.asin(MEIA_FENDA / R), dr = Math.asin(MEIA_FENDA / r);
    var o0 = a0 + dR, o1 = a1 - dR, i0 = a0 + dr, i1 = a1 - dr;
    if (o1 < o0) o0 = o1 = (a0 + a1) / 2; // fatia mais fina que o vão: vira um fio
    if (i1 < i0) i0 = i1 = (a0 + a1) / 2;
    var p = function (raio, a) { return r1(cx + raio * Math.sin(a)) + ' ' + r1(cy - raio * Math.cos(a)); };
    return 'M' + p(R, o0) + 'A' + R + ' ' + R + ' 0 ' + (o1 - o0 > Math.PI ? 1 : 0) + ' 1 ' + p(R, o1) +
      'L' + p(r, i1) + 'A' + r + ' ' + r + ' 0 ' + (i1 - i0 > Math.PI ? 1 : 0) + ' 0 ' + p(r, i0) + 'Z';
  }
  function pizza(fatias, opcoes) {
    opcoes = opcoes || {};
    var L = larguraDe(opcoes), titulo = opcoes.titulo || '', base = String(opcoes.base || '').trim(), sim = !!opcoes.simulado;
    if (!base) throw new Error('pizza: falta opcoes.base, o todo de que as fatias são parte');
    if (!fatias || !fatias.length) return vazio(L, titulo);
    fatias.forEach(function (f) {
      if (typeof f.valor !== 'number' || !isFinite(f.valor)) throw new Error('pizza: valor que não é número em "' + f.nome + '"');
      if (f.valor < 0) throw new Error('pizza: valor negativo em "' + f.nome + '" (' + num(f.valor, casasDe(f.valor)) + ')');
    });
    var soma = Math.round(fatias.reduce(function (s, f) { return s + f.valor; }, 0) * 100) / 100;
    if (Math.abs(soma - 100) > TOLERANCIA + 1e-9) {
      throw new Error('pizza: as fatias somam ' + num(soma, casasDe(soma)) + '%, e não 100% (± 0,5): pizza só para partes de um mesmo todo');
    }
    var c = opcoes.casas !== undefined ? opcoes.casas : fatias.every(function (f) { return f.valor === Math.round(f.valor); }) ? 0 : 1;
    var pct = function (v) { return num(v, c) + '%'; };
    var cor = 0; // cópias: não mexe nos objetos de quem chamou
    var lista = juntarOutros(fatias).map(function (f) {
      return { nome: f.nome, valor: f.valor, marcacao: f.marcacao, outros: f.outros, nomeTabela: f.nomeTabela, classe: f.outros ? 'g-outros' : 'g-marca-' + (++cor) };
    });
    var sub = [opcoes.subtitulo, 'Partes de um mesmo todo: ' + base + '.', sim ? 'Simulado.' : ''].filter(Boolean).join(' ');
    var cab = topo(L, titulo, sub);
    // anel: sobra espaço dos dois lados para o % (e a linha guia) não sair do desenho
    var R = Math.min(84, Math.floor((L - 2 * MARGEM) / 2) - 56), r = Math.round(R * 0.62);
    var cx = L / 2, cy = cab.y + 34 + R;
    var desenho = '', rotulos = [], a = 0, desc = [];
    lista.forEach(function (f) {
      var a0 = a, a1 = a + f.valor / soma * 2 * Math.PI, m = (a0 + a1) / 2;
      a = a1;
      desc.push(f.nome + ': ' + pct(f.valor) + '.');
      if (f.valor <= 0) return;
      // cinza neutro para "Outros": a cor do texto com OPACIDADE_OUTROS; nunca cor de série nem de estado
      desenho += '<g class="g-item"><title>' + esc(f.nome + ': ' + pct(f.valor) + ' (' + (f.marcacao || 'a preencher') + ')') + '</title>' +
        '<path class="g-fatia ' + f.classe + '" d="' + setor(cx, cy, R, r, a0, a1) + '" fill="currentColor"' + (f.outros ? ' fill-opacity="' + OPACIDADE_OUTROS + '"' : '') + '/></g>';
      var sen = Math.sin(m), co = Math.cos(m), dir = sen >= 0 ? 1 : -1, pequena = f.valor < PEQUENA;
      var rot = { t: pct(f.valor), dir: dir, m: m, pequena: pequena };
      if (pequena) {
        rot.cotoX = cx + (R + 16) * sen; rot.cotoY = cy - (R + 16) * co;
        rot.x = rot.cotoX + dir * 11; rot.y = rot.cotoY + 4;
      } else {
        rot.x = cx + (R + 8) * sen + dir * 2; rot.y = cy - (R + 8) * co + 4 - 6 * co;
      }
      rot.y0 = rot.y;
      rotulos.push(rot);
    });
    // rótulos do mesmo lado não se encostam: de cima para baixo, cada um pelo menos a altura da caixa do texto (cerca
    // de 16 px) mais 1 px abaixo do anterior; com 14 px, "13,3%" e "4,5%" da I-880 se sobrepunham a 320 px
    var ENTRE_ROTULOS = 17;
    [1, -1].forEach(function (lado) {
      var doLado = rotulos.filter(function (q) { return q.dir === lado; }).sort(function (p, q) { return p.y - q.y; });
      for (var i = 1; i < doLado.length; i++) if (doLado[i].y - doLado[i - 1].y < ENTRE_ROTULOS) doLado[i].y = doLado[i - 1].y + ENTRE_ROTULOS;
    });
    // rótulo empurrado para baixo não pode cair em cima do anel: afasta para fora o que precisar
    rotulos.forEach(function (q) {
      var dy = q.y - 4 - cy, longe = cx + q.dir * (Math.sqrt(Math.max(0, (R + 10) * (R + 10) - dy * dy)) + 8);
      if (q.dir * (q.x - longe) < 0) q.x = longe;
    });
    var fundo = cy + R + 24;
    rotulos.forEach(function (q) {
      var movido = Math.abs(q.y - q.y0) > 3;
      if (q.pequena || movido) {
        // linha guia: da borda da fatia até o rótulo
        var bx = cx + (R + 2) * Math.sin(q.m), by = cy - (R + 2) * Math.cos(q.m);
        var ex = q.x - q.dir * 3, ey = q.y - 4, cotoX = q.pequena ? q.cotoX : ex - q.dir * 6;
        desenho += '<path class="g-guia" d="M' + r1(bx) + ' ' + r1(by) + 'L' + r1(cotoX) + ' ' + r1(ey) + 'H' + r1(ex) + '" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1"/>';
      }
      desenho += texto(q.x, q.y, q.t, 'g-texto', q.dir > 0 ? null : 'end');
      fundo = Math.max(fundo, q.y + 14);
    });
    // lista embaixo do anel: cor, nome e %, quebrando linha para caber
    var y = fundo + 10, max = Math.max(10, Math.floor((L - 2 * MARGEM - 22) / LETRA.texto));
    lista.forEach(function (f) {
      var ls = quebrar(f.nome + ': ' + pct(f.valor), max);
      desenho += '<path class="g-chave ' + f.classe + '" d="M' + MARGEM + ' ' + (y - 10) + 'h14v10h-14Z" fill="currentColor"' + (f.outros ? ' fill-opacity="' + OPACIDADE_OUTROS + '"' : '') + '/>';
      ls.forEach(function (l, k) { desenho += texto(MARGEM + 22, y + k * LINHA_NOME, l, 'g-texto'); });
      y += 22 + (ls.length - 1) * LINHA_NOME;
    });
    var fonte = opcoes.fonte ? 'Fonte: ' + opcoes.fonte + '.' : '';
    if (fonte) {
      y += 4;
      quebrar(fonte, cabe(L, 'suave')).forEach(function (l) { desenho += texto(MARGEM, y, l, 'g-suave'); y += 16; });
    }
    var av = sim ? linhasAviso(L, y + 12) : { svg: '', altura: 0 };
    var altura = y + (sim ? 12 + av.altura : 0) + 8;
    var svg = abrirSvg(L, altura, titulo, sub + ' ' + desc.join(' ') + (fonte ? ' ' + fonte : '') + (sim ? ' ' + aviso() : '')) +
      cab.svg + desenho + av.svg + '</svg>';
    var linhasTab = lista.map(function (f) { return [f.nomeTabela || f.nome, { t: pct(f.valor), classe: 'n' }, f.marcacao || 'a preencher']; });
    linhasTab.push(['Total (' + base + ')', { t: num(soma, Math.max(c, casasDe(soma))) + '%', classe: 'n' }, '']);
    var nota = 'Base: ' + base + '.' + (fonte ? ' ' + fonte : '');
    return { svg: svg, tabela: tabela(titulo, ['Parte', 'Parcela', 'Marcação'], linhasTab, sim, nota) };
  }

  return { PALETA: PALETA, TIPOS: TIPOS, num: num, faixas: faixas, barras: barras, distribuicao: distribuicao, linhas: linhas, pizza: pizza, OPACIDADE_OUTROS: OPACIDADE_OUTROS };
});
