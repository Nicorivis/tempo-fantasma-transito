/* Modelo de página das cenas: monta, numa página já escrita em HTML, as peças comuns do artigo vivo.
   - menu único (menu.js) no lugar do <nav> escrito na página;
   - glossário (glossario.js) nos <dfn data-termo>;
   - ícones (icones.js) nos <span data-icone="nome">;
   - números do cartão de resultado: cada <span data-numero="caminho.no.objeto"> recebe o valor de
     numeros-resultados.js (ou de dados-reais.js, com data-fonte="reais"; de cruzamentos-resultados.js, com
     data-fonte="cruzamentos"; de gargalos-resultados.js, com data-fonte="gargalos"; de causas-dados.js, com
     data-fonte="causas"; de sinal-ajusta-resultados.js, com data-fonte="sinal-ajusta"), escrito como em "Os números";
   - o gráfico de todos os cenários (graficos.js) em cada <div data-grafico> (faixas de numeros-resultados.js, ou
     barras de cruzamentos-resultados.js com data-fonte="cruzamentos", de gargalos-resultados.js com
     data-fonte="gargalos" e de sinal-ajusta-resultados.js com data-fonte="sinal-ajusta");
   - o AVISO de nucleo.js em cada [data-aviso].
   Cada peça é opcional: se um arquivo faltar, a página continua com o texto escrito nela (o traço no lugar
   do número, a frase no lugar do gráfico). Nada é buscado na rede: os dados entram por <script src>. */
