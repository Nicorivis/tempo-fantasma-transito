/* Página "O que trava o trânsito" (causas.html): os números do estudo amplo das causas, de causas-dados.js.
   - Causas.ler(dados, 'barras.tempo-de-viagem.itens.0.de'): o valor do caminho. Numa lista, o pedaço do caminho é a
     posição (0, 1...) ou o id do elemento ('tempo-de-viagem'). Caminho que não existe: undefined.
   - Causas.marcacaoDe(dados, caminho): a marcação do número (a do item, ou a do bloco em volta). O centro de uma faixa
     usa marcacaoValor; a contagem da frota, marcacaoContagem; "sobre" vira "INFERÊNCIA sobre HIPÓTESE".
   - Causas.GRAFICOS: cada gráfico da página, pelo nome usado em <div data-causas="nome">. Pizza só das pizzas do
     estudo (partes de um mesmo todo, cada uma com a sua base); a fatia do tempo fantasma nunca vira pizza.
   - Causas.montar(janela): números, gráficos, notas e a lista do que falta no Brasil. As peças comuns (menu,
     glossário, ícones e AVISO) ficam com modelo-cena.js. Cada peça roda sozinha: sem um arquivo, ou com um dado
     quebrado, a página continua com o texto escrito nela (o traço no lugar do número).
   Nenhum número daqui vem do simulador. Nada vem da rede: os dados entram por <script src>.
   Nenhum texto daqui diz ao motorista o que fazer. */
