/*
 * Avenida do dia a dia: 800 m, duas faixas por sentido, três semáforos, ônibus parando no ponto, ruas laterais,
 * troca de faixa e a escolha de cada motorista no amarelo.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node).
 * Usa os motoristas e o IDM de nucleo.js e as defasagens de corredor.js.
 *
 * Desenho: desenho interno do projeto, fora deste repositório: 2026-12-14-avenida-design.md. Números e fontes: nota de pesquisa 24.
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

  // Cena E (desenho: desenho interno do projeto, fora deste repositório: 2026-12-15-cenas-ef-design.md, decisões 2 e 5). Fica fora de PADRAO de
  // propósito: experimentos-avenida.js grava PADRAO inteiro em avenida-resultados.js, e os números antigos não mudam.
  var CENA_E = {
    // Fila dupla: uma van parada a hora toda na faixa da direita, antes do semáforo do meio do primeiro sentido.
    // `perto` e `meioDaQuadra` são a distância (m) da frente da van até a linha de parada.
    filaDupla: { cruzamento: 1, sentido: 0, perto: 20, meioDaQuadra: 100, comprimento: 6 },
    // Rua que cruza (decisão 7): em cada cruzamento, uma fila sem quadra de cada lado, que só passa no verde da
    // transversal e com a caixa do cruzamento livre. `porHora` soma os dois lados; `intervalo` (s) é entre carros que
    // saem de um mesmo lado; `intervaloMinimo` (s) é entre chegadas de um mesmo lado.
    travessia: { porHora: 400, intervalo: 2.0, intervaloMinimo: 1.0 },
    // Quem bloqueia o cruzamento (decisão 4): sorteio por motorista em `canal + id`, com a semente do sentido.
    bloqueio: { canal: 900000, maximo: 0.4 },
    caixaParadaAbaixoDe: 0.5 // m/s: veículo da avenida abaixo disso, dentro da caixa, está parado nela
  };
  var ORIGEM_CENA_E = {
    filaDupla: {
      cruzamento: 'ESCOLHA DO PROJETO: o semáforo do meio, com uma quadra inteira antes dele.',
      sentido: 'ESCOLHA DO PROJETO: só o primeiro sentido; o outro fica sem van.',
      perto: 'ESCOLHA DO PROJETO: 20 m da linha de parada. Segue o "enquanto durar" da nota 02 das causas: uma faixa bloqueada perto do cruzamento corta perto de metade da vazão (HIPÓTESE).',
      meioDaQuadra: 'ESCOLHA DO PROJETO: 100 m, metade da quadra de 200 m. Segue a tese da UMass: no meio da quadra a fila dupla provavelmente atrasa menos que perto da linha (SÓ TRECHO).',
      comprimento: 'ESCOLHA DO PROJETO: van de entrega de 6 m.'
    },
    travessia: {
      porHora: 'ESCOLHA DO PROJETO: 400 veíc/h por cruzamento, somando os dois lados (200 por lado). A rua que cruza é uma fila sem quadra: não ocupa a avenida e não devolve fila para a avenida. Sem rede de quadras não há travamento em grade, e a cena subestima o pior caso.',
      intervalo: 'ESCOLHA DO PROJETO: 2,0 s entre carros que saem de um mesmo lado, o meio de 1,9 a 2,1 s do headway de saturação que o núcleo usa (ORIGEM_PARAMETROS de nucleo.js, notas 01 e 10). O primeiro da fila sai assim que abre o verde, sem tempo de reação.',
      intervaloMinimo: 'ESCOLHA DO PROJETO: chegadas de Poisson com pelo menos 1,0 s entre dois carros do mesmo lado.'
    },
    bloqueio: {
      canal: 'ESCOLHA DO PROJETO: canal de sorteio que avenida.js não usa; com 0% não há sorteio e os motoristas não mudam.',
      maximo: 'ESCOLHA DO PROJETO: a faixa de 0% a 40% das cenas sugeridas no estudo das causas. Referência: o atraso dispara acima de cerca de 20% (SÓ TRECHO, SIMULAÇÃO da Universidade da Flórida, não rua).'
    },
    caixaParadaAbaixoDe: 'ESCOLHA DO PROJETO: 0,5 m/s, a mesma régua de PADRAO.paradaAbaixoDe (NGSIM e corredor.js).'
  };
  var FILA_DUPLA = ['nao', 'perto', 'meioDaQuadra'];

  // Corredor com transversais (desenho: desenho interno do projeto, fora deste repositório: 2026-12-16-corredor-transversais-design.md, decisões 3
  // e 9). Fica fora de PADRAO pelo mesmo motivo de CENA_E: os números antigos não mudam.
  var CORREDOR = {
    paradaAntes: 150, // m antes da linha do 1º semáforo do par em que conta "parou no 1º"
    faixaMinima: 100 // m livres antes da 1ª linha
  };
  var ORIGEM_CORREDOR = {
    paradaAntes: 'ESCOLHA DO PROJETO: a mesma régua do NGSIM em docs/dados/ngsim-corredor.md (analises/ngsim_corredor.py): parada nos 150 m antes da linha do 1º semáforo do par.',
    faixaMinima: 'ESCOLHA DO PROJETO: 100 m de rua antes da 1ª linha, nos dois sentidos (no sentido 1, espelhado, a 1ª linha fica em comprimentoVia − última linha − largura do cruzamento), para os carros entrarem andando e a fila do 1º semáforo caber. O corredor aceita até 10 linhas, para os canais de sorteio das entradas pela lateral não se cruzarem (ESCOLHA DO PROJETO). A via também precisa passar 50 m da última linha (ESCOLHA DO PROJETO), para quem cruza o último semáforo sair da rua.'
  };
  var FOLGA_DEPOIS_DA_ULTIMA = 50; // m; veja ORIGEM_CORREDOR.faixaMinima
  var MAX_LINHAS_CORREDOR = 10; // veja ORIGEM_CORREDOR.faixaMinima

  // Semáforo que se ajusta (atuado), desenho de 2026-12-16, decisões 5 e 6. Fora de PADRAO pelo mesmo motivo de
  // CENA_E. Tempos em s; o laço fica `laco` m antes da linha de parada, em cada faixa dos dois sentidos.
  var CONTROLE = {
    laco: 40,
    passagem: 3.0, // s sem chamada da própria rua para encerrar a fase pela brecha
    avenida: { minimo: 15, maximo: 60 },
    transversal: { minimo: 7, maximo: 30 },
    modos: ['fixo', 'coordenado', 'atuado']
  };
  var NAO_CONFERIDO = ' Faixa da FHWA não conferida (site fora do ar em 16/12/2026: ops.fhwa.dot.gov e as cópias de arquivo recusaram a conexão; Traffic Signal Timing Manual, FHWA-HOP-08-024, 2008, cap. 5, e Signal Timing Manual, 2ª ed., NCHRP Report 812). MBST vol. V (Contran): PDF do gov.br baixado em 16/12/2026, texto não extraído; não conferido.';
  var ORIGEM_CONTROLE = {
    laco: 'ESCOLHA DO PROJETO: laço virtual a 40 m da linha, em cada faixa dos dois sentidos (desenho, decisão 5). Chama quando a frente de um carro passa por ele ou quando há carro parado (abaixo de 0,5 m/s) entre ele e a linha. Conta carros num trecho fixo; não guarda placa, rosto nem rota. A van da fila dupla fica de fora.' + NAO_CONFERIDO,
    passagem: 'ESCOLHA DO PROJETO: 3,0 s. A fase segue verde enquanto chega carro com intervalo menor que isso; acaba pela brecha só se a outra rua tem chamada.' + NAO_CONFERIDO,
    avenida: 'ESCOLHA DO PROJETO: verde mínimo de 15 s e máximo de 60 s, contado da primeira chamada da transversal. A avenida descansa no verde: sem chamada da transversal, não fecha, e conta como chamando quando a transversal está verde (por isso a transversal encerra pela brecha mesmo com a avenida vazia).' + NAO_CONFERIDO,
    transversal: 'ESCOLHA DO PROJETO: verde mínimo de 7 s e máximo de 30 s (só no atuado isolado; no coordenado o limite é a janela do plano). A transversal chama quando há carro na fila da rua que cruza (cena E); só abre com chamada.' + NAO_CONFERIDO,
    modos: "ESCOLHA DO PROJETO: 'fixo' é o plano de hoje; 'coordenado' mantém o ciclo, a defasagem e o fim do verde da avenida do plano (fase 45 s) e abre a transversal só com chamada, dentro da janela do plano (fase de 50,5 s a 84,5 s), se ainda couber o mínimo dela; 'atuado' é o isolado, cada cruzamento por si. Adaptativo de rede (SCATS, SCOOT, Surtrac) fica de fora (desenho, decisão 6)."
  };
  // Opção `controle` de criarAvenida. 'fixoNoControle' é só para teste: o plano fixo passando por criarControle.
  var CONTROLES_AVENIDA = ['fixo', 'fixoNoControle', 'coordenado', 'atuado'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function limitar(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function arred(x, c) { if (x === null || x === undefined || !isFinite(x)) return null; var f = Math.pow(10, c); return Math.round(x * f) / f; }
  function ou(x, padrao) { return x === undefined || x === null ? padrao : x; }

  // Horas de chegada (s) de Poisson com intervalo mínimo `piso`, até `duracao`. `semente` já é a do canal.
  function chegadasPoisson(semente, porHora, piso, duracao) {
    var g = TF.criarAleatorio(semente), l = [];
    if (!(porHora > 0)) return l;
    var sobra = Math.max(0, 3600 / porHora - piso);
    var t = -Math.log(1 - g.uniforme()) * (3600 / porHora);
    while (t < duracao) { l.push(t); t += piso - Math.log(1 - g.uniforme()) * sobra; }
    return l;
  }

  // Cena E: este motorista entra no cruzamento sem espaço do outro lado? Sorteio só dele, com a semente do sentido
  // (decisão 4): quem bloqueia com 20% também bloqueia com 40%. Com fração 0 não sorteia nada.
  function bloqueia(semente, id, fracao) {
    if (!(fracao > 0)) return false;
    return TF.criarAleatorio(TF.subSemente(semente, CENA_E.bloqueio.canal + id)).uniforme() < fracao;
  }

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

  // Um número sorteado por cruzamento, sempre. `fracoes` (opção `corredor`) troca só a fração que ele compara: com a
  // fração do padrão, os carros são os mesmos.
  function sortearSaida(g, aPartirDe, fracoes) {
    var saiEm = null, n = fracoes ? fracoes.length : PADRAO.centros.length;
    for (var j = 0; j < n; j++) {
      var u = g.uniforme();
      if (saiEm === null && j >= aPartirDe && u < (fracoes ? fracoes[j] : PADRAO.saida.fracao)) saiEm = j;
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
    // Opção `corredor`: taxa de entrada e fração de saída por cruzamento, nos mesmos canais de sorteio.
    var dc = opcoes.demandaCorredor || null;

    function chegadas(canal, porHora, piso) { return chegadasPoisson(TF.subSemente(semente, canal), porHora, piso, duracao); }
    function pedidos(canal, horas, base) {
      var g = TF.criarAleatorio(TF.subSemente(semente, canal));
      return horas.map(function (t) {
        var z = sortearMotorista(g, base.onibus);
        var saiEm = sortearSaida(g, base.entraEm === null ? 0 : base.entraEm + 1, dc ? dc.fracaoSaida : null);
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
    (dc ? dc.entradaPorHora : PADRAO.centros).forEach(function (_, j) {
      var porHora = dc ? dc.entradaPorHora[j] : 2 * porFaixa * PADRAO.saida.fracao;
      var l = pedidos(41 + j, chegadas(31 + j, porHora, minimo), { faixa: 0, onibus: false, entraEm: j });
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

  // ---------------------------------------------------------------- o semáforo que se ajusta
  //
  // Função pura, sem carros: `passo(t, chamadas)` a cada passo, com t crescente e
  // chamadas = { avenida: [bool por cruzamento], transversal: [bool por cruzamento] }.
  // `tempos` (um objeto ou um por cruzamento) traz verde, amarelo, vermelhoGeral e ciclo; `defasagens`, um por cruzamento.
  // 'fixo' segue o plano com as mesmas contas de cor e corLateral da avenida antiga. Nos outros modos, a fase verde dura
  // pelo menos o mínimo; ao encerrar, a troca inteira (amarelo, vermelho geral, verde da outra rua) já entra no
  // histórico, porque nada mais muda depois do amarelo. Segurança: nunca verde nas duas ruas, sempre amarelo e vermelho
  // geral entre as fases, verde nunca abaixo do mínimo, transversal só abre com chamada.
  function criarControle(o) {
    var modo = o.modo, n = o.cruzamentos, dt = o.dt, K = CONTROLE, EPS = 1e-9, c;
    var passagem = ou(o.passagem, K.passagem); // só a sensibilidade de experimentos-sinal-ajusta.js muda a passagem
    if (K.modos.indexOf(modo) < 0) {
      throw new Error('modo do controle: ' + K.modos.map(function (x) { return "'" + x + "'"; }).join(', ') + '; veio ' + JSON.stringify(modo) + '.');
    }
    var tempos = [], defs = [], est = [], hist = [], t0 = null, tUlt = null;
    for (c = 0; c < n; c++) {
      var T = Array.isArray(o.tempos) ? o.tempos[c] : o.tempos;
      tempos.push({ verde: T.verde, amarelo: T.amarelo, vermelhoGeral: ou(T.vermelhoGeral, PADRAO.semaforo.vermelhoGeral), ciclo: T.ciclo });
      defs.push(o.defasagens ? ou(o.defasagens[c], 0) : 0);
      // verde: rua com verde agora ('avenida' ou 'transversal'); proximo e proximoEm: a troca em curso, ou null
      est.push({ verde: 'avenida', inicio: null, semChamadaDesde: null, inicioMax: null, proximo: null, proximoEm: null });
      hist.push([]);
    }

    // As mesmas contas de cor e corLateral de criarSentido sem o controle.
    function fase(c, t) { return mod(t - defs[c] + 1e-7, tempos[c].ciclo); }
    function corPlano(c, t) {
      var f = fase(c, t), T = tempos[c];
      return f < T.verde ? 'verde' : f < T.verde + T.amarelo ? 'amarelo' : 'vermelho';
    }
    function lateralPlano(c, t) {
      var T = tempos[c], f = fase(c, t), de = T.verde + T.amarelo + T.vermelhoGeral, ate = T.ciclo - T.amarelo - T.vermelhoGeral;
      return f < de || f >= ate + T.amarelo ? 'vermelho' : f < ate ? 'verde' : 'amarelo';
    }
    // Índice do último item do histórico que vale em t, ou -1.
    function itemEm(c, t) {
      var l = hist[c];
      for (var i = l.length - 1; i >= 0; i--) if (l[i].t <= t + EPS) return i;
      return -1;
    }
    function anotar(c, t, avenida, transversal) { hist[c].push({ t: t, avenida: avenida, transversal: transversal }); }

    // Encerra o verde em curso no cruzamento c, no instante t.
    function trocar(c, t) {
      var e = est[c], T = tempos[c], av = e.verde === 'avenida', verdeEm = t + T.amarelo + T.vermelhoGeral;
      if (av) anotar(c, t, 'amarelo', 'vermelho'); else anotar(c, t, 'vermelho', 'amarelo');
      if (T.vermelhoGeral > 0) anotar(c, t + T.amarelo, 'vermelho', 'vermelho');
      if (av) anotar(c, verdeEm, 'vermelho', 'verde'); else anotar(c, verdeEm, 'verde', 'vermelho');
      e.proximo = av ? 'transversal' : 'avenida';
      e.proximoEm = verdeEm;
    }

    function passo(t, ch) {
      if (t0 === null) t0 = t;
      tUlt = t;
      for (var c = 0; c < n; c++) {
        if (modo === 'fixo') {
          var a = corPlano(c, t), b = lateralPlano(c, t), u = hist[c][hist[c].length - 1];
          if (!u || u.avenida !== a || u.transversal !== b) anotar(c, t, a, b);
          continue;
        }
        var e = est[c], T = tempos[c];
        if (e.inicio === null && e.proximo === null) { e.inicio = t; anotar(c, t, 'verde', 'vermelho'); } // começa na avenida
        if (e.proximo !== null) {
          if (t < e.proximoEm - EPS) continue; // amarelo ou vermelho geral
          e.verde = e.proximo; e.inicio = e.proximoEm; e.proximo = null; e.proximoEm = null;
          e.semChamadaDesde = null; e.inicioMax = null;
        }
        var naAvenida = e.verde === 'avenida';
        var minha = naAvenida ? !!ch.avenida[c] : !!ch.transversal[c];
        var outra = naAvenida ? !!ch.transversal[c] : true; // descanso na avenida: ela sempre conta como chamando
        if (minha) e.semChamadaDesde = null;
        else if (e.semChamadaDesde === null) e.semChamadaDesde = t;
        if (outra && e.inicioMax === null) e.inicioMax = t;
        var L = naAvenida ? K.avenida : K.transversal;
        if (t - e.inicio < L.minimo - EPS || !outra) continue;
        var brecha = e.semChamadaDesde !== null && t - e.semChamadaDesde >= passagem - EPS, encerra;
        if (modo === 'atuado') encerra = brecha || t - e.inicioMax >= L.maximo - EPS;
        else { // coordenado: janela da transversal do plano
          var f = fase(c, t), janelaDe = T.verde + T.amarelo + T.vermelhoGeral, janelaAte = T.ciclo - T.amarelo - T.vermelhoGeral;
          if (naAvenida) encerra = f >= T.verde && f + T.amarelo + T.vermelhoGeral + K.transversal.minimo <= janelaAte + 1e-6;
          else encerra = brecha || f >= janelaAte || f < janelaDe - 1e-6;
        }
        if (encerra) trocar(c, t);
      }
    }

    function cor(c, t) {
      if (modo === 'fixo') return corPlano(c, t);
      var i = itemEm(c, t);
      return i < 0 ? 'verde' : hist[c][i].avenida;
    }
    function corLateral(c, t) {
      if (modo === 'fixo') return lateralPlano(c, t);
      var i = itemEm(c, t);
      return i < 0 ? 'vermelho' : hist[c][i].transversal;
    }
    // Início do verde da avenida em curso, ou null.
    function inicioDoVerde(c, t) {
      if (modo === 'fixo') return corPlano(c, t) === 'verde' ? t - fase(c, t) : null;
      var i = itemEm(c, t);
      return i >= 0 && hist[c][i].avenida === 'verde' ? hist[c][i].t : null;
    }
    // Início do último verde da avenida que abriu até t (no fixo, a conta antiga t − fase); −Infinity se nenhum.
    function inicioDoUltimoVerde(c, t) {
      if (modo === 'fixo') return t - fase(c, t);
      for (var i = itemEm(c, t); i >= 0; i--) if (hist[c][i].avenida === 'verde') return hist[c][i].t;
      return -Infinity;
    }
    // Há quanto tempo a avenida está no vermelho em t (no fixo, a conta antiga fase − verde − amarelo).
    function desdeOVermelho(c, t) {
      if (modo === 'fixo') return fase(c, t) - tempos[c].verde - tempos[c].amarelo;
      var l = hist[c], i = itemEm(c, t);
      if (i < 0 || l[i].avenida !== 'vermelho') return 0;
      while (i > 0 && l[i - 1].avenida === 'vermelho') i--;
      return t - l[i].t;
    }
    // Uma entrada por troca; inclui as trocas já marcadas (amarelo e vermelho geral seguem sem decisão).
    function historico(c) { return hist[c].map(function (x) { return { t: x.t, avenida: x.avenida, transversal: x.transversal }; }); }
    // Do primeiro passo até o último mais dt. O ciclo médio vem dos inícios do verde da avenida depois do primeiro item.
    function medidas() {
      var por = [];
      for (var c = 0; c < n; c++) {
        if (t0 === null) { por.push({ cicloMedio: null, fracaoVerdeAvenida: null }); continue; }
        var l = hist[c], fim = tUlt + dt, inicios = [], verde = 0;
        for (var i = 0; i < l.length && l[i].t <= tUlt + EPS; i++) {
          if (l[i].avenida !== 'verde') continue;
          if (i > 0) inicios.push(l[i].t);
          var ate = i + 1 < l.length ? Math.min(l[i + 1].t, fim) : fim;
          verde += Math.max(0, ate - Math.max(l[i].t, t0));
        }
        por.push({
          cicloMedio: inicios.length >= 2 ? (inicios[inicios.length - 1] - inicios[0]) / (inicios.length - 1) : null,
          fracaoVerdeAvenida: fim > t0 ? verde / (fim - t0) : null
        });
      }
      function mediaDe(nome) { return media(por.map(function (p) { return p[nome]; }).filter(function (x) { return x !== null; })); }
      return { cicloMedio: mediaDe('cicloMedio'), fracaoVerdeAvenida: mediaDe('fracaoVerdeAvenida'), porCruzamento: por };
    }

    return {
      modo: modo, passo: passo, cor: cor, corLateral: corLateral, inicioDoVerde: inicioDoVerde,
      inicioDoUltimoVerde: inicioDoUltimoVerde, desdeOVermelho: desdeOVermelho, historico: historico, medidas: medidas
    };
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
    var CV = cfg.comprimentoVia || PADRAO.comprimentoVia; // a opção `corredor` traz o seu
    // Medida "parou de novo" (opção `corredor` ou `medirCorredor`), por par de semáforos seguidos; null desligada.
    var mcor = cfg.medirCorredor ? {
      porPar: sinais.slice(1).map(function () { return { carros: 0, pararamNo1: 0, paramDeNovo: 0, semPararNo1: 0, paramNo2SemParar1: 0 }; }),
      entraramPorCruzamento: sinais.map(function () { return 0; })
    } : null;
    // Semáforo que se ajusta (opção `controle`); null no fixo. `chamadaDoLaco[j]`: o laço do sinal j chamou no passo.
    var ctrl = cfg.controle || null;
    var chamadaDoLaco = ctrl ? sinais.map(function () { return false; }) : null;
    // Registro de arranques do 1º parado na linha (opção `registrarArranques`, só para testes); null desligado.
    var registro = cfg.registrarArranques ? [] : null;

    var vs = []; // veículos na rua, do mais adiantado para o mais atrasado
    var passo = 0;
    var m = {
      viagens: [], velocidades: [], paradas: 0, freadas: 0, onibus: [], esperas: [], terminaram: 0, cruzaram: 0, vermelho: 0,
      maiorAtrasoNoVermelho: 0, km: 0, parado: 0, livre: 0, trocas: 0, obrigatorias: 0, trocou450: 0, completos: 0, filaMenor: 0, filaComparada: 0,
      encostou: 0, maiorParada: 0, primeiroSinal: 0, freadaMaxima: 0,
      passaramNoMeio: 0 // cena E: veículos que cruzaram a linha do semáforo do meio durante a medida
    };
    var van = cfg.van ? criarVan(cfg.van) : null; // fila dupla (cena E): parada a hora toda, fora de todas as medidas
    if (van) vs.push(van);
    var contaMedido = function (p) { return p.t >= ini && p.t < fimMedida; };
    var faltam = filas[0].concat(filas[1]).filter(contaMedido).length;

    var eu = {
      veiculos: vs, sinais: sinais, entraram: 0, sairam: 0, sairamADireita: 0, perderamASaida: 0, medidas: m, xPonto: xPonto, van: van,
      medidasCorredor: mcor,
      cor: cor, corLateral: corLateral, umPasso: umPasso,
      chamadasDoLaco: function () { return chamadaDoLaco; },
      faltam: function () { return faltam; },
      esperandoFora: function (t) {
        return filas.map(function (l, f) { var n = 0; while (proximo[f] + n < l.length && l[proximo[f] + n].t <= t) n++; return n; });
      }
    };

    if (registro) eu.registroArranques = registro;

    // Com a opção `corredor`, cada sinal traz os seus `tempos`; sem ela, valem os de PADRAO.semaforo (as mesmas contas).
    // Com o controle novo (opção `controle` diferente de 'fixo'), as cores e o início do verde vêm dele.
    function fase(j, t) { return mod(t - sinais[j].defasagem + 1e-7, (sinais[j].tempos || S).ciclo); }
    function cor(j, t) {
      if (cfg.sempreVerde) return 'verde';
      if (ctrl) return ctrl.cor(sinais[j].cruzamento, t);
      var f = fase(j, t), Sj = sinais[j].tempos || S;
      return f < Sj.verde ? 'verde' : f < Sj.verde + Sj.amarelo ? 'amarelo' : 'vermelho';
    }
    // Início do verde da avenida em curso (ou do último que abriu) no sinal j.
    function inicioDoVerde(j, t) { return ctrl ? ctrl.inicioDoUltimoVerde(sinais[j].cruzamento, t) : t - fase(j, t); }
    function corLateral(j, t) {
      if (cfg.sempreVerde) return 'vermelho';
      if (ctrl) return ctrl.corLateral(sinais[j].cruzamento, t);
      var Sj = sinais[j].tempos || S;
      var f = fase(j, t), de = Sj.verde + Sj.amarelo + Sj.vermelhoGeral, ate = Sj.ciclo - Sj.amarelo - Sj.vermelhoGeral;
      return f < de || f >= ate + Sj.amarelo ? 'vermelho' : f < ate ? 'verde' : 'amarelo';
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
        bloqueia: cfg.bloqueiam > 0 && bloqueia(cfg.semente, p.id, cfg.bloqueiam), // cena E: entra no cruzamento sem espaço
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

    // A van da fila dupla (cena E). Não sai de gerarDemanda nem sorteia nada. Com `noPonto`, quem está logo atrás dela
    // pode trocar de faixa mesmo devagar, como atrás do ônibus parado; ela não anda, não troca de faixa e não é medida.
    function criarVan(d) {
      var H = P0.humano;
      return {
        id: 0, van: true, onibus: false, tipo: 'humano', distraido: false, entraEm: null, saiEm: null, queriaSair: false,
        x: d.x, v: 0, a: 0, L: d.L, v0: PADRAO.velocidade.media, faixa: 0, faixaAntiga: null, trocaAte: 0, ultimaTroca: -1e9, relaxaDe: -1e9,
        par: { v0: PADRAO.velocidade.media, T: H.T, a: H.a, b: H.b, delta: H.delta, s0: H.s0 },
        medido: false, modo: 'parado', decisao: null,
        paraNoPonto: false, tempoNoPonto: 0, noPonto: true, fezPonto: false, pontoAte: Infinity, saindoDesde: null,
        nParadas: 0, parado: 0, nFreadas: 0, lider: null, lider2: null
      };
    }
    // Está na faixa da direita com a van logo à frente (sem ninguém entre os dois), a menos de 60 m (o alcance do ônibus parado)?
    function presoNaVan(v) {
      if (!van || v.faixa !== 0 || van.x <= v.x || van.x - v.x >= 60) return false;
      for (var i = vs.indexOf(v) - 1; i >= 0; i--) if (ocupa(vs[i], 0)) return vs[i] === van;
      return false;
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
        if (mcor && t >= ini && t < fimMedida) mcor.entraramPorCruzamento[j]++;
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
        // Quem bloqueia (cena E) ignora o espaço do outro lado no verde; no amarelo e no vermelho, faz como os outros.
        return freioPara(v.v, dist - 0.3) <= PADRAO.amarelo.freioMaximo && !v.bloqueia && semEspacoDepois(v, g);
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
      var l = van ? vs.filter(function (o) { return o !== van; }) : vs; // a van não entra na conta da fila menor
      fotos.push({ t: t, l: l.map(function (o) { return { id: o.id, x: o.x, v: o.v, faixa: o.faixa }; }) });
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
      if (v.van || v.faixa < 0 || v.faixaAntiga !== null || t - v.ultimaTroca < TR.espera) return;
      var j = proximoSinal(v), dist = j >= 0 ? sinais[j].x - v.x : Infinity;
      var querSair = j >= 0 && v.saiEm === j && prob.laterais && dist <= PADRAO.saida.avisoAntes;
      // Preso atrás da van da fila dupla: a troca para a esquerda é obrigatória, mesmo na zona proibida e mesmo para
      // quem queria sair à direita ou é ônibus (senão ficaria parado ali para sempre). Quem queria sair e não voltar
      // à direita antes da zona proibida perde a saída (veja acelerar).
      var presa = van !== null && presoNaVan(v);
      // O ônibus só troca de faixa para desviar da van e, depois dela, para voltar à direita.
      var volta = v.onibus && v.desviouDaVan === true && v.faixa === 1;
      if (v.onibus && !presa && !volta) return;
      if (dist < TR.zonaProibida && !presa) return;
      for (var q = 0; q < sinais.length; q++) if (v.x > sinais[q].x && v.x - v.L < sinais[q].fim) return;
      if (querSair && v.faixa === 0 && !presa) return;
      if (!prob.trocas && !querSair && !presa && !volta) return;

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
      // Ninguém entra na faixa da direita logo atrás da van. Só vale na quadra da van: antes dela (cruzamento 0), a
      // faixa da direita vazia até a van é faixa livre, e quem quer sair ali precisa poder trocar.
      if (fN && fN.van && j === CENA_E.filaDupla.cruzamento) return;
      var gA = fA ? fA.x - fA.L - v.x : Infinity, gN = fN ? fN.x - fN.L - v.x : Infinity;
      var bN = sN ? v.x - v.L - sN.x : Infinity, bA = sA ? v.x - v.L - sA.x : Infinity;
      if (gN < TR.folgaFrente || bN < TR.folgaAtras) return;
      if (sN && seguir(sN, v, bN, t, TR.fatorT) < -TR.freioSeguro) return;
      if (seguir(v, fN, gN, t, TR.fatorT) < -TR.freioSeguro) return;

      var ganho = seguir(v, fN, gN, t, 1) - seguir(v, fA, gA, t, 1);
      var outros = 0; // a van parada não ganha nem perde com a troca dos outros
      if (sN && !sN.van) outros += seguir(sN, v, bN, t, 1) - seguir(sN, fN, fN ? fN.x - fN.L - sN.x : Infinity, t, 1);
      if (sA && !sA.van) outros += seguir(sA, fA, fA ? fA.x - fA.L - sA.x : Infinity, t, 1) - seguir(sA, v, bA, t, 1);
      var extra = 0, ate = Math.min(j >= 0 ? sinais[j].x : Infinity, v.x + TR.olharFila);
      var minha = contarNaFrente(v, v.faixa, ate), dela = contarNaFrente(v, outra, ate);
      var haFila = minha.lentos + dela.lentos > 0 || (j >= 0 && dist <= TR.olharFila && cor(j, t) !== 'verde');
      if (haFila) extra += dela.todos < minha.todos ? TR.bonusFila : dela.todos > minha.todos ? -TR.bonusFila : 0;
      // Quem precisa sair à direita troca assim que for seguro; os outros, só se ganham com isso.
      if (!querSair && !presa && !volta && ganho + cfg.cortesia * outros + extra <= cfg.ganhoMinimo) return;

      if (v.onibus) v.desviouDaVan = presa;
      v.faixaAntiga = v.faixa; v.faixa = outra; v.trocaAte = t + TR.duracao; v.ultimaTroca = t; v.relaxaDe = t;
      if (sN) sN.relaxaDe = t;
      if (v.modo === 'parado') { v.modo = 'andando'; v.tArranque = null; }
      if (v.x > 150 && v.x <= 600) v.trocou450 = true;
      if (t >= ini && t < fimMedida) {
        m.trocas++;
        if (querSair || presa || volta) m.obrigatorias++;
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
        if (g && v.olhaAte === null && cor(j, t) === 'verde') v.olhaAte = inicioDoVerde(j, t) + v.olhaEm;
        if (g && (!f || f.x - f.L >= g.x) && g.x - v.x < 20) {
          if (para) return;
          var tg = inicioDoVerde(j, t);
          v.tArranque = v.tipo === 'conectado' ? Math.max(t, tg + v.reacaoVerde) : Math.max(t, tg + v.olhaEm) + v.reacaoVerde;
          if (registro) v.naLinha = { sinal: j, inicioDoVerde: tg };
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
      if (v.tArranque !== null && t >= v.tArranque - 1e-9) {
        v.modo = 'andando'; v.tArranque = null; v.olhaAte = null;
        if (registro && v.naLinha) {
          var nl = v.naLinha;
          registro.push({
            sinal: nl.sinal, cruzamento: sinais[nl.sinal].cruzamento, tipo: v.tipo, onibus: !!v.onibus,
            estariaDistraido: !!prob.distraidos && v.z.uDistraido < P0.distracao.fracao, // sem ajuda, estaria distraído
            parouEm: v.parouEm, inicioDoVerde: nl.inicioDoVerde, saida: t
          });
          v.naLinha = null;
        }
      }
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

    // Medida "parou de novo", com a régua do NGSIM (analises/ngsim_corredor.py). Cada parada vale pela hora e pelo lugar
    // em que começou. "Parou no 1º": começou antes de passar a 1ª linha, nos CORREDOR.paradaAntes m antes dela.
    // "Parou no 2º": começou entre passar a 1ª linha e passar a 2ª. O par conta quando o carro passa a 2ª linha durante
    // a medida, tendo passado a 1ª. Ônibus e a van ficam de fora; quem entrou pela lateral conta nos pares seguintes.
    function passouNaLinha(v, q, tc, naJanela) {
      if (v.onibus || v.van) return;
      (v.passouEm || (v.passouEm = []))[q] = tc; // hora em que passou cada linha
      var t1 = q > 0 ? v.passouEm[q - 1] : undefined;
      if (!naJanela || t1 === undefined) return;
      var x1 = sinais[q - 1].x, x2 = sinais[q].x, l = v.paradasCorredor || [], p1 = false, p2 = false;
      for (var i = 0; i < l.length; i++) {
        if (l[i].t < t1 && x1 - l[i].x >= 0 && x1 - l[i].x <= CORREDOR.paradaAntes) p1 = true;
        if (l[i].t > t1 && l[i].t < tc && l[i].x <= x2) p2 = true;
      }
      var par = mcor.porPar[q - 1];
      par.carros++;
      if (p1) { par.pararamNo1++; if (p2) par.paramDeNovo++; } else { par.semPararNo1++; if (p2) par.paramNo2SemParar1++; }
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
            if (q === CENA_E.filaDupla.cruzamento) m.passaramNoMeio++;
            if (cor(q, tc) === 'vermelho') {
              var Sq = sinais[q].tempos || S;
              m.vermelho++;
              m.maiorAtrasoNoVermelho = Math.max(m.maiorAtrasoNoVermelho, ctrl ? ctrl.desdeOVermelho(sinais[q].cruzamento, tc) : fase(q, tc) - Sq.verde - Sq.amarelo);
            }
          }
          if (mcor) passouNaLinha(v, q, tc, naJanela);
        }
      }
      if (naJanela) { if (!v.onibus) m.km += (v.x - xAntes) / 1000; m.freadaMaxima = Math.max(m.freadaMaxima, -a); }
      if (v.v < PADRAO.paradaAbaixoDe) {
        v.parado += dt;
        v.andandoDesde = null;
        if (v.lentoDesde === null) { v.lentoDesde = tn; if (mcor) v.xLento = v.x; }
        if (!v.contada && tn - v.lentoDesde >= PADRAO.paradaMinima - 1e-9) {
          v.nParadas++; v.contada = true;
          if (mcor) (v.paradasCorredor || (v.paradasCorredor = [])).push({ t: v.lentoDesde, x: v.xLento });
        }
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

    // Laço virtual (CONTROLE.laco m antes de cada linha, em qualquer faixa): chama quando a frente do veículo passa por
    // ele neste passo ou quando há veículo parado entre ele e a linha. Só conta; não guarda quem passou.
    function laco(v, xAntes) {
      for (var j = 0; j < sinais.length; j++) {
        var x0 = sinais[j].x - CONTROLE.laco;
        if ((xAntes < x0 && v.x >= x0) || (v.v < PADRAO.paradaAbaixoDe && v.x >= x0 && v.x <= sinais[j].x)) chamadaDoLaco[j] = true;
      }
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
      if (chamadaDoLaco) for (i = 0; i < sinais.length; i++) chamadaDoLaco[i] = false;
      for (i = 0; i < vs.length; i++) {
        v = vs[i];
        if (v === van) continue; // não anda e não entra em nenhuma medida
        var xAntes = v.x, a = acel[i], vN = v.v + a * dt;
        if (vN < 0) { if (a < 0) v.x += (v.v * v.v) / (-2 * a); v.v = 0; } else { v.x += v.v * dt + 0.5 * a * dt * dt; v.v = vN; }
        var f = daFrente(v);
        if (f && v.x > f.x - f.L) { // não pode acontecer: conta como erro do modelo e não deixa atravessar
          m.encostou++;
          v.x = Math.max(xAntes, f.x - f.L); v.v = Math.min(v.v, f.v);
        }
        v.a = a;
        medir(v, t, xAntes, a);
        if (chamadaDoLaco) laco(v, xAntes);
        if (v.paraNoPonto && !v.fezPonto && !v.noPonto && v.saindoDesde === null && v.v < 0.15 && xPonto + s0 - v.x < 3 && (prob.onibus !== 'baia' || v.faixa === -1)) {
          v.noPonto = true; v.v = 0; v.pontoAte = t + dt + v.tempoNoPonto;
        } else if (v.modo === 'andando' && v.v < 0.05 && a <= 0 && !v.noPonto && v.saindoDesde === null) {
          v.modo = 'parado'; v.v = 0; v.tArranque = null; v.olhaAte = null;
          if (registro) { v.parouEm = t + dt; v.naLinha = null; }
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
        if (!v.terminou && v.x >= CV) {
          v.terminou = true;
          if (t >= ini && t < fimMedida) m.terminaram++;
          if (v.medido) {
            faltam--;
            if (v.onibus) m.onibus.push(t - v.chegou);
            else if (!v.queriaSair) {
              m.completos++; m.viagens.push(t - v.chegou); m.velocidades.push(t - v.entrou);
              m.paradas += v.nParadas; m.parado += v.parado; m.livre += CV / v.v0; m.freadas += v.nFreadas; if (v.trocou450) m.trocou450++;
            }
          }
        }
        if (virou && v.medido) faltam--;
        if (virou) eu.sairamADireita++;
        if (virou || v.x - v.L > CV) { vs.splice(i, 1); eu.sairam++; }
      }
    }
    return eu;
  }

  var PAREDE = { v: 0, tipo: 'parede' };

  // ---------------------------------------------------------------- a avenida inteira

  function soma(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  function media(l) { return l.length ? soma(l) / l.length : null; }

  // Confere a opção `corredor` e completa o que falta. `porFaixa` é o da avenida, se o corredor não trouxer o seu.
  // Sem `vermelhoGeral` ou `defasagem` num tempo, valem o de PADRAO.semaforo e 0 s. Sem `entradaPorHora` ou
  // `fracaoSaida` num cruzamento, valem as contas do padrão (2 × porFaixa × PADRAO.saida.fracao e PADRAO.saida.fracao).
  function lerCorredor(c, porFaixaAvenida) {
    var S = PADRAO.semaforo, L = c.linhas, n = Array.isArray(L) ? L.length : 0, k;
    if (n < 2) throw new Error('o corredor precisa de 2 linhas ou mais; veio ' + JSON.stringify(L));
    // as entradas pela lateral sorteiam nos canais 31 + j (chegadas) e 41 + j (pedidos): com 11 linhas ou mais eles se cruzariam
    if (n > MAX_LINHAS_CORREDOR) throw new Error('o corredor aceita até ' + MAX_LINHAS_CORREDOR + ' linhas; veio ' + n);
    for (k = 1; k < n; k++) if (!(L[k] > L[k - 1])) throw new Error('linhas do corredor em ordem crescente; veio ' + JSON.stringify(L));
    if (!Array.isArray(c.tempos) || c.tempos.length !== n) throw new Error('um tempo de semáforo por linha');
    var tempos = c.tempos.map(function (t, j) {
      var r = { verde: t.verde, amarelo: t.amarelo, vermelhoGeral: ou(t.vermelhoGeral, S.vermelhoGeral), ciclo: t.ciclo, defasagem: ou(t.defasagem, 0) };
      if (!(r.verde + r.amarelo + r.vermelhoGeral <= r.ciclo)) throw new Error('verde, amarelo e vermelho geral não cabem no ciclo do semáforo ' + j);
      return r;
    });
    if (!(L[0] >= CORREDOR.faixaMinima)) {
      throw new Error('a 1ª linha do corredor fica a ' + CORREDOR.faixaMinima + ' m ou mais do começo da via; veio ' + L[0]);
    }
    if (!(c.comprimentoVia > L[n - 1] + FOLGA_DEPOIS_DA_ULTIMA)) {
      throw new Error('comprimentoVia do corredor passa de ' + FOLGA_DEPOIS_DA_ULTIMA + ' m depois da última linha; veio ' + c.comprimentoVia);
    }
    // o sentido 1 é espelhado: a 1ª linha dele fica em comprimentoVia − L[n − 1] − larguraCruzamento
    var primeiraNoOutro = c.comprimentoVia - L[n - 1] - PADRAO.larguraCruzamento;
    if (!(primeiraNoOutro >= CORREDOR.faixaMinima)) {
      throw new Error('no outro sentido, a 1ª linha do corredor fica a ' + CORREDOR.faixaMinima + ' m ou mais do começo da via; veio ' + Math.round(primeiraNoOutro * 10) / 10);
    }
    var porFaixa = ou(c.porFaixa, porFaixaAvenida), e = c.entradaPorHora || [], s = c.fracaoSaida || [];
    return {
      linhas: L.slice(), comprimentoVia: c.comprimentoVia, tempos: tempos,
      porFaixa: porFaixa, porFaixaSentido1: ou(c.porFaixaSentido1, porFaixa),
      entradaPorHora: L.map(function (_, j) { return ou(e[j], 2 * porFaixa * PADRAO.saida.fracao); }),
      fracaoSaida: L.map(function (_, j) { return ou(s[j], PADRAO.saida.fracao); })
    };
  }

  // Linhas de parada do corredor. No sentido 1, a linha x vira comprimentoVia − x − larguraCruzamento, em ordem
  // crescente, como na avenida de hoje. Cada sinal leva os tempos do seu cruzamento.
  function linhasDoCorredor(c, inverte) {
    var W = PADRAO.larguraCruzamento;
    var l = c.linhas.map(function (x0, k) {
      var x = inverte ? c.comprimentoVia - x0 - W : x0;
      return { x: x, fim: x + W, defasagem: c.tempos[k].defasagem, cruzamento: k, tempos: c.tempos[k] };
    });
    return inverte ? l.reverse() : l;
  }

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
    // Cena E: fora de cfg, para `sim.opcoes` ficar igual com a opção desligada.
    var FD = CENA_E.filaDupla, filaDupla = ou(opcoes.filaDupla, 'nao'), medirCenaE = !!opcoes.medirCenaE;
    if (FILA_DUPLA.indexOf(filaDupla) < 0) {
      throw new Error('filaDupla aceita só ' + FILA_DUPLA.map(function (x) { return "'" + x + "'"; }).join(', ') + '; veio ' + JSON.stringify(opcoes.filaDupla) + '.');
    }
    var travessia = !!opcoes.travessia, bloqueiam = ou(opcoes.bloqueiam, 0);
    if (typeof bloqueiam !== 'number' || !(bloqueiam >= 0 && bloqueiam <= CENA_E.bloqueio.maximo)) {
      throw new Error('bloqueiam vai de 0 a ' + String(CENA_E.bloqueio.maximo).replace('.', ',') + '; veio ' + JSON.stringify(opcoes.bloqueiam) + '.');
    }
    // Corredor real (opção `corredor`): fora de cfg, como a cena E. Sem ela, nada abaixo muda.
    var corredor = opcoes.corredor ? lerCorredor(opcoes.corredor, cfg.porFaixa) : null;
    var medirCorredor = !!corredor || !!opcoes.medirCorredor;
    if (corredor) C = corredor.comprimentoVia;
    // Semáforo que se ajusta: fora de cfg, como a cena E. Com 'fixo' (padrão), nada abaixo muda.
    var modoControle = ou(opcoes.controle, 'fixo');
    if (CONTROLES_AVENIDA.indexOf(modoControle) < 0) {
      throw new Error('controle aceita só ' + CONTROLES_AVENIDA.map(function (x) { return "'" + x + "'"; }).join(', ') + '; veio ' + JSON.stringify(opcoes.controle) + '.');
    }
    if (modoControle === 'atuado' && !travessia) throw new Error('o semáforo que se ajusta precisa da rua que cruza (travessia: true)');
    // Demanda da rua que cruza (veíc/h por cruzamento, somando os dois lados) e passagem do atuado (s): opções de
    // experimentos-sinal-ajusta.js, fora de cfg. Sem elas, valem CENA_E.travessia.porHora e CONTROLE.passagem.
    var travessiaPorHora = ou(opcoes.travessiaPorHora, CENA_E.travessia.porHora);
    if (typeof travessiaPorHora !== 'number' || !(travessiaPorHora > 0) || !isFinite(travessiaPorHora)) {
      throw new Error('travessiaPorHora precisa ser um número de veíc/h maior que zero; veio ' + JSON.stringify(opcoes.travessiaPorHora) + '.');
    }
    var passagem = ou(opcoes.passagem, CONTROLE.passagem);
    if (typeof passagem !== 'number' || !(passagem > 0) || !isFinite(passagem)) {
      throw new Error('passagem precisa ser um número de segundos maior que zero; veio ' + JSON.stringify(opcoes.passagem) + '.');
    }
    // Onda verde no primeiro sentido. O outro vê os mesmos semáforos na ordem inversa.
    var def = CO.defasagens({ tipo: opcoes.defasagem || 'ondaVerde', sinais: PADRAO.centros.map(function (x) { return { x: x, ciclo: S.ciclo }; }) });
    var nCruz = corredor ? corredor.linhas.length : PADRAO.centros.length;
    var ctrl = modoControle === 'fixo' ? null : criarControle({
      modo: modoControle === 'fixoNoControle' ? 'fixo' : modoControle, cruzamentos: nCruz, dt: cfg.dt, passagem: passagem,
      tempos: corredor ? corredor.tempos : S,
      defasagens: corredor ? corredor.tempos.map(function (t) { return t.defasagem; }) : def
    });
    function linhas(inverte) {
      if (corredor) return linhasDoCorredor(corredor, inverte);
      var l = PADRAO.centros.map(function (c, k) {
        var x = inverte ? C - c : c;
        return { x: x - meia, fim: x + meia, defasagem: def[k], cruzamento: k };
      });
      return inverte ? l.reverse() : l;
    }
    var sentidos = [0, 1].map(function (k) {
      var sinais = linhas(k === 1), extra = { semente: TF.subSemente(cfg.semente, 70 + k), sinais: sinais };
      if (filaDupla !== 'nao' && k === FD.sentido) extra.van = { x: sinais[FD.cruzamento].x - FD[filaDupla], L: FD.comprimento };
      if (bloqueiam > 0) extra.bloqueiam = bloqueiam;
      if (medirCorredor) extra.medirCorredor = true;
      if (ctrl) extra.controle = ctrl;
      if (opcoes.registrarArranques) extra.registrarArranques = true; // só para testes; fora de cfg
      if (corredor) {
        // O sentido 1 vê o mesmo perfil de entradas e saídas, na ordem em que encontra os semáforos.
        extra.comprimentoVia = corredor.comprimentoVia;
        extra.porFaixa = k === 0 ? corredor.porFaixa : corredor.porFaixaSentido1;
        extra.demandaCorredor = { entradaPorHora: corredor.entradaPorHora, fracaoSaida: corredor.fracaoSaida };
      }
      return criarSentido(Object.assign({}, cfg, extra));
    });
    var k = 0;
    var trav = travessia ? criarTravessia() : null;

    // ---- rua que cruza (cena E, decisão 7): uma fila sem quadra de cada lado de cada cruzamento. Não ocupa a avenida
    // e não devolve fila para ela; a avenida não vê esses carros. Sorteios próprios: a avenida fica igual.
    function criarTravessia() {
      var T = CENA_E.travessia, ini = cfg.aquecimento, fim = cfg.aquecimento + cfg.medido;
      var cruz = sentidos[0].sinais.map(function (_, c) {
        return {
          linhas: sentidos.map(function (s) { return s.sinais.filter(function (g) { return g.cruzamento === c; })[0]; }),
          lados: [0, 1].map(function (lado) {
            return { chegadas: chegadasPoisson(TF.subSemente(cfg.semente, 600 + 10 * c + lado), travessiaPorHora / 2, T.intervaloMinimo, tFim), proximo: 0, ultima: -Infinity, esperas: [] };
          }),
          caixa: 0, parados: {}, bloquearam: {}
        };
      });
      // Quem está com parte do corpo dentro da caixa do cruzamento c, nos dois sentidos, quem está parado nela e, entre
      // os parados, quem foi sorteado para entrar sem espaço do outro lado (v.bloqueia).
      function caixa(c) {
        var r = { ocupada: false, parados: [], sorteados: [] };
        sentidos.forEach(function (s, q) {
          var g = cruz[c].linhas[q], l = s.veiculos;
          for (var i = 0; i < l.length; i++) {
            var v = l[i];
            if (v.van || !(v.x > g.x && v.x - v.L < g.fim)) continue;
            r.ocupada = true;
            if (v.v < CENA_E.caixaParadaAbaixoDe) {
              r.parados.push(q + ':' + v.id);
              if (v.bloqueia) r.sorteados.push(q + ':' + v.id);
            }
          }
        });
        return r;
      }
      function verde(c, t) { return sentidos[0].corLateral(c, t) === 'verde'; }
      function passo(t) {
        var naJanela = t >= ini && t < fim;
        for (var c = 0; c < cruz.length; c++) {
          var x = cruz[c], agora = caixa(c), abre = verde(c, t);
          if (naJanela) {
            if (abre && agora.parados.length) x.caixa += cfg.dt;
            agora.parados.forEach(function (id) { x.parados[id] = true; }); // em qualquer cor
            // sorteados parados na caixa no verde da rua que cruza (parte deles pararia ali de qualquer jeito)
            if (abre) agora.sorteados.forEach(function (id) { x.bloquearam[id] = true; });
          }
          // Por construção, a rua que cruza só sai com a caixa vazia e no verde dela (ESCOLHA DO PROJETO).
          if (!abre || agora.ocupada) continue;
          for (var lado = 0; lado < 2; lado++) {
            var L = x.lados[lado], tc = L.chegadas[L.proximo];
            if (tc === undefined || tc > t + 1e-9 || t - L.ultima < T.intervalo - 1e-9) continue;
            L.esperas.push(t - tc);
            L.proximo++;
            L.ultima = t;
          }
        }
      }
      function fila(L, t) { var n = 0; while (L.proximo + n < L.chegadas.length && L.chegadas[L.proximo + n] <= t + 1e-9) n++; return n; }
      function medidas(x, t) {
        var chegaram = 0, passaram = 0, esperas = [];
        x.lados.forEach(function (L) {
          for (var i = 0; i < L.chegadas.length && L.chegadas[i] <= t + 1e-9; i++) {
            if (L.chegadas[i] < ini || L.chegadas[i] >= fim) continue;
            chegaram++;
            if (i < L.proximo) { passaram++; esperas.push(L.esperas[i]); }
          }
        });
        return {
          esperaMedia: media(esperas), atravessaram: (passaram * 3600) / cfg.medido, naFila: chegaram - passaram,
          caixaBloqueada: x.caixa / 60, chegaram: chegaram, passaram: passaram,
          paradosNaCaixa: Object.keys(x.parados).length, bloquearam: Object.keys(x.bloquearam).length
        };
      }
      return {
        passo: passo,
        // A transversal chama quando há carro na fila de algum lado do cruzamento c (semáforo que se ajusta).
        chamada: function (c, t) { var x = cruz[c]; return fila(x.lados[0], t) + fila(x.lados[1], t) > 0; },
        agora: function (c, t) {
          var x = cruz[c];
          return { filaA: fila(x.lados[0], t), filaB: fila(x.lados[1], t), bloqueada: caixa(c).parados.length > 0 };
        },
        // Médias sobre os carros da rua que cruza que chegaram durante a medida; caixa bloqueada em min, na medida.
        resultado: function (t) {
          var por = cruz.map(function (x) { return medidas(x, t); });
          // motoristas distintos, contando cada um uma vez na avenida inteira
          function distintos(nome) { var todos = {}; cruz.forEach(function (x) { for (var id in x[nome]) todos[id] = true; }); return Object.keys(todos).length; }
          function tot(nome) { return soma(por.map(function (p) { return p[nome]; })); }
          var passaram = tot('passaram');
          return {
            esperaMedia: passaram ? soma(por.map(function (p) { return p.passaram ? p.esperaMedia * p.passaram : 0; })) / passaram : null,
            atravessaram: tot('atravessaram'), naFila: tot('naFila'), caixaBloqueada: tot('caixaBloqueada'),
            chegaram: tot('chegaram'), passaram: passaram,
            paradosNaCaixa: distintos('parados'), // veículos da avenida parados na caixa, em qualquer cor
            bloquearam: distintos('bloquearam'), // sorteados (v.bloqueia) parados na caixa no verde da rua que cruza
            porCruzamento: por
          };
        }
      };
    }

    // Quantos verdes da avenida o 1º sinal do sentido deu na janela medida. Sem o controle novo (ou no plano fixo
    // passado por ele), a conta antiga: janela ÷ ciclo do plano. No atuado e no coordenado o ciclo muda; então conta os
    // verdes da avenida do histórico do controle que tocam [aquecimento, aquecimento + medido), inclusive o que já
    // estava aberto no começo da janela (os carros dele que cruzam na janela entram em primeiroSinal).
    function verdesNoPrimeiroSinal(s) {
      if (!ctrl || ctrl.modo === 'fixo') return cfg.medido / (s.sinais[0].tempos || S).ciclo;
      var l = ctrl.historico(s.sinais[0].cruzamento), ini = cfg.aquecimento, fim = cfg.aquecimento + cfg.medido, n = 0;
      for (var i = 0; i < l.length; i++) {
        if (l[i].avenida !== 'verde') continue;
        var ate = i + 1 < l.length ? l[i + 1].t : Infinity;
        if (l[i].t < fim && ate > ini) n++;
      }
      return n;
    }

    function porSentido(s) {
      var m = s.medidas, nCiclos = verdesNoPrimeiroSinal(s);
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
        porVerde: nCiclos ? m.primeiroSinal / nCiclos / 2 : null,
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
      var r = {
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
        porVerde: p[0].porVerde === null || p[1].porVerde === null ? null : (p[0].porVerde + p[1].porVerde) / 2,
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
      // Cena E: a chave só existe com a cena ligada ou com `medirCenaE` (a base "sem fila dupla").
      if (filaDupla !== 'nao' || medirCenaE || trav) {
        r.cenaE = { filaDupla: filaDupla, passaramNoMeio: (ms[FD.sentido].passaramNoMeio * 3600) / cfg.medido }; // veíc/h
      }
      if (trav) r.cenaE.travessia = trav.resultado(sim.t);
      // Corredor: a chave só existe com `corredor` ou `medirCorredor`. A fração de cima é a do sentido 0, o único
      // comparado com a rua (desenho, decisão 9): de quem parou no 1º semáforo do par, quantos param de novo no 2º.
      if (medirCorredor) {
        var pc = sentidos.map(function (s) {
          var mc = s.medidasCorredor;
          return { porPar: mc.porPar.map(function (p) { return Object.assign({}, p); }), entraramPorCruzamento: mc.entraramPorCruzamento.slice() };
        });
        var pararam = soma(pc[0].porPar.map(function (p) { return p.pararamNo1; }));
        var deNovo = soma(pc[0].porPar.map(function (p) { return p.paramDeNovo; }));
        r.corredor = { porSentido: pc, paramDeNovo: pararam ? deNovo / pararam : 0 };
      }
      // Semáforo que se ajusta: a chave só existe com o controle novo. Ciclo médio (s) e fração de verde da avenida,
      // da rodada inteira.
      if (ctrl) {
        var md = ctrl.medidas();
        r.controle = { modo: modoControle, cicloMedio: md.cicloMedio, fracaoVerdeAvenida: md.fracaoVerdeAvenida, porCruzamento: md.porCruzamento };
      }
      return r;
    }

    // Chamadas do passo para o controle: o laço de cada sinal, nos dois sentidos, por cruzamento; a transversal pela fila
    // da rua que cruza. Sem a travessia (só no coordenado), a transversal conta como chamando sempre, como no plano.
    function chamadas(t) {
      var av = [], tr = [], c;
      for (c = 0; c < nCruz; c++) { av.push(false); tr.push(trav ? trav.chamada(c, t) : true); }
      sentidos.forEach(function (s) {
        var l = s.chamadasDoLaco();
        s.sinais.forEach(function (g, j) { if (l[j]) av[g.cruzamento] = true; });
      });
      return { avenida: av, transversal: tr };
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
        for (var q = 0; q < n && !sim.terminou(); q++) {
          if (ctrl) ctrl.passo(sim.t, chamadas(sim.t)); // o controle olha os carros antes de a travessia andar
          if (trav) trav.passo(sim.t); // a rua que cruza olha a caixa antes de a avenida andar
          sentidos[0].umPasso(sim.t); sentidos[1].umPasso(sim.t); k++;
        }
        return sim;
      },
      // Para o desenho: onde está a van da fila dupla, ou null.
      van: function () {
        var v = sentidos[FD.sentido].van;
        return v ? { x: v.x, faixa: v.faixa, L: v.L } : null;
      },
      // Para o desenho: carros esperando em cada lado da rua que cruza o cruzamento k e se há veículo da avenida
      // parado na caixa; null sem a travessia.
      travessia: function (c) { return trav ? trav.agora(c, sim.t) : null; },
      // O semáforo que se ajusta (criarControle), ou null no fixo.
      controle: ctrl,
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
    CENA_E: CENA_E,
    ORIGEM_CENA_E: ORIGEM_CENA_E,
    CORREDOR: CORREDOR,
    ORIGEM_CORREDOR: ORIGEM_CORREDOR,
    CONTROLE: CONTROLE,
    ORIGEM_CONTROLE: ORIGEM_CONTROLE,
    criarControle: criarControle,
    bloqueia: bloqueia,
    gerarDemanda: gerarDemanda,
    decidirAmarelo: decidirAmarelo,
    criarAvenida: criarAvenida,
    simularAvenida: simularAvenida
  };
});
