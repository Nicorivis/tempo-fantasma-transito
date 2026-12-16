/* Menu único do site: a lista de páginas e o menu que cada página monta no cabeçalho.
   junto.js lê esta mesma lista para as telas de tudo.html: uma lista só para o site inteiro.
   Sem JS, o <nav> escrito na página continua valendo. */
(function (raiz, fabrica) {
  'use strict';
  var M = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = M;
  else raiz.Menu = M;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var GRUPOS = ['Ler', 'Experimentar', 'Medir', 'Sobre'];

  // rota: o nome da tela em tudo.html (tudo.html#rota). foraDoTudo: página que abre sozinha, fora de tudo.html.
  var PAGINAS = [
    { rota: 'artigo', arquivo: 'artigo.html', titulo: 'O artigo', grupo: 'Ler', foraDoTudo: true },
    { rota: 'numeros', arquivo: 'numeros.html', titulo: 'Os números', grupo: 'Ler' },
    { rota: 'causas', arquivo: 'causas.html', titulo: 'O que trava', grupo: 'Ler' },
    { rota: 'semaforo', arquivo: 'cruzamento.html', titulo: 'No semáforo', grupo: 'Experimentar' },
    { rota: 'pico', arquivo: 'pico.html', titulo: 'No pico', grupo: 'Experimentar' },
    { rota: 'cruzamento', arquivo: 'duas-vias.html', titulo: 'No cruzamento', grupo: 'Experimentar' },
    { rota: 'ramos', arquivo: 'ramos.html', titulo: 'Muitos ramos', grupo: 'Experimentar' },
    { rota: 'rotatoria', arquivo: 'rotatoria.html', titulo: 'Na rotatória', grupo: 'Experimentar' },
    { rota: 'avenida', arquivo: 'avenida.html', titulo: 'Na avenida', grupo: 'Experimentar' },
    { rota: 'fila-dupla', arquivo: 'fila-dupla.html', titulo: 'Fila dupla', grupo: 'Experimentar' },
    { rota: 'estrada', arquivo: 'estrada.html', titulo: 'Na estrada', grupo: 'Experimentar' },
    { rota: 'gargalo', arquivo: 'gargalo.html', titulo: 'No gargalo', grupo: 'Experimentar' },
    { rota: 'corredor', arquivo: 'corredor.html', titulo: 'No corredor', grupo: 'Experimentar' },
    { rota: 'sinal-ajusta', arquivo: 'sinal-ajusta.html', titulo: 'Semáforo que se ajusta', grupo: 'Experimentar' },
    { rota: 'cronometro', arquivo: 'cronometro.html', titulo: 'Cronômetro de campo', grupo: 'Medir' },
    { rota: 'camera', arquivo: 'camera.html', titulo: 'Câmera real', grupo: 'Medir' },
    { rota: 'tecnica', arquivo: 'index.html', titulo: 'Versão técnica', grupo: 'Sobre' },
    { rota: 'mapa', arquivo: 'mapa.html', titulo: 'Mapa', grupo: 'Sobre' },
    { rota: 'fontes', arquivo: 'fontes.html', titulo: 'Fontes', grupo: 'Sobre', foraDoTudo: true }
  ];

  function el(doc, tag, attrs, texto) {
    var e = doc.createElement(tag);
    for (var n in attrs) if (Object.prototype.hasOwnProperty.call(attrs, n)) e.setAttribute(n, attrs[n]);
    if (texto) e.textContent = texto;
    return e;
  }

  // Troca o <nav class="menu"> (ou o <nav class="topo"> das páginas de hoje) pelo menu único.
  // Telas largas: os quatro grupos à vista. Abaixo de 820 px (comum.css): só o botão "Menu", que abre a lista.
  function montar(doc, rotaAtual) {
    var velho = doc.querySelector('nav.menu') || doc.querySelector('nav.topo');
    if (!velho || !velho.parentNode) return null;
    var nav = el(doc, 'nav', { 'class': 'menu', 'aria-label': 'Páginas do projeto' });
    var botao = el(doc, 'button', { type: 'button', 'class': 'menu-botao', 'aria-expanded': 'false', 'aria-controls': 'menu-lista' }, 'Menu');
    var lista = el(doc, 'div', { id: 'menu-lista', 'class': 'menu-lista' });
    GRUPOS.forEach(function (g) {
      var bloco = el(doc, 'div', { 'class': 'menu-grupo' });
      var nome = el(doc, 'span', { 'class': 'menu-grupo-nome', id: 'menu-grupo-' + g.toLowerCase() }, g);
      var ul = el(doc, 'ul', { 'aria-labelledby': 'menu-grupo-' + g.toLowerCase() });
      PAGINAS.forEach(function (p) {
        if (p.grupo !== g) return;
        var a = el(doc, 'a', { href: p.arquivo }, p.titulo);
        if (p.rota === rotaAtual) a.setAttribute('aria-current', 'page');
        var li = el(doc, 'li', {});
        li.appendChild(a);
        ul.appendChild(li);
      });
      bloco.appendChild(nome);
      bloco.appendChild(ul);
      lista.appendChild(bloco);
    });
    nav.appendChild(botao);
    nav.appendChild(lista);

    function abrir(sim) { botao.setAttribute('aria-expanded', sim ? 'true' : 'false'); }
    botao.addEventListener('click', function () { abrir(botao.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || botao.getAttribute('aria-expanded') !== 'true') return;
      abrir(false);
      botao.focus();
    });

    velho.parentNode.replaceChild(nav, velho);
    return nav;
  }

  return { GRUPOS: GRUPOS, PAGINAS: PAGINAS, montar: montar };
});
