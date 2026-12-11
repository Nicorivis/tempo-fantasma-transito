/*
 * Corredor: 2 ou 3 semáforos seguidos na mesma avenida, uma faixa. A fila sai do 1º semáforo e pode parar
 * de novo no 2º e no 3º, conforme a defasagem entre os verdes (onda verde ou não).
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node). Usa nucleo.js.
 *
 * Mesmos motoristas de nucleo.js (mesma semente, mesmos sorteios de reação, distração e tipo) e o mesmo IDM.
 * Diferenças, todas ESCOLHA DO PROJETO:
 * - o carro pode parar e sair várias vezes; cada saída segue a regra de nucleo.js (o 1º da fila reage ao verde,
 *   os outros ao carro da frente; o distraído só olha a rua depois de um tempo sorteado, contado do verde);
 * - o conectado segue o da frente com o IDM e intervalo de 0,7 s se o da frente também é conectado (no lugar
 *   do CACC de nucleo.js) e 1,0 s se não é;
 * - no amarelo, o carro para se consegue parar antes da linha freando até 3 m/s²; se não, passa;
 * - parada = abaixo de 0,5 m/s por 1 s ou mais, a mesma regra usada no NGSIM (docs/dados/ngsim-corredor.md).
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./nucleo.js'));
  else raiz.CorredorFantasma = fabrica(raiz.TempoFantasma);
})(typeof self !== 'undefined' ? self : this, function (TF) {
  'use strict';

  var P0 = TF.PARAMETROS_PADRAO;

  var PADRAO = {
    N: 30, // carros na fila do 1º semáforo: mais do que passa num verde. ESCOLHA DO PROJETO.
    comprimento: P0.geometria.comprimento,
    s0: P0.geometria.s0,
    dt: 0.05, // s
    duracao: 300, // s simulados
    amostrarCada: 0, // s (0 = não guarda as trajetórias)
    // Linhas de parada a 200 m uma da outra (em Peachtree e Lankershim os pares ficam entre 94 e 208 m;
    // docs/dados/ngsim-corredor.md). Ciclo de 90 s e verde de 30 s, como nas outras páginas. ESCOLHA DO PROJETO.
    sinais: [
      { x: 0, verde: 30, amarelo: 3, ciclo: 90 },
      { x: 200, verde: 30, amarelo: 3, ciclo: 90 },
      { x: 400, verde: 30, amarelo: 3, ciclo: 90 }
    ],
    vProgressao: 40 / 3.6, // m/s. Velocidade da onda verde (40 km/h). ESCOLHA DO PROJETO.
    freioDecisao: 3.0, // m/s². No amarelo, para quem consegue parar freando até isso. ESCOLHA DO PROJETO.
    paradaAbaixoDe: 0.5, // m/s. Como no NGSIM.
    paradaMinima: 1.0 // s. Como no NGSIM.
  };

  function copiar(o) { return JSON.parse(JSON.stringify(o)); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function arred(x, c) { if (x === null || x === undefined) return null; var f = Math.pow(10, c); return Math.round(x * f) / f; }

  // Defasagem de cada semáforo: segundos entre o verde do 1º e o verde dele.
  //   'ondaVerde': o verde abre quando a frente da fila chega, andando na velocidade de progressão;
  //   'contraOnda': cada semáforo meio ciclo depois do anterior (quem sai de um chega no vermelho do outro);
  //   'simultaneo': todos abrem juntos.
  function defasagens(opcoes) {
    opcoes = opcoes || {};
    var sinais = opcoes.sinais || PADRAO.sinais;
    var vp = opcoes.vProgressao || PADRAO.vProgressao;
    var tipo = opcoes.tipo || 'ondaVerde';
    return sinais.map(function (s, j) {
      if (tipo === 'simultaneo') return 0;
      if (tipo === 'contraOnda') return mod(j * s.ciclo / 2, s.ciclo);
      return arred(mod((s.x - sinais[0].x) / vp, s.ciclo), 2);
    });
  }

  function fase(s, t) { return mod(t - s.defasagem, s.ciclo); }
  function cor(s, t) {
    var f = fase(s, t);
    return f < s.verde ? 'verde' : f < s.verde + s.amarelo ? 'amarelo' : 'vermelho';
  }

  function criarCorredor(opcoes) {
    opcoes = opcoes || {};
    var semente = opcoes.semente === undefined ? 1 : opcoes.semente;
    var N = opcoes.N || PADRAO.N;
    var dt = opcoes.dt || PADRAO.dt;
    var duracao = opcoes.duracao || PADRAO.duracao;
    var amostrarCada = opcoes.amostrarCada || 0;
    var L = PADRAO.comprimento, s0 = PADRAO.s0;
    var sinais = copiar(opcoes.sinais || PADRAO.sinais);
    var def = opcoes.defasagem;
    if (Array.isArray(def)) sinais.forEach(function (s, j) { s.defasagem = def[j] || 0; });
    else if (typeof def === 'string' || sinais.some(function (s) { return s.defasagem === undefined; })) {
      var d = defasagens({ tipo: def || 'ondaVerde', sinais: sinais, vProgressao: opcoes.vProgressao });
      sinais.forEach(function (s, j) { s.defasagem = d[j]; });
    }
    var fracaoConectados = opcoes.fracaoConectados || 0;
    var fracaoAviso = opcoes.fracaoAviso || 0;
    var fracaoDistraidos = opcoes.fracaoDistraidos === undefined ? P0.distracao.fracao : opcoes.fracaoDistraidos;
    var freio = PADRAO.freioDecisao;

    var pHumano = P0.humano;
    var aCon = P0.conectado.a === null ? pHumano.a : P0.conectado.a;
    var pConPelotao = Object.assign({}, pHumano, { T: P0.conectado.Tc, a: aCon });
    var pConSemRede = Object.assign({}, pHumano, { T: P0.conectado.TSemRede, a: aCon });

    // Mesmos sorteios de nucleo.js (criarSemaforo): mesma semente, mesmos motoristas e tipos.
    var gMot = TF.criarAleatorio(TF.subSemente(semente, 1));
    var gTipo = TF.criarAleatorio(TF.subSemente(semente, 2));
    var ordem = [], i;
    for (i = 0; i < N; i++) ordem.push(i);
    for (i = N - 1; i > 0; i--) {
      var j = Math.floor(gTipo.uniforme() * (i + 1));
      var tmp = ordem[i]; ordem[i] = ordem[j]; ordem[j] = tmp;
    }
    var nCon = Math.round(fracaoConectados * N);
    var nAviso = Math.round(fracaoAviso * (N - nCon));
    var tipos = new Array(N);
    for (i = 0; i < N; i++) tipos[ordem[i]] = i < nCon ? 'conectado' : i < nCon + nAviso ? 'aviso' : 'humano';

    var carros = [];
    for (i = 0; i < N; i++) {
      var zReacao = gMot.normal(), uDistraido = gMot.uniforme(), zDistracao = gMot.normal();
      var tipo = tipos[i];
      var distraido = tipo === 'humano' && uDistraido < fracaoDistraidos;
      var fV = Math.exp(P0.reacao.sigma * zReacao), fS = Math.exp(P0.reacao.sigmaSeguidor * zReacao);
      var x0 = sinais[0].x - s0 - i * (L + s0);
      carros.push({
        indice: i, tipo: tipo, distraido: distraido,
        olhaEm: distraido ? P0.distracao.mediana * Math.exp(P0.distracao.sigma * zDistracao) : 0,
        reacaoVerde: tipo === 'humano' ? P0.reacao.mediana * fV : tipo === 'aviso' ? P0.aviso.medianaReacao * fV : P0.conectado.latencia,
        reacao: tipo === 'conectado' ? P0.conectado.reacaoMaquina : P0.reacao.medianaSeguidor * fS,
        x: x0, x0: x0, v: 0, a: 0,
        modo: 'parado', tArranque: null, olhaAte: null, xFrenteAoParar: null,
        decisao: sinais.map(function () { return null; }),
        cruzou: sinais.map(function () { return null; }),
        paradas: sinais.map(function () { return 0; }),
        lentoDesde: 0, andandoDesde: null, contada: false, sinalDaParada: 0
      });
    }
    for (i = 1; i < N; i++) carros[i].xFrenteAoParar = carros[i - 1].x;

    function proximoSinal(c) {
      for (var k = 0; k < sinais.length; k++) if (sinais[k].x > c.x + 1e-6) return k;
      return -1;
    }

    var k = 0, passosTotais = Math.round(duracao / dt);
    var passosAmostra = amostrarCada > 0 ? Math.max(1, Math.round(amostrarCada / dt)) : 0;
    var trajetorias = [];
    function amostrar() {
      trajetorias.push({ t: arred(k * dt, 3), x: carros.map(function (c) { return arred(c.x, 2); }), v: carros.map(function (c) { return arred(c.v, 3); }) });
    }
    if (passosAmostra) amostrar();

    function umPasso() {
      var t = k * dt, idx, c, frente, js, s;

      // 1) Quem está parado: vê o verde ou o carro da frente andar e programa a saída.
      for (idx = 0; idx < N; idx++) {
        c = carros[idx];
        if (c.modo !== 'parado' || c.tArranque !== null) continue;
        frente = carros[idx - 1];
        js = proximoSinal(c);
        s = js >= 0 ? sinais[js] : null;
        // o distraído olha o celular no vermelho: só volta a olhar a rua `olhaEm` depois de o verde abrir
        if (s && c.olhaAte === null && cor(s, t) === 'verde') c.olhaAte = t - fase(s, t) + c.olhaEm;
        var primeiro = s && (!frente || frente.x - L >= s.x) && s.x - c.x < 20;
        if (primeiro) {
          if (cor(s, t) !== 'verde') continue;
          var tg = t - fase(s, t);
          c.tArranque = c.tipo === 'conectado' ? Math.max(t, tg + c.reacaoVerde) : Math.max(t, tg + c.olhaEm) + c.reacaoVerde;
        } else if (frente) {
          var andou = frente.x - c.xFrenteAoParar;
          if (c.tipo === 'conectado') {
            if (frente.v > P0.conectado.sensorVelocidade || andou > 0.05) c.tArranque = t + c.reacao;
          } else if (andou > P0.percepcao.deslocamento || frente.v > P0.percepcao.velocidade) {
            c.tArranque = Math.max(t, c.olhaAte === null ? t : c.olhaAte) + c.reacao;
          }
        }
      }
      // 2) Solta o freio de quem chegou a hora.
      for (idx = 0; idx < N; idx++) {
        c = carros[idx];
        if (c.modo === 'parado' && c.tArranque !== null && t >= c.tArranque - 1e-9) {
          c.modo = 'andando'; c.tArranque = null; c.olhaAte = null;
        }
      }
      // 3) Acelerações: o carro da frente e, se for para parar, a linha do próximo semáforo.
      var acel = new Array(N);
      for (idx = 0; idx < N; idx++) {
        c = carros[idx];
        if (c.modo === 'parado') { acel[idx] = 0; continue; }
        frente = carros[idx - 1];
        var p = pHumano;
        if (c.tipo === 'conectado') p = frente && frente.tipo === 'conectado' ? pConPelotao : frente ? pConSemRede : pHumano;
        var a = TF.aceleracaoIDM(c.v, frente ? frente.v : null, frente ? frente.x - L - c.x : Infinity, p);
        js = proximoSinal(c);
        if (js >= 0) {
          s = sinais[js];
          var co = cor(s, t);
          if (co === 'verde') c.decisao[js] = null;
          else if (c.decisao[js] === null) {
            var dist = s.x - c.x;
            c.decisao[js] = co === 'vermelho' || dist >= (c.v * c.v) / (2 * freio) ? 'para' : 'passa';
          }
          if (co !== 'verde' && c.decisao[js] === 'para') a = Math.min(a, TF.aceleracaoIDM(c.v, 0, s.x - c.x, p));
        }
        acel[idx] = a;
      }
      // 4) Integra, conta cruzamentos e paradas.
      for (idx = 0; idx < N; idx++) {
        c = carros[idx];
        var xAntes = c.x, a2 = acel[idx], vN = c.v + a2 * dt;
        if (vN < 0) { c.x = a2 < 0 ? c.x + (-c.v * c.v) / (2 * a2) : c.x; c.v = 0; }
        else { c.x = c.x + c.v * dt + 0.5 * a2 * dt * dt; c.v = vN; }
        frente = carros[idx - 1];
        if (frente && c.x > frente.x - L) { c.x = frente.x - L; c.v = Math.min(c.v, frente.v); } // nunca atravessa
        c.a = a2;
        for (var q = 0; q < sinais.length; q++) {
          if (c.cruzou[q] === null && xAntes < sinais[q].x && c.x >= sinais[q].x) {
            c.cruzou[q] = arred(t + dt * (sinais[q].x - xAntes) / (c.x - xAntes), 3);
          }
        }
        var tn = t + dt;
        if (c.v < PADRAO.paradaAbaixoDe) {
          c.andandoDesde = null;
          if (c.lentoDesde === null) { c.lentoDesde = tn; c.sinalDaParada = proximoSinal(c); }
          if (!c.contada && tn - c.lentoDesde >= PADRAO.paradaMinima - 1e-9 && c.sinalDaParada >= 0) {
            c.paradas[c.sinalDaParada] += 1; c.contada = true;
          }
        } else {
          if (c.andandoDesde === null) c.andandoDesde = tn;
          if (tn - c.andandoDesde >= PADRAO.paradaMinima - 1e-9) { c.lentoDesde = null; c.contada = false; }
        }
        if (c.modo === 'andando' && c.v < 0.05 && a2 <= 0) {
          c.modo = 'parado'; c.v = 0; c.tArranque = null; c.olhaAte = null;
          c.xFrenteAoParar = frente ? frente.x : null;
        }
      }
      k += 1;
      if (passosAmostra && k % passosAmostra === 0) amostrar();
    }

    function resultado() {
      var ult = sinais.length - 1;
      var v0 = pHumano.v0;
      var somaPar = 0, somaDeNovo = 0, somaAtraso = 0, somaParadas = 0;
      var porPar = [];
      for (var q = 0; q < ult; q++) porPar.push({ pararam: 0, deNovo: 0 });
      var lista = carros.map(function (c) {
        for (var q2 = 0; q2 < ult; q2++) {
          if (c.cruzou[q2] !== null && c.cruzou[q2 + 1] !== null && c.paradas[q2] > 0) {
            porPar[q2].pararam += 1;
            if (c.paradas[q2 + 1] > 0) porPar[q2].deNovo += 1;
          }
        }
        var fim = c.cruzou[ult] === null ? duracao : c.cruzou[ult];
        somaAtraso += fim - (sinais[ult].x - c.x0) / v0;
        for (var q3 = 1; q3 <= ult; q3++) somaParadas += c.paradas[q3];
        return { tipo: c.tipo, distraido: c.distraido, cruzou: c.cruzou.slice(), paradas: c.paradas.slice() };
      });
      porPar.forEach(function (pp) { somaPar += pp.pararam; somaDeNovo += pp.deNovo; });
      return {
        aviso: TF.AVISO,
        semente: semente,
        sinais: sinais,
        carros: lista,
        passaram: sinais.map(function (s, q) { return lista.filter(function (c) { return c.cruzou[q] !== null; }).length; }),
        paramDeNovo: somaPar ? somaDeNovo / somaPar : 0,
        paramDeNovoPorPar: porPar.map(function (pp) { return pp.pararam ? pp.deNovo / pp.pararam : null; }),
        paradasPorCarro: somaParadas / N, // paradas depois do 1º semáforo
        atrasoMedio: somaAtraso / N, // s; quem não passou o último conta até o fim da simulação
        trajetorias: trajetorias
      };
    }

    var sim = {
      carros: carros,
      sinais: sinais,
      get t() { return arred(k * dt, 9); },
      dt: dt,
      cor: function (j, t) { return cor(sinais[j], t === undefined ? k * dt : t); },
      passo: function (segundos) {
        var n = segundos === undefined ? 1 : Math.round(segundos / dt);
        for (var q = 0; q < n && k < passosTotais; q++) umPasso();
        return sim;
      },
      terminou: function () { return k >= passosTotais; },
      resultado: resultado
    };
    return sim;
  }

  function simularCorredor(opcoes) {
    var sim = criarCorredor(opcoes);
    while (!sim.terminou()) sim.passo();
    return sim.resultado();
  }

  return {
    AVISO: TF.AVISO,
    PADRAO: PADRAO,
    defasagens: defasagens,
    cor: cor, // cor(sinal, t): 'verde', 'amarelo' ou 'vermelho' (sinal com x, verde, amarelo, ciclo, defasagem)
    criarCorredor: criarCorredor,
    simularCorredor: simularCorredor
  };
});