(function (raiz, fabrica) {
  'use strict';
  var M = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = M;
  else raiz.ModeloCena = M;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Marcação de todo número do simulador: conta do modelo, com o código aberto (docs/ESTUDO.md, 2.1).
  // O tipo de evidência (SIMULAÇÃO) fica no selo "Simulado" e no AVISO.
  var MARCACAO = 'ESTIMATIVA (conta do modelo)';
  var proprio = Object.prototype.hasOwnProperty;

  // 'cenas.semaforo.condicoes.v30' -> valor; caminho que não existe (ou que sobe no protótipo) -> undefined.
  // Numa lista, um nome que não é número acha o item pelo id, como em causas.js ('barras.pontos-de-conflito.itens.3.valor').
  function ler(dados, caminho) {
    var atual = dados;
    var partes = String(caminho || '').split('.');
    for (var i = 0; i < partes.length; i++) {
      if (atual === null || typeof atual !== 'object') return undefined;
      var p = partes[i];
      if (Array.isArray(atual) && !/^\d+$/.test(p)) {
        atual = atual.filter(function (x) { return x && typeof x === 'object' && x.id === p; })[0];
        continue;
      }
      if (!proprio.call(atual, p)) return undefined;
      atual = atual[p];
    }
    return atual;
  }

  // Como em "Os números" e em graficos.js: vírgula decimal, ponto de milhar, sinal de menos de verdade.
  // sinal: '+' na frente do que, arredondado, passa de zero. absoluto: sem o sinal do valor.
  function formatar(x, casas, opcoes) {
    opcoes = opcoes || {};
    casas = casas === undefined ? 1 : casas;
    if (opcoes.absoluto) x = Math.abs(x);
    var s = Math.abs(x).toFixed(casas), partes = s.split('.');
    var inteiro = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var zero = Number(s) === 0;
    var frente = x < 0 && !zero ? '−' : opcoes.sinal && x > 0 && !zero ? '+' : '';
    return frente + inteiro + (partes[1] ? ',' + partes[1] : '');
  }

  function lista(doc, seletor) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    return Array.prototype.slice.call(doc.querySelectorAll(seletor));
  }

  // Casas de um número de numeros-resultados.js, como em "Os números": as da medida, mais uma quando o
  // arredondado daria zero. 'cenas.<cena>.condicoes.<situação>.casas.<cenário>.<medida>.<campo>'.
  function casasDe(R, caminho, x) {
    var p = String(caminho).split('.');
    if (p[0] !== 'cenas' || p[2] !== 'condicoes' || p[4] !== 'casas' || p.length !== 8) return null;
    var cena = ler(R, 'cenas.' + p[1]);
    var m = cena && (cena.medidas || []).filter(function (q) { return q.chave === p[6]; })[0];
    if (!m) return null;
    return Math.abs(x) < 0.5 * Math.pow(10, -m.casas) ? m.casas + 1 : m.casas;
  }

  // Casas de um número de cruzamentos-resultados.js (cenas Muitos ramos e Na rotatória) ou de gargalos-resultados.js
  // (cenas Fila dupla e No gargalo, mesmo formato), como em casasDe:
  // 'cenas.<cena>.cenarios.<cenário>.<medida>.<campo>' ou '...<medida>.contraBase.<campo>'.
  function casasCruzamentos(CR, caminho, x) {
    var p = String(caminho).split('.');
    if (p[0] !== 'cenas' || p[2] !== 'cenarios' || p.length < 6) return null;
    var cena = ler(CR, 'cenas.' + p[1]);
    var m = cena && (cena.medidas || []).filter(function (q) { return q.chave === p[4]; })[0];
    if (!m) return null;
    return Math.abs(x) < 0.5 * Math.pow(10, -m.casas) ? m.casas + 1 : m.casas;
  }

  // sinal-ajusta-resultados.js tem uma demanda a mais no caminho ('cenas.<cena>.condicoes.<demanda>.cenarios...').
  // A vista de uma demanda tem o formato de cruzamentos-resultados.js ('cenas.<cena>.cenarios...'), para usar as casas
  // de casasCruzamentos e as barras de seriesCruzamentos. Demanda que não existe (ou que sobe no protótipo) -> null.
  function vistaSinalAjusta(SR, chaveCena, demanda) {
    var cena = SR && SR.cenas && proprio.call(SR.cenas, chaveCena) ? SR.cenas[chaveCena] : null;
    var d = cena && cena.condicoes && proprio.call(cena.condicoes, demanda) ? cena.condicoes[demanda] : null;
    if (!d || !d.cenarios) return null;
    var cenas = {};
    cenas[chaveCena] = { medidas: cena.medidas, cenarios: d.cenarios };
    return { marcacao: SR.marcacao, cenas: cenas };
  }

  // Casas de um número de sinal-ajusta-resultados.js, como em casasCruzamentos:
  // 'cenas.<cena>.condicoes.<demanda>.cenarios.<cenário>.<medida>.<campo>' ou '...<medida>.contraBase.<campo>'.
  function casasSinalAjusta(SR, caminho, x) {
    var p = String(caminho).split('.');
    if (p[0] !== 'cenas' || p[2] !== 'condicoes' || p[4] !== 'cenarios' || p.length < 8) return null;
    var vista = vistaSinalAjusta(SR, p[1], p[3]);
    return vista ? casasCruzamentos(vista, ['cenas', p[1], 'cenarios'].concat(p.slice(5)).join('.'), x) : null;
  }

  // Casas de um número de causas-dados.js: as que ele tem no dado (no máximo 3), como em causas.js.
  function casasDoDado(x) { return Math.min(3, (String(x).split('.')[1] || '').length); }

  // fontes = { numeros: numeros-resultados.js, reais: dados-reais.js, cruzamentos: cruzamentos-resultados.js,
  // gargalos: gargalos-resultados.js, causas: causas-dados.js, 'sinal-ajusta': sinal-ajusta-resultados.js }; data-fonte
  // escolhe (sem ele, numeros). Devolve quantos números escreveu.
  // Casas: data-casas, se houver; senão, as da medida (casasDe ou casasCruzamentos) ou as do dado; senão, nenhuma.
  function preencherNumeros(doc, fontes) {
    var n = 0;
    lista(doc, '[data-numero]').forEach(function (el) {
      var fonte = el.getAttribute('data-fonte') || 'numeros';
      var dados = proprio.call(fontes, fonte) ? fontes[fonte] : undefined;
      var caminho = el.getAttribute('data-numero');
      var x = dados ? ler(dados, caminho) : undefined;
      if (typeof x !== 'number' || !isFinite(x)) return; // fica o traço escrito na página
      var casas = el.hasAttribute('data-casas') ? Number(el.getAttribute('data-casas'))
        : fonte === 'numeros' ? casasDe(dados, caminho, x)
          : fonte === 'cruzamentos' || fonte === 'gargalos' ? casasCruzamentos(dados, caminho, x)
            : fonte === 'sinal-ajusta' ? casasSinalAjusta(dados, caminho, x)
              : fonte === 'causas' ? casasDoDado(x) : null;
      el.textContent = formatar(x, casas === null || !isFinite(casas) ? 0 : casas, { sinal: el.hasAttribute('data-sinal'), absoluto: el.hasAttribute('data-absoluto') });
      n++;
    });
    return n;
  }

  function preencherAvisos(doc, aviso) {
    if (!aviso) return 0;
    var els = lista(doc, '[data-aviso]');
    els.forEach(function (el) { el.textContent = aviso; });
    return els.length;
  }

  function preencherIcones(doc, Icones) {
    if (!Icones || typeof Icones.svg !== 'function') return 0;
    var n = 0;
    lista(doc, '[data-icone]').forEach(function (el) {
      try { el.innerHTML = Icones.svg(el.getAttribute('data-icone')); n++; } catch (e) { /* ícone desconhecido: fica sem */ }
    });
    return n;
  }

  // Séries do gráfico de um <div data-grafico>:
  //   data-cena="semaforo" data-medida="carros" data-condicao="v30" (a situação principal)
  //   data-itens="v30:aviso25|v30:aviso50|d0:fortaleza|q600:semOnibus=Sem ônibus parando na faixa"
  // Cada item é a diferença para "hoje" na mesma situação, com o intervalo de 95% dos sorteios.
  // O nome vem da lista de ajudas de numeros-resultados.js (ou do texto depois do "="); item de outra
  // situação leva o nome dela entre parênteses.
  function series(R, el) {
    var cena = R && R.cenas && R.cenas[el.getAttribute('data-cena')];
    if (!cena) return [];
    var medida = el.getAttribute('data-medida'), principal = el.getAttribute('data-condicao');
    var nomes = {};
    (R.ajudas || []).forEach(function (a) { nomes[a[0]] = a[1]; });
    var saida = [];
    String(el.getAttribute('data-itens') || '').split('|').forEach(function (item) {
      if (!item) return;
      var igual = item.indexOf('='), chave = igual < 0 ? item : item.slice(0, igual);
      var dois = chave.split(':'), cond = dois[0], ajuda = dois[1];
      var c = cena.condicoes && proprio.call(cena.condicoes, cond) ? cena.condicoes[cond] : null;
      var q = c && c.casas && proprio.call(c.casas, ajuda) ? c.casas[ajuda][medida] : null;
      if (!q || typeof q.dif !== 'number') return;
      var nome = igual < 0 ? (nomes[ajuda] || ajuda) : item.slice(igual + 1);
      if (cond !== principal) nome += ' (' + c.nome + ')';
      saida.push({ nome: nome, media: q.dif, ic: [q.de, q.ate], tipo: 'simulado', marcacao: MARCACAO });
    });
    return saida;
  }

  // Séries do gráfico de barras das cenas novas (data-fonte="cruzamentos" ou "gargalos"), de cruzamentos-resultados.js
  // ou de gargalos-resultados.js (mesmo formato):
  //   data-cena="ramos" data-medida="atraso" data-itens="pare4|semaforo4|semaforo6|semaforo6Fechado"
  // Uma barra por cenário com a média dos sorteios; o nome é o do arquivo.
  function seriesCruzamentos(CR, el) {
    var cena = CR && CR.cenas && proprio.call(CR.cenas, el.getAttribute('data-cena')) ? CR.cenas[el.getAttribute('data-cena')] : null;
    if (!cena) return [];
    var medida = el.getAttribute('data-medida'), saida = [];
    String(el.getAttribute('data-itens') || '').split('|').forEach(function (k) {
      var c = k && proprio.call(cena.cenarios, k) ? cena.cenarios[k] : null;
      var q = c && proprio.call(c, medida) ? c[medida] : null;
      if (!q || typeof q.media !== 'number' || !isFinite(q.media)) return;
      saida.push({ nome: c.nome, valor: q.media, tipo: 'simulado', marcacao: c.marcacao || CR.marcacao || MARCACAO });
    });
    return saida;
  }

  // Séries do gráfico de barras do "Semáforo que se ajusta" (data-fonte="sinal-ajusta"), de sinal-ajusta-resultados.js:
  //   data-cena="sinalAjusta" data-condicao="pouca" data-medida="atrasoTotal" data-itens="fixoHoje|atuadoHoje"
  // Uma barra por cenário da demanda escolhida, como em seriesCruzamentos.
  function seriesSinalAjusta(SR, el) {
    return seriesCruzamentos(vistaSinalAjusta(SR, el.getAttribute('data-cena'), el.getAttribute('data-condicao')), el);
  }

  function desenharBarrasCruzamentos(el, CR, Graficos) {
    var s = seriesCruzamentos(CR, el);
    if (!s.length || typeof Graficos.barras !== 'function') return false;
    var cena = CR.cenas[el.getAttribute('data-cena')];
    var m = (cena.medidas || []).filter(function (x) { return x.chave === el.getAttribute('data-medida'); })[0] || {};
    var w = el.clientWidth;
    var g = Graficos.barras(s, {
      titulo: el.getAttribute('data-titulo') || '',
      unidade: el.getAttribute('data-unidade') || m.unidade || '',
      melhor: m.melhor,
      casas: isFinite(m.casas) ? m.casas : 1,
      largura: w > 0 ? Math.max(280, Math.min(760, w)) : undefined
    });
    el.innerHTML = g.svg + '<div class="rolagem">' + g.tabela + '</div>';
    return true;
  }

  // Desenha cada gráfico de cenários. R: numeros-resultados.js; CR: cruzamentos-resultados.js (gráficos com
  // data-fonte="cruzamentos"); GR: gargalos-resultados.js (data-fonte="gargalos"); SR: sinal-ajusta-resultados.js
  // (data-fonte="sinal-ajusta", uma demanda por gráfico). Devolve quantos desenhou.
  function desenharGraficos(doc, R, Graficos, CR, GR, SR) {
    if (!Graficos || typeof Graficos.faixas !== 'function') return 0;
    var n = 0;
    lista(doc, '[data-grafico]').forEach(function (el) {
      if (el.getAttribute('data-fonte') === 'cruzamentos') {
        if (desenharBarrasCruzamentos(el, CR, Graficos)) n++;
        return;
      }
      if (el.getAttribute('data-fonte') === 'gargalos') {
        if (desenharBarrasCruzamentos(el, GR, Graficos)) n++;
        return;
      }
      if (el.getAttribute('data-fonte') === 'sinal-ajusta') {
        var vista = vistaSinalAjusta(SR, el.getAttribute('data-cena'), el.getAttribute('data-condicao'));
        if (vista && desenharBarrasCruzamentos(el, vista, Graficos)) n++;
        return;
      }
      if (!R) return;
      var s = series(R, el);
      if (!s.length) return;
      var cena = R.cenas[el.getAttribute('data-cena')];
      var m = (cena.medidas || []).filter(function (x) { return x.chave === el.getAttribute('data-medida'); })[0] || {};
      var casas = el.hasAttribute('data-casas') ? Number(el.getAttribute('data-casas')) : m.casas;
      var w = el.clientWidth;
      var g = Graficos.faixas(s, {
        titulo: el.getAttribute('data-titulo') || '',
        unidade: el.getAttribute('data-unidade') || '',
        melhor: m.melhor,
        casas: isFinite(casas) ? casas : 1,
        largura: w > 0 ? Math.max(280, Math.min(760, w)) : undefined
      });
      el.innerHTML = g.svg + '<div class="rolagem">' + g.tabela + '</div>'; // a tabela rola de lado no celular, a página não
      n++;
    });
    return n;
  }

  // Monta tudo numa página. janela: o window do navegador (ou um dublê nos testes). rota: a de Menu.PAGINAS.
  // Cada peça roda sozinha: um erro numa não impede as outras, e fica em "erros" (e no console, como aviso).
  function montar(janela, rota) {
    janela = janela || {};
    var doc = janela.document, erros = [];
    var R = janela.NumerosTempoFantasma;
    var aviso = (janela.TempoFantasma && janela.TempoFantasma.AVISO) || (janela.FreadaFantasma && janela.FreadaFantasma.AVISO) || null;
    function passo(nome, fn) {
      try { fn(); } catch (e) {
        erros.push(nome + ': ' + (e && e.message));
        if (janela.console && janela.console.warn) janela.console.warn('modelo da cena, ' + nome + ':', e);
      }
    }
    passo('menu', function () { if (janela.Menu && doc) janela.Menu.montar(doc, rota); });
    passo('glossário', function () { if (janela.Glossario && doc) janela.Glossario.ligar(doc); });
    passo('ícones', function () { preencherIcones(doc, janela.Icones); });
    passo('aviso', function () { preencherAvisos(doc, aviso); });
    passo('números', function () {
      preencherNumeros(doc, { numeros: R, reais: janela.DadosReais, cruzamentos: janela.CruzamentosResultados, gargalos: janela.GargalosResultados, causas: janela.CausasDados, 'sinal-ajusta': janela.SinalAjustaResultados });
    });
    // sem o AVISO, o gráfico simulado não sai
    passo('gráfico', function () { if (aviso) desenharGraficos(doc, R, janela.Graficos, janela.CruzamentosResultados, janela.GargalosResultados, janela.SinalAjustaResultados); });
    return { erros: erros };
  }

  return {
    MARCACAO: MARCACAO, ler: ler, formatar: formatar, casasDe: casasDe, casasCruzamentos: casasCruzamentos, series: series,
    seriesCruzamentos: seriesCruzamentos, casasSinalAjusta: casasSinalAjusta, seriesSinalAjusta: seriesSinalAjusta,
    preencherNumeros: preencherNumeros, preencherAvisos: preencherAvisos, preencherIcones: preencherIcones,
    desenharGraficos: desenharGraficos, montar: montar
  };
});
