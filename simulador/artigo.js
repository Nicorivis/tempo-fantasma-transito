/* O artigo vivo (artigo.html): a entrada do site para quem chega pelo LinkedIn.
   - Artigo.preencherNumeros(documento, dados): cada <span data-numero="numeros.cenas...", "reais.ondaI80..." ou
     "causas.pizzas..."> recebe o valor de numeros-resultados.js (numeros), de dados-reais.js (reais) ou de
     causas-dados.js (causas, o estudo amplo das causas), com vírgula, e a marcação em data-marcacao (nas causas, a do
     item ou a do bloco em volta, lida por causas.js). Opções no próprio span: data-casas, data-escala (100 para fração
     em %), data-sinal, data-absoluto. Sem data-casas, as causas mostram as casas que o número tem no dado.
   - Artigo.miniCena(elemento, { tipo: 'semaforo' | 'anel', cenario }): cena pequena que começa PARADA. Só anda
     depois do toque em "Começar" ou, sem prefers-reduced-motion, quando aparece na tela. Para quando sai da tela.
     Devolve { tocar(), pausar(), estado() }. Usa os mesmos motores das cenas completas (nucleo.js e estrada.js).
     Na estrada, um segundo <canvas data-tira> na figura recebe o diagrama espaço-tempo dos últimos minutos.
   - Artigo.GRAFICOS: as barras do artigo (reação medida; onda e quase paradas, medido na I-80 ao lado do simulado).
   - Artigo.montar(janela): menu, glossário, ícones, AVISO, números, gráficos e mini-cenas. Cada peça roda sozinha:
     se um arquivo faltar, a página continua com o texto escrito nela (o traço no lugar do número).
   Nada vem da rede: os dados entram por <script src>. Nenhum texto manda o motorista fazer nada. */
