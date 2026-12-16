/* Tela "Os números": mostra simulador/numeros-resultados.js, gerado por experimentos-numeros.js. Não calcula nada. */
(function (raiz) {
  'use strict';
  var PARTES = [25, 50, 75, 100], COR = { aviso: 'var(--aviso)', conectados: 'var(--conec)' }, NOME = { aviso: 'Aviso', conectados: 'Conectados' };
  var PADRAO = { semaforo: 'v30', cruzamento: 'vg2', corredor: 'ondaVerde', estrada: 'muitoPesado', avenida: 'q600' };
  var ONDE = {
    semaforo: 'No semáforo', cruzamento: 'No cruzamento, com alguém avançando o vermelho', corredor: 'Em três semáforos seguidos',
    estrada: 'Na estrada, com trânsito denso', avenida: 'Na avenida do dia a dia'
  };
  // [por que muda, quando não adianta]
  var TEXTO = {
    semaforo: [
      'Na fila, cada motorista só sai quando vê o da frente andar. Esses atrasos se somam até o fim da fila. O aviso corrige quem estava no celular. O carro conectado sai quase junto com o da frente, quando o da frente também é conectado. Por isso o ganho cresce muito quando quase todos têm.',
      'Com a rua cheia depois do sinal, ninguém tem para onde ir: a ajuda não muda nada. E, quando ninguém está distraído, o aviso quase não tem o que corrigir. Os números principais supõem o aviso chegando na hora; escolha “aviso chegando 2 s depois” para ver o que sobra com a demora medida em Hamburgo.'
    ],
    cruzamento: [
      'Aqui a ajuda aumenta o risco. Quem sai mais rápido no verde entra no cruzamento antes, quando alguém que avançou o vermelho ainda pode estar passando. Mais tempo com todos os sinais fechados deixa esse carro sair.',
      'A ajuda não protege de quem avança o sinal. Por isso ela nunca manda avançar, e o tempo com todos os sinais fechados precisa ser conferido antes.'
    ],
    corredor: [
      'Com ajuda, mais carros passam no primeiro verde, e quem passa cedo encontra o próximo sinal ainda aberto. Mesmo assim, acertar os sinais entre si vale mais que qualquer ajuda dentro do carro.',
      'Com os sinais desencontrados, o carro para no seguinte com ou sem ajuda: as paradas não mudam.'
    ],
    estrada: [
      'Com muitos carros perto uns dos outros, cada motorista erra um pouco a distância e demora um pouco para reagir. Uma freada pequena passa para trás maior do que veio, até alguém quase parar, sem nada na pista. O carro conectado sabe na hora o que os carros da frente fazem e não erra a estimativa: a freada morre nele.',
      'O aviso no celular toca quando a velocidade cai à frente, como os alertas de fim de fila de verdade, e só cerca de 1 em 5 motoristas avisados reage (estimativa de um estudo com caminhões nos EUA). O aviso antigo, que esperava a freada forte de um carro, quase nunca disparava neste trânsito. O tamanho do ganho do aviso e dos conectados depende do modelo, e este é otimista com os conectados: na rua o carro conectado também erra.'
    ],
    avenida: [
      'Na avenida, a demora vem do sinal fechado, do ônibus parado na faixa e de andar atrás dos outros. A ajuda só mexe na largada e na distância entre os carros. Por isso o ganho, em proporção, é menor que num semáforo sozinho. O carro conectado do modelo também dirige sozinho, mais perto do da frente; escolha “conectado só com a informação” para ver o ganho sem essa automação.',
      'O aviso não tira o ônibus da faixa nem abre o sinal. Se ele chega 2 s depois do verde, sobra menos ganho (escolha “aviso chegando 2 s depois”).'
    ]
  };
  // Medido em rua. Origem de cada linha: docs/dados (ngsim-semaforo, hamburgo, prf) e nota de pesquisa 24.
  var RUA = [
    ['Atraso de cada carro para sair depois do da frente', '1,0 s', 'Los Angeles e Atlanta, trajetórias gravadas em 2005 e 2006 (NGSIM), conta nossa'],
    ['Saídas com mais de 2 s de atraso sobre o da frente', '10% e 22%', 'Los Angeles e Atlanta (NGSIM), conta nossa'],
    ['Carros que passam por hora de verde, em cada faixa', '1.744 e 1.498', 'Los Angeles e Atlanta (NGSIM), conta nossa'],
    ['Demora para a troca do sinal aparecer nos dados públicos da cidade', '2,0 s', 'Hamburgo, 2026, mediana, conta nossa'],
    ['Batidas traseiras em rodovias federais do Brasil', '28.328', 'PRF, 2024 e 2025: 19,4% dos acidentes, com 1.318 mortos'],
    ['Quem passa no vermelho, a cada mil veículos', '4,8', 'Um cruzamento do Rio, uma hora de gravação. Só ordem de grandeza']
  ];

  function num(x, c) {
    c = c || 0;
    var s = Math.abs(x) < 0.5 * Math.pow(10, -c) ? (0).toFixed(c) : x.toFixed(c);
    return s.replace('.', ',').replace('-', '−');
  }
  function sinal(x, c) { return (Number(x.toFixed(c)) > 0 ? '+' : '') + num(x, c); }
  function criar(tag, texto, classe) {
    var e = document.createElement(tag);
    if (texto !== undefined) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  }
  function svg(tag, at, texto) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); });
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function linha(celulas) { var tr = criar('tr'); celulas.forEach(function (c) { tr.appendChild(c); }); return tr; }
  function cab(texto, sub) { var th = criar('th', texto); th.scope = 'row'; if (sub) th.appendChild(criar('small', sub)); return th; }
  function unidade(m) { return m.unidade === 's' ? ' s' : ''; }
  // Unidade de uma diferença: "−16,2 carros", não "−16,2 de 39"; de uma porcentagem, "−34,7 pontos".
  // Espaço que não quebra: o número não fica longe da unidade.
  function unidadeDif(m) { return '\u00a0' + (m.unidade === 'de 39' ? 'carros' : m.unidade === '%' ? 'pontos' : m.unidade); }
  // Valor com a unidade escrita: "36,7 de 39", "14,4 carros", "138 s", "34,7%".
  function valor(x, m, casas) { return num(x, casas === undefined ? m.casas : casas) + (m.unidade === '%' ? '%' : ' ' + m.unidade); }
  // Uma casa decimal a mais quando a mudança sumiria no arredondamento.
  function casasDe(m, dif) { return Math.abs(dif) < 0.5 * Math.pow(10, -m.casas) ? m.casas + 1 : m.casas; }
  // Mais uma casa quando o "entre" sairia com as duas pontas iguais ("entre −1 e −1").
  function casasDoIntervalo(m, x) { var c = casasDe(m, x.dif); return num(x.de, c) === num(x.ate, c) ? c + 1 : c; }
  function melhorou(x, m) { return m.melhor === 'mais' ? x.dif > 0 : x.dif < 0; }

  // Nunca "não dá conta em 0 de 20 dias": sem média e sem dia travado, foi o "hoje" que travou.
  function semConta(n, dias) { return n ? 'a rua não dá conta em ' + n + ' de ' + dias + ' dias' : 'dá conta nos ' + dias + ' dias, mas sem média: sem ajuda, a rua trava'; }
  function emDias(n) { return n ? 'em ' + n : 'em nenhum'; }

  // " (em 8 de cada 10 dias, entre 35,0 e 39,0)": a unidade já veio com a média, só os segundos se repetem.
  function faixaDoDia(hoje, m) {
    if (hoje.p10 === hoje.p90) return '';
    return ' (em 8 de cada 10 dias, entre ' + num(hoje.p10, m.casas) + ' e ' + num(hoje.p90, m.casas) + unidade(m).replace(' ', '\u00a0') + ')';
  }
  // `rotulo`: uma ajuda cujo efeito ainda não foi medido nunca mostra o número (hoje nenhuma casa usa).
  function frase(x, quem, m, rotulo) {
    if (rotulo) return quem + ', ' + rotulo + '.';
    if (!x) return quem + ', a rua não dá conta.';
    if (!x.claro) return quem + ', não há diferença clara.';
    var cs = casasDoIntervalo(m, x), bom = melhorou(x, m);
    return quem + ', muda ' + sinal(x.dif, cs) + unidadeDif(m) + ' (entre ' + sinal(x.de, cs) + ' e ' + sinal(x.ate, cs) + ')' +
      (bom ? ' e melhora em ' + x.melhorou + ' de cada 100 dias.' : ', para pior.');
  }

  // Fica como guarda, mesmo sem uso hoje: o gerador não grava mais `rotulos`, mas se uma ajuda voltar sem efeito
  // medido, o rótulo dela aparece no lugar do número em todas as telas que chamam rotuloDe.
  function rotuloDe(c, chave) { return (c.rotulos && c.rotulos[chave]) || null; }

  // ---------------------------------------------------------------- todos os cenários de uma situação
  // A mesma marcação das cenas (modelo-cena.js): conta do modelo; o tipo (simulação) fica no AVISO do gráfico.
  var MARCACAO = 'ESTIMATIVA (conta do modelo)';
  // Linhas da avenida que desligam um problema de cada vez (os mesmos nomes de avenida.html).
  var NOME_SEM = {
    semOnibus: 'Sem ônibus parando na faixa', semAmarelo: 'Sem a decisão de cada um no amarelo', semTrocas: 'Sem troca de faixa',
    semLaterais: 'Sem ruas laterais', semDistraidos: 'Sem motoristas distraídos'
  };
  // Séries de Graficos.faixas: cada cenário gravado da situação, como diferença para hoje, com o intervalo de 95%.
  // Ficam de fora, com o motivo: "hoje" (a base), o ACC de fábrica (fora das telas até o autor decidir a regra
  // do motorista com ACC), Fortaleza fora de "ninguém distraído" (a medida de lá já inclui os distraídos) e o cenário
  // sem média (a rua não dá conta). O ACC nem entra na lista "fora": a tela não fala dele.
  // semBase: hoje não tem média nesta situação, então nenhum cenário tem diferença para mostrar.
  function cenariosDaSituacao(R, cena, cond, medida) {
    var c = R.cenas[cena], casas = c.condicoes[cond].casas, nomes = {}, series = [], fora = [];
    var base = casas.hoje && casas.hoje[medida];
    (R.ajudas || []).forEach(function (a) { nomes[a[0]] = a[1]; });
    Object.keys(casas).forEach(function (a) {
      if (a === 'hoje' || a === 'acc50') return;
      var nome = nomes[a] || NOME_SEM[a] || a, q = casas[a] && casas[a][medida], rotulo = rotuloDe(c, a);
      if (a === 'fortaleza' && cond !== 'd0') fora.push({ chave: a, nome: nome, motivo: 'aparece só na situação com ninguém distraído, porque a medida de Fortaleza já inclui quem estava distraído' });
      else if (rotulo) fora.push({ chave: a, nome: nome, motivo: rotulo });
      else if (!q || typeof q.dif !== 'number') {
        var n = casas[a] && casas[a].saturou;
        fora.push({ chave: a, nome: nome, motivo: n ? 'sem média: a rua não dá conta em ' + n + ' de ' + c.dias + ' dias' : 'sem média: sem ajuda, a rua trava, e não há base para comparar' });
      }
      else series.push({ chave: a, nome: nome, media: q.dif, ic: [q.de, q.ate], tipo: 'simulado', marcacao: MARCACAO });
    });
    return { series: series, fora: fora, semBase: !base };
  }
  // Faixa de ganho entre modelos (estrada): o ganho nunca aparece como um número só.
  function faixaTexto(f) {
    return 'Em modelos diferentes, o ganho dos carros conectados variou de ' + f.conectados[0] + ' a ' + f.conectados[1] + ' pontos, e o do aviso, de ' + f.aviso[0] + ' a ' + f.aviso[1] + ' pontos.' + (f.ressalvaAviso ? ' ' + f.ressalvaAviso : '');
  }
  function faixaCurta(f) { return 'em modelos diferentes, de ' + f.conectados[0] + ' a ' + f.conectados[1] + ' pontos a menos'; }
  // A onda de freada só existe sem carros conectados: a tela mostra só a de hoje.
  function linhaOnda(cond) {
    var o = cond.casas.hoje.info && cond.casas.hoje.info.onda;
    if (o === null || o === undefined) return '';
    return 'Onda de freada, hoje: ' + num(o, 1) + ' km/h para trás' + (cond.rua && cond.rua.onda ? ' (na I-80: ' + num(cond.rua.onda, 1) + ' km/h)' : '') + '.';
  }
  // O mesmo número medido na rodovia real, quando há.
  function linhaRua(cond, m) {
    var r = cond.rua && cond.rua[m.chave];
    if (r === null || r === undefined) return '';
    return 'Na I-80 (EUA, 2005), ' + cond.rua.nome + ', velocidade suavizada em 1 s, só os carros que cruzam o trecho: ' + valor(r, m) + '.';
  }

  var T = {
    num: num, valor: valor, semConta: semConta, emDias: emDias, casasDoIntervalo: casasDoIntervalo, unidadeDif: unidadeDif, faixaDoDia: faixaDoDia, frase: frase,
    rotuloDe: rotuloDe, faixaTexto: faixaTexto, faixaCurta: faixaCurta, linhaOnda: linhaOnda, linhaRua: linhaRua,
    MARCACAO: MARCACAO, cenariosDaSituacao: cenariosDaSituacao
  };
  if (typeof module === 'object' && module.exports) { module.exports = T; return; }
  var R = raiz.NumerosTempoFantasma, $ = function (id) { return document.getElementById(id); };

  // ---------------------------------------------------------------- de relance
  // `q` é a casa inteira (todas as medidas); sem valor, a rua não deu conta em algum dia.
  // `rotulo`: efeito ainda não medido, sem número. Casa ausente: essa parte de carros não foi simulada nesta cena.
  function celula(q, m, titulo, dias, rotulo) {
    var td = criar('td'), x = q && q[m.chave];
    td.setAttribute('data-titulo', titulo);
    if (rotulo) { td.appendChild(criar('small', rotulo)); return td; }
    if (!q) { td.appendChild(criar('small', 'não simulado')); return td; }
    if (!x) { td.appendChild(criar('small', semConta(q.saturou, dias))); return td; }
    td.appendChild(criar('b', valor(x.media, m)));
    if (x.dif !== undefined) td.appendChild(criar('small', x.claro ? sinal(x.dif, casasDe(m, x.dif)) + unidadeDif(m) + ', ' + (melhorou(x, m) ? 'melhor' : 'pior') : 'sem diferença clara'));
    return td;
  }
  Object.keys(R.cenas).forEach(function (k) {
    var c = R.cenas[k], m = c.medidas[0], cond = c.condicoes[PADRAO[k]], q = cond.casas;
    var con = celula(q.conectados50, m, 'Metade conectada', c.dias, rotuloDe(c, 'conectados50'));
    if (c.faixaEntreModelos && c.faixaEntreModelos.medida === m.chave) con.appendChild(criar('small', faixaCurta(c.faixaEntreModelos)));
    $('relance').appendChild(linha([
      cab(ONDE[k], m.nome + '. ' + cond.nome + '.'), celula(q.hoje, m, 'Hoje', c.dias),
      celula(q.aviso50, m, 'Aviso em metade', c.dias, rotuloDe(c, 'aviso50')), con
    ]));
  });

  // ---------------------------------------------------------------- uma situação
  var est = null, G = null;
  function opcoes(sel, lista, valor) {
    sel.textContent = '';
    lista.forEach(function (o) { var e = criar('option', o[1]); e.value = o[0]; sel.appendChild(e); });
    sel.value = valor;
  }
  function trocarCena(k) {
    var c = R.cenas[k];
    est = { cena: k, cond: PADRAO[k], medida: c.medidas[0].chave, foco: null };
    opcoes($('cond'), Object.keys(c.condicoes).map(function (x) { return [x, c.condicoes[x].nome]; }), est.cond);
    opcoes($('medida'), c.medidas.map(function (m) { return [m.chave, m.nome]; }), est.medida);
    $('medida').disabled = c.medidas.length < 2;
    pintar();
  }
  function casa(tipo, p) { var q = R.cenas[est.cena].condicoes[est.cond].casas; return p ? q[tipo + p] : q.hoje; }
  // Sem número quando a casa não foi simulada ou quando o efeito ainda não foi medido (rótulo).
  function ponto(tipo, p) { var q = casa(tipo, p); return q && !rotuloDe(R.cenas[est.cena], p ? tipo + p : 'hoje') ? q[est.medida] : undefined; }
  function medida() { return R.cenas[est.cena].medidas.filter(function (m) { return m.chave === est.medida; })[0]; }
  function passoBonito(max) {
    var b = Math.pow(10, Math.floor(Math.log10(max / 4)));
    return [1, 2, 5, 10, 20].map(function (x) { return x * b; }).filter(function (x) { return max / x <= 5; })[0];
  }

  function desenhar() {
    var hoje = ponto('aviso', 0);
    $('caixa').hidden = !hoje;
    $('legendaCurva').hidden = !hoje;
    $('legendaAviso').hidden = !PARTES.some(function (p) { return ponto('aviso', p); });
    var s = $('curva'), m = medida(), W = Math.max(260, $('caixa').clientWidth - 20), estreito = W < 460;
    var H = estreito ? 260 : 330, e = { l: 48, r: estreito ? 16 : 108, t: 30, b: 48 };
    s.textContent = '';
    s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    G = null;
    if (!hoje) return;
    var v = [hoje.media];
    ['aviso', 'conectados'].forEach(function (t) { PARTES.forEach(function (p) { var q = ponto(t, p); if (q) v.push(q.media, hoje.media + q.ate); }); });
    var topo = (Math.max.apply(null, v) || 1) * 1.08, passo = passoBonito(topo), casas = passo >= 1 ? 0 : passo >= 0.1 ? 1 : 2;
    function x(p) { return e.l + (W - e.l - e.r) * p / 100; }
    function y(z) { return H - e.b - (H - e.t - e.b) * Math.max(0, z) / topo; }
    for (var g = 0; g <= topo + 1e-9; g += passo) {
      s.appendChild(svg('line', { x1: e.l, x2: W - e.r, y1: y(g), y2: y(g), stroke: 'var(--linha)', 'stroke-width': 1 }));
      s.appendChild(svg('text', { x: e.l - 8, y: y(g) + 5, 'text-anchor': 'end' }, num(g, casas)));
    }
    [0, 25, 50, 75, 100].forEach(function (p) { s.appendChild(svg('text', { x: x(p), y: H - e.b + 20, 'text-anchor': p === 100 && estreito ? 'end' : 'middle' }, p + '%')); });
    s.appendChild(svg('text', { x: (e.l + W - e.r) / 2, y: H - 6, 'text-anchor': 'middle' }, 'Carros com ajuda'));
    s.appendChild(svg('line', { x1: e.l, x2: W - e.r, y1: y(hoje.media), y2: y(hoje.media), stroke: 'var(--tinta-suave)', 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }));
    var fim = [];
    ['aviso', 'conectados'].forEach(function (t) {
      if (!PARTES.some(function (p) { return ponto(t, p); })) return; // nada medido para esta ajuda: sem linha
      var pts = [[0, hoje.media]];
      PARTES.forEach(function (p) {
        var q = ponto(t, p);
        if (!q) return;
        pts.push([p, q.media]);
        s.appendChild(svg('line', { x1: x(p), x2: x(p), y1: y(hoje.media + q.de), y2: y(hoje.media + q.ate), stroke: COR[t], 'stroke-width': 7, 'stroke-opacity': 0.35, 'stroke-linecap': 'round' }));
      });
      s.appendChild(svg('path', { d: 'M' + pts.map(function (q) { return x(q[0]).toFixed(1) + ' ' + y(q[1]).toFixed(1); }).join('L'), fill: 'none', stroke: COR[t], 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      pts.slice(1).forEach(function (q) { s.appendChild(svg('circle', { cx: x(q[0]), cy: y(q[1]), r: 5, fill: COR[t], stroke: 'var(--cartao)', 'stroke-width': 2 })); });
      fim.push({ t: t, y: y(pts[pts.length - 1][1]) });
    });
    if (!estreito) {
      if (fim.length > 1 && Math.abs(fim[0].y - fim[1].y) < 18) {
        var alto = fim[0].y <= fim[1].y ? 0 : 1, meio = (fim[0].y + fim[1].y) / 2;
        fim[alto].y = meio - 9;
        fim[1 - alto].y = meio + 9;
      }
      fim.forEach(function (f) { s.appendChild(svg('text', { x: W - e.r + 12, y: f.y + 5, 'class': 'nome' }, NOME[f.t])); });
    }
    s.appendChild(svg('text', { x: 4, y: 14, 'class': 'nome' }, m.nome + (m.unidade === 's' ? ' (s)' : '')));
    var mira = svg('line', { y1: e.t, y2: H - e.b, stroke: 'var(--tinta)', 'stroke-width': 1, visibility: 'hidden' });
    s.appendChild(mira);
    s.setAttribute('aria-label', $('frase').textContent + ' Use as setas para ler cada ponto.');
    G = { x: x, W: W, mira: mira };
  }

  function focar(p) {
    est.foco = p;
    var d = $('dica');
    if (p === null || !G) { d.hidden = true; if (G) G.mira.setAttribute('visibility', 'hidden'); return; }
    var m = medida();
    d.textContent = '';
    d.hidden = false;
    d.appendChild(criar('div', p ? p + '% dos carros com ajuda' : 'Hoje, sem ajuda'));
    (p ? ['aviso', 'conectados'] : ['aviso']).forEach(function (t) {
      var q = ponto(t, p), l = criar('div'), r = p ? rotuloDe(R.cenas[est.cena], t + p) : null;
      l.appendChild(criar('b', q ? valor(q.media, m) : r || (casa(t, p) ? 'a rua não dá conta' : 'não simulado')));
      if (p) { var i = criar('i'); i.style.background = COR[t]; l.appendChild(i); l.appendChild(document.createTextNode(NOME[t])); }
      d.appendChild(l);
    });
    var px = G.x(p), larg = $('caixa').clientWidth, alvo = 10 + px * $('curva').getBoundingClientRect().width / G.W;
    G.mira.setAttribute('x1', px);
    G.mira.setAttribute('x2', px);
    G.mira.setAttribute('visibility', 'visible');
    d.style.left = Math.max(4, Math.min(larg - d.offsetWidth - 4, alvo > larg / 2 ? alvo - d.offsetWidth - 12 : alvo + 12)) + 'px';
  }

  function pintar() {
    var c = R.cenas[est.cena], m = medida(), hoje = ponto('aviso', 0), faixa = hoje ? faixaDoDia(hoje, m) : '', cond = c.condicoes[est.cond];
    var comFaixa = c.faixaEntreModelos && c.faixaEntreModelos.medida === m.chave;
    $('frase').textContent = !hoje ? 'Com tanto carro, ' + semConta(casa('aviso', 0).saturou, c.dias) + ' hoje: a espera para entrar só aumenta, e a média perde o sentido. Com aviso em metade dos carros, ' + emDias(casa('aviso', 50).saturou) + '. Com metade conectada, ' + emDias(casa('conectados', 50).saturou) + '.'
      : m.nome + ', hoje: ' + valor(hoje.media, m) + faixa + '. ' +
        frase((casa('aviso', 50) || {})[est.medida], 'Com aviso em metade dos carros', m, rotuloDe(c, 'aviso50')) + ' ' +
        frase((casa('conectados', 50) || {})[est.medida], 'Com metade conectada', m, rotuloDe(c, 'conectados50')) +
        (comFaixa ? ' ' + faixaTexto(c.faixaEntreModelos) : '');
    $('porque').textContent = TEXTO[est.cena][0];
    $('naoAdianta').textContent = TEXTO[est.cena][1];
    // Estrada: onda de hoje e o número da I-80 ao lado; depois a nota de validade e o otimismo do modelo.
    $('detalhe').textContent = [c.detalhe + ' ' + c.dias + ' dias sorteados em cada ponto. A faixa clara em volta do ponto é o intervalo de 95%.',
      linhaRua(cond, m), linhaOnda(cond)].concat(c.notas || []).filter(Boolean).join(' ');
    var tb = $('tabela');
    tb.textContent = '';
    tb.appendChild(linha([cab('0% (hoje)'), celula(casa('aviso', 0), m, 'Aviso', c.dias), celula(casa('aviso', 0), m, 'Conectados', c.dias)]));
    PARTES.forEach(function (p) {
      if (!casa('aviso', p) && !casa('conectados', p)) return; // parte não simulada nesta cena
      tb.appendChild(linha([cab(p + '%'), celula(casa('aviso', p), m, 'Aviso', c.dias, rotuloDe(c, 'aviso' + p)), celula(casa('conectados', p), m, 'Conectados', c.dias, rotuloDe(c, 'conectados' + p))]));
    });
    $('tabelaToda').open = $('tabelaToda').open || !hoje;
    desenhar();
    focar(null);
    desenharCenarios();
  }

  // Todos os cenários da situação escolhida, em faixas (graficos.js). Sem graficos.js ou sem o AVISO de nucleo.js,
  // fica o texto escrito na página: gráfico simulado nunca sai sem o AVISO.
  function desenharCenarios() {
    var alvo = $('cenarios'), Gr = raiz.Graficos, TFm = raiz.TempoFantasma;
    if (!alvo || !Gr || typeof Gr.faixas !== 'function' || !TFm || !TFm.AVISO) return;
    try {
      var c = R.cenas[est.cena], m = medida(), r = cenariosDaSituacao(R, est.cena, est.cond, est.medida);
      $('cenariosFora').textContent = r.semBase ? 'Hoje, ' + semConta(c.condicoes[est.cond].casas.hoje.saturou, c.dias) + ': sem a média de hoje, não há diferença para mostrar.'
        : r.fora.length ? 'Fora do gráfico: ' + r.fora.map(function (f) { return f.nome + ', ' + f.motivo; }).join('; ') + '.' : '';
      if (!r.series.length) { alvo.textContent = 'Nesta situação, nenhum cenário tem média para comparar com hoje.'; return; }
      var w = alvo.clientWidth;
      var g = Gr.faixas(r.series, {
        titulo: m.nome + ', diferença para hoje (' + c.condicoes[est.cond].nome + ')',
        unidade: unidadeDif(m).trim(), melhor: m.melhor, casas: m.casas,
        largura: w > 0 ? Math.max(280, Math.min(760, w)) : undefined
      });
      alvo.innerHTML = g.svg + '<div class="rolagem">' + g.tabela + '</div>'; // a tabela rola de lado no celular, a página não
    } catch (e) {
      alvo.textContent = 'O gráfico dos cenários não pôde ser desenhado. Os números da situação estão na tabela acima.';
      if (raiz.console && raiz.console.warn) raiz.console.warn('Os números, gráfico de cenários:', e);
    }
  }

  opcoes($('cena'), Object.keys(R.cenas).map(function (k) { return [k, ONDE[k]]; }), 'semaforo');
  $('cena').addEventListener('change', function () { trocarCena(this.value); });
  $('cond').addEventListener('change', function () { est.cond = this.value; pintar(); });
  $('medida').addEventListener('change', function () { est.medida = this.value; pintar(); });
  function peloPonteiro(ev) {
    if (!G) return;
    var r = $('curva').getBoundingClientRect(), p = 100 * ((ev.clientX - r.left) * G.W / r.width - G.x(0)) / (G.x(100) - G.x(0));
    focar(Math.max(0, Math.min(100, Math.round(p / 25) * 25)));
  }
  $('curva').addEventListener('pointermove', peloPonteiro);
  $('curva').addEventListener('pointerdown', peloPonteiro);
  $('curva').addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') focar(null); });
  $('curva').addEventListener('keydown', function (ev) {
    var d = { ArrowRight: 25, ArrowLeft: -25 }[ev.key];
    if (!d) return;
    ev.preventDefault();
    focar(Math.max(0, Math.min(100, (est.foco === null ? (d > 0 ? -25 : 125) : est.foco) + d)));
  });
  $('curva').addEventListener('blur', function () { focar(null); });

  // ---------------------------------------------------------------- para onde vai o tempo
  var A = R.cenas.avenida, movs = Object.keys(A.condicoes);
  var maior = Math.max.apply(null, movs.map(function (k) { var h = A.condicoes[k].casas.hoje; return h.viagem ? h.viagem.media : 0; }));
  movs.forEach(function (k) {
    var h = A.condicoes[k].casas.hoje, li = criar('li'), t = criar('div', undefined, 'tira');
    li.appendChild(criar('div', k.slice(1) + ' carros por hora' + (h.viagem ? ': ' + num(h.viagem.media) + ' s ao todo' : '')));
    if (!h.viagem) t.appendChild(criar('em', 'A rua não dá conta em ' + h.saturou + ' de ' + A.dias + ' dias'));
    else {
      t.style.width = 100 * h.viagem.media / maior + '%';
      [['livre', h.livre, 'andando livre'], ['lento', h.viagem.media - h.livre - h.parado, 'andando devagar ou esperando para entrar'], ['parado', h.parado, 'parado']].forEach(function (p) {
        var s = criar('span', num(p[1]) + ' s', 'cor-' + p[0]);
        s.style.flex = p[1] + ' 1 0';
        s.title = num(p[1]) + ' s ' + p[2];
        s.appendChild(criar('span', ' ' + p[2], 'so-leitor'));
        t.appendChild(s);
      });
    }
    li.appendChild(t);
    $('barras').appendChild(li);
  });
  var CUSTO = [
    ['semOnibus', 'Ônibus parando na faixa'], ['semDistraidos', 'Motoristas distraídos'], ['semAmarelo', 'Cada um decide de um jeito no amarelo'],
    ['semLaterais', 'Carros das ruas laterais'], ['semTrocas', 'Troca de faixa']
  ];
  // Movimento em que a rua já não dá conta não tem média: vira uma frase embaixo da tabela.
  var comMedia = movs.filter(function (k) { return A.condicoes[k].casas.hoje.viagem; });
  $('cabCusto').parentNode.style.setProperty('--colunas', comMedia.length);
  $('cabCusto').appendChild(linha([criar('th', 'Carros por hora em cada faixa')].concat(comMedia.map(function (k) { return criar('th', k.slice(1)); }))));
  CUSTO.forEach(function (p) {
    $('custo').appendChild(linha([cab(p[1])].concat(comMedia.map(function (k) {
      var q = A.condicoes[k].casas[p[0]], x = q.viagem, td = criar('td');
      if (!x) td.appendChild(criar('small', 'sem isso, trava em ' + q.saturou + ' de ' + A.dias + ' dias'));
      else if (!x.claro) td.appendChild(criar('small', 'sem diferença clara'));
      else td.appendChild(criar('b', sinal(-x.dif, 0) + ' s'));
      return td;
    }))));
  });

  $('semMedia').textContent = movs.filter(function (k) { return comMedia.indexOf(k) < 0; }).map(function (k) {
    var q = A.condicoes[k].casas;
    return 'Com ' + k.slice(1) + ' carros por hora em cada faixa, a avenida trava em ' + q.hoje.saturou + ' de ' + A.dias + ' dias. Sem ônibus parando na faixa, ' + emDias(q.semOnibus.saturou) + '. Sem poder trocar de faixa, ' + emDias(q.semTrocas.saturou) + '.';
  }).join(' ');

  RUA.forEach(function (r) {
    var v = criar('td'), o = criar('td', r[2]);
    v.setAttribute('data-titulo', 'Quanto');
    o.setAttribute('data-titulo', 'Onde e quando');
    v.appendChild(criar('b', r[1]));
    $('rua').appendChild(linha([cab(r[0]), v, o]));
  });
  $('aviso').textContent = R.aviso;
  trocarCena('semaforo');
  var larguraAntes = $('caixa').clientWidth;
  new ResizeObserver(function () {
    var l = $('caixa').clientWidth;
    if (l && est && l !== larguraAntes) { larguraAntes = l; desenhar(); focar(null); desenharCenarios(); }
  }).observe($('caixa'));
})(typeof self !== 'undefined' ? self : this);
