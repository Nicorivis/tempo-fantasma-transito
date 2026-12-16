/* Glossário único do site. Cada <dfn data-termo="chave"> vira um botão que mostra a definição ali mesmo.
   Sem JS, o <dfn> continua como texto. Teclado: Enter ou espaço abre; Esc ou "Fechar" fecha e devolve o foco ao termo. */
(function (raiz, fabrica) {
  'use strict';
  var G = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = G;
  else raiz.Glossario = G;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TERMOS = {
    'tempo-fantasma': {
      termo: 'Tempo fantasma',
      definicao: 'O atraso em cadeia quando o semáforo abre: cada motorista espera o da frente andar para então reagir, e essas demoras se somam ao longo da fila.'
    },
    onda: {
      termo: 'Onda de freada',
      definicao: 'Uma freada que passa de carro em carro para trás e cresce no caminho, até a fila quase parar na estrada sem motivo aparente.'
    },
    conectado: {
      termo: 'Carro conectado',
      definicao: 'Carro que recebe pelo rádio a posição e a velocidade dos carros da frente quase na hora, sem precisar ver o da frente andar ou frear.'
    },
    autonomo: {
      termo: 'Carro autônomo',
      definicao: 'Carro que dirige sozinho. Sem conexão com os outros, ele também precisa ver o carro da frente andar antes de reagir.'
    },
    aviso: {
      termo: 'Aviso',
      definicao: 'Alerta que só conta o que já aconteceu: o sinal abriu, o carro da frente andou, a velocidade caiu à frente. Nunca manda avançar; quem decide é o motorista. Não pede para olhar nem mexer no celular.'
    },
    sorteio: {
      termo: 'Sorteio',
      definicao: 'Um "dia" de simulação: o computador sorteia quem está distraído, quem reage devagar e a que hora cada carro chega. Muitos sorteios mostram quanto o resultado varia.'
    },
    faixa: {
      termo: 'Faixa de incerteza',
      definicao: 'O intervalo em volta da média dos dias sorteados (ou das medições) onde o resultado provavelmente está. Por isso um resultado nunca aparece como um número só.'
    },
    medido: {
      termo: 'Medido na rua',
      definicao: 'Número tirado de trânsito de verdade (trajetórias gravadas, sensores, cronômetro de campo), sempre com a fonte ao lado. Resultado de pista de teste ou de simulação não entra aqui.'
    },
    simulado: {
      termo: 'Simulado',
      definicao: 'Número do simulador, com carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.'
    },
    marcacao: {
      termo: 'Marcação de evidência',
      definicao: 'O selo ao lado de cada número que diz de onde ele vem, como CONFIRMADO (texto), SÓ TRECHO, ESTIMATIVA ou HIPÓTESE. Afirmação de fornecedor não é teste independente.'
    },
    queda: {
      termo: 'Queda de capacidade',
      definicao: 'Num gargalo de rodovia, depois que a fila se forma, passam menos carros por hora do que passavam logo antes, com o trânsito ainda andando. Foi medida na rua em vários gargalos, mas não em todos.'
    },
    acc: {
      termo: 'ACC (piloto automático adaptativo)',
      definicao: 'O controle de cruzeiro adaptativo que já vem em muitos carros: segue o carro da frente mantendo uma distância. Testes em pista (Gunter e outros, 2019) relatam que, em fila, ele pode aumentar as ondas de freada em vez de amortecer.'
    }
  };

  var contador = 0;

  function el(doc, tag, attrs, texto) {
    var e = doc.createElement(tag);
    for (var n in attrs) if (Object.prototype.hasOwnProperty.call(attrs, n)) e.setAttribute(n, attrs[n]);
    if (texto) e.textContent = texto;
    return e;
  }

  function caixaDe(doc, botao) { return doc.getElementById(botao.getAttribute('aria-controls')); }

  function fechar(doc, botao, devolverFoco) {
    var caixa = caixaDe(doc, botao);
    if (caixa) caixa.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    if (devolverFoco) botao.focus();
  }

  function abrir(doc, botao) {
    Array.prototype.forEach.call(doc.querySelectorAll('button.termo[aria-expanded="true"]'), function (b) { if (b !== botao) fechar(doc, b, false); });
    var caixa = caixaDe(doc, botao);
    caixa.hidden = false;
    botao.setAttribute('aria-expanded', 'true');
    caixa.focus();
  }

  function ligar(doc) {
    var dfns = doc.querySelectorAll('dfn[data-termo]');
    for (var i = 0; i < dfns.length; i++) ligarUm(doc, dfns[i]);
  }

  function ligarUm(doc, dfn) {
    var chave = dfn.getAttribute('data-termo');
    if (!Object.prototype.hasOwnProperty.call(TERMOS, chave) || dfn.querySelector('button.termo') || !dfn.parentNode) return;
    var t = TERMOS[chave], id = 'termo-' + chave + '-' + (++contador);
    var botao = el(doc, 'button', { type: 'button', 'class': 'termo', 'aria-expanded': 'false', 'aria-controls': id }, dfn.textContent);
    dfn.textContent = '';
    dfn.appendChild(botao);

    // A definição fica logo depois do termo, dentro do mesmo parágrafo: <span>, para não quebrar o <p>.
    var caixa = el(doc, 'span', { id: id, 'class': 'termo-definicao', role: 'dialog', 'aria-label': 'Definição: ' + t.termo, tabindex: '-1' });
    caixa.hidden = true;
    caixa.appendChild(el(doc, 'strong', {}, t.termo));
    caixa.appendChild(doc.createTextNode(': ' + t.definicao + ' '));
    var botaoFechar = el(doc, 'button', { type: 'button', 'class': 'termo-fechar' }, 'Fechar');
    caixa.appendChild(botaoFechar);
    dfn.parentNode.insertBefore(caixa, dfn.nextSibling);

    botao.addEventListener('click', function () {
      if (botao.getAttribute('aria-expanded') === 'true') fechar(doc, botao, false);
      else abrir(doc, botao);
    });
    botaoFechar.addEventListener('click', function () { fechar(doc, botao, true); });
    function esc(ev) {
      if (ev.key !== 'Escape' || botao.getAttribute('aria-expanded') !== 'true') return;
      ev.preventDefault();
      fechar(doc, botao, true);
    }
    caixa.addEventListener('keydown', esc);
    botao.addEventListener('keydown', esc);
  }

  return { TERMOS: TERMOS, ligar: ligar };
});
