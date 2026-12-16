/*
 * Gargalo de rodovia (cena F): uma faixa com um gargalo, carro a carro. Demonstração de estudo, não produto.
 * JavaScript puro no padrão UMD (navegador e Node). Usa nucleo.js (AVISO e gerador com semente).
 *
 * Modelo de fila, não de movimento (desenho, decisão 9): aplica a queda de capacidade medida, não a faz nascer.
 * - Chegadas: demanda de capacidade × (1 + excesso) durante o pico e capacidade × depois em seguida. Com sorteio,
 *   intervalo mínimo de 1,0 s mais uma parte exponencial (média certa); sem sorteio, intervalos exatos.
 * - Fila: carros que chegaram e ainda não começaram a passar pelo gargalo. O gargalo deixa passar um carro por vez;
 *   cada carro ocupa um intervalo de 3600 / vazão em vigor (com sorteio, vezes um fator lognormal de média 1).
 * - Regime de fila com histerese (decisão 11): começa quando a fila chega a 5 carros e acaba só quando a fila zera.
 *   A queda de capacidade liga e desliga junto com ele. Com a queda ligada, a vazão em vigor é capacidade × (1 − queda).
 *   Com queda 0 ('nenhuma') não há o que ligar: ligou, desligou e trocas ficam em 0, mas o regime de fila existe
 *   igual, e vazaoNaFila é medida nele (cerca de 2.000 veíc/h, a capacidade sem queda).
 * - O intervalo de saída de cada carro usa a vazão em vigor no instante em que o carro da frente começou a passar.
 *   vazaoNaFila só conta intervalos sorteados no regime de fila (com queda > 0, é o mesmo que com a queda ligada) e
 *   fechados por um carro que já esperava na fila. Fica null só se a fila nunca chegar a 5 carros.
 * - Tudo em tempo exato: chegadas e saídas são agendadas no instante certo (próxima = anterior + intervalo), e o
 *   passo só decide quando se olha. Arredondar a saída ao passo roubaria até um passo por carro (cerca de 5% da
 *   capacidade com passo de 0,1 s).
 *
 * Unidades: segundos, veículos por hora (veíc/h), veículo·hora (veíc·h) e metros (só no desenho).
 * De onde vem cada número: ORIGEM, logo abaixo de PADRAO.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./nucleo.js'));
  else raiz.Gargalo = fabrica(raiz.TempoFantasma);
})(typeof self !== 'undefined' ? self : this, function (TF) {
  'use strict';

  var PADRAO = {
    capacidade: 2000, // veíc/h numa faixa, sem queda
    excesso: 0.05, // demanda no pico 5% acima da capacidade
    pico: 3600, // s
    depois: 0.75, // demanda depois do pico, como fração da capacidade
    limite: 14400, // s
    queda: 0.10, // queda de capacidade com fila ("hoje", base da cena)
    faixaDaQueda: [0.08, 0.15],
    liga: 5, // carros esperando para a queda ligar
    chegada: { intervaloMinimo: 1.0 }, // s
    saida: { cv: 0.15 }, // coeficiente de variação do fator lognormal (média 1) do intervalo de saída
    dt: 0.1, // s
    desenho: { espaco: 7.5, trecho: 2000, velocidade: 100 / 3.6 } // m, m e m/s
  };

  var ORIGEM = {
    capacidade: 'ESCOLHA DO PROJETO: 2.000 veíc/h numa faixa, sem queda. Sem fonte para o Brasil; os números absolutos mudam com a capacidade, as razões entre cenários quase não mudam.',
    excesso: 'ESCOLHA DO PROJETO, a do estudo: demanda 5% acima da capacidade na hora de pico (nota 04 das causas, exemplo de conta).',
    pico: 'ESCOLHA DO PROJETO: hora de pico de 60 min.',
    depois: 'ESCOLHA DO PROJETO: 75% da capacidade depois do pico, para a fila sumir dentro do limite com qualquer queda da faixa.',
    limite: 'ESCOLHA DO PROJETO: 4 h no máximo por rodada.',
    queda: 'ESCOLHA DO PROJETO dentro da faixa medida: 10%, a queda da conta da nota 04 das causas (teto de cerca de 2/3, ESTIMATIVA; nenhum teste de rua chegou a esse teto com informação ao motorista) e perto dos 8% a 10% de Cassidy e Bertini em Toronto (CONFIRMADO (resumo), RUA). Discordância: Anderson e Davis não acharam queda de capacidade no início da fila em três gargalos da Califórnia (CONFIRMADO (resumo)). Uma faixa mais larga, às vezes atribuída a Chung, Rudjanakanoknad e Cassidy (2007), não foi conferida: NÃO ENCONTRADO, não usada.',
    faixaDaQueda: 'CONFIRMADO (resumo), RUA: de 8% a 15% de queda quando a fila se forma, na revisão de Yuan, Knoop e Hoogendoorn (2015, TRR 2491): 8% a 10% em Cassidy e Bertini, cerca de 15% num gargalo de alça de acesso. Discordância: Anderson e Davis não acharam queda em três gargalos da Califórnia (CONFIRMADO (resumo)). Uma faixa mais larga, às vezes citada, não foi conferida: NÃO ENCONTRADO, não usada.',
    liga: 'ESCOLHA DO PROJETO: a queda liga quando a fila chega a 5 carros esperando.',
    desliga: 'INFERÊNCIA a partir de Yuan et al. (a vazão de saída cai quando há fila e depende do estado dela; CONFIRMADO (resumo), RUA): a capacidade só volta quando a fila zera. Não é parâmetro: é a regra de desligar.',
    chegada: 'ESCOLHA DO PROJETO: chegadas aleatórias com pelo menos 1,0 s entre dois carros; o resto do intervalo é exponencial, com a média da demanda.',
    saida: 'ESCOLHA DO PROJETO: o intervalo de saída varia carro a carro por um fator lognormal de média 1 e coeficiente de variação 0,15.',
    dt: 'ESCOLHA DO PROJETO: passo de 0,1 s para olhar o modelo; chegadas e saídas são agendadas em tempo exato e não dependem do passo.',
    desenho: 'ESCOLHA DO PROJETO: só para o desenho; 7,5 m por carro parado, 2.000 m de trecho antes do gargalo e 100 km/h fora da fila.'
  };

  var APELIDOS = { toda: PADRAO.queda, metade: PADRAO.queda / 2, nenhuma: 0 };

  // Conta da nota 04 (ESTIMATIVA): parte da fila no pico que some sem a queda.
  // Fila no pico ∝ (excesso + queda) com queda e ∝ excesso sem ela; o ganho é queda / (excesso + queda).
  function tetoTeorico(o) {
    var excesso = o.excesso, queda = o.queda;
    if (!(queda > 0)) return 0;
    return queda / (excesso + queda);
  }

  function resolverQueda(q) {
    if (q === undefined) return PADRAO.queda;
    if (typeof q === 'string') {
      if (Object.prototype.hasOwnProperty.call(APELIDOS, q)) return APELIDOS[q];
      throw new Error("queda aceita 'toda', 'metade', 'nenhuma' ou um número de 0 a " + PADRAO.faixaDaQueda[1] + '; veio ' + JSON.stringify(q));
    }
    if (typeof q !== 'number' || !isFinite(q) || q < 0 || q > PADRAO.faixaDaQueda[1]) {
      throw new Error('queda precisa ficar de 0 a ' + PADRAO.faixaDaQueda[1] + '; veio ' + String(q));
    }
    return q;
  }

  function positivo(valor, padrao, nome) {
    if (valor === undefined) return padrao;
    if (typeof valor !== 'number' || !isFinite(valor) || valor <= 0) throw new Error(nome + ' precisa ser um número positivo; veio ' + String(valor));
    return valor;
  }

  function criar(opcoes) {
    opcoes = opcoes || {};
    var queda = resolverQueda(opcoes.queda);
    var semente = opcoes.semente === undefined ? 1 : opcoes.semente;
    var ruido = opcoes.ruido !== false;
    var C = positivo(opcoes.capacidade, PADRAO.capacidade, 'capacidade');
    var excesso = opcoes.excesso === undefined ? PADRAO.excesso : opcoes.excesso;
    if (typeof excesso !== 'number' || !isFinite(excesso) || excesso <= -1) throw new Error('excesso inválido: ' + String(excesso));
    var depois = positivo(opcoes.depois, PADRAO.depois, 'depois');
    var pico = PADRAO.pico, limite = PADRAO.limite, liga = PADRAO.liga;
    var minimo = PADRAO.chegada.intervaloMinimo;
    var sigma = Math.sqrt(Math.log(1 + PADRAO.saida.cv * PADRAO.saida.cv));
    var medianaSaida = Math.exp(-sigma * sigma / 2); // fator lognormal de média 1
    var D = PADRAO.desenho;
    var horizonte = D.trecho / D.velocidade; // s: quem chega dentro disso já aparece no desenho

    // Fluxos de sorteio separados: as chegadas não mudam com a queda, e a k-ésima saída usa sempre o k-ésimo fator.
    var gChegada = TF.criarAleatorio(TF.subSemente(semente, 1));
    var gSaida = TF.criarAleatorio(TF.subSemente(semente, 2));

    var t = 0;
    var futuras = []; // chegadas já sorteadas e ainda não acontecidas: { id, tc }
    var proximaTc = 0, proximoId = 0;
    var espera = []; // a fila: { id, tc }
    var livreEm = -Infinity; // quando o gargalo pode começar a passar o próximo carro
    // Regime de fila: começa quando a fila chega a `liga` e acaba quando ela zera. Vale com qualquer queda, também 0.
    // A queda só liga dentro dele e só se queda > 0; com queda 0 não há o que ligar, mas a vazão na fila é medida.
    var emFila = false;
    var quedaLigada = false;
    var intervaloNaFila = false, ultimaSaida = null;
    var chegaram = 0, sairam = 0, filaMaxima = 0;
    var area = 0, areaPico = 0; // carro·segundo sob a fila
    var esperaPico = 0, chegaramNoPico = 0;
    var somaNaFila = 0, nNaFila = 0;
    var trocas = [], ligou = 0, desligou = 0;
    var picoPassou = false, sumiu = false, tSumiu = null;
    var proximaAmostra = 0;
    var curvas = { chegadas: [], saidas: [] };

    function demandaEm(tc) {
      return tc < pico ? C * (1 + excesso) : C * depois;
    }

    function intervaloDeChegada(tc) {
      var media = 3600 / demandaEm(tc);
      if (!ruido) return media;
      var piso = Math.min(minimo, media);
      return piso - Math.log(1 - gChegada.uniforme()) * (media - piso);
    }

    function vazaoEmVigor() {
      return C * (1 - (quedaLigada ? queda : 0));
    }

    function intervaloDeSaida() {
      var base = 3600 / vazaoEmVigor();
      return ruido ? base * gSaida.lognormal(medianaSaida, sigma) : base;
    }

    // Sorteia as chegadas com antecedência, para o desenho mostrar quem vem; a ordem dos sorteios não muda.
    function sortearAte(tAte) {
      while (proximaTc <= tAte) {
        futuras.push({ id: proximoId++, tc: proximaTc });
        proximaTc += intervaloDeChegada(proximaTc);
      }
    }

    function integrar(ate) {
      var d = ate - t;
      if (d <= 0) return;
      area += espera.length * d;
      if (t < pico) areaPico += espera.length * d; // o pico é um evento: o trecho não passa dele
      t = ate;
    }

    function trocar(ligar) {
      quedaLigada = ligar;
      if (ligar) ligou++; else desligou++;
      trocas.push({ t: t, liga: ligar, fila: espera.length });
    }

    // O carro começa a passar no instante t; daí o gargalo fica ocupado por um intervalo.
    function comecarAPassar(carro, peloGargalo) {
      sairam++;
      if (carro.tc < pico) esperaPico += t - carro.tc;
      if (peloGargalo && intervaloNaFila) { somaNaFila += t - ultimaSaida; nNaFila++; }
      if (emFila && espera.length === 0) {
        emFila = false;
        if (quedaLigada) trocar(false);
      }
      ultimaSaida = t;
      intervaloNaFila = emFila;
      livreEm = t + intervaloDeSaida();
    }

    function chegada() {
      var carro = futuras.shift();
      chegaram++;
      if (carro.tc < pico) chegaramNoPico++;
      if (espera.length === 0 && livreEm <= t) { comecarAPassar(carro, false); return; }
      espera.push(carro);
      if (espera.length > filaMaxima) filaMaxima = espera.length;
      if (!emFila && espera.length >= liga) {
        emFila = true;
        if (queda > 0) trocar(true); // sem queda não há o que ligar
      }
    }

    function saida() {
      comecarAPassar(espera.shift(), true);
      if (espera.length === 0 && picoPassou) { sumiu = true; tSumiu = t; }
    }

    function amostrar() {
      curvas.chegadas.push([t, chegaram]);
      curvas.saidas.push([t, sairam]);
      proximaAmostra += 60;
    }

    function avancar(alvo) {
      while (!sumiu) {
        sortearAte(t + horizonte);
        var tc = futuras[0].tc;
        var ts = espera.length > 0 ? livreEm : Infinity;
        var tp = picoPassou ? Infinity : pico;
        var tev = Math.min(tc, ts, proximaAmostra, tp);
        if (tev > alvo) { integrar(alvo); return; }
        integrar(tev);
        // Na mesma hora: amostra, fim do pico, chegada e, por último, saída.
        if (tev === proximaAmostra) amostrar();
        else if (tev === tp) {
          picoPassou = true;
          if (espera.length === 0) { sumiu = true; tSumiu = t; }
        } else if (tc <= ts) chegada();
        else saida();
      }
    }

    function terminou() {
      return sumiu || t >= limite;
    }

    function desenhar() {
      sortearAte(t + horizonte);
      var lista = [];
      var anterior = null;
      function por(carro, esperando) {
        var livre = D.trecho - Math.max(0, carro.tc - t) * D.velocidade;
        var x = anterior === null ? Math.min(livre, D.trecho) : Math.min(livre, anterior - D.espaco);
        if (x < 0) return false;
        lista.push({ id: carro.id, x: x, parado: esperando || x < livre - 1e-9 });
        anterior = x;
        return true;
      }
      for (var i = 0; i < espera.length; i++) if (!por(espera[i], true)) break;
      if (i === espera.length) {
        for (var j = 0; j < futuras.length && futuras[j].tc - t <= horizonte; j++) if (!por(futuras[j], false)) break;
      }
      return lista.reverse();
    }

    function copiarCurva(c) { return c.map(function (p) { return [p[0], p[1]]; }); }

    var motor = {
      passo: function (dt) {
        if (terminou()) return;
        var d = dt === undefined ? PADRAO.dt : dt;
        avancar(Math.min(t + d, limite));
      },
      terminou: terminou,
      estado: function () {
        return {
          aviso: TF.AVISO,
          t: t,
          fila: espera.length,
          quedaLigada: quedaLigada,
          vazaoAgora: Math.round(vazaoEmVigor() * 1000) / 1000,
          chegaram: chegaram,
          sairam: sairam,
          carros: desenhar(),
          curvas: { chegadas: copiarCurva(curvas.chegadas), saidas: copiarCurva(curvas.saidas) }
        };
      },
      medir: function () {
        var aindaNoPico = 0;
        espera.forEach(function (c) { if (c.tc < pico) aindaNoPico += t - c.tc; });
        return {
          aviso: TF.AVISO,
          carros: chegaram,
          filaNoPico: areaPico / 3600,
          atrasoNoPico: chegaramNoPico > 0 ? (esperaPico + aindaNoPico) / chegaramNoPico : 0,
          atrasoTotal: area / 3600,
          filaMaxima: filaMaxima,
          minutosAteSumir: sumiu ? (tSumiu - pico) / 60 : null,
          vazaoNaFila: nNaFila > 0 ? 3600 * nNaFila / somaNaFila : null,
          ligou: ligou,
          desligou: desligou,
          sumiu: sumiu,
          trocas: trocas.map(function (x) { return { t: x.t, liga: x.liga, fila: x.fila }; })
        };
      }
    };
    Object.defineProperty(motor, 't', { get: function () { return t; }, enumerable: true });
    return motor;
  }

  return {
    AVISO: TF.AVISO,
    PADRAO: PADRAO,
    ORIGEM: ORIGEM,
    tetoTeorico: tetoTeorico,
    criar: criar
  };
});
