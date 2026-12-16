/* Ícones próprios do projeto, desenhados aqui em SVG: sem biblioteca de fora e sem licença a conferir.
   Grade de 24x24, só traço, na cor do texto em volta (currentColor). Nenhuma cor fixa. */
(function (raiz, fabrica) {
  'use strict';
  var I = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = I;
  else raiz.Icones = I;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DESENHOS = {
    semaforo: '<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="7" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="17" r="1.5"/>',
    carro: '<path d="M5 17H3v-4l2.5-5h13l2.5 5v4h-2"/><path d="M3 13h18M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    moto: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M5 17l4-6h5l5 6M14 11l2-5h3M9 11L8 8H5"/>',
    onibus: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M8 15h.01M16 15h.01M7 18v3M17 18v3"/>',
    celular: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    conectado: '<path d="M4.5 10a11 11 0 0 1 15 0M7.5 13.5a6.5 6.5 0 0 1 9 0"/><circle cx="12" cy="18" r="1.5"/>',
    onda: '<path d="M2 12c1.7-4 3.3-4 5 0s3.3 4 5 0 3.3-4 5 0 3.3 4 5 0"/>',
    medido: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    simulado: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    fonte: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/>',
    autonomo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 14v7M10 12H3M14 12h7"/>'
  };
  var NOMES = ['semaforo', 'carro', 'moto', 'onibus', 'celular', 'conectado', 'onda', 'medido', 'simulado', 'fonte', 'relogio', 'alerta', 'autonomo'];

  function escapar(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Sem rótulo: enfeite ao lado de um texto, escondido do leitor de tela. Com rótulo: imagem com nome.
  function svg(nome, rotulo) {
    if (!Object.prototype.hasOwnProperty.call(DESENHOS, nome)) throw new Error('ícone desconhecido: ' + nome);
    var temRotulo = rotulo !== undefined && rotulo !== null && String(rotulo) !== '';
    return '<svg class="icone" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" ' +
      (temRotulo ? 'role="img">' + '<title>' + escapar(rotulo) + '</title>' : 'aria-hidden="true">') +
      DESENHOS[nome] + '</svg>';
  }

  return { NOMES: NOMES, svg: svg };
});
