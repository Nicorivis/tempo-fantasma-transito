/*
 * Avenida do dia a dia: 800 m, duas faixas por sentido, três semáforos, ônibus parando no ponto, ruas laterais,
 * troca de faixa e a escolha de cada motorista no amarelo.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node).
 * Usa os motoristas e o IDM de nucleo.js e as defasagens de corredor.js.
 *
 * Desenho: docs/superpowers/specs/2026-12-14-avenida-design.md. Números e fontes: nota de pesquisa 24.
 * Cada sentido é uma simulação separada: só os semáforos são comuns. Em cada sentido, x é a frente do veículo,
 * de 0 a 800 m na direção da viagem. Faixa 0 é a da direita, 1 a da esquerda e -1 a baia do ônibus.
 *
 * O sistema só informa o que já aconteceu. Nenhum tipo de ajuda muda a escolha no amarelo (HIPÓTESE: nenhum
 * estudo achado mostra mudança).
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./nucleo.js'), require('./corredor.js'));
  else raiz.AvenidaFantasma = fabrica(raiz.TempoFantasma, raiz.CorredorFantasma);
})(typeof self !== 'undefined' ? self : this, function (TF, CO) {
  'use strict';

  var P0 = TF.PARAMETROS_PADRAO;
  var KMH = 1 / 3.6;

  var PADRAO = {
    comprimentoVia: 800,
    centros: [200, 400, 600],
    larguraCruzamento: 14,
    semaforo: { verde: 45, amarelo: 4, vermelhoGeral: 1.5, ciclo: 90 },
    porFaixa: 600,
    intervaloMinimo: 2,
    velocidade: { media: 47 * KMH, desvio: 7 * KMH, minimo: 30 * KMH, maximo: 65 * KMH },
    velocidadeOnibus: { media: 42 * KMH, desvio: 5 * KMH },
    amarelo: { media: 3.75, escala: 0.592, minimo: 2, maximo: 5.5, freioMaximo: 4.4, freioTranquilo: 3.0 },
    reacaoAmarelo: { carro: 1.1, onibus: 1.3, desvio: 0.25, minimo: 0.6, maximo: 2.0 },
    freioAmarelo: { carro: 2.8, onibus: 2.5, desvio: 0.52, minimo: 1.5, maximo: 4.4 },
    troca: {
      cortesia: 0.5, ganhoMinimo: 1.4, freioSeguro: 4, fatorT: 0.6, voltaDoT: 10, folgaFrente: 2.5, folgaAtras: 4.5,
      zonaProibida: 30, espera: 5, duracao: 3, velocidadeMinima: 5 * KMH, bonusFila: 1, olharFila: 100
    },
    saida: { fracao: 0.08, avisoAntes: 150, velocidade: 20 * KMH, alivio: 1, alivioAte: 3 },
    onibus: { porHora: 55, comprimento: 12, a: 1.0, b: 1.5, fracaoPara: 0.5, tempoMedio: 15, cv: 0.6, minimo: 5, maximo: 60 },
    ponto: { cruzamento: 1, recuo: 30, brechaBaia: 7, esperaBaia: 30 },
    cruzamentoLivre: { velocidade: 3, sobra: 1.5, olhar: 60 },
    paradaAbaixoDe: 0.5,
    paradaMinima: 1,
    freadaForte: { limite: 3.2, duracao: 0.6 },
    aquecimento: 300,
    medido: 3600,
    limiteExtra: 1800,
    dt: 0.1
  };

  var ORIGEM = {
    comprimentoVia: 'ESCOLHA DO PROJETO.',
    centros: 'ESCOLHA DO PROJETO: um semáforo a cada 200 m, como em corredor.js.',
    larguraCruzamento: 'ESCOLHA DO PROJETO: 14 m, duas pistas de duas faixas de 3,5 m.',
    semaforo: 'ESCOLHA DO PROJETO: ciclo de 90 s e verde de 45 s. Amarelo de 4 s e vermelho geral na ordem do manual brasileiro (nota 24).',
    porFaixa: 'ESCOLHA DO PROJETO dentro de 500 a 700 por faixa, contagens brasileiras (nota 24, ESTIMATIVA).',
    intervaloMinimo: 'ESCOLHA DO PROJETO.',
    velocidade: 'Média e desvio medidos em 429 carros (nota 24). Os cortes são ESCOLHA DO PROJETO.',
    velocidadeOnibus: 'Média e desvio medidos em 49 ônibus (nota 24). Amostra pequena.',
    amarelo: 'Gates, Noyce e Laracuente (EUA, rua, 2007), equação 9; os pontos são ESTIMATIVA. Freio máximo: pista de teste. Freio tranquilo (quem ia passar e ficou preso ainda para): corredor.js.',
    reacaoAmarelo: 'Sousa, COPPE/UFRJ, 2011: rua, Rio de Janeiro (nota 24).',
    freioAmarelo: 'Sousa, COPPE/UFRJ, 2011: rua, Rio de Janeiro (nota 24). Os cortes são ESCOLHA DO PROJETO.',
    troca: 'Regra MOBIL, de Kesting, Treiber e Helbing. Duração e folgas: NGSIM, medida nossa (nota 24). Cortesia e ganho mínimo: ajustados para cair nas medidas de Peachtree (o ganho de 1,4 m/s² é bem maior que o publicado para autoestrada, 0,1 a 0,3). Espera e bônus de fila: ESCOLHA DO PROJETO.',
    saida: 'ESCOLHA DO PROJETO. A fração é a de uma avenida de Fortaleza (nota 24). Para caber na direita, o carro alivia o pé, mas nunca abaixo de 3 m/s: ninguém estaciona na esquerda esperando vaga.',
    onibus: 'Frequência: Grande Vitória, 50 a 60 por hora. Tempo parado: entre os valores de Fortaleza (nota 24). Variação de 0,6: ESCOLHA DO PROJETO, entre 0,3 (BRT de Fortaleza) e 1,1 (Washington), medidas da nota 24. Fração que para: ESCOLHA DO PROJETO, sem fonte.',
    ponto: 'ESCOLHA DO PROJETO, inclusive a vez dada depois de 30 s. Brecha de 7 s: nota 24.',
    cruzamentoLivre: 'ESCOLHA DO PROJETO, para cumprir o art. 45 do CTB.',
    paradaAbaixoDe: 'A mesma regra usada no NGSIM e em corredor.js.',
    paradaMinima: 'A mesma regra usada no NGSIM e em corredor.js.',
    freadaForte: 'Limite usado em estudos com telemetria (nota 24).',
    aquecimento: 'ESCOLHA DO PROJETO: tempo para a avenida encher.',
    medido: 'ESCOLHA DO PROJETO: uma hora de pico.',
    limiteExtra: 'ESCOLHA DO PROJETO: prazo para os carros medidos saírem.',
    dt: 'ESCOLHA DO PROJETO: passo de cálculo.'
  };

  function mod(a, n) { return ((a % n) + n) % n; }
  function limitar(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function arred(x, c) { if (x === null || x === undefined || !isFinite(x)) return null; var f = Math.pow(10, c); return Math.round(x * f) / f; }
  function ou(x, padrao) { return x === undefined || x === null ? padrao : x; }

  // ---------------------------------------------------------------- pedidos de viagem

  // Motorista: todos os sorteios saem juntos, para o mesmo pedido ter sempre o mesmo motorista.
  function sortearMotorista(g, onibus) {
    var vel = onibus ? PADRAO.velocidadeOnibus : PADRAO.velocidade, A = PADRAO.amarelo, R = PADRAO.reacaoAmarelo, F = PADRAO.freioAmarelo;
    var zV = g.normal(), u = limitar(g.uniforme(), 1e-6, 1 - 1e-6), zR = g.normal(), zF = g.normal();
    return {
      reacao: g.normal(),
      uDistraido: g.uniforme(),
      distracao: g.normal(),
      uTipo: g.uniforme(),
      v0: limitar(vel.media + vel.desvio * zV, PADRAO.velocidade.minimo, PADRAO.velocidade.maximo),
      // limite em segundos até a linha: se falta mais que isso, para
      amarelo: limitar(A.media + A.escala * Math.log(u / (1 - u)), A.minimo, A.maximo),
      reacaoAmarelo: limitar((onibus ? R.onibus : R.carro) + R.desvio * zR, R.minimo, R.maximo),
      freioAmarelo: limitar((onibus ? F.onibus : F.carro) + F.desvio * zF, F.minimo, F.maximo)
    };
  }

  function sortearSaida(g, aPartirDe) {
    var saiEm = null;
    for (var j = 0; j < PADRAO.centros.length; j++) {
      var u = g.uniforme();
      if (saiEm === null && j >= aPartirDe && u < PADRAO.saida.fracao) saiEm = j;
    }
    return saiEm;
  }

  // Quem quer entrar na avenida, e quando, num sentido. Não depende da ajuda nem dos problemas ligados.
  function gerarDemanda(opcoes) {
    opcoes = opcoes || {};
    var semente = ou(opcoes.semente, 1), duracao = ou(opcoes.duracao, PADRAO.aquecimento + PADRAO.medido);
    var porFaixa = ou(opcoes.porFaixa, PADRAO.porFaixa);
    var B = PADRAO.onibus;
    var fracaoPara = ou(opcoes.fracaoPara, B.fracaoPara), tempoMedio = ou(opcoes.tempoNoPonto, B.tempoMedio);
    var minimo = PADRAO.intervaloMinimo;
    var sigma = Math.sqrt(Math.log(1 + B.cv * B.cv));

    function chegadas(canal, porHora, piso) {
      var g = TF.criarAleatorio(TF.subSemente(semente, canal)), l = [];
      if (!(porHora > 0)) return l;
      var sobra = Math.max(0, 3600 / porHora - piso);
      var t = -Math.log(1 - g.uniforme()) * (3600 / porHora);
      while (t < duracao) { l.push(t); t += piso - Math.log(1 - g.uniforme()) * sobra; }
      return l;
    }
    function pedidos(canal, horas, base) {
      var g = TF.criarAleatorio(TF.subSemente(semente, canal));
      return horas.map(function (t) {
        var z = sortearMotorista(g, base.onibus);
        var saiEm = sortearSaida(g, base.entraEm === null ? 0 : base.entraEm + 1);
        var uPara = g.uniforme(), zTempo = g.normal();
        return {
          id: 0, t: t, faixa: base.faixa, onibus: base.onibus, z: z, entraEm: base.entraEm,
          saiEm: base.onibus ? null : saiEm,
          paraNoPonto: base.onibus && uPara < fracaoPara,
          tempoNoPonto: base.onibus ? limitar(tempoMedio * Math.exp(sigma * zTempo - sigma * sigma / 2), B.minimo, B.maximo) : 0
        };
      });
    }
    var direita = pedidos(21, chegadas(11, porFaixa, minimo), { faixa: 0, onibus: false, entraEm: null })
      .concat(pedidos(23, chegadas(13, B.porHora, minimo), { faixa: 0, onibus: true, entraEm: null }))
      .sort(function (a, b) { return a.t - b.t; });
    for (var i = 1; i < direita.length; i++) direita[i].t = Math.max(direita[i].t, direita[i - 1].t + minimo);
    var principal = direita.concat(pedidos(22, chegadas(12, porFaixa, minimo), { faixa: 1, onibus: false, entraEm: null }))
      .sort(function (a, b) { return a.t - b.t || a.faixa - b.faixa; });
    principal.forEach(function (p, k) { p.id = k + 1; });

    var laterais = [];
    PADRAO.centros.forEach(function (_, j) {
      var l = pedidos(41 + j, chegadas(31 + j, 2 * porFaixa * PADRAO.saida.fracao, minimo), { faixa: 0, onibus: false, entraEm: j });
      l.forEach(function (p, k) { p.id = 100000 * (j + 1) + k; });
      laterais = laterais.concat(l);
    });
    laterais.sort(function (a, b) { return a.t - b.t; });
    return { principal: principal, laterais: laterais };
  }

  // ---------------------------------------------------------------- regras soltas

  function freioPara(v, dist) { return (v * v) / (2 * Math.max(dist, 0.05)); }

  // Parar ou passar quando o amarelo abre. `z` traz o limite (s) e a reação (s) do motorista.
  // Sem "cada um decide", todos usam o mesmo limite, a média: assim a comparação mede só a diferença entre as pessoas.
  function decidirAmarelo(o) {
    var A = PADRAO.amarelo;
    if (o.v < 0.05) return 'para';
    var T = o.dist / o.v;
    if (T < A.minimo) return 'passa';
    var precisa = freioPara(o.v, o.dist - o.v * o.z.reacaoAmarelo);
    if (o.regraFreio) return precisa <= A.freioTranquilo ? 'para' : 'passa'; // todos param se dá para frear com calma
    if (precisa > A.freioMaximo) return 'passa';
    return T > (o.cadaUm ? o.z.amarelo : A.media) ? 'para' : 'passa';
  }

  // ---------------------------------------------------------------- um sentido da avenida

  function criarSentido(cfg) {
    var S = PADRAO.semaforo, TR = PADRAO.troca, PT = PADRAO.ponto, dt = cfg.dt;
    var prob = cfg.problemas;
    var sinais = cfg.sinais; // { x: linha de parada, fim: outro lado do cruzamento, defasagem }
    var L0 = P0.geometria.comprimento, s0 = P0.geometria.s0;
    var demanda = gerarDemanda(cfg);
    var filas = [0, 1].map(function (f) { return demanda.principal.filter(function (p) { return p.faixa === f; }); });
    var proximo = [0, 0];
    var filasLaterais = sinais.map(function (_, j) { return prob.laterais ? demanda.laterais.filter(function (p) { return p.entraEm === j; }) : []; });
    var proximoLateral = sinais.map(function () { return 0; });
    var ultimaLateral = sinais.map(function () { return -1e9; });
    var sobram = sinais.map(function () { return 0; }); // quem perdeu a saída ocupa o lugar de um carro que entraria ali
    var fotos = []; // posições dos últimos 4 s, para medir a fila como no NGSIM
    var xPonto = sinais[PT.cruzamento].fim + PT.recuo + PADRAO.onibus.comprimento;
    var ini = cfg.aquecimento, fimMedida = cfg.aquecimento + cfg.medido;

    var vs = []; // veículos na rua, do mais adiantado para o mais atrasado
    var passo = 0;
    var m = {
      viagens: [], velocidades: [], paradas: 0, freadas: 0, onibus: [], esperas: [], terminaram: 0, cruzaram: 0, vermelho: 0,
      maiorAtrasoNoVermelho: 0, km: 0, parado: 0, livre: 0, trocas: 0, obrigatorias: 0, trocou450: 0, completos: 0, filaMenor: 0, filaComparada: 0,
      encostou: 0, maiorParada: 0, primeiroSinal: 0, freadaMaxima: 0
    };
    var contaMedido = function (p) { return p.t >= ini && p.t < fimMedida; };
    var faltam = filas[0].concat(filas[1]).filter(contaMedido).length;

    var eu = {
      veiculos: vs, sinais: sinais, entraram: 0, sairam: 0, sairamADireita: 0, perderamASaida: 0, medidas: m, xPonto: xPonto,
      cor: cor, corLateral: corLateral, umPasso: umPasso,
      faltam: function () { return faltam; },
      esperandoFora: function (t) {
        return filas.map(function (l, f) { var n = 0; while (proximo[f] + n < l.length && l[proximo[f] + n].t <= t) n++; return n; });
      }
    };

    function fase(j, t) { return mod(t - sinais[j].defasagem + 1e-7, S.ciclo); }
    function cor(j, t) {
      if (cfg.sempreVerde) return 'verde';
      var f = fase(j, t);
      return f < S.verde ? 'verde' : f < S.verde + S.amarelo ? 'amarelo' : 'vermelho';
    }
    function corLateral(j, t) {
      if (cfg.sempreVerde) return 'vermelho';
      var f = fase(j, t), de = S.verde + S.amarelo + S.vermelhoGeral, ate = S.ciclo - S.amarelo - S.vermelhoGeral;
      return f < de || f >= ate + S.amarelo ? 'vermelho' : f < ate ? 'verde' : 'amarelo';
    }
    function ocupa(v, f) { return v.faixa === f || v.faixaAntiga === f; }
    function proximoSinal(v) {
      for (var j = 0; j < sinais.length; j++) if (sinais[j].x > v.x + 1e-6) return j;
      return -1;
    }

    function criarVeiculo(p, faixa, x, v, t) {
      var z = p.z, tipo = 'humano';
      if (!p.onibus) {
        if (z.uTipo < cfg.fracaoConectados) tipo = 'conectado';
        else if (z.uTipo < cfg.fracaoConectados + (1 - cfg.fracaoConectados) * cfg.fracaoAviso) tipo = 'aviso';
      }
      var veria = prob.distraidos && z.uDistraido < P0.distracao.fracao; // estaria distraído sem ajuda
      var distraido = veria && tipo === 'humano';
      var fV = Math.exp(P0.reacao.sigma * z.reacao), fS = Math.exp(P0.reacao.sigmaSeguidor * z.reacao);
      var B = PADRAO.onibus, H = P0.humano;
      var olha = veria ? P0.distracao.mediana * Math.exp(P0.distracao.sigma * z.distracao) : 0;
      var olhaEm = distraido ? olha : 0;
      var reacaoVerde = tipo === 'humano' ? P0.reacao.mediana * fV : tipo === 'aviso' ? P0.aviso.medianaReacao * fV : P0.conectado.latencia;
      if (tipo === 'aviso' && cfg.atrasoAviso !== null) {
        // Aviso que chega tarde: vale o que vier primeiro, ver o verde sozinho ou o aviso (a mesma regra de nucleo.js).
        olhaEm = Math.min(olha, cfg.atrasoAviso);
        reacaoVerde = Math.min(olha + P0.reacao.mediana * fV, cfg.atrasoAviso + reacaoVerde) - olhaEm;
      }
      return {
        id: p.id, onibus: p.onibus, tipo: tipo, distraido: distraido, entraEm: p.entraEm, saiEm: p.saiEm, queriaSair: p.saiEm !== null,
        x: x, v: v, a: 0, L: p.onibus ? B.comprimento : L0, v0: z.v0, faixa: faixa, faixaAntiga: null, trocaAte: 0, ultimaTroca: -1e9, relaxaDe: -1e9,
        par: { v0: z.v0, T: H.T, a: p.onibus ? B.a : H.a, b: p.onibus ? B.b : H.b, delta: H.delta, s0: H.s0 },
        z: z, chegou: p.t, entrou: t, medido: p.entraEm === null && contaMedido(p),
        olhaEm: olhaEm,
        reacaoVerde: reacaoVerde,
        reacao: tipo === 'conectado' ? P0.conectado.reacaoMaquina : P0.reacao.medianaSeguidor * fS,
        modo: 'andando', tArranque: null, olhaAte: null, refId: null, refX: null,
        decisao: null, freiaEm: 0,
        paraNoPonto: p.paraNoPonto && !!prob.onibus, tempoNoPonto: p.tempoNoPonto, noPonto: false, fezPonto: false, pontoAte: 0, saindoDesde: null,
        lentoDesde: null, andandoDesde: t, contada: false, nParadas: 0, parado: 0, freandoDesde: null, freadaContada: false, nFreadas: 0, trocou450: false,
        lider: null, lider2: null
      };
    }

    // Entrada pelo começo da rua: só quando cabe; quem não cabe espera fora.
    function entrar(t) {
      for (var f = 0; f < 2; f++) {
        var p = filas[f][proximo[f]];
        if (!p || p.t > t) continue;
        var ultimo = null, i;
        for (i = vs.length - 1; i >= 0; i--) if (ocupa(vs[i], f)) { ultimo = vs[i]; break; }
        var v = p.z.v0;
        if (ultimo) {
          var folga = ultimo.x - ultimo.L;
          if (folga < s0 + 1) continue;
          v = Math.min(v, (folga - s0) / P0.humano.T, Math.sqrt(2 * 1.5 * (folga - s0) + ultimo.v * ultimo.v));
        }
        vs.push(criarVeiculo(p, f, 0, v, t));
        proximo[f]++;
        eu.entraram++;
        if (contaMedido(p)) m.esperas.push({ chegou: p.t, espera: t - p.t });
      }
    }

    // Entrada pela rua lateral, à direita, no verde da lateral.
    function entrarLaterais(t) {
      for (var j = 0; j < sinais.length; j++) {
        while (sobram[j] > 0 && filasLaterais[j][proximoLateral[j]] && filasLaterais[j][proximoLateral[j]].t <= t) { proximoLateral[j]++; sobram[j]--; }
        var p = filasLaterais[j][proximoLateral[j]];
        if (!p || p.t > t || corLateral(j, t) !== 'verde' || t - ultimaLateral[j] < PADRAO.intervaloMinimo) continue;
        var x = sinais[j].fim + L0, livre = true, vmax = PADRAO.saida.velocidade;
        for (var i = 0; i < vs.length; i++) {
          var o = vs[i];
          if (!ocupa(o, 0)) continue;
          if (o.x - o.L >= x) { vmax = Math.min(vmax, Math.max(0, (o.x - o.L - x - s0) / P0.humano.T)); if (o.x - o.L - x < s0 + 1) livre = false; }
          else if (o.x > sinais[j].x + 0.5) livre = false; // alguém ainda está no cruzamento ou em cima do lugar
        }
        if (!livre) continue;
        vs.push(criarVeiculo(p, 0, x, vmax, t));
        proximoLateral[j]++;
        ultimaLateral[j] = t;
        eu.entraram++;
      }
    }

    function ordenar() {
      for (var i = 1; i < vs.length; i++) {
        var v = vs[i], k = i - 1;
        while (k >= 0 && vs[k].x < v.x) { vs[k + 1] = vs[k]; k--; }
        vs[k + 1] = v;
      }
    }
    function acharLideres() {
      var ult = [null, null];
      for (var i = 0; i < vs.length; i++) {
        var v = vs[i];
        if (v.faixa < 0) { v.lider = null; v.lider2 = null; continue; }
        v.lider = ult[v.faixa];
        v.lider2 = v.faixaAntiga === null ? null : ult[v.faixaAntiga];
        ult[v.faixa] = v;
        if (v.faixaAntiga !== null) ult[v.faixaAntiga] = v;
      }
    }
    // O mais próximo à frente, contando as duas faixas durante a troca.
    function daFrente(v) {
      var a = v.lider, b = v.lider2;
      if (!a) return b;
      if (!b) return a;
      return a.x - a.L < b.x - b.L ? a : b;
    }

    // IDM com o intervalo do tipo de motorista. O conectado mantém uma distância menor que a do humano (automação),
    // e menor ainda atrás de outro conectado. Logo depois de uma troca o intervalo aceito é menor e volta aos poucos.
    function seguir(v, lider, folga, t, fator) {
      var T = P0.humano.T;
      if (v.tipo === 'conectado' && lider && !cfg.soInformacao) T = lider.tipo === 'conectado' ? P0.conectado.Tc : P0.conectado.TSemRede;
      v.par.T = T * (fator || Math.min(1, TR.fatorT + (1 - TR.fatorT) * (t - v.relaxaDe) / TR.voltaDoT));
      return TF.aceleracaoIDM(v.v, lider ? lider.v : null, lider ? folga : Infinity, v.par);
    }
    // Parar num ponto fixo (linha do semáforo, ponto de ônibus): IDM, sem frear mais que o hábito do motorista ou o necessário.
    function pararEm(v, dist, t) {
      var a = seguir(v, PAREDE, dist, t, 1);
      return Math.max(a, -Math.max(v.z.freioAmarelo, freioPara(v.v, dist - 0.3)));
    }

    // Do outro lado do cruzamento, há uma fila quase parada e o lugar que sobra até ela, descontados os carros que
    // já vão na frente, não dá para este veículo? Sem fila quase parada, o fluxo segue normalmente.
    function semEspacoDepois(v, g) {
      var i = vs.indexOf(v) - 1, gasto = 0, sobra = PADRAO.cruzamentoLivre.sobra, baiaCheia = prob.onibus === 'baia' && !baiaLivre();
      for (; i >= 0; i--) {
        var o = vs[i];
        if (!ocupa(o, v.faixa)) continue;
        var rabo = o.x - o.L;
        if (rabo < g.x) { if (o.x > g.x && o.v < PADRAO.cruzamentoLivre.velocidade) return true; if (o.x <= g.x) return false; }
        // ônibus que vai esperar a vaga da baia: vale o lugar onde ele vai parar
        if (baiaCheia && o.paraNoPonto && !o.fezPonto && !o.noPonto && o.x > g.fim && o.x <= xPonto) return xPonto - 2 * o.L - 2 - g.fim - gasto < v.L + sobra;
        if (rabo - g.fim > PADRAO.cruzamentoLivre.olhar) return false;
        if (o.v < PADRAO.cruzamentoLivre.velocidade) return rabo - g.fim - gasto < v.L + sobra;
        gasto += o.L + sobra;
      }
      return false;
    }

    // O motorista tem de parar na linha do sinal j?
    function paraNaLinha(v, j, t) {
      var g = sinais[j], c = cor(j, t), dist = g.x - v.x;
      if (c === 'verde') {
        v.decisao = null;
        if (dist > 60 || v.saiEm === j) return false;
        return freioPara(v.v, dist - 0.3) <= PADRAO.amarelo.freioMaximo && semEspacoDepois(v, g);
      }
      if (v.decisao === null) {
        if (c === 'amarelo') {
          v.decisao = decidirAmarelo({ dist: dist, v: v.v, z: v.z, cadaUm: prob.amarelo, regraFreio: cfg.amareloFreio });
          v.freiaEm = v.v < 0.05 ? t : t + v.z.reacaoAmarelo;
        } else { v.decisao = 'para'; v.freiaEm = t; }
      } else if (v.decisao === 'passa' && c === 'vermelho' && freioPara(v.v, dist - 0.3) <= PADRAO.amarelo.freioTranquilo) {
        v.decisao = 'para'; // ia passar, ficou preso atrás de alguém e ainda dá para parar sem susto
        v.freiaEm = t;
      }
      return v.decisao === 'para' && t >= v.freiaEm;
    }

    // ---- troca de faixa (MOBIL, mais a regra de fila e a saída à direita)

    function contarNaFrente(v, f, ate) {
      var todos = 0, lentos = 0;
      for (var i = 0; i < vs.length; i++) {
        var o = vs[i];
        if (o.x <= v.x) break;
        if (o === v || o.x > ate || !ocupa(o, f)) continue;
        todos++;
        if (o.v < TR.velocidadeMinima) lentos++;
      }
      return { todos: todos, lentos: lentos };
    }

    // Guarda onde cada um estava, a cada 0,5 s, por 4 s.
    function fotografar(t) {
      if (fotos.length && t - fotos[fotos.length - 1].t < 0.5 - 1e-6) return;
      fotos.push({ t: t, l: vs.map(function (o) { return { id: o.id, x: o.x, v: o.v, faixa: o.faixa }; }) });
      while (fotos.length > 9) fotos.shift();
    }
    // Quem trocou foi para a fila menor? A conta é a do NGSIM (nota 24): carros abaixo de 5 km/h entre o carro e a
    // linha, 4 s antes da troca, só quando há algum numa das duas faixas. Empate entra no total.
    function compararFilas(v, j) {
      if (j < 0 || fotos.length < 9) return;
      var l = fotos[0].l, eu4 = null, q = [0, 0], i;
      for (i = 0; i < l.length; i++) if (l[i].id === v.id) eu4 = l[i];
      if (!eu4 || (j > 0 && eu4.x < sinais[j - 1].fim)) return;
      for (i = 0; i < l.length; i++) if (l[i].faixa >= 0 && l[i].x > eu4.x && l[i].x <= sinais[j].x && l[i].v < TR.velocidadeMinima) q[l[i].faixa]++;
      if (!q[0] && !q[1]) return;
      m.filaComparada++;
      if (q[v.faixa] < q[1 - v.faixa]) m.filaMenor++;
    }

    function tentarTroca(v, t) {
      if (v.onibus || v.faixa < 0 || v.faixaAntiga !== null || t - v.ultimaTroca < TR.espera) return;
      var j = proximoSinal(v), dist = j >= 0 ? sinais[j].x - v.x : Infinity;
      var querSair = j >= 0 && v.saiEm === j && prob.laterais && dist <= PADRAO.saida.avisoAntes;
      if (dist < TR.zonaProibida) return;
      for (var q = 0; q < sinais.length; q++) if (v.x > sinais[q].x && v.x - v.L < sinais[q].fim) return;
      if (querSair && v.faixa === 0) return;
      if (!prob.trocas && !querSair) return;

      var outra = 1 - v.faixa, i, o, fA = null, fN = null, sA = null, sN = null, onibusParado = false;
      for (i = 0; i < vs.length; i++) {
        o = vs[i];
        if (o === v || o.faixa < 0) continue;
        if (o.x > v.x || (o.x === v.x && !ocupa(o, v.faixa))) {
          if (ocupa(o, v.faixa)) { fA = o; if (o.noPonto && o.x - v.x < 60) onibusParado = true; }
          if (ocupa(o, outra)) fN = o;
        } else {
          if (!sA && ocupa(o, v.faixa)) sA = o;
          if (!sN && ocupa(o, outra)) sN = o;
          if (sA && sN) break;
        }
      }
      if (v.v < TR.velocidadeMinima && !onibusParado && !querSair) return;
      var gA = fA ? fA.x - fA.L - v.x : Infinity, gN = fN ? fN.x - fN.L - v.x : Infinity;
      var bN = sN ? v.x - v.L - sN.x : Infinity, bA = sA ? v.x - v.L - sA.x : Infinity;
      if (gN < TR.folgaFrente || bN < TR.folgaAtras) return;
      if (sN && seguir(sN, v, bN, t, TR.fatorT) < -TR.freioSeguro) return;
      if (seguir(v, fN, gN, t, TR.fatorT) < -TR.freioSeguro) return;

      var ganho = seguir(v, fN, gN, t, 1) - seguir(v, fA, gA, t, 1);
      var outros = 0;
      if (sN) outros += seguir(sN, v, bN, t, 1) - seguir(sN, fN, fN ? fN.x - fN.L - sN.x : Infinity, t, 1);
      if (sA) outros += seguir(sA, fA, fA ? fA.x - fA.L - sA.x : Infinity, t, 1) - seguir(sA, v, bA, t, 1);
      var extra = 0, ate = Math.min(j >= 0 ? sinais[j].x : Infinity, v.x + TR.olharFila);
      var minha = contarNaFrente(v, v.faixa, ate), dela = contarNaFrente(v, outra, ate);
      var haFila = minha.lentos + dela.lentos > 0 || (j >= 0 && dist <= TR.olharFila && cor(j, t) !== 'verde');
      if (haFila) extra += dela.todos < minha.todos ? TR.bonusFila : dela.todos > minha.todos ? -TR.bonusFila : 0;
      // Quem precisa sair à direita troca assim que for seguro; os outros, só se ganham com isso.
      if (!querSair && ganho + cfg.cortesia * outros + extra <= cfg.ganhoMinimo) return;

      v.faixaAntiga = v.faixa; v.faixa = outra; v.trocaAte = t + TR.duracao; v.ultimaTroca = t; v.relaxaDe = t;
      if (sN) sN.relaxaDe = t;
      if (v.modo === 'parado') { v.modo = 'andando'; v.tArranque = null; }
      if (v.x > 150 && v.x <= 600) v.trocou450 = true;
      if (t >= ini && t < fimMedida) {
        m.trocas++;
        if (querSair) m.obrigatorias++;
        compararFilas(v, j);
      }
    }

    // ---- ônibus no ponto

    function baiaLivre() { for (var i = 0; i < vs.length; i++) if (vs[i].faixa === -1) return false; return true; }

    // Onde o ônibus tem de parar agora, ou null.
    function alvoDoPonto(v) {
      if (!v.paraNoPonto || v.fezPonto || v.noPonto) return null;
      if (prob.onibus === 'baia' && v.faixa !== -1) {
        if (v.x >= xPonto - 20 && baiaLivre()) v.faixa = -1;
        else if (!baiaLivre()) return xPonto - v.L - 2;
      }
      return xPonto;
    }
    function sairDaBaia(v, t) {
      if (v.saindoDesde === null) v.saindoDesde = t;
      var cansou = t - v.saindoDesde >= PT.esperaBaia;
      for (var i = 0; i < vs.length; i++) {
        var o = vs[i];
        if (!ocupa(o, 0)) continue;
        if (o.x >= v.x) { if (o.x - o.L - v.x < 2) return; continue; }
        var folga = v.x - v.L - o.x;
        if (folga < 1) return; // quem cede para a cerca de 1,5 m, então 1 m basta
        if (o.v > 0.1 && folga / o.v < PT.brechaBaia && !(cansou && (o.v < 3 || freioPara(o.v, folga - s0) <= 2))) return;
        break;
      }
      v.faixa = 0; v.fezPonto = true; v.saindoDesde = null; v.modo = 'andando';
    }
    // Quem dá a vez: o primeiro carro atrás do ônibus cansado de esperar que consegue parar sem susto.
    function quemCede(t) {
      for (var i = 0; i < vs.length; i++) {
        var b = vs[i];
        if (b.faixa !== -1 || b.saindoDesde === null || t - b.saindoDesde < PT.esperaBaia) continue;
        for (var k = i + 1; k < vs.length; k++) {
          var o = vs[k], folga = b.x - b.L - o.x;
          if (ocupa(o, 0) && folga > s0 + 1.5 && freioPara(o.v, folga - s0) <= 2) return { carro: o, onibus: b };
        }
      }
      return null;
    }

    // ---- um passo

    function arrancar(v, t) {
      if (v.modo !== 'parado') return;
      if (v.tArranque === null) {
        var j = proximoSinal(v), f = daFrente(v), g = j >= 0 ? sinais[j] : null;
        var para = g ? paraNaLinha(v, j, t) : false;
        if (g && v.olhaAte === null && cor(j, t) === 'verde') v.olhaAte = t - fase(j, t) + v.olhaEm;
        if (g && (!f || f.x - f.L >= g.x) && g.x - v.x < 20) {
          if (para) return;
          var tg = t - fase(j, t);
          v.tArranque = v.tipo === 'conectado' ? Math.max(t, tg + v.reacaoVerde) : Math.max(t, tg + v.olhaEm) + v.reacaoVerde;
        } else if (f) {
          if (v.refId !== f.id) {
            if (f.x - f.L - v.x > s0 + 1.5) v.refX = f.x - 1; // saiu o da frente e sobrou espaço: conta como andou
            else v.refX = f.x;
            v.refId = f.id;
          }
          var andou = f.x - v.refX;
          if (v.tipo === 'conectado') {
            if (f.v > P0.conectado.sensorVelocidade || andou > 0.05) v.tArranque = t + v.reacao;
          } else if (andou > P0.percepcao.deslocamento || f.v > P0.percepcao.velocidade) {
            v.tArranque = Math.max(t, v.olhaAte === null ? t : v.olhaAte) + v.reacao;
          }
        } else v.tArranque = t + v.reacao;
      }
      if (v.tArranque !== null && t >= v.tArranque - 1e-9) { v.modo = 'andando'; v.tArranque = null; v.olhaAte = null; }
    }

    function acelerar(v, t, cede) {
      if (v.modo === 'parado') return 0;
      var j = proximoSinal(v), virando = false, dist;
      v.par.v0 = v.v0;
      if (v.saiEm !== null && prob.laterais) {
        dist = sinais[v.saiEm].x - v.x;
        if (v.faixa === 0) virando = dist < PADRAO.saida.avisoAntes;
        else if (dist < TR.zonaProibida && v.faixa === 1) { sobram[v.saiEm]++; v.saiEm = null; eu.perderamASaida++; } // não deu: segue reto
        if (virando && dist < 5) v.par.v0 = Math.max(PADRAO.saida.velocidade, v.v); // vira sem acelerar
      }
      var a = seguir(v, v.lider, v.lider ? v.lider.x - v.lider.L - v.x : Infinity, t);
      if (v.lider2) a = Math.min(a, seguir(v, v.lider2, v.lider2.x - v.lider2.L - v.x, t));
      // Quer sair à direita e ainda está na esquerda: alivia o pé para caber atrás do carro ao lado.
      if (v.saiEm !== null && prob.laterais && v.faixa === 1 && v.faixaAntiga === null && v.v > PADRAO.saida.alivioAte && dist < PADRAO.saida.avisoAntes) {
        for (var k = vs.indexOf(v) - 1; k >= 0; k--) {
          if (!ocupa(vs[k], 0)) continue;
          a = Math.min(a, Math.max(-PADRAO.saida.alivio, seguir(v, vs[k], Math.max(0.5, vs[k].x - vs[k].L - v.x), t, TR.fatorT)));
          break;
        }
      }
      if (cede && cede.carro === v) a = Math.min(a, seguir(v, cede.onibus, cede.onibus.x - cede.onibus.L - v.x, t));
      if (virando && v.v > PADRAO.saida.velocidade) {
        var precisa = (v.v * v.v - PADRAO.saida.velocidade * PADRAO.saida.velocidade) / (2 * Math.max(dist, 1));
        if (precisa >= 1.5) a = Math.min(a, -Math.min(precisa, 3));
      }
      if (j >= 0 && paraNaLinha(v, j, t)) a = Math.min(a, pararEm(v, sinais[j].x - v.x, t));
      var alvo = alvoDoPonto(v);
      if (alvo !== null) a = Math.min(a, pararEm(v, Math.max(0.1, alvo + s0 - v.x), t));
      return Math.max(a, -8);
    }

    function medir(v, t, xAntes, a) {
      var tn = t + dt, naJanela = tn >= ini && tn < fimMedida;
      for (var q = 0; q < sinais.length; q++) {
        if (xAntes < sinais[q].x && v.x >= sinais[q].x) {
          v.decisao = null;
          var tc = t + dt * (sinais[q].x - xAntes) / (v.x - xAntes);
          if (naJanela) {
            m.cruzaram++;
            if (q === 0) m.primeiroSinal++;
            if (cor(q, tc) === 'vermelho') {
              m.vermelho++;
              m.maiorAtrasoNoVermelho = Math.max(m.maiorAtrasoNoVermelho, fase(q, tc) - S.verde - S.amarelo);
            }
          }
        }
      }
      if (naJanela) { if (!v.onibus) m.km += (v.x - xAntes) / 1000; m.freadaMaxima = Math.max(m.freadaMaxima, -a); }
      if (v.v < PADRAO.paradaAbaixoDe) {
        v.parado += dt;
        v.andandoDesde = null;
        if (v.lentoDesde === null) v.lentoDesde = tn;
        if (!v.contada && tn - v.lentoDesde >= PADRAO.paradaMinima - 1e-9) { v.nParadas++; v.contada = true; }
        m.maiorParada = Math.max(m.maiorParada, tn - v.lentoDesde);
      } else {
        if (v.andandoDesde === null) v.andandoDesde = tn;
        if (tn - v.andandoDesde >= PADRAO.paradaMinima - 1e-9) { v.lentoDesde = null; v.contada = false; }
      }
      if (a < -PADRAO.freadaForte.limite && v.v > 0) {
        if (v.freandoDesde === null) v.freandoDesde = t;
        if (!v.freadaContada && tn - v.freandoDesde >= PADRAO.freadaForte.duracao - 1e-9) { v.nFreadas++; v.freadaContada = true; }
      } else { v.freandoDesde = null; v.freadaContada = false; }
    }

    function umPasso(t) {
      var i, v;
      entrar(t);
      entrarLaterais(t);
      ordenar();
      fotografar(t);
      for (i = 0; i < vs.length; i++) if (vs[i].faixaAntiga !== null && t >= vs[i].trocaAte - 1e-9) vs[i].faixaAntiga = null;
      // Cada motorista pensa em trocar a cada meio segundo, não todos no mesmo passo.
      var ritmo = Math.max(1, Math.round(0.5 / dt));
      for (i = 0; i < vs.length; i++) if ((vs[i].id + passo) % ritmo === 0) tentarTroca(vs[i], t);
      for (i = 0; i < vs.length; i++) {
        v = vs[i];
        if (v.noPonto && t >= v.pontoAte - 1e-9) {
          v.noPonto = false;
          if (v.faixa === 0) { v.fezPonto = true; v.modo = 'andando'; } else v.saindoDesde = t;
        }
        if (v.saindoDesde !== null) sairDaBaia(v, t);
      }
      acharLideres();
      var cede = quemCede(t);
      var acel = new Array(vs.length);
      for (i = 0; i < vs.length; i++) {
        v = vs[i];
        if (v.noPonto || v.saindoDesde !== null) { acel[i] = 0; continue; }
        arrancar(v, t);
        acel[i] = acelerar(v, t, cede);
      }
      for (i = 0; i < vs.length; i++) {
        v = vs[i];
        var xAntes = v.x, a = acel[i], vN = v.v + a * dt;
        if (vN < 0) { if (a < 0) v.x += (v.v * v.v) / (-2 * a); v.v = 0; } else { v.x += v.v * dt + 0.5 * a * dt * dt; v.v = vN; }
        var f = daFrente(v);
        if (f && v.x > f.x - f.L) { // não pode acontecer: conta como erro do modelo e não deixa atravessar
          m.encostou++;
          v.x = Math.max(xAntes, f.x - f.L); v.v = Math.min(v.v, f.v);
        }
        v.a = a;
        medir(v, t, xAntes, a);
        if (v.paraNoPonto && !v.fezPonto && !v.noPonto && v.saindoDesde === null && v.v < 0.15 && xPonto + s0 - v.x < 3 && (prob.onibus !== 'baia' || v.faixa === -1)) {
          v.noPonto = true; v.v = 0; v.pontoAte = t + dt + v.tempoNoPonto;
        } else if (v.modo === 'andando' && v.v < 0.05 && a <= 0 && !v.noPonto && v.saindoDesde === null) {
          v.modo = 'parado'; v.v = 0; v.tArranque = null; v.olhaAte = null;
          v.refId = f ? f.id : null; v.refX = f ? f.x : null;
        }
      }
      sair(t + dt);
      passo++;
    }

    function sair(t) {
      for (var i = vs.length - 1; i >= 0; i--) {
        var v = vs[i];
        var virou = v.saiEm !== null && prob.laterais && v.faixa === 0 && v.x >= sinais[v.saiEm].x + 8;
        if (!v.terminou && v.x >= PADRAO.comprimentoVia) {
          v.terminou = true;
          if (t >= ini && t < fimMedida) m.terminaram++;
          if (v.medido) {
            faltam--;
            if (v.onibus) m.onibus.push(t - v.chegou);
            else if (!v.queriaSair) {
              m.completos++; m.viagens.push(t - v.chegou); m.velocidades.push(t - v.entrou);
              m.paradas += v.nParadas; m.parado += v.parado; m.livre += PADRAO.comprimentoVia / v.v0; m.freadas += v.nFreadas; if (v.trocou450) m.trocou450++;
            }
          }
        }
        if (virou && v.medido) faltam--;
        if (virou) eu.sairamADireita++;
        if (virou || v.x - v.L > PADRAO.comprimentoVia) { vs.splice(i, 1); eu.sairam++; }
      }
    }
    return eu;
  }

  var PAREDE = { v: 0, tipo: 'parede' };

  // ---------------------------------------------------------------- a avenida inteira

  function soma(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  function media(l) { return l.length ? soma(l) / l.length : null; }

  function criarAvenida(opcoes) {
    opcoes = opcoes || {};
    var S = PADRAO.semaforo, meia = PADRAO.larguraCruzamento / 2, C = PADRAO.comprimentoVia;
    var pr = opcoes.problemas || {};
    var cfg = {
      semente: ou(opcoes.semente, 1), dt: ou(opcoes.dt, PADRAO.dt), porFaixa: ou(opcoes.porFaixa, PADRAO.porFaixa),
      aquecimento: ou(opcoes.aquecimento, PADRAO.aquecimento), medido: ou(opcoes.medido, PADRAO.medido), limiteExtra: ou(opcoes.limiteExtra, PADRAO.limiteExtra),
      fracaoAviso: opcoes.fracaoAviso || 0, fracaoConectados: opcoes.fracaoConectados || 0,
      fracaoPara: opcoes.fracaoPara, tempoNoPonto: opcoes.tempoNoPonto,
      cortesia: ou(opcoes.cortesia, PADRAO.troca.cortesia), ganhoMinimo: ou(opcoes.ganhoMinimo, PADRAO.troca.ganhoMinimo),
      sempreVerde: !!opcoes.sempreVerde,
      atrasoAviso: ou(opcoes.atrasoAviso, null), // s até o aviso do verde chegar; null = na hora
      soInformacao: !!opcoes.soInformacao, // conectado que só recebe a informação e mantém a distância de um motorista
      amareloFreio: !!opcoes.amareloFreio, // todos param no amarelo se dá para frear com até 3,0 m/s²
      problemas: {
        onibus: pr.onibus === undefined || pr.onibus === true ? 'faixa' : pr.onibus,
        amarelo: pr.amarelo !== false, trocas: pr.trocas !== false, laterais: pr.laterais !== false, distraidos: pr.distraidos !== false
      }
    };
    var tFim = cfg.aquecimento + cfg.medido + cfg.limiteExtra;
    cfg.duracao = tFim;
    // Onda verde no primeiro sentido. O outro vê os mesmos semáforos na ordem inversa.
    var def = CO.defasagens({ tipo: opcoes.defasagem || 'ondaVerde', sinais: PADRAO.centros.map(function (x) { return { x: x, ciclo: S.ciclo }; }) });
    function linhas(inverte) {
      var l = PADRAO.centros.map(function (c, k) {
        var x = inverte ? C - c : c;
        return { x: x - meia, fim: x + meia, defasagem: def[k], cruzamento: k };
      });
      return inverte ? l.reverse() : l;
    }
    var sentidos = [0, 1].map(function (k) {
      return criarSentido(Object.assign({}, cfg, { semente: TF.subSemente(cfg.semente, 70 + k), sinais: linhas(k === 1) }));
    });
    var k = 0;

    function porSentido(s) {
      var m = s.medidas, nCiclos = cfg.medido / S.ciclo;
      var tercos = [0, 1, 2].map(function (q) {
        return media(m.esperas.filter(function (e) { return Math.min(2, Math.floor(3 * (e.chegou - cfg.aquecimento) / cfg.medido)) === q; }).map(function (e) { return e.espera; })) || 0;
      });
      return {
        viagem: arred(media(m.viagens), 3),
        paradas: m.completos ? m.paradas / m.completos : null,
        freadasPor100: m.completos ? (100 * m.freadas) / m.completos : null,
        passaramPorHora: (m.terminaram * 3600) / cfg.medido,
        vermelhoPorMil: m.cruzaram ? (1000 * m.vermelho) / m.cruzaram : 0,
        velocidadeMedia: m.velocidades.length ? (C / media(m.velocidades)) * 3.6 : null,
        esperaFora: media(m.esperas.map(function (e) { return e.espera; })) || 0,
        porVerde: m.primeiroSinal / nCiclos / 2,
        onibusViagem: arred(media(m.onibus), 3),
        carros: m.completos,
        naoSairam: s.faltam(),
        saturou: s.faltam() > 0 || tercos[2] - tercos[0] > 60
      };
    }

    function resultado() {
      var p = sentidos.map(porSentido), ms = sentidos.map(function (s) { return s.medidas; });
      function tudo(nome) { return soma(ms.map(function (m) { return m[nome]; })); }
      function maior(nome) { return Math.max(ms[0][nome], ms[1][nome]); }
      var viagens = ms[0].viagens.concat(ms[1].viagens), vel = ms[0].velocidades.concat(ms[1].velocidades);
      var completos = tudo('completos'), km = tudo('km');
      return {
        aviso: TF.AVISO, semente: cfg.semente,
        saturou: p[0].saturou || p[1].saturou,
        naoSairam: p[0].naoSairam + p[1].naoSairam,
        viagem: arred(media(viagens), 3),
        tempoParado: completos ? tudo('parado') / completos : null, // dentro da avenida, em s por viagem
        tempoLivre: completos ? tudo('livre') / completos : null, // a mesma viagem com a rua vazia e tudo verde
        paradas: completos ? tudo('paradas') / completos : null,
        freadasPor100: completos ? (100 * tudo('freadas')) / completos : null,
        passaramPorHora: p[0].passaramPorHora + p[1].passaramPorHora,
        vermelhoPorMil: tudo('cruzaram') ? (1000 * tudo('vermelho')) / tudo('cruzaram') : 0,
        maiorAtrasoNoVermelho: maior('maiorAtrasoNoVermelho'),
        velocidadeMedia: vel.length ? (C / media(vel)) * 3.6 : null,
        esperaFora: (p[0].esperaFora + p[1].esperaFora) / 2,
        porVerde: (p[0].porVerde + p[1].porVerde) / 2,
        trocasPorKm: km ? tudo('trocas') / km : 0,
        trocasObrigatoriasPorKm: km ? tudo('obrigatorias') / km : 0,
        fracaoTroca450m: completos ? tudo('trocou450') / completos : null,
        filaMenor: tudo('filaComparada') ? tudo('filaMenor') / tudo('filaComparada') : null,
        encostou: tudo('encostou'),
        maiorParada: maior('maiorParada'),
        freadaMaxima: maior('freadaMaxima'),
        onibus: { viagem: arred(media(ms[0].onibus.concat(ms[1].onibus)), 3) },
        porSentido: p
      };
    }

    var sim = {
      dt: cfg.dt, opcoes: cfg, sentidos: sentidos, sinais: sentidos[0].sinais,
      get t() { return arred(k * cfg.dt, 6); },
      cor: function (j, t) { return sentidos[0].cor(j, t === undefined ? sim.t : t); },
      corLateral: function (j, t) { return sentidos[0].corLateral(j, t === undefined ? sim.t : t); },
      terminou: function () {
        return sim.t >= tFim - 1e-9 || (sim.t >= cfg.aquecimento + cfg.medido - 1e-9 && sentidos[0].faltam() + sentidos[1].faltam() === 0);
      },
      passo: function (segundos) {
        var n = segundos === undefined ? 1 : Math.max(1, Math.round(segundos / cfg.dt));
        for (var q = 0; q < n && !sim.terminou(); q++) { sentidos[0].umPasso(sim.t); sentidos[1].umPasso(sim.t); k++; }
        return sim;
      },
      resultado: resultado
    };
    return sim;
  }

  function simularAvenida(opcoes) {
    var sim = criarAvenida(opcoes);
    while (!sim.terminou()) sim.passo();
    return sim.resultado();
  }

  return {
    AVISO: TF.AVISO,
    PADRAO: PADRAO,
    ORIGEM: ORIGEM,
    gerarDemanda: gerarDemanda,
    decidirAmarelo: decidirAmarelo,
    criarAvenida: criarAvenida,
    simularAvenida: simularAvenida
  };
});
