/*
 * Freada fantasma na estrada: um carro freia forte (um animal cruza) e a freada passa para trás na fila.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node), sem dependências.
 *
 * Modelo: IDM (Treiber, Hennecke e Helbing, 2000) com atraso de percepção, como em nucleo.js.
 * - humano: vê o carro da frente com atraso tau (sorteado por motorista) e sabe a própria velocidade agora.
 * - aviso: humano com app. Quando um carro à frente freia forte, o app avisa (latência da rede celular).
 *   Depois do aviso, por um tempo, o motorista fica atento: reage mais rápido e olha dois carros à frente
 *   (ideia de antecipação do Human Driver Model, Treiber, Kesting e Helbing, 2006). O motorista decide.
 * - conectado: recebe por rádio a posição e a velocidade dos carros à frente quase sem atraso e olha três carros.
 * Todos os números são ESCOLHA DO PROJETO (a calibrar), salvo onde o comentário diz outra coisa.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.FreadaFantasma = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AVISO = 'Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.';

  var PADRAO = {
    N: 40, // carros
    comprimento: 4.5, // m
    dt: 0.05, // s
    duracao: 240, // s (longo o bastante para todos passarem pelo marco)
    vInicial: 15, // m/s (54 km/h): trânsito carregado, perto da capacidade. ESCOLHA DO PROJETO.
    humano: { v0: 25, T: 1.2, a: 1.0, b: 1.5, delta: 4, s0: 2.0 }, // ESCOLHA DO PROJETO (a calibrar)
    reacao: { mediana: 1.0, sigma: 0.25 }, // s. Tau humano. Nota 01: reação de 1,1 a 1,3 s entre partidas. ESCOLHA DO PROJETO.
    aviso: { latencia: 0.5, reacao: 0.6, janela: 15, antecipa: 2 }, // s, s, s, carros. Nota 04: nuvem no Brasil, 150 a 165 ms de ida e volta. ESCOLHA DO PROJETO.
    // Mesmo T do humano de propósito: a comparação mede só o efeito de reagir rápido e saber o que vem à frente.
    // (Andar mais perto, como no CACC, aumenta a capacidade; isso é outro efeito, medido no cenário do semáforo.)
    conectado: { latencia: 0.1, T: 1.2, antecipa: 3 }, // ESCOLHA DO PROJETO
    evento: { chegaEm: 6, freio: 5.0, vMin: 3.0, segura: 2.0, retoma: 1.2, limiarAviso: -3.0 }, // o animal: freada de 5 m/s² até 3 m/s
    marco: 60, // m depois do ponto da freada: onde se mede o atraso de cada carro
    parado: 1.0 // m/s: abaixo disso conta como "parou"
  };

  function copiar(o) { return JSON.parse(JSON.stringify(o)); }
  function mesclar(base, extra) {
    var r = copiar(base);
    if (!extra) return r;
    Object.keys(extra).forEach(function (k) {
      if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && r[k] && typeof r[k] === 'object') r[k] = mesclar(r[k], extra[k]);
      else r[k] = extra[k];
    });
    return r;
  }

  function aleatorio(semente) {
    var s = (semente >>> 0) || 1;
    function u() {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function normal() {
      var a = u() || 1e-12, b = u();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    }
    return { u: u, normal: normal };
  }

  function idm(v, vL, s, p) {
    var livre = 1 - Math.pow(Math.max(v, 0) / p.v0, p.delta);
    if (vL === null) return p.a * livre;
    var sEstrela = p.s0 + Math.max(0, v * p.T + (v * (v - vL)) / (2 * Math.sqrt(p.a * p.b)));
    return p.a * (livre - Math.pow(sEstrela / Math.max(s, 0.1), 2));
  }

  // Distância de equilíbrio do IDM para a velocidade v.
  function espacoEquilibrio(v, p) {
    return (p.s0 + v * p.T) / Math.sqrt(Math.max(1e-6, 1 - Math.pow(v / p.v0, p.delta)));
  }

  function criarEstrada(op) {
    op = op || {};
    var P = mesclar(PADRAO, op.parametros);
    var N = op.N || P.N;
    var dt = P.dt;
    var semente = op.semente === undefined ? 1 : op.semente;
    var comEvento = op.semEvento ? false : true;
    var fracCon = op.fracaoConectados || 0;
    var fracAviso = op.fracaoAviso || 0;
    var L = P.comprimento;

    var gMot = aleatorio(semente * 7919 + 1);
    var gTipo = aleatorio(semente * 104729 + 2);
    // ordem embaralhada fixa: os conectados de 25% estão entre os de 50%
    var ordem = [];
    var i;
    for (i = 0; i < N; i++) ordem.push(i);
    for (i = N - 1; i > 0; i--) { var j = Math.floor(gTipo.u() * (i + 1)); var t0 = ordem[i]; ordem[i] = ordem[j]; ordem[j] = t0; }
    var nCon = Math.round(fracCon * N);
    var nAviso = Math.round(fracAviso * (N - nCon));
    var tipos = new Array(N);
    for (i = 0; i < N; i++) tipos[ordem[i]] = i < nCon ? 'conectado' : i < nCon + nAviso ? 'aviso' : 'humano';
    tipos[0] = tipos[0]; // o primeiro carro faz a freada; o tipo dele não muda o evento

    var esp = espacoEquilibrio(P.vInicial, P.humano) + L;
    var xPrimeiro = -P.vInicial * P.evento.chegaEm; // chega ao ponto da freada (x = 0) em chegaEm segundos
    var carros = [];
    for (i = 0; i < N; i++) {
      var tau = P.reacao.mediana * Math.exp(P.reacao.sigma * gMot.normal());
      carros.push({ i: i, tipo: tipos[i], tau: tau, x: xPrimeiro - i * esp, v: P.vInicial, a: 0, avisoEm: null, vMin: P.vInicial, parou: false, segurado: false, passou: null });
    }

    // histórico para a percepção com atraso
    var maxAtraso = 3.0;
    var tamHist = Math.ceil(maxAtraso / dt) + 2;
    var histX = [], histV = [];
    function guardar() {
      histX.push(carros.map(function (c) { return c.x; }));
      histV.push(carros.map(function (c) { return c.v; }));
      if (histX.length > tamHist) { histX.shift(); histV.shift(); }
    }
    guardar();
    function atrasado(idx, atraso) {
      var n = Math.min(histX.length - 1, Math.round(atraso / dt));
      var k = histX.length - 1 - n;
      return { x: histX[k][idx], v: histV[k][idx] };
    }

    var k = 0;
    var fase = 'cruzeiro'; // do primeiro carro: cruzeiro, freando, segurando, retomando
    var tSegura = 0;
    var tAvisoGlobal = null; // instante em que a freada forte começou (dispara o aviso)
    var pCon = mesclar(P.humano, { T: P.conectado.T });

    function aceleracaoSeguidor(c, idx, t) {
      var tipo = c.tipo;
      var atento = tipo === 'aviso' && c.avisoEm !== null && t >= c.avisoEm && t < c.avisoEm + P.aviso.janela;
      var atraso, nOlha, p;
      if (tipo === 'conectado') { atraso = P.conectado.latencia; nOlha = P.conectado.antecipa; p = pCon; }
      else if (atento) { atraso = Math.min(c.tau, P.aviso.reacao); nOlha = P.aviso.antecipa; p = P.humano; }
      else { atraso = c.tau; nOlha = 1; p = P.humano; }
      var a = Infinity;
      for (var j = 1; j <= nOlha && idx - j >= 0; j++) {
        var lider = atrasado(idx - j, atraso);
        // O motorista estima onde o da frente está agora (posição vista + velocidade vista x atraso),
        // como o modo 'antecipa' de nucleo.js. Sem isso ele erraria a distância em v x atraso e andaria mais longe.
        var xEstimado = lider.x + lider.v * atraso;
        // distância média por carro até o j-ésimo à frente
        var s = (xEstimado - c.x - j * L) / j;
        a = Math.min(a, idm(c.v, lider.v, s, p));
      }
      return a;
    }

    function passo() {
      var t = k * dt;
      var acel = new Array(N);
      // primeiro carro: o animal
      var p0 = carros[0];
      if (comEvento) {
        if (fase === 'cruzeiro' && p0.x >= 0) { fase = 'freando'; tAvisoGlobal = t; }
        if (fase === 'freando' && p0.v <= P.evento.vMin) { fase = 'segurando'; tSegura = 0; }
        if (fase === 'segurando') { tSegura += dt; if (tSegura >= P.evento.segura) fase = 'retomando'; }
      }
      if (fase === 'freando') acel[0] = -P.evento.freio;
      else if (fase === 'segurando') acel[0] = 0;
      else if (fase === 'retomando') {
        acel[0] = p0.v < P.vInicial ? P.evento.retoma : 0; // volta à velocidade de antes e mantém
        if (p0.v >= P.vInicial) p0.v = P.vInicial;
      }
      else acel[0] = 0; // cruzeiro: mantém a velocidade
      if (fase === 'segurando') p0.v = Math.max(p0.v, P.evento.vMin);

      // aviso: chega aos carros com app depois da latência da rede
      if (tAvisoGlobal !== null) {
        for (var q = 1; q < N; q++) if (carros[q].tipo === 'aviso' && carros[q].avisoEm === null) carros[q].avisoEm = tAvisoGlobal + P.aviso.latencia;
      }
      for (var idx = 1; idx < N; idx++) acel[idx] = aceleracaoSeguidor(carros[idx], idx, t);

      // integra (balístico, sem velocidade negativa) e impede encostar.
      // A trava de 0,5 m segura quem reagiria tarde demais e bateria; "segurado" conta esses carros.
      for (idx = 0; idx < N; idx++) {
        var c = carros[idx];
        var a = acel[idx];
        var vNova = c.v + a * dt;
        var xNovo;
        if (vNova < 0) { xNovo = c.x - (c.v * c.v) / (2 * a); vNova = 0; }
        else xNovo = c.x + c.v * dt + 0.5 * a * dt * dt;
        if (idx > 0) {
          var limite = carros[idx - 1].x - L - 0.5;
          if (xNovo > limite) { c.segurado = true; xNovo = Math.max(c.x, limite); vNova = Math.min(vNova, carros[idx - 1].v); }
        }
        var xAntes = c.x;
        c.x = xNovo; c.v = vNova; c.a = a;
        if (c.v < c.vMin) c.vMin = c.v;
        if (c.v < P.parado) c.parou = true;
        if (c.passou === null && xAntes < P.marco && c.x >= P.marco) c.passou = t + dt * (P.marco - xAntes) / Math.max(1e-9, c.x - xAntes);
      }
      k++;
      guardar();
    }

    function resultado() {
      var paradas = 0, menor = Infinity, piorDesaceleracao = 0;
      carros.forEach(function (c, idx) {
        if (idx === 0) return;
        if (c.parou) paradas++;
        if (c.vMin < menor) menor = c.vMin;
      });
      return {
        aviso: AVISO,
        tipos: carros.map(function (c) { return c.tipo; }),
        vMin: carros.map(function (c) { return c.vMin; }),
        passou: carros.map(function (c) { return c.passou; }),
        paradas: paradas,
        segurados: carros.filter(function (c) { return c.segurado; }).length,
        menorVelocidade: menor,
        primeiroQueParou: (function () { for (var q = 1; q < N; q++) if (carros[q].parou) return q; return null; })(),
        ultimoQueParou: (function () { for (var q = N - 1; q >= 1; q--) if (carros[q].parou) return q; return null; })()
      };
    }

    var sim = {
      carros: carros,
      dt: dt,
      duracao: P.duracao,
      parametros: P,
      get t() { return k * dt; },
      get fasePrimeiro() { return fase; },
      get tFreada() { return tAvisoGlobal; },
      passo: function (seg) {
        var n = seg === undefined ? 1 : Math.round(seg / dt);
        for (var q = 0; q < n && k * dt < P.duracao - 1e-9; q++) passo();
        return sim;
      },
      terminou: function () { return k * dt >= P.duracao - 1e-9; },
      resultado: resultado
    };
    return sim;
  }

  function simularEstrada(op) {
    var s = criarEstrada(op);
    while (!s.terminou()) s.passo();
    return s.resultado();
  }

  // Atraso causado pela freada: compara com a mesma fila sem o animal (mesmos motoristas).
  function compararComSemEvento(op) {
    var com = simularEstrada(op);
    var sem = simularEstrada(Object.assign({}, op, { semEvento: true }));
    var atrasoTotal = 0, contados = 0;
    for (var i = 1; i < com.passou.length; i++) {
      if (com.passou[i] !== null && sem.passou[i] !== null) { atrasoTotal += com.passou[i] - sem.passou[i]; contados++; }
    }
    com.atrasoTotal = atrasoTotal;
    com.carrosMedidos = contados;
    return com;
  }

  return {
    AVISO: AVISO,
    PADRAO: PADRAO,
    idm: idm,
    espacoEquilibrio: espacoEquilibrio,
    criarEstrada: criarEstrada,
    simularEstrada: simularEstrada,
    compararComSemEvento: compararComSemEvento
  };
});