(function (raiz, fabrica) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var C = node ? fabrica(require('./modelo-cena.js')) : fabrica(raiz.ModeloCena); // no navegador, modelo-cena.js vem antes
  if (node) module.exports = C;
  else raiz.Causas = C;
})(typeof self !== 'undefined' ? self : this, function (MC) {
  'use strict';

  var proprio = Object.prototype.hasOwnProperty;

  function lista(doc, seletor) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    return Array.prototype.slice.call(doc.querySelectorAll(seletor));
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---------------------------------------------------------------- números
  // Desce pelo caminho e devolve [objetos atravessados, valor final].
  function descer(dados, caminho) {
    var atual = dados, pilha = [];
    var partes = String(caminho || '').split('.');
    for (var i = 0; i < partes.length; i++) {
      if (atual === null || typeof atual !== 'object') return [pilha, undefined];
      pilha.push(atual);
      var p = partes[i];
      if (Array.isArray(atual) && !/^\d+$/.test(p)) {
        atual = atual.filter(function (x) { return x && x.id === p; })[0];
        if (atual === undefined) return [pilha, undefined];
      } else if (proprio.call(atual, p)) {
        atual = atual[p];
      } else {
        return [pilha, undefined];
      }
    }
    return [pilha, atual];
  }
  function ler(dados, caminho) { return descer(dados, caminho)[1]; }

  function marcacaoDe(dados, caminho) {
    var r = descer(dados, caminho), pilha = r[0], chave = String(caminho).split('.').pop();
    var dono = pilha[pilha.length - 1];
    if (dono && chave === 'valor' && dono.marcacaoValor) return dono.marcacaoValor;
    if (dono && chave === 'contagem' && dono.marcacaoContagem) return dono.marcacaoContagem;
    for (var i = pilha.length - 1; i >= 0; i--) {
      var o = pilha[i];
      if (o && !Array.isArray(o) && o.marcacao) return o.marcacao + (o.sobre ? ' sobre ' + o.sobre : '');
    }
    return 'NÃO ENCONTRADO';
  }

  // Casas: as que o número tem no dado (no máximo 3). Vírgula decimal, ponto de milhar, sinal de menos de verdade.
  function casasDoDado(x) { return Math.min(3, (String(x).split('.')[1] || '').length); }
  function formatar(x, opcoes) {
    opcoes = opcoes || {};
    var casas = opcoes.casas === undefined ? casasDoDado(x) : opcoes.casas;
    if (MC && MC.formatar) return MC.formatar(x, casas, { absoluto: !!opcoes.absoluto });
    return String(opcoes.absoluto ? Math.abs(x) : x);
  }

  // Cada <span data-numero="caminho"> recebe o número, e a marcação em data-marcacao (a visível fica ao lado, no HTML).
  // Opções no span: data-casas e data-absoluto (sem o sinal: "devolve de 7% a 25%").
  function preencherNumeros(doc, dados) {
    if (!dados) return 0;
    var n = 0;
    lista(doc, '[data-numero]').forEach(function (el) {
      var caminho = el.getAttribute('data-numero'), x = ler(dados, caminho);
      if (typeof x !== 'number' || !isFinite(x)) return; // fica o traço escrito na página
      el.textContent = formatar(x, {
        casas: el.hasAttribute('data-casas') ? Number(el.getAttribute('data-casas')) : undefined,
        absoluto: el.hasAttribute('data-absoluto')
      });
      el.setAttribute('data-marcacao', marcacaoDe(dados, caminho));
      n++;
    });
    return n;
  }

  // ---------------------------------------------------------------- gráficos
  // O tipo do dado vira o tipo do gráfico: só rua é "Medido na rua"; registro é "Registro oficial" e modelo estatístico
  // sobre dado de rua é "Modelo sobre medição de rua" (o tipo da evidência não sobe); conta do projeto, conta publicada
  // e estimativa do órgão são "Conta, não medição". Afirmação de fornecedor fica fora.
  function tipoGrafico(tipo) {
    if (tipo === 'simulação') return 'simulado';
    if (tipo === 'rua') return 'medido';
    if (tipo === 'registro') return 'registro';
    if (tipo === 'modelo estatístico') return 'modelo';
    if (tipo === 'conta do projeto' || tipo === 'conta publicada' || tipo === 'estimativa do órgão') return 'conta';
    throw new Error('tipo fora dos gráficos: ' + tipo);
  }
  function marcaDoItem(item) {
    var m = item.marcacao + (item.sobre ? ' sobre ' + item.sobre : '');
    return item.marcacaoValor && item.marcacaoValor !== item.marcacao ? m + '; valor da barra: ' + item.marcacaoValor : m;
  }
  function numero(v) { return typeof v === 'number' && isFinite(v); }
  function achar(listaDeDados, id, onde) {
    var x = (listaDeDados || []).filter(function (g) { return g.id === id; })[0];
    if (!x) throw new Error(onde + ' sem o id ' + id);
    return x;
  }
  // "Outros (por subtração)" e "Eventos especiais e outros" viram "Outros", em cinza, como a pizza pede; o nome
  // de antes vai para a nota embaixo do gráfico.
  function ehOutros(nome) { return /^outros\b/i.test(nome) || /\be outros$/i.test(nome); }

  // O ano entra depois da fonte, a não ser que a fonte já traga o ano do dado
  function fonteComAno(fonte, ano) {
    var a = /\d{4}/.exec(String(ano || ''));
    return !ano || (a && String(fonte).indexOf(a[0]) >= 0) ? fonte : fonte + ', ' + ano;
  }

  function pizza(id) {
    return {
      tipo: 'pizza', origem: id,
      montar: function (dados) {
        var p = achar(dados.pizzas, id, 'pizzas'), notas = [];
        var fatias = p.fatias.map(function (f) {
          if (!ehOutros(f.nome)) return { nome: f.nome, valor: f.valor, marcacao: f.marcacao };
          notas.push('Outros: ' + f.nome.replace(/^outros\s*/i, '').replace(/^\((.*)\)$/, '$1') + '.');
          return { nome: 'Outros', valor: f.valor, marcacao: f.marcacao };
        });
        return {
          funcao: 'pizza', series: fatias,
          opcoes: { titulo: p.titulo, base: p.base, fonte: fonteComAno(p.fonte, p.ano), simulado: false },
          nota: [p.ressalva].concat(/\bOutros\b/.test(p.ressalva || '') ? [] : notas).join(' ')
        };
      }
    };
  }

  // Barras do estudo: com faixa (ponto no centro, traço de um estudo a outro) ou só o valor.
  // Item sem número (NÃO ENCONTRADO) fica fora do desenho e entra na nota.
  function deBarras(id, funcao, extra) {
    return {
      tipo: funcao, origem: id,
      montar: function (dados) {
        var g = achar(dados.barras, id, 'barras'), fora = [];
        var series = [];
        g.itens.forEach(function (i) {
          var temFaixa = numero(i.de) && numero(i.ate);
          if (!numero(i.valor) && !temFaixa) { fora.push(i.nome + ' (' + (i.texto ? i.texto + ', ' : '') + i.marcacao + ')'); return; }
          var s = { nome: i.nome, tipo: tipoGrafico(i.tipo || g.tipo), marcacao: marcaDoItem(i) };
          if (funcao === 'barras') { s.valor = i.valor; s.casas = casasDoDado(i.valor); }
          else {
            if (numero(i.valor)) s.media = i.valor;
            if (temFaixa) s.ic = [i.de, i.ate];
            s.casas = Math.max(casasDoDado(i.valor || 0), casasDoDado(i.de || 0), casasDoDado(i.ate || 0));
          }
          series.push(s);
        });
        var opcoes = { titulo: g.titulo, unidade: g.unidade, casas: 0 };
        for (var k in extra) if (proprio.call(extra, k)) opcoes[k] = extra[k];
        return {
          funcao: funcao, series: series, opcoes: opcoes,
          nota: [g.ressalva].concat(fora.length ? ['Fora do gráfico: ' + fora.join('; ') + '.'] : []).filter(Boolean).join(' ')
        };
      }
    };
  }

  var FAIXA_ESTUDOS = { ponto: 'valor escolhido', traco: 'de um estudo a outro', item: 'Medida' };

  var GRAFICOS = {
    'pizza-i880': pizza('i880'),
    'pizza-fhwa-eua': pizza('fhwa-eua'),
    'pizza-inglaterra': pizza('inglaterra'),
    'pizza-cet-panes': pizza('cet-panes'),
    'pizza-frota-brasil': pizza('frota-brasil'),
    'pizza-frota-es': pizza('frota-es'),
    // No semáforo: dois elos da cadeia na mesma base (% do atraso no semáforo). Não é pizza: são faixas de uma conta.
    'no-semaforo': {
      tipo: 'faixas', origem: 'fatiaDoFoco.elos',
      montar: function (dados) {
        var f = dados.fatiaDoFoco, elos = {};
        f.elos.forEach(function (e) { elos[e.id] = e; });
        var series = [
          ['arranque-no-semaforo', 'Tirar todo o tempo perdido no arranque'],
          ['aviso-no-semaforo', 'Aviso ao primeiro da fila, em todos os carros']
        ].map(function (par) {
          var e = elos[par[0]];
          if (!e) throw new Error('fatiaDoFoco sem o elo ' + par[0]);
          return { nome: par[1], ic: [e.de, e.ate], tipo: tipoGrafico(e.tipo || 'conta do projeto'), marcacao: marcaDoItem(e) };
        });
        return {
          funcao: 'faixas', series: series,
          opcoes: { titulo: 'Quanto da espera no semáforo cada mudança tira (% do atraso no semáforo)', unidade: '%', casas: 0, traco: 'do cruzamento folgado ao saturado', item: 'Mudança' },
          nota: 'Fonte: ' + f.fonte + '. ' + f.lugar + '.'
        };
      }
    },
    'tempo-de-viagem': deBarras('tempo-de-viagem', 'faixas', { ponto: FAIXA_ESTUDOS.ponto, traco: FAIXA_ESTUDOS.traco, item: FAIXA_ESTUDOS.item }),
    'cobranca': deBarras('cobranca', 'faixas', { ponto: 'valor', traco: 'faixa da fonte', item: 'Cidade' }),
    'batidas': deBarras('batidas', 'faixas', { ponto: 'valor', traco: 'faixa da fonte', item: 'Medida' }),
    'semaforo-em-rede': deBarras('semaforo-em-rede', 'barras', {}),
    'pontos-de-conflito': deBarras('pontos-de-conflito', 'barras', {}),
    'verde-util': deBarras('verde-util', 'barras', { melhor: 'mais' }),
    // Capacidade da entrada da rotatória conforme o anel: duas fórmulas, uma linha cada (mesma régua, um eixo só)
    'rotatoria-capacidade': {
      tipo: 'linhas', origem: 'rotatoria-capacidade',
      montar: function (dados) {
        var g = achar(dados.barras, 'rotatoria-capacidade', 'barras'), porSerie = {}, ordem = [];
        g.itens.forEach(function (i) {
          if (!porSerie[i.serie]) { porSerie[i.serie] = []; ordem.push(i.serie); }
          porSerie[i.serie].push([i.fluxoNoAnel, i.valor]);
        });
        return {
          funcao: 'linhas',
          series: ordem.map(function (s) { return { nome: s, pontos: porSerie[s], tipo: tipoGrafico(g.tipo) }; }),
          opcoes: { titulo: g.titulo, unidadeX: 'ucp/h no anel', unidadeY: 'ucp/h', casas: 0, casasX: 0 },
          nota: g.ressalva
        };
      }
    }
  };

  // { svg, tabela, nota } de um gráfico, na largura pedida
  function desenhar(nome, dados, Graficos, largura) {
    var G = GRAFICOS[nome];
    if (!G) throw new Error('gráfico desconhecido: ' + nome);
    var g = G.montar(dados), o = {};
    for (var k in g.opcoes) if (proprio.call(g.opcoes, k)) o[k] = g.opcoes[k];
    if (largura > 0) o.largura = largura;
    var out = Graficos[g.funcao](g.series, o);
    return { svg: out.svg, tabela: out.tabela, nota: g.nota };
  }

  // Cada gráfico roda sozinho: se um dado quebrar, só aquele fica com o texto de reserva escrito na página.
  function desenharGraficos(doc, dados, Graficos, aoErrar) {
    if (!dados || !Graficos) return 0;
    var n = 0;
    lista(doc, '[data-causas]').forEach(function (el) {
      var nome = el.getAttribute('data-causas');
      try {
        var w = el.clientWidth;
        var g = desenhar(nome, dados, Graficos, w > 0 ? Math.max(280, Math.min(760, w)) : undefined);
        // a tabela fica fechada, para a página não dobrar de tamanho; aberta, rola de lado no celular
        el.innerHTML = g.svg + '<details class="tabela-causas"><summary>Ver os números em tabela</summary><div class="rolagem">' + g.tabela + '</div></details>';
        lista(doc, '[data-nota-de]').forEach(function (p) {
          if (p.getAttribute('data-nota-de') === nome) p.textContent = g.nota;
        });
        n++;
      } catch (e) {
        if (typeof aoErrar === 'function') aoErrar(nome, e);
      }
    });
    return n;
  }

  // ---------------------------------------------------------------- o que falta no Brasil
  // Cada item é uma lacuna (NÃO ENCONTRADO). O número achado lá fora, no texto, vem marcado com a própria marcação.
  function marcarAchados(texto, achados) {
    var pedacos = [], resto = String(texto || '');
    var marcas = (achados || []).map(function (a) { return { a: a, i: resto.indexOf(a.trecho) }; })
      .filter(function (x) { return x.i >= 0; }).sort(function (x, y) { return x.i - y.i; });
    var pos = 0;
    marcas.forEach(function (x) {
      if (x.i < pos) return;
      pedacos.push(esc(resto.slice(pos, x.i)));
      pedacos.push('<span class="achado">' + esc(x.a.trecho) + '</span> <span class="marca">' +
        esc(x.a.marcacao + (x.a.sobre ? ' sobre ' + x.a.sobre : '')) + '</span>');
      pos = x.i + x.a.trecho.length;
    });
    pedacos.push(esc(resto.slice(pos)));
    return pedacos.join('');
  }
  function listaFalta(dados) {
    return (dados.faltaNoBrasil || []).map(function (item) {
      var noTitulo = (item.achados || []).filter(function (a) { return String(item.titulo).indexOf(a.trecho) >= 0; });
      var noTexto = (item.achados || []).filter(function (a) { return noTitulo.indexOf(a) < 0; });
      return '<li><strong>' + marcarAchados(item.titulo, noTitulo) + '</strong>' +
        // o texto que começa com maiúscula é outra frase; o que começa com minúscula continua o título
        (item.texto ? (/^[A-ZÀ-Ý]/.test(item.texto) ? '. ' : ' ') + marcarAchados(item.texto, noTexto) : '') +
        ' <span class="marca">' + esc(item.marcacao) + '</span></li>';
    }).join('');
  }

  // ---------------------------------------------------------------- montar
  function montar(janela) {
    janela = janela || {};
    var doc = janela.document, dados = janela.CausasDados, erros = [];
    function avisar(nome, e) {
      erros.push(nome + ': ' + (e && e.message));
      if (janela.console && janela.console.warn) janela.console.warn('o que trava, ' + nome + ':', e);
    }
    function passo(nome, fn) { try { fn(); } catch (e) { avisar(nome, e); } }
    if (!dados) return { erros: erros }; // sem causas-dados.js, fica o texto escrito na página
    passo('números', function () { preencherNumeros(doc, dados); });
    passo('gráficos', function () { desenharGraficos(doc, dados, janela.Graficos, function (nome, e) { avisar('gráfico ' + nome, e); }); });
    passo('o que falta', function () {
      var ul = doc && doc.querySelector ? doc.querySelector('[data-falta]') : null;
      if (ul) ul.innerHTML = listaFalta(dados);
    });
    return { erros: erros };
  }

  return {
    ler: ler, marcacaoDe: marcacaoDe, formatar: formatar, preencherNumeros: preencherNumeros,
    GRAFICOS: GRAFICOS, tipoGrafico: tipoGrafico, desenhar: desenhar, desenharGraficos: desenharGraficos, listaFalta: listaFalta, montar: montar
  };
});
