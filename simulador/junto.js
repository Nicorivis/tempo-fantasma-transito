/* Ponte entre a página única (tudo.html) e as páginas que ela mostra.
   Dentro de tudo.html: esconde o menu de cada página e troca de tela quando alguém clica num link entre elas.
   Aberta sozinha, a página continua igual; só o item atual do menu fica à vista no celular. */
(function (raiz, fabrica) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var J = fabrica(node ? require('./menu.js') : raiz.Menu); // no navegador, menu.js vem antes deste arquivo
  if (node) module.exports = J;
  else { raiz.Junto = J; J.ligar(raiz); }
})(typeof self !== 'undefined' ? self : this, function (Menu) {
  'use strict';

  var NOME = 'tela-tempo-fantasma'; // nome dos quadros de tudo.html
  var PADRAO = 'semaforo';
  // Telas de tudo.html: as páginas do menu único, menos as que abrem sozinhas (artigo e Fontes).
  var ROTAS = {};
  var SOZINHAS = []; // arquivos das páginas que abrem sozinhas
  ((Menu && Menu.PAGINAS) || []).forEach(function (p) { if (p.foraDoTudo) SOZINHAS.push(p.arquivo); else ROTAS[p.rota] = p.arquivo; });

  function existe(rota) { return Object.prototype.hasOwnProperty.call(ROTAS, rota); }

  // '#pico' -> 'pico'; endereço desconhecido -> tela inicial
  function rotaDoHash(hash) {
    var r = String(hash || '').replace(/^#/, '');
    return existe(r) ? r : PADRAO;
  }

  // Link entre páginas do simulador -> rota. Qualquer outro link -> null.
  function rotaDe(href) {
    var m = /^(?:\.\/)?([a-z-]+\.html)(?:#([\w-]*))?$/.exec(String(href || ''));
    if (!m) return null;
    if (m[1] === 'tudo.html') return m[2] ? (existe(m[2]) ? m[2] : null) : PADRAO;
    for (var r in ROTAS) if (ROTAS[r] === m[1]) return r;
    return null;
  }

  // Link para uma página que abre sozinha (artigo, Fontes)? Ela toma a aba inteira, por cima de tudo.html.
  function abreSozinha(href) {
    var m = /^(?:\.\/)?([a-z-]+\.html)(?:#[\w-]*)?$/.exec(String(href || ''));
    return !!m && SOZINHAS.indexOf(m[1]) >= 0;
  }

  // Navegador continua chamando requestAnimationFrame em quadro escondido. Aqui os pedidos esperam a tela voltar.
  function pausarEscondida(janela) {
    var pedir = janela.requestAnimationFrame.bind(janela), cancelar = janela.cancelAnimationFrame.bind(janela);
    var visivel = true, espera = {}, n = 0;
    janela.requestAnimationFrame = function (fn) {
      if (visivel) return pedir(fn);
      espera[--n] = fn; // número negativo: não se confunde com os do navegador
      return n;
    };
    janela.cancelAnimationFrame = function (id) { if (id < 0) delete espera[id]; else cancelar(id); };
    janela.addEventListener('message', function (e) {
      if (e.source !== janela.parent || !e.data || typeof e.data.visivel !== 'boolean') return;
      visivel = e.data.visivel;
      if (!visivel) return;
      var fila = espera; espera = {};
      Object.keys(fila).forEach(function (id) { pedir(fila[id]); });
    });
  }

  // Cronômetro ao lado da simulação (tela larga de tudo.html). 'sim' ou 'nao': escolha guardada pelo botão.
  // Sem escolha, só abre ao lado depois que a pessoa usou o Medir: quem chega pela primeira vez vê só a simulação.
  function querLado(guardado, viuMedir) {
    if (guardado === 'sim') return true;
    if (guardado === 'nao') return false;
    return !!viuMedir;
  }

  // Celular: o menu do topo vira uma linha só, que rola de lado. Deixa o item da página atual no meio da linha.
  function centrarMenu(nav, atual) {
    if (!nav || !atual) return;
    var n = nav.getBoundingClientRect(), a = atual.getBoundingClientRect();
    nav.scrollLeft = Math.max(0, nav.scrollLeft + (a.left + a.width / 2) - (n.left + n.width / 2));
  }

  function ligar(janela) {
    var doc0 = janela.document;
    if (doc0 && doc0.querySelector && (janela.parent === janela || janela.name !== NOME)) {
      var centrar = function () { var nav = doc0.querySelector('.topo'); centrarMenu(nav, nav && nav.querySelector('[aria-current="page"]')); };
      if (doc0.readyState === 'loading') doc0.addEventListener('DOMContentLoaded', centrar); else centrar();
    }
    // Outra moldura qualquer (por exemplo, a do site que hospeda a página) não conta: o menu precisa continuar.
    if (!janela.document || janela.parent === janela || janela.name !== NOME) return;
    var doc = janela.document;
    pausarEscondida(janela);
    doc.documentElement.classList.add('junto');
    var estilo = doc.createElement('style');
    estilo.textContent = '.junto .topo{display:none}';
    doc.head.appendChild(estilo);
    doc.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!a || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var href = a.getAttribute('href'), rota = rotaDe(href);
      if (rota) {
        ev.preventDefault();
        janela.parent.postMessage({ irPara: rota }, '*'); // só o nome da tela; nada sigiloso
      } else if (href.charAt(0) !== '#' && !a.target) {
        if (abreSozinha(href)) a.target = '_top'; // artigo e Fontes: na mesma aba, no lugar de tudo.html
        else { a.target = '_blank'; a.rel = 'noopener'; } // outro site não cabe aqui dentro
      }
    });
  }

  return { NOME: NOME, ROTAS: ROTAS, PADRAO: PADRAO, rotaDoHash: rotaDoHash, rotaDe: rotaDe, abreSozinha: abreSozinha, querLado: querLado, centrarMenu: centrarMenu, ligar: ligar };
});