(function (raiz, fabrica) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var A = node
    ? fabrica(require('./modelo-cena.js'), require('./nucleo.js'), require('./estrada.js'), require('./causas.js'))
    : fabrica(raiz.ModeloCena, raiz.TempoFantasma, raiz.FreadaFantasma, raiz.Causas); // no navegador, estes vêm antes
  if (node) module.exports = A;
  else raiz.Artigo = A;
})(typeof self !== 'undefined' ? self : this, function (MC, TF, E, CA) {
  'use strict';

  var MARCACAO_MODELO = MC ? MC.MARCACAO : 'ESTIMATIVA (conta do modelo)';

  function lista(doc, seletor) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    return Array.prototype.slice.call(doc.querySelectorAll(seletor));
  }

  // ---------------------------------------------------------------- números
  // 'reais.ondaI80.resumo.mediana' -> a marcação do item medido; 'causas....' -> a do estudo das causas (do item ou
  // do bloco em volta, por causas.js); 'numeros....' -> a do modelo
  function marcacaoDe(dados, caminho) {
    var p = String(caminho).split('.');
    if (p[0] === 'causas') return CA && dados && dados.causas ? CA.marcacaoDe(dados.causas, p.slice(1).join('.')) : 'NÃO ENCONTRADO';
    if (p[0] === 'reais') {
      var item = dados && dados.reais && Object.prototype.hasOwnProperty.call(dados.reais, p[1]) ? dados.reais[p[1]] : null;
      return item && item.marcacao ? item.marcacao : 'NÃO ENCONTRADO';
    }
    return MARCACAO_MODELO;
  }

  function preencherNumeros(doc, dados) {
    if (!MC) return 0;
    dados = dados || {};
    var n = 0;
    lista(doc, '[data-numero]').forEach(function (el) {
      var caminho = el.getAttribute('data-numero');
      var x = MC.ler(dados, caminho);
      if (typeof x !== 'number' || !isFinite(x)) return; // fica o traço escrito na página
      var p = String(caminho).split('.');
      if (p[0] === 'causas' && !CA) return; // sem causas.js, a marcação não se lê: fica o traço
      var casas = el.hasAttribute('data-casas') ? Number(el.getAttribute('data-casas'))
        : p[0] === 'numeros' ? MC.casasDe(dados.numeros, p.slice(1).join('.'), x)
        : p[0] === 'causas' ? Math.min(3, (String(x).split('.')[1] || '').length) : null;
      if (el.hasAttribute('data-escala')) x *= Number(el.getAttribute('data-escala'));
      el.textContent = MC.formatar(x, casas === null || !isFinite(casas) ? 0 : casas,
        { sinal: el.hasAttribute('data-sinal'), absoluto: el.hasAttribute('data-absoluto') });
      el.setAttribute('data-marcacao', marcacaoDe(dados, caminho));
      n++;
    });
    return n;
  }

  // ---------------------------------------------------------------- gráficos de barras
  // Cada um devolve { series, opcoes } para Graficos.barras. Medido e simulado na mesma régua, nunca dois eixos.
  function hojeDaEstrada(R, periodo) { return R.cenas.estrada.condicoes[periodo].casas.hoje; }
  var GRAFICOS = {
    // Só reação de motorista medida na rua. A demora do dado aberto de Hamburgo não é reação: fica fora.
    reacao: function (D) {
      var s = [{ nome: 'I-80 (EUA): freada do carro da frente, mediana', valor: D.reacaoNgsim.resumo.mediana, tipo: 'medido', marcacao: D.reacaoNgsim.marcacao }];
      if (D.reacaoFortaleza) {
        var v = D.reacaoFortaleza.valores;
        s.push({ nome: 'Fortaleza: primeiro da fila, ao verde, média', valor: v[0].media, tipo: 'medido', marcacao: D.reacaoFortaleza.marcacao });
        s.push({ nome: 'Fortaleza: os seguintes, ao carro da frente, média', valor: v[1].media, tipo: 'medido', marcacao: D.reacaoFortaleza.marcacao });
      }
      return { series: s, opcoes: { titulo: 'Quanto cada motorista demora para reagir', unidade: 's', casas: 1 } };
    },
    onda: function (D, R) {
      return {
        series: [
          // a mediana da I-80 é inteira; o modelo leva uma casa, como no cartão da estrada (21,6, não 22)
          { nome: 'I-80 (EUA), mediana', valor: D.ondaI80.resumo.mediana, tipo: 'medido', marcacao: D.ondaI80.marcacao, casas: 0 },
          { nome: 'Modelo, trânsito pesado', valor: hojeDaEstrada(R, 'pesado').info.onda, tipo: 'simulado', marcacao: MARCACAO_MODELO, casas: 1 },
          { nome: 'Modelo, trânsito muito pesado', valor: hojeDaEstrada(R, 'muitoPesado').info.onda, tipo: 'simulado', marcacao: MARCACAO_MODELO, casas: 1 }
        ],
        opcoes: { titulo: 'Velocidade da onda de freada, que anda para trás', unidade: 'km/h', casas: 0 }
      };
    },
    quase: function (D, R) {
      var v = D.quaseParamI80.valores;
      var medida = R.cenas.estrada.medidas.filter(function (m) { return m.chave === 'quase'; })[0];
      return {
        series: [
          { nome: 'I-80 (EUA), período menos denso', valor: v[0].fracao * 100, tipo: 'medido', marcacao: D.quaseParamI80.marcacao },
          { nome: 'Modelo, trânsito pesado', valor: hojeDaEstrada(R, 'pesado').quase.media, tipo: 'simulado', marcacao: MARCACAO_MODELO },
          { nome: 'I-80 (EUA), período mais denso', valor: v[1].fracao * 100, tipo: 'medido', marcacao: D.quaseParamI80.marcacao },
          { nome: 'Modelo, trânsito muito pesado', valor: hojeDaEstrada(R, 'muitoPesado').quase.media, tipo: 'simulado', marcacao: MARCACAO_MODELO }
        ],
        opcoes: { titulo: medida.nome + ', sem ajuda', unidade: '%', casas: 1, melhor: 'menos' }
      };
    }
  };

  // Cada gráfico roda sozinho: se um dado faltar, só aquele fica com o texto de reserva escrito na página,
  // e o erro vai para aoErrar(nome, erro), quando houver.
  function desenharBarras(doc, dados, Graficos, aoErrar) {
    if (!Graficos || typeof Graficos.barras !== 'function' || !dados.reais || !dados.numeros) return 0;
    var n = 0;
    lista(doc, '[data-barras]').forEach(function (el) {
      var nome = el.getAttribute('data-barras'), fazer = GRAFICOS[nome];
      if (!fazer) return;
      try {
        var g = fazer(dados.reais, dados.numeros), w = el.clientWidth;
        var o = {};
        for (var k in g.opcoes) if (Object.prototype.hasOwnProperty.call(g.opcoes, k)) o[k] = g.opcoes[k];
        if (w > 0) o.largura = Math.max(280, Math.min(760, w));
        var out = Graficos.barras(g.series, o);
        el.innerHTML = out.svg + '<div class="rolagem">' + out.tabela + '</div>'; // a tabela rola de lado no celular
        n++;
      } catch (e) {
        if (typeof aoErrar === 'function') aoErrar(nome, e);
      }
    });
    return n;
  }

  // ---------------------------------------------------------------- mini-cenas
  var CORES_VEL = ['#FF4D4D', '#FF9A3D', '#F2D64B', '#34D27B']; // abaixo de 5, 5 a 15, 15 a 30, acima de 30 km/h (como na estrada)
  function corDaVelocidade(kmh) { return kmh < 5 ? CORES_VEL[0] : kmh < 15 ? CORES_VEL[1] : kmh < 30 ? CORES_VEL[2] : CORES_VEL[3]; }

  // 'hoje', 'aviso50', 'conectados25'... -> opções do semáforo (nucleo.js)
  function opcoesSemaforo(cenario) {
    if (cenario === 'hoje') return {};
    var m = /^(aviso|conectados)(\d+)$/.exec(String(cenario));
    if (!m || +m[2] > 100) throw new Error('cenário do semáforo desconhecido: ' + cenario);
    return m[1] === 'aviso' ? { fracaoAviso: m[2] / 100 } : { fracaoConectados: m[2] / 100 };
  }

  // Motor de cada tipo: cria a simulação, anda um tempo, diz se acabou e desenha. velocidade: segundos simulados
  // por segundo de tela.
  function motorSemaforo(cenario, semente) {
    if (!TF) throw new Error('nucleo.js não carregou');
    var extra = opcoesSemaforo(cenario), sim, comecou;
    function novo() {
      var o = { N: 20, semente: semente, amostrarCada: 0 };
      for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
      sim = TF.criarSemaforo(o);
      comecou = false;
    }
    novo();
    return {
      velocidade: 1,
      passo: function () { return sim.dt; },
      novo: novo,
      avancar: function (seg) { comecou = true; sim.passo(seg); },
      terminou: function () { return sim.terminou(); },
      fim: function () { return 'Fim do verde: ' + sim.resultado().cruzaram + ' carros passaram (simulação).'; },
      desenhar: function (ctx, W, H) {
        var x0 = -125, x1 = 35, px = function (x) { return (x - x0) / (x1 - x0) * W; };
        var yPista = Math.round(H * 0.42), alto = Math.max(26, Math.round(H * 0.22));
        ctx.fillStyle = '#33373B'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#44494E'; ctx.fillRect(0, yPista, W, alto);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px(0), yPista, 3, alto); // faixa de retenção
        var t = sim.t, verde = TF.PARAMETROS_PADRAO.semaforo.verde;
        var cor = !comecou ? '#FF4D4D' : t < verde ? '#34D27B' : t < sim.tFim ? '#F2B705' : '#FF4D4D';
        ctx.fillStyle = '#1C2226'; ctx.fillRect(px(0) + 8, yPista - 34, 16, 30);
        ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(px(0) + 16, yPista - 19, 6, 0, 2 * Math.PI); ctx.fill();
        var escala = W / (x1 - x0);
        sim.carros.forEach(function (c) {
          var a = px(c.x - c.comprimento), b = px(c.x);
          if (b < 0 || a > W) return;
          ctx.fillStyle = c.v < 0.1 ? '#B9BDC2' : '#E8EAEC';
          ctx.fillRect(a, yPista + alto * 0.22, Math.max(4, b - a - 0.6 * escala), alto * 0.56);
        });
        ctx.fillStyle = '#E8EAEC'; ctx.font = '600 14px system-ui, sans-serif';
        ctx.fillText(comecou ? 'Desde o verde: ' + Math.floor(t) + ' s' : 'Sinal vermelho, fila parada', 12, 22);
      }
    };
  }

  function motorAnel(cenario, semente) {
    if (!E) throw new Error('estrada.js não carregou');
    // acc50 espera a decisão do autor sobre a regra do motorista (acc.motoristaFreia): fora das telas.
    if (cenario === 'acc50' || !Object.prototype.hasOwnProperty.call(E.CENARIOS, cenario)) throw new Error('cenário da estrada desconhecido: ' + cenario);
    var c = E.CENARIOS[cenario], anel, aquecido;
    function novo() {
      // com histórico: o motor guarda os últimos minutos (parametros.historico) para o diagrama espaço-tempo
      anel = E.criarAnel({ semente: semente, periodo: 'muitoPesado', fracaoAviso: c.fracaoAviso, fracaoConectados: c.fracaoConectados, gatilho: c.gatilho });
      aquecido = false;
    }
    novo();
    return {
      velocidade: 4,
      passo: function () { return anel.parametros.dt; },
      novo: novo,
      // a pista começa arrumada; uns minutos de trânsito antes de mostrar, para a onda ter tempo de nascer
      avancar: function (seg) { if (!aquecido) { anel.avancar(120); aquecido = true; } anel.avancar(seg); },
      terminou: function () { return anel.terminou(); },
      fim: function () { return ''; },
      desenhar: function (ctx, W, H) {
        ctx.fillStyle = '#33373B'; ctx.fillRect(0, 0, W, H);
        var cx = W / 2, cy = H / 2, r = Math.max(20, Math.min(W, H) / 2 - 16), L = anel.comprimentoAnel;
        ctx.strokeStyle = '#44494E'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke();
        var parados = 0;
        anel.carros().forEach(function (q) {
          var kmh = q.v * 3.6, ang = q.x / L * 2 * Math.PI - Math.PI / 2;
          if (kmh < 5) parados++;
          ctx.fillStyle = corDaVelocidade(kmh);
          ctx.beginPath(); ctx.arc(cx + r * Math.cos(ang), cy + r * Math.sin(ang), 3.5, 0, 2 * Math.PI); ctx.fill();
        });
        ctx.fillStyle = '#E8EAEC'; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(aquecido ? 'Quase parados agora: ' + parados : 'Pista arrumada, antes de andar', cx, cy + 5);
        ctx.textAlign = 'start';
      },
      // Diagrama espaço-tempo (como a tira de estrada.html): tempo para a direita, posição na pista para cima.
      // Um ponto por carro a cada amostra guardada; a onda de freada aparece como faixa vermelha que desce.
      desenharTira: function (ctx, W, H) {
        var janelaSeg = anel.parametros.historico, hist = anel.historico(), L = anel.comprimentoAnel, agora = anel.t;
        var x0 = 0, y0 = 0, w = W, h = H - 20;
        ctx.fillStyle = '#33373B'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#2A2D31'; ctx.fillRect(x0, y0, w, h);
        var lx = Math.max(1.5, w / (janelaSeg / hist.intervalo) + 0.3), ly = 2;
        var grupos = [[], [], [], []], s, i, k;
        for (s = 0; s < hist.amostras.length; s++) {
          var am = hist.amostras[s], X = x0 + w * (1 - (agora - am.t) / janelaSeg);
          if (X < x0) continue;
          for (i = 0; i < am.x.length; i++) {
            var kmh = am.v[i] * 3.6;
            grupos[kmh < 5 ? 0 : kmh < 15 ? 1 : kmh < 30 ? 2 : 3].push(X, y0 + h * (1 - am.x[i] / L));
          }
        }
        for (k = 0; k < 4; k++) {
          var p = grupos[k]; if (!p.length) continue;
          ctx.fillStyle = CORES_VEL[k]; ctx.beginPath();
          for (i = 0; i < p.length; i += 2) ctx.rect(p[i] - lx / 2, p[i + 1] - ly / 2, lx, ly);
          ctx.fill();
        }
        ctx.fillStyle = '#E8EAEC'; ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.fillText(Math.round(janelaSeg / 60) + ' min atrás', x0 + 4, H - 5);
        ctx.textAlign = 'right'; ctx.fillText('agora', x0 + w - 4, H - 5);
        ctx.textAlign = 'start';
      }
    };
  }

  function miniCena(elemento, opcoes) {
    opcoes = opcoes || {};
    var janela = opcoes.janela || (typeof self !== 'undefined' ? self : {});
    var tipo = opcoes.tipo, cenario = opcoes.cenario || 'hoje';
    var semente = opcoes.semente === undefined ? 7 : opcoes.semente;
    if (tipo !== 'semaforo' && tipo !== 'anel') throw new Error('mini-cena desconhecida: ' + tipo);
    var motor = tipo === 'semaforo' ? motorSemaforo(cenario, semente) : motorAnel(cenario, semente);
    var canvas = elemento.querySelector('canvas:not([data-tira])');
    // a tira espaço-tempo, se a figura tiver uma e o motor souber desenhá-la (só a estrada)
    var tira = motor.desenharTira ? elemento.querySelector('canvas[data-tira]') : null;
    var tiraEm = null; // tempo da cena no último desenho da tira (redesenha a cada segundo simulado, não a cada quadro)
    var botao = elemento.querySelector('button[data-comecar]');
    var saida = elemento.querySelector('[data-estado]');
    var reduz = !!(janela.matchMedia && janela.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var andando = false, pausouAPessoa = false, acabou = false, pedido = null, ultimo = null, acum = 0, tempo = 0;

    // ajusta o canvas à largura da tela e devolve o contexto já na escala, com W e H em pixels CSS
    function preparar(cv, proporcao) {
      var ctx = cv && cv.getContext && cv.getContext('2d');
      if (!ctx) return null;
      var W = cv.clientWidth || 340, H = cv.clientHeight || Math.round(W * proporcao), dpr = janela.devicePixelRatio || 1;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx: ctx, W: W, H: H };
    }
    function desenhar() {
      var c = preparar(canvas, 0.5);
      if (c) motor.desenhar(c.ctx, c.W, c.H);
    }
    function desenharTira() {
      var c = tira && preparar(tira, 0.4);
      if (!c) return;
      motor.desenharTira(c.ctx, c.W, c.H);
      tiraEm = tempo;
    }
    function rotulo(t) { if (botao) botao.textContent = t; }
    function pedir() { if (pedido === null && janela.requestAnimationFrame) pedido = janela.requestAnimationFrame(quadro); }

    function quadro(agora) {
      pedido = null;
      if (!andando) return;
      var dt = ultimo === null ? 0 : Math.min(0.1, (agora - ultimo) / 1000);
      ultimo = agora;
      var seg = dt * motor.velocidade, passo = motor.passo();
      tempo += seg;
      acum += seg;
      var n = Math.floor(acum / passo + 1e-9);
      if (n > 0) {
        motor.avancar(n * passo); acum -= n * passo;
        if (tiraEm === null || tempo - tiraEm >= 1) desenharTira();
      }
      desenhar();
      if (motor.terminou()) {
        if (tipo === 'anel') { motor.novo(); tiraEm = null; pedir(); return; } // a estrada recomeça sozinha, com a mesma semente
        andando = false; acabou = true;
        rotulo('Ver de novo');
        if (saida) saida.textContent = motor.fim();
        return;
      }
      pedir();
    }

    function comecar() {
      if (andando) return;
      if (acabou) { motor.novo(); acabou = false; tempo = 0; acum = 0; if (saida) saida.textContent = ''; }
      andando = true; ultimo = null;
      rotulo('Pausar');
      pedir();
    }
    function parar() {
      if (!andando) return;
      andando = false;
      if (pedido !== null && janela.cancelAnimationFrame) janela.cancelAnimationFrame(pedido);
      pedido = null;
      rotulo('Continuar');
    }

    if (botao) {
      botao.addEventListener('click', function () {
        if (andando) { pausouAPessoa = true; parar(); } else { pausouAPessoa = false; comecar(); }
      });
    }
    // Aparece na tela: anda sozinha só para quem não pediu menos movimento, e só se a pessoa não pausou.
    // Sai da tela: para (e não gasta bateria).
    if (typeof janela.IntersectionObserver === 'function') {
      var obs = new janela.IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) { if (!reduz && !pausouAPessoa && !acabou) comecar(); }
          else parar();
        });
      }, { threshold: 0.4 });
      obs.observe(elemento);
    }
    if (janela.addEventListener) janela.addEventListener('resize', function () { if (!andando) { desenhar(); desenharTira(); } });
    desenhar(); // a imagem parada: o sinal vermelho com a fila, ou a pista arrumada
    desenharTira(); // e, na estrada, a tira ainda vazia, só com os eixos
    tiraEm = null; // o primeiro avanço já redesenha a tira

    return {
      tocar: function () { pausouAPessoa = false; comecar(); },
      pausar: function () { pausouAPessoa = true; parar(); },
      estado: function () { return { andando: andando, tempo: tempo, acabou: acabou, reduzMovimento: reduz }; }
    };
  }

  // ---------------------------------------------------------------- a página inteira
  function montar(janela) {
    janela = janela || {};
    var doc = janela.document, erros = [], cenas = [];
    var aviso = (janela.TempoFantasma && janela.TempoFantasma.AVISO) || null;
    var dados = { numeros: janela.NumerosTempoFantasma, reais: janela.DadosReais, causas: janela.CausasDados };
    function passo(nome, fn) {
      try { fn(); } catch (e) {
        erros.push(nome + ': ' + (e && e.message));
        if (janela.console && janela.console.warn) janela.console.warn('artigo, ' + nome + ':', e);
      }
    }
    passo('menu', function () { if (janela.Menu && doc) janela.Menu.montar(doc, 'artigo'); });
    passo('glossário', function () { if (janela.Glossario && doc) janela.Glossario.ligar(doc); });
    passo('ícones', function () { if (MC) MC.preencherIcones(doc, janela.Icones); });
    passo('aviso', function () { if (MC) MC.preencherAvisos(doc, aviso); });
    passo('números', function () { preencherNumeros(doc, dados); });
    // sem o AVISO, nenhum gráfico com dado simulado sai
    passo('gráficos com faixa', function () { if (aviso && MC && dados.numeros) MC.desenharGraficos(doc, dados.numeros, janela.Graficos); });
    passo('barras', function () {
      if (aviso) desenharBarras(doc, dados, janela.Graficos, function (nome, e) {
        erros.push('barras ' + nome + ': ' + (e && e.message));
        if (janela.console && janela.console.warn) janela.console.warn('artigo, barras ' + nome + ':', e);
      });
    });
    lista(doc, '[data-mini-cena]').forEach(function (el) {
      passo('mini-cena', function () {
        cenas.push(miniCena(el, { tipo: el.getAttribute('data-mini-cena'), cenario: el.getAttribute('data-cenario') || 'hoje', janela: janela }));
      });
    });
    return { erros: erros, cenas: cenas };
  }

  return {
    GRAFICOS: GRAFICOS, marcacaoDe: marcacaoDe, preencherNumeros: preencherNumeros,
    desenharBarras: desenharBarras, miniCena: miniCena, montar: montar
  };
});
