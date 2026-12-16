/*
 * Na estrada: trânsito denso que trava sozinho. Ninguém cruza a pista; as ondas de freada nascem dos erros de
 * estimativa e do tempo de reação dos motoristas e andam para trás na fila.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node), sem dependências.
 *
 * Modelo: HDM (Human Driver Model; Treiber, Kesting e Helbing, Physica A 360, 2006, arXiv cond-mat/0404736)
 * sobre o IDM, num anel de uma faixa (o último carro segue o primeiro).
 * - Tempo de reação T' (aqui tau), sorteado por motorista: ele vê os carros da frente com esse atraso.
 * - Antecipação no tempo: estima onde o da frente está agora (velocidade constante, como o artigo faz para o
 *   espaço e a diferença de velocidade).
 * - Erro de estimativa (artigo, eq. 3 a 7): espaço errado por um fator exp(Vs·ws) e diferença de velocidade
 *   errada em s·rc·wv, com ws e wv processos de Ornstein-Uhlenbeck de variância 1 e correlação de 20 s.
 * - Antecipação no espaço (artigo, eq. 13 a 15): soma das interações com os na carros da frente; a distância
 *   até o j-ésimo é a soma dos espaços livres até ele. Para não mudar o equilíbrio, s0 e T são divididos por
 *   raiz(soma 1/j²) (eq. 18 a 20); a parcela de aproximação v·Δv/(2·raiz(ab)) não é dividida.
 * Diferença declarada do artigo (ESCOLHA DO PROJETO): o motorista sabe a própria posição e velocidade agora
 * (o artigo usa a própria velocidade também atrasada, eq. 10). O atraso vale para o que ele vê à frente.
 * A integração do ruído usa a forma exata de Ornstein-Uhlenbeck (mantém a variância 1 com qualquer dt); o
 * artigo usa a aproximação raiz(2·dt/tau) (eq. 7), igual para dt pequeno.
 *
 * Não há trava: se o espaço livre chegar a 0, conta uma batida e a conta segue. O único limite é o do carro:
 * freio de no máximo 9 m/s².
 * A aceleração guardada (a do carro, a do freio máximo e a do gatilho do aviso) é a efetiva, a variação da velocidade
 * no passo: um carro parado a quem o IDM manda frear não está freando.
 *
 * Cenários:
 * - hoje: só motoristas.
 * - aviso: motorista com app. Quando a velocidade média dos carros entre 50 e 500 m à frente cai abaixo de 24 km/h
 *   e fica pelo menos 10 km/h abaixo da dele (gatilho 'queda', como os alertas de fim de fila de verdade), o app
 *   avisa depois da latência da rede. Só uma parte dos alertados reage (adesão); alguns alertas chegam tarde e
 *   alguns são falsos (sem queda à frente). Quem reage fica, por um tempo, mais rápido e olhando mais carros; quem
 *   não reage segue igual. O motorista decide; o sistema nunca manda avançar.
 *   O gatilho antigo ('freada': um carro até 500 m à frente, andando a mais de 5 km/h, começa uma freada forte)
 *   fica no cenário avisoFreada50, como era: todos reagem, sem atraso extra nem alarme falso.
 * - conectado: recebe por rádio a posição e a velocidade dos carros da frente quase sem atraso e sem erro de
 *   estimativa (HIPÓTESE otimista). Anda na mesma distância do motorista dele (mesmos s0 e T). Cenários com 1, 2, 5,
 *   10, 50 e 100% de conectados; os de uma fração menor estão entre os de uma maior.
 * - acc: piloto automático adaptativo de fábrica (ACC), o comum hoje. Modelo de Gunter et al. (arXiv 1905.02108,
 *   2019; IEEE T-ITS 22(11), 2021), eq. 3: dv/dt = k1·(s(t-τ) - s0 - T·v) + k2·(vFrente(t-τ) - v), com os ganhos
 *   k1, k2 e o atraso τ do carro que eles levaram ao pelotão (instável em cadeia). Só olha o carro da frente (radar),
 *   sem erro de estimativa. A distância desejada (s0 e T) é a do motorista do carro, não a do carro testado
 *   (ESCOLHA DO PROJETO): o ACC não aperta nem folga a fila, e a diferença para hoje vem só do controle. Não passa
 *   da velocidade desejada: a aceleração fica abaixo da do IDM em pista livre, a·(1 - (v/v0)^delta).
 *   O motorista do carro continua atento (ACC é assistência, nível 1) e pisa no freio por cima do ACC quando o HDM
 *   dele, com o tempo de reação e o erro de estimativa dele, frearia mais forte que o ACC (ESCOLHA DO PROJETO, sem
 *   fonte; limiar em acc.motoristaFreia, sensibilidade em ORIGEM: a fila trava com qualquer limiar). Sem
 *   isso, o modelo linear de Gunter et al. bate centenas de vezes por rodada no anel denso: ele foi ajustado ao
 *   seguir normal e quase não freia com o espaço curto (no pelotão deles, o último carro desligou o ACC sozinho).
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.FreadaFantasma = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AVISO = 'Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.';

  var PADRAO = {
    N: 100,
    comprimento: 5.6,
    dt: 0.1,
    aquece: 600,
    mede: 900,
    idm: { v0: 30, a: 1.5, b: 1.5, s0: 3.4, T: 1.35, delta: 4, sigmaD: 0.4 },
    reacao: { mediana: 1.0, sigma: 0.2 },
    na: 3,
    ruido: { Vs: 0.10, rc: 0.02, tauCorr: 20 },
    corteZ: 2,
    freioMaximo: 9,
    // gatilho 'queda' (padrão) ou 'freada' (o antigo: com ele o aviso quase não dispara no trânsito denso).
    // limiar vale só para 'freada'; quedaVelocidade, quedaDiferenca, quedaDe, adesao, tardio e falsoAlarme, só para 'queda'.
    aviso: { gatilho: 'queda', latencia: 0.5, reacao: 0.6, janela: 15, antecipa: 2, limiar: -3.0, vMinima: 5 / 3.6, alcance: 500,
      quedaVelocidade: 24 / 3.6, quedaDiferenca: 10 / 3.6, quedaDe: 50, adesao: 0.21, tardio: { fracao: 0.08, atraso: 10 }, falsoAlarme: 0.43 },
    conectado: { latencia: 0.1, antecipa: 3, semRuido: true },
    // ACC de fábrica (Gunter et al., tabela II, veículo A na distância mínima): k1 em 1/s², k2 em 1/s, atraso em s.
    // motoristaFreia (m/s²): o motorista pisa no freio por cima do ACC quando o HDM dele pede freada mais forte que
    // esta e que a do ACC (ESCOLHA DO PROJETO; 99 desliga o motorista).
    acc: { k1: 0.052, k2: 0.338, atraso: 0.948, motoristaFreia: 0 },
    trecho: 480,
    historico: 120
  };

  // De onde vem cada número. As marcas são as do projeto (docs/ESTUDO.md); "CALIBRADO" quer dizer ajustado na
  // grade contra a I-80 só no cenário "hoje" (analises/estrada_calibracao.js, docs/dados/estrada-calibracao.md).
  var ORIGEM = {
    N: 'ESCOLHA DO PROJETO: 100 carros no anel.',
    comprimento: 'MEDIDO NA I-80: média do comprimento na faixa 3 (5,58 m; NGSIM, 2005).',
    dt: 'ESCOLHA DO PROJETO: passo de 0,1 s; o artigo do HDM diz que abaixo de 0,2 s o resultado praticamente não muda. Os testes conferem também 0,05 s.',
    aquece: 'ESCOLHA DO PROJETO: 10 min antes de medir, para sair da arrumação inicial.',
    mede: 'ESCOLHA DO PROJETO: 15 min medidos, como cada período da I-80.',
    'idm.v0': 'ESCOLHA DO PROJETO: 30 m/s (108 km/h), perto do limite da I-80 (65 mi/h); quase não pesa no trânsito denso.',
    'idm.a': 'CALIBRADO: 1,5 m/s² na grade, dentro do teto de 1,56 de Kesting e Treiber (2008). O rascunho do HDM usava 1,6 com outra soma da antecipação; com a soma do artigo, 1,6 quase não forma onda.',
    'idm.b': 'PUBLICADO: 1,5 m/s², valor do artigo do HDM (tabela 1).',
    'idm.s0': 'MEDIDO NA I-80: 3,4 m (3,38), reta da mediana do espaço livre contra a velocidade (5 a 65 km/h), com os ids reusados da base separados (15/12/2026; antes 3,42).',
    'idm.T': 'MEDIDO NA I-80: 1,35 s, mesma reta (docs/dados/ngsim-alvos-estrada.json; antes da separação dos ids reusados, 1,34 s).',
    'idm.delta': 'PUBLICADO: expoente 4 do IDM (Treiber, Hennecke e Helbing, 2000).',
    'idm.sigmaD': 'CALIBRADO: cada motorista multiplica s0 e T por um fator lognormal de desvio 0,4.',
    'reacao.mediana': 'CALIBRADO: 1,0 s (o artigo usa de 0 a 2 s).',
    'reacao.sigma': 'CALIBRADO: desvio 0,2 da lognormal do tempo de reação.',
    na: 'CALIBRADO: olha 3 carros à frente (o artigo usa de 1 a 7).',
    'ruido.Vs': 'CALIBRADO: 10% de erro no espaço (o dobro dos 5% do artigo; sem fonte própria).',
    'ruido.rc': 'CALIBRADO: 0,02/s de erro no inverso do tempo até a colisão (o dobro dos 0,01/s do artigo).',
    'ruido.tauCorr': 'PUBLICADO: 20 s de correlação dos erros (artigo do HDM, tabela 1).',
    corteZ: 'ESCOLHA DO PROJETO: as lognormais (reação, s0 e T) são cortadas em 2 desvios; sem dado próprio. Ver a cauda medida em docs/dados/estrada-calibracao.md.',
    freioMaximo: 'ESCOLHA DO PROJETO: 9 m/s², perto do máximo de um carro em pista seca (ESTIMATIVA).',
    'aviso.latencia': 'ESCOLHA DO PROJETO: 0,5 s entre a freada e o aviso no celular (nota 04: nuvem no Brasil, 150 a 165 ms de ida e volta, mais o app).',
    'aviso.reacao': 'ESCOLHA DO PROJETO: 0,6 s de reação de quem já está atento.',
    'aviso.janela': 'ESCOLHA DO PROJETO: o motorista fica atento por 15 s depois do aviso.',
    'aviso.antecipa': 'ESCOLHA DO PROJETO: atento, olha pelo menos 2 carros (com na = 3 não muda nada).',
    'aviso.gatilho': 'ESCOLHA DO PROJETO: \'queda\' (padrão desde 15/12/2026): o aviso dispara quando a velocidade média dos carros à frente cai, como os alertas de fim de fila de verdade (Drivewyze/INRIX, painéis de fim de fila), que usam a lentidão de muitos carros e não a freada de um (INFERÊNCIA, ondas-na-estrada.md). \'freada\' é o gatilho antigo (freada forte de um carro), mantido no cenário avisoFreada50.',
    'aviso.histerese': 'ESCOLHA DO PROJETO (sem fonte): nenhuma. O gatilho \'queda\' não tem histerese nem intervalo mínimo entre alertas: o alerta sai toda vez que a queda aparece à frente do carro (não havia no passo anterior), mesmo que a anterior tenha sumido segundos antes. Se a média à frente oscila em volta do limiar, o mesmo carro pode receber vários alertas seguidos, e cada um sorteia de novo se o motorista reage. Não é parâmetro próprio: é a regra de alertasPorQueda.',
    'aviso.limiar': 'ESCOLHA DO PROJETO: só no gatilho \'freada\': -3 m/s² de freada efetiva (variação da velocidade no passo); quase não dispara no trânsito denso.',
    'aviso.vMinima': 'ESCOLHA DO PROJETO: o app não avisa quem anda a 5 km/h ou menos, e no gatilho \'freada\' só conta a freada de quem andava a mais de 5 km/h (abaixo disso o carro já quase parou, como na conta de quase param).',
    'aviso.alcance': 'ESCOLHA DO PROJETO: olha até 500 m à frente. Gatilho \'queda\': a média vai de quedaDe a 500 m; gatilho \'freada\': avisa quem está até 500 m atrás da freada.',
    'aviso.quedaVelocidade': 'ESTIMATIVA: 24 km/h (15 mph), a velocidade crítica do caso principal de Ji et al. 2025 para dizer que há onda nas manhãs do I-24 MOTION ("Scalable analysis of stop-and-go waves", TR Part C, DOI 10.1016/j.trc.2025.105385; CONFIRMADO (resumo); research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md). Lá é a régua de quem mede ondas, não o gatilho de um app.',
    'aviso.quedaDiferenca': 'ESCOLHA DO PROJETO: a média à frente tem de ficar pelo menos 10 km/h abaixo da velocidade do próprio carro; quem já anda devagar dentro da onda não recebe o alerta.',
    'aviso.quedaDe': 'ESCOLHA DO PROJETO: a média começa 50 m à frente, para não contar só os carros que o motorista já vê.',
    'aviso.adesao': 'ESTIMATIVA: 21% dos alertados reagem. Purdue/Drivewyze 2025 (Desai et al., FHWA/IN/JTRP-2025/24, ROSA P dot/89581; CONFIRMADO (texto); research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md): 21,2% dos caminhões com alerta de desaceleração perigosa em Indiana e 21,9% em Ohio reduziram 5 mph ou mais em 30 s. Caminhões nos EUA, sem grupo de controle; não é carro no Brasil. A base dos 21% são todos os alertados, inclusive os falsos (43% dos alertas): entre os alertas verdadeiros, a adesão pode ser maior, até cerca de 0,21/0,57 = 37% se ninguém com alerta falso reduziu (INFERÊNCIA). O modelo usa 21% em todo alerta, verdadeiro ou falso.',
    'aviso.tardio.fracao': 'ESTIMATIVA: 8% dos alertas chegam tarde. Purdue/Drivewyze 2025 (mesma fonte): 8,1% a 8,3% dos alertas chegaram com o caminhão já a 45 mph ou menos.',
    'aviso.tardio.atraso': 'ESCOLHA DO PROJETO: o alerta tardio chega 10 s depois do normal. A fonte (Purdue/Drivewyze 2025) diz quantos chegaram tarde, não quanto.',
    'aviso.falsoAlarme': 'ESTIMATIVA: 43% dos alertas são falsos. Purdue/Drivewyze 2025 (mesma fonte): 43% dos caminhões com alerta de desaceleração perigosa nunca ficaram abaixo de 45 mph (ou a lentidão não pedia reação, ou o dado exagerou). No modelo, alerta falso é alerta a quem não tem queda à frente.',
    'conectado.latencia': 'HIPÓTESE: 0,1 s de atraso no rádio entre carros.',
    'conectado.antecipa': 'HIPÓTESE: o conectado olha 3 carros à frente (o mesmo na do motorista).',
    'conectado.semRuido': 'HIPÓTESE: o conectado não erra a estimativa (otimista).',
    'acc.k1': 'PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,052 1/s², ganho do erro de distância do ACC do veículo A na distância mínima, o modelo que foi ao pelotão de 8 carros (instável: 6 mph viraram 25 mph). Gunter et al., "Are commercially implemented adaptive cruise control systems string stable?", tabela II, lida no texto do preprint arXiv 1905.02108v1 (2019) em 15/12/2026. A versão publicada (IEEE T-ITS 22(11):6992-7003, 2021) não foi lida; os números podem ter mudado nela. Carros de 2018, nos EUA. O η (8,03 m) e o tₕ (0,819 s) do mesmo carro não são usados: o ACC usa o s0 e o T do motorista (ESCOLHA DO PROJETO).',
    'acc.k2': 'PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,338 1/s, ganho da diferença de velocidade, mesmo carro e mesma tabela II de Gunter et al. (preprint arXiv 1905.02108v1, lido em 15/12/2026).',
    'acc.atraso': 'PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,948 s de atraso dos sensores, mesmo carro e mesma tabela II de Gunter et al. (preprint arXiv 1905.02108v1, lido em 15/12/2026; na tabela, de 0,153 a 0,994 s entre os 7 carros).',
    'acc.motoristaFreia': 'ESCOLHA DO PROJETO (sem fonte): 0 m/s². O motorista do carro com ACC continua atento (ACC é assistência, nível 1) e pisa no freio por cima do ACC quando o HDM dele, com o tempo de reação e o erro de estimativa dele, pede freada mais forte que esse limiar e que a do ACC. Ele nunca acelera por cima do ACC. A regra não vem de Gunter et al. (no pelotão deles, o último carro desligou o ACC sozinho). Sem ela, o controle linear de Gunter et al. bate centenas de vezes por rodada no anel denso: foi ajustado ao seguir normal e quase não freia com o espaço curto. Sensibilidade (simulação, não medido; muito pesado, sorteios 1 a 3, metade com ACC): com limiar de 0, 1, 2, 3,5 ou 5 m/s², ou sem o motorista, de 85% a 100% dos carros quase param, contra 0,2% a 21,5% hoje. O limiar muda as batidas e as freadas de emergência, não a fila que trava: com 3,5 m/s² (a desaceleração máxima de ACC atribuída à ISO 15622; NÃO ENCONTRADO, norma não lida), o menor espaço cai para 0,3 m, com freadas de até 6 a 9 m/s². Nos sorteios rodados, o 0 deu a menor média de quase paradas entre os limiares sem batida.',
    'acc.teto': 'ESCOLHA DO PROJETO (sem fonte): o ACC não acelera mais que o IDM do motorista em pista livre, a·(1 - (v/v0)^delta), para não passar da velocidade desejada. Gunter et al. não dão teto de aceleração. Não é parâmetro próprio: usa idm.a, idm.v0 e idm.delta. Na freada, o freio do ACC só é limitado por freioMaximo (9 m/s²): o modelo não põe o limite de um ACC de série (ver acc.motoristaFreia).',
    trecho: 'MEDIDO NA I-80: trechos de 480 m para contar quem quase parou: na I-80, quem cruza o trecho filmado é visto em 480 m de pista (mediana; docs/dados/ngsim-alvos-estrada.json, trecho_visto). Decisão de 15/12/2026, para comparar igual com igual com o alvo (antes, 500 m, ESCOLHA DO PROJETO).',
    historico: 'ESCOLHA DO PROJETO: a tela guarda os últimos 120 s para o desenho espaço-tempo.'
  };

  var PERIODOS = {
    pesado: { nome: 'pesado', densidade: 52, alvoCelulasKmh: 27,
      origem: 'CALIBRADO: 52 carros/km para chegar a cerca de 26 km/h nas células, como no período A da I-80 (lá a densidade medida foi de 42 a 49/km).' },
    muitoPesado: { nome: 'muito pesado', densidade: 62, alvoCelulasKmh: 18,
      origem: 'CALIBRADO: 62 carros/km para chegar a cerca de 18 km/h nas células, como no período B da I-80.' }
  };

  var CENARIOS = {
    hoje: { nome: 'hoje', fracaoAviso: 0, fracaoConectados: 0 },
    aviso50: { nome: '50% com aviso', fracaoAviso: 0.5, fracaoConectados: 0, gatilho: 'queda' },
    avisoFreada50: { nome: '50% com aviso por freada (antigo)', fracaoAviso: 0.5, fracaoConectados: 0, gatilho: 'freada' },
    conectados1: { nome: '1% conectados', fracaoAviso: 0, fracaoConectados: 0.01 },
    conectados2: { nome: '2% conectados', fracaoAviso: 0, fracaoConectados: 0.02 },
    conectados5: { nome: '5% conectados', fracaoAviso: 0, fracaoConectados: 0.05 },
    conectados10: { nome: '10% conectados', fracaoAviso: 0, fracaoConectados: 0.1 },
    conectados50: { nome: '50% conectados', fracaoAviso: 0, fracaoConectados: 0.5 },
    conectados100: { nome: '100% conectados', fracaoAviso: 0, fracaoConectados: 1 },
    acc50: { nome: '50% com ACC de fábrica', fracaoAviso: 0, fracaoConectados: 0, fracaoAcc: 0.5 }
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

  // raiz(soma de 1/j² para j = 1..n): fator da renormalização do artigo (eq. 19).
  var ALFA = [0];
  (function () { var c = 0; for (var j = 1; j <= 20; j++) { c += 1 / (j * j); ALFA[j] = Math.sqrt(c); } })();

  // Aceleração do HDM (IDM com antecipação no espaço). s[j] e dv[j]: espaço livre somado até o (j+1)-ésimo
  // carro da frente e a diferença de velocidade com ele. p: { v0, a, b, delta, s0, T }.
  function aceleracaoHDM(v, s, dv, n, p) {
    return acel(v, s, dv, n, p.a, p.v0, p.delta, p.s0, p.T, 1 / (2 * Math.sqrt(p.a * p.b)));
  }
  function acel(v, s, dv, n, a, v0, delta, s0, T, inv2raizab) {
    var al = ALFA[n], s0r = s0 / al, Tr = T / al, din = v * inv2raizab, inter = 0;
    for (var j = 0; j < n; j++) {
      var din2 = v * Tr + din * dv[j];
      var sE = s0r + (din2 > 0 ? din2 : 0);
      var q = sE / (s[j] > 0.1 ? s[j] : 0.1);
      inter += q * q;
    }
    return a * (1 - Math.pow(v > 0 ? v / v0 : 0, delta)) - a * inter;
  }

  // Aceleração do ACC de fábrica (Gunter et al., eq. 3). s e vFrente: espaço livre e velocidade do carro da frente
  // vistos com o atraso do ACC; v: a própria velocidade agora. p: { k1, k2, s0, T, a, v0, delta }. O teto é a
  // aceleração do IDM em pista livre, para não passar de v0. O limite do freio fica com quem chama.
  function aceleracaoACC(s, vFrente, v, p) {
    return accACC(s, vFrente, v, p.k1, p.k2, p.s0, p.T, p.a, p.v0, p.delta);
  }
  function accACC(s, vFrente, v, k1, k2, s0, T, a, v0, delta) {
    var ac = k1 * (s - s0 - T * v) + k2 * (vFrente - v);
    var livre = a * (1 - Math.pow(v > 0 ? v / v0 : 0, delta));
    return ac < livre ? ac : livre;
  }

  // Velocidade de equilíbrio para um espaço livre s (bisseção) e espaço de equilíbrio para a velocidade v.
  function espacoEquilibrio(v, p) {
    return (p.s0 + v * p.T) / Math.sqrt(Math.max(1e-9, 1 - Math.pow(v / p.v0, p.delta)));
  }
  function vEquilibrio(s, p) {
    var lo = 0, hi = p.v0;
    for (var k = 0; k < 60; k++) {
      var v = (lo + hi) / 2;
      if (espacoEquilibrio(v, p) < s) lo = v; else hi = v;
    }
    return (lo + hi) / 2;
  }

  function densidadeDe(op) {
    if (op.densidade) return op.densidade;
    var nome = op.periodo || 'pesado';
    if (!PERIODOS[nome]) throw new Error('período desconhecido: ' + nome);
    return PERIODOS[nome].densidade;
  }

  // Anel passo a passo. op: { semente, periodo ('pesado' | 'muitoPesado') ou densidade (carros/km),
  // fracaoAviso, fracaoConectados, fracaoAcc, gatilho ('queda' ou 'freada', por cima de parametros.aviso.gatilho),
  // parametros (por cima do PADRAO), semHistorico }.
  function criarAnel(op) {
    op = op || {};
    var P = mesclar(PADRAO, op.parametros);
    if (op.gatilho) P.aviso.gatilho = op.gatilho;
    var gatilho = P.aviso.gatilho;
    if (gatilho !== 'queda' && gatilho !== 'freada') throw new Error('gatilho do aviso desconhecido: ' + gatilho);
    if (!(P.aviso.falsoAlarme >= 0 && P.aviso.falsoAlarme < 1)) throw new Error('falsoAlarme fora de [0, 1): ' + P.aviso.falsoAlarme);
    if (!(P.aviso.adesao >= 0 && P.aviso.adesao <= 1)) throw new Error('adesao fora de [0, 1]: ' + P.aviso.adesao);
    if (!(P.aviso.tardio.fracao >= 0 && P.aviso.tardio.fracao <= 1)) throw new Error('tardio.fracao fora de [0, 1]: ' + P.aviso.tardio.fracao);
    var N = P.N, dt = P.dt, L = P.comprimento;
    var densidade = densidadeDe(op);
    var Lr = N * 1000 / densidade;
    var semente = op.semente === undefined ? 1 : op.semente;
    var gMot = aleatorio(semente * 7919 + 1);
    var gTipo = aleatorio(semente * 104729 + 2);
    var gRuido = aleatorio(semente * 15485863 + 3);
    // Sorteios do aviso por queda (reage?, tardio?, alarmes falsos): gerador próprio, para não mudar os outros.
    var gAviso = aleatorio(semente * 32452843 + 4);
    var fracCon = op.fracaoConectados || 0, fracAviso = op.fracaoAviso || 0, fracAcc = op.fracaoAcc || 0;
    var i, j;

    // Tipos: ordem embaralhada fixa por semente; os conectados de uma fração estão entre os de uma fração maior.
    // Sozinhos, os ACC ocupam os mesmos carros que os conectados da mesma fração.
    var ordem = [];
    for (i = 0; i < N; i++) ordem.push(i);
    for (i = N - 1; i > 0; i--) { j = Math.floor(gTipo.u() * (i + 1)); var tr = ordem[i]; ordem[i] = ordem[j]; ordem[j] = tr; }
    var nCon = Math.round(fracCon * N), nAcc = Math.round(fracAcc * (N - nCon)), nAviso = Math.round(fracAviso * (N - nCon - nAcc));
    var tipo = new Uint8Array(N); // 0 humano, 1 aviso, 2 conectado, 3 acc
    for (i = 0; i < N; i++) tipo[ordem[i]] = i < nCon ? 2 : i < nCon + nAcc ? 3 : i < nCon + nAcc + nAviso ? 1 : 0;
    var NOMES = ['humano', 'aviso', 'conectado', 'acc'];

    // Motoristas: sorteados do mesmo jeito em todos os cenários (pareamento).
    var tau = new Float64Array(N), T = new Float64Array(N), S0 = new Float64Array(N), ws = new Float64Array(N), wv = new Float64Array(N);
    function z() { var q; do { q = gMot.normal(); } while (Math.abs(q) > P.corteZ); return q; }
    for (i = 0; i < N; i++) {
      tau[i] = P.reacao.mediana * Math.exp(P.reacao.sigma * z());
      var f = Math.exp(P.idm.sigmaD * z());
      T[i] = P.idm.T * f; S0[i] = P.idm.s0 * f;
      ws[i] = gMot.normal(); wv[i] = gMot.normal();
    }

    // Estado: posições sem dar a volta. O carro i segue o i-1; o 0 segue o N-1, uma volta à frente.
    var x = new Float64Array(N), v = new Float64Array(N), a = new Float64Array(N), aAnt = new Float64Array(N);
    var esp = Lr / N, vIni = vEquilibrio(esp - L, P.idm);
    for (i = 0; i < N; i++) { x[i] = (N - 1 - i) * esp; v[i] = vIni; }

    // Histórico para a percepção com atraso (anel de quadros).
    var maxAtraso = 4.0, H = Math.ceil(maxAtraso / dt) + 3;
    var hx = new Float64Array(H * N), hv = new Float64Array(H * N);
    var cab = 0, nHist = 0;
    function guardar() { cab = (cab + 1) % H; hx.set(x, cab * N); hv.set(v, cab * N); if (nHist < H) nHist++; }
    guardar();

    var nMax = Math.max(P.na, P.aviso.antecipa, P.conectado.antecipa);
    var sArr = new Float64Array(nMax), dvArr = new Float64Array(nMax);
    var pi = P.idm, inv2raizab = 1 / (2 * Math.sqrt(pi.a * pi.b));
    var eCorr = Math.exp(-dt / P.ruido.tauCorr), sCorr = Math.sqrt(1 - eCorr * eCorr);
    var avisoDe = new Float64Array(N), avisoAte = new Float64Array(N);
    for (i = 0; i < N; i++) { avisoDe[i] = -1; avisoAte[i] = -1; }
    var quedaAntes = new Uint8Array(N); // gatilho 'queda': havia queda à frente no passo anterior
    var quedaAgora = new Uint8Array(N); // e neste passo
    var razaoFalsos = P.aviso.falsoAlarme / (1 - P.aviso.falsoAlarme); // alarmes falsos por alerta verdadeiro
    var eventos = [];
    var acc = new Float64Array(N);
    var emContato = new Uint8Array(N);

    // Medidas.
    var passosAquece = Math.round(P.aquece / dt), passosTotal = passosAquece + Math.round(P.mede / dt);
    var passosAmostra = Math.max(1, Math.round(0.5 / dt));
    var R = { maxFreio: 0, vezesNoLimite: 0, somaV: 0, nV: 0, batidas: 0, menorEspaco: Infinity, atento: 0, freadasFortes: 0, passosMedidos: 0,
      alertasV: 0, alertasF: 0, alertasT: 0 };
    var dxC = 20, dtC = 2, nX = Math.floor(Lr / dxC), nT = Math.ceil(P.mede / dtC);
    var somaC = new Float64Array(nX * nT), contC = new Uint32Array(nX * nT);
    var nTre = Math.max(1, Math.floor(Lr / P.trecho));
    var treParcial = new Uint8Array(N), treAtual = new Int32Array(N), treMax = new Float64Array(N), treMin = new Float64Array(N);
    for (i = 0; i < N; i++) treAtual[i] = -2;
    var passagens = 0, quase = 0;
    var gapHist = [new Uint32Array(1001), new Uint32Array(1001), new Uint32Array(1001)]; // 0 a 10 s, de 0,01 s

    // Histórico curto para a tela (diagrama espaço-tempo).
    var guardaTela = !op.semHistorico, maxTela = Math.round(P.historico / 0.5) + 1, tela = [];

    var k = 0;

    function passo() {
      if (k >= passosTotal) return;
      var t = k * dt, medindo = k >= passosAquece, ii, jj;
      // Ruído (Ornstein-Uhlenbeck de variância 1): sorteado para todos, sempre na mesma ordem.
      for (ii = 0; ii < N; ii++) { ws[ii] = eCorr * ws[ii] + sCorr * gRuido.normal(); wv[ii] = eCorr * wv[ii] + sCorr * gRuido.normal(); }
      // Aviso, gatilho 'freada': freadas fortes que começaram no passo anterior; todos os alertados reagem.
      if (nAviso > 0 && gatilho === 'freada' && eventos.length) {
        for (ii = 0; ii < N; ii++) if (tipo[ii] === 1) {
          for (var e = 0; e < eventos.length; e++) {
            var d0 = eventos[e].x - x[ii]; d0 = ((d0 % Lr) + Lr) % Lr;
            if (d0 > 0 && d0 < P.aviso.alcance) {
              ligar(ii, eventos[e].t + P.aviso.latencia, t);
              if (medindo) R.alertasV++;
            }
          }
        }
      }
      eventos.length = 0;
      // Aviso, gatilho 'queda': queda de velocidade à frente que acabou de aparecer.
      if (nAviso > 0 && gatilho === 'queda') alertasPorQueda(t, medindo);
      for (ii = 0; ii < N; ii++) {
        var d, n, ruido = true;
        if (tipo[ii] === 2) { d = P.conectado.latencia; n = Math.max(P.na, P.conectado.antecipa); ruido = !P.conectado.semRuido; }
        else if (tipo[ii] === 1 && avisoDe[ii] >= 0 && t >= avisoDe[ii] && t < avisoAte[ii]) {
          d = Math.min(tau[ii], P.aviso.reacao); n = Math.max(P.na, P.aviso.antecipa); if (medindo) R.atento++;
        } else { d = tau[ii]; n = P.na; }
        // quadro atrasado (interpolação linear, artigo eq. 2)
        var fq = d / dt; if (fq > nHist - 1) fq = nHist - 1;
        var n0 = Math.floor(fq), w = fq - n0;
        var k0 = ((cab - n0) % H + H) % H, k1 = ((cab - n0 - 1) % H + H) % H;
        if (n0 + 1 > nHist - 1) w = 0;
        var vi = v[ii];
        for (jj = 1; jj <= n; jj++) {
          var m = ii - jj, off = 0;
          if (m < 0) { m += N; off = Lr; }
          var lx = (1 - w) * hx[k0 * N + m] + w * hx[k1 * N + m];
          var lv = (1 - w) * hv[k0 * N + m] + w * hv[k1 * N + m];
          var s = lx + lv * d + off - x[ii] - jj * L; // antecipação no tempo: velocidade constante
          var dv = vi - lv;
          if (ruido) { dv = dv + s * P.ruido.rc * wv[ii]; s = s * Math.exp(P.ruido.Vs * ws[ii]); }
          sArr[jj - 1] = s; dvArr[jj - 1] = dv;
        }
        var ac = acel(vi, sArr, dvArr, n, pi.a, pi.v0, pi.delta, S0[ii], T[ii], inv2raizab);
        if (ac < -P.freioMaximo) ac = -P.freioMaximo;
        // ACC: dirige o controle de Gunter et al.; o motorista, atento, só pisa no freio quando ele frearia mais forte.
        if (tipo[ii] === 3) { var aACC = aceleracaoDoACC(ii); if (!(ac < -P.acc.motoristaFreia && ac < aACC)) ac = aACC; }
        acc[ii] = ac;
      }
      for (ii = 0; ii < N; ii++) {
        var a1 = acc[ii], v1 = v[ii], vn = v1 + a1 * dt, xn;
        if (vn < 0) { xn = x[ii] - v1 * v1 / (2 * a1); vn = 0; } else xn = x[ii] + v1 * dt + 0.5 * a1 * dt * dt;
        // aceleração efetiva: parado a quem o IDM manda frear fica com 0; quem para no meio do passo, com -v/dt
        var aEf = (vn - v1) / dt;
        aAnt[ii] = a[ii]; x[ii] = xn; v[ii] = vn; a[ii] = aEf;
        // freio máximo e vezes no limite contam também no aquecimento
        if (-aEf > R.maxFreio) R.maxFreio = -aEf;
        if (-aEf >= P.freioMaximo - 1e-9) R.vezesNoLimite++;
        if (aEf < P.aviso.limiar && aAnt[ii] >= P.aviso.limiar && v1 > P.aviso.vMinima) { eventos.push({ t: t + dt, x: x[ii] }); if (medindo) R.freadasFortes++; }
      }
      // Batidas: só contadas, nada segura os carros.
      for (ii = 0; ii < N; ii++) {
        var g = espacoA(ii);
        if (g < R.menorEspaco) R.menorEspaco = g;
        if (g <= 0) { if (!emContato[ii]) R.batidas++; emContato[ii] = 1; } else emContato[ii] = 0;
      }
      guardar();
      k++;
      var amostra = (k % passosAmostra) === 0;
      if (guardaTela && amostra) {
        var fx = new Float32Array(N), fv = new Float32Array(N);
        for (ii = 0; ii < N; ii++) { fx[ii] = ((x[ii] % Lr) + Lr) % Lr; fv[ii] = v[ii]; }
        tela.push({ t: k * dt, x: fx, v: fv });
        if (tela.length > maxTela) tela.shift();
      }
      if (k > passosAquece) medir(amostra);
    }

    // ACC: espaço livre e velocidade do carro da frente com o atraso dos sensores (Gunter et al., eq. 3: o espaço
    // inteiro é o de t - τ, sem antecipação); a própria velocidade é a de agora. Sem erro de estimativa.
    function aceleracaoDoACC(ii) {
      var fq = P.acc.atraso / dt; if (fq > nHist - 1) fq = nHist - 1;
      var n0 = Math.floor(fq), w = fq - n0;
      var k0 = ((cab - n0) % H + H) % H, k1 = ((cab - n0 - 1) % H + H) % H;
      if (n0 + 1 > nHist - 1) w = 0;
      var m = ii - 1, off = 0;
      if (m < 0) { m += N; off = Lr; }
      var xf = (1 - w) * hx[k0 * N + m] + w * hx[k1 * N + m];
      var xp = (1 - w) * hx[k0 * N + ii] + w * hx[k1 * N + ii];
      var vf = (1 - w) * hv[k0 * N + m] + w * hv[k1 * N + m];
      var ac = accACC(xf + off - xp - L, vf, v[ii], P.acc.k1, P.acc.k2, S0[ii], T[ii], pi.a, pi.v0, pi.delta);
      return ac < -P.freioMaximo ? -P.freioMaximo : ac;
    }

    // Liga a janela de atenção de quem reage a um alerta que chega em ini (em t, agora).
    function ligar(ii, ini, t) {
      if (!(t < avisoAte[ii] && avisoDe[ii] <= ini)) avisoDe[ii] = ini;
      avisoAte[ii] = Math.max(avisoAte[ii], ini + P.aviso.janela);
    }

    // Um alerta do gatilho 'queda' para o carro ii: pode chegar tarde e o motorista pode não reagir.
    function alertar(ii, t, falso, medindo) {
      var A = P.aviso, tardio = gAviso.u() < A.tardio.fracao, reage = gAviso.u() < A.adesao;
      if (medindo) { if (falso) R.alertasF++; else R.alertasV++; if (tardio) R.alertasT++; }
      if (reage) ligar(ii, t + A.latencia + (tardio ? A.tardio.atraso : 0), t);
    }

    // Gatilho 'queda': para cada carro com aviso, a velocidade média dos carros entre quedaDe e alcance à frente.
    // O alerta sai quando a queda aparece (não havia no passo anterior): média abaixo de quedaVelocidade, pelo menos
    // quedaDiferenca abaixo da velocidade do próprio carro, e o carro andando acima de vMinima. Cada alerta
    // verdadeiro traz, em média, razaoFalsos alarmes falsos, para carros com aviso sem queda à frente: assim os
    // falsos ficam em falsoAlarme do total.
    function alertasPorQueda(t, medindo) {
      var A = P.aviso, ii, jj;
      // Primeira passada: a queda à frente de cada carro com aviso, neste passo.
      for (ii = 0; ii < N; ii++) {
        quedaAgora[ii] = 0;
        if (tipo[ii] !== 1) continue;
        var soma = 0, n = 0;
        for (jj = 1; jj < N; jj++) {
          var m = ii - jj, off = 0;
          if (m < 0) { m += N; off = Lr; }
          var d = x[m] + off - x[ii];
          if (d > A.alcance) break;
          if (d >= A.quedaDe) { soma += v[m]; n++; }
        }
        var media = n ? soma / n : 0;
        quedaAgora[ii] = n > 0 && media < A.quedaVelocidade && media <= v[ii] - A.quedaDiferenca && v[ii] > A.vMinima ? 1 : 0;
      }
      // Segunda: os alertas, com os falsos só para quem está sem queda neste passo. Só então a queda vira "a de antes".
      alertasDaQueda(quedaAgora, quedaAntes, apto, razaoFalsos, gAviso.u, function (alvo, falso) { alertar(alvo, t, falso, medindo); });
      quedaAntes.set(quedaAgora);
    }
    // Pode receber alarme falso: carro com aviso, andando acima de vMinima.
    function apto(q) { return tipo[q] === 1 && v[q] > P.aviso.vMinima; }

    function espacoA(ii) {
      var m = ii === 0 ? N - 1 : ii - 1, off = ii === 0 ? Lr : 0;
      return x[m] + off - x[ii] - L;
    }

    function medir(amostra) {
      var tm = (k - passosAquece) * dt, ii;
      R.passosMedidos++;
      for (ii = 0; ii < N; ii++) {
        var pos = ((x[ii] % Lr) + Lr) % Lr;
        R.somaV += v[ii]; R.nV++;
        if (amostra) {
          var cx = Math.floor(pos / dxC), ct = Math.floor((tm - 1e-9) / dtC);
          if (cx < nX && ct < nT) { somaC[ct * nX + cx] += v[ii]; contC[ct * nX + cx]++; }
          // distância em segundos, como em analises/ngsim_distancias.py (sem freada nem arrancada forte)
          if (Math.abs(a[ii]) <= 0.5 && v[ii] > 0.1) {
            var kmh = v[ii] * 3.6;
            var b = kmh >= 20 && kmh < 30 ? 0 : kmh >= 30 && kmh < 40 ? 1 : kmh >= 40 && kmh < 55 ? 2 : -1;
            if (b >= 0) gapHist[b][Math.min(1000, Math.round(100 * espacoA(ii) / v[ii]))]++;
          }
        }
        // Trechos de P.trecho (480 m, o que se vê na I-80): quase parou = passou de mais de 30 km/h a menos de 5 km/h no mesmo trecho.
        var trc = Math.floor(pos / P.trecho), trOk = trc < nTre ? trc : -1;
        if (treAtual[ii] === -2) { treAtual[ii] = trOk; treParcial[ii] = 1; treMax[ii] = v[ii]; treMin[ii] = v[ii]; } // começa no meio: não conta
        else if (trOk !== treAtual[ii]) {
          if (treAtual[ii] >= 0 && !treParcial[ii]) { passagens++; if (treMax[ii] > 30 / 3.6 && treMin[ii] < 5 / 3.6) quase++; }
          treAtual[ii] = trOk; treParcial[ii] = 0; treMax[ii] = v[ii]; treMin[ii] = v[ii];
        } else { if (v[ii] > treMax[ii]) treMax[ii] = v[ii]; if (v[ii] < treMin[ii]) treMin[ii] = v[ii]; }
      }
    }

    function resultado() {
      // Células de 20 m × 2 s e onda (como analises/ngsim_ondas.py: pares a 60 m, atraso em passos de 2 s,
      // correlação acima de 0,6). Sem sentido com conectados: não é dada.
      var cel = new Float64Array(nX * nT), somaV = 0, nCel = 0, c, cx;
      for (c = 0; c < nX * nT; c++) { if (contC[c]) { cel[c] = somaC[c] / contC[c]; somaV += cel[c]; nCel++; } else cel[c] = NaN; }
      var onda = null;
      if (nCon === 0) {
        var ondas = [];
        for (cx = 0; cx < nX; cx++) {
          var cx2 = (cx + 3) % nX, melhor = null, melhorC = -2;
          for (var lag = 0; lag < 15; lag++) {
            var A = [], B = [];
            for (var ct = 0; ct + lag < nT; ct++) {
              var p1 = cel[ct * nX + cx2], q1 = cel[(ct + lag) * nX + cx];
              if (!isNaN(p1) && !isNaN(q1)) { A.push(p1); B.push(q1); }
            }
            if (A.length < 60) continue;
            var cr = correl(A, B);
            if (cr === null) continue;
            if (cr > melhorC) { melhorC = cr; melhor = lag; }
          }
          if (melhor && melhorC > 0.6) ondas.push((3 * dxC) / (melhor * dtC) * 3.6);
        }
        onda = mediana(ondas);
      }
      var todos = new Uint32Array(1001);
      for (var b = 0; b < 3; b++) for (c = 0; c < 1001; c++) todos[c] += gapHist[b][c];
      var vEspaco = 3.6 * R.somaV / Math.max(1, R.nV);
      return {
        aviso: AVISO,
        densidade: densidade,
        quase: passagens ? quase / passagens : null,
        passagens: passagens,
        vEspaco: vEspaco,
        vazao: densidade * vEspaco,
        onda: onda,
        batidas: R.batidas,
        menorEspaco: R.menorEspaco,
        maxFreio: R.maxFreio,
        vezesNoLimite: R.vezesNoLimite,
        fracaoAvisoLigado: nAviso > 0 && R.passosMedidos ? R.atento / (R.passosMedidos * nAviso) : 0,
        // alertas recebidos pelos carros com aviso no tempo medido (no gatilho 'freada', um por freada e carro)
        alertas: { verdadeiros: R.alertasV, falsos: R.alertasF, tardios: R.alertasT },
        freadasFortes: R.freadasFortes,
        vCelulas: 3.6 * somaV / Math.max(1, nCel),
        quartisDistancia: [quartisHist(gapHist[0]), quartisHist(gapHist[1]), quartisHist(gapHist[2])],
        quartisDistanciaTodos: quartisHist(todos)
      };
    }

    return {
      N: N,
      comprimentoAnel: Lr,
      comprimentoCarro: L,
      densidade: densidade,
      parametros: P,
      get t() { return k * dt; },
      passo: passo,
      avancar: function (seg) { var alvo = k + Math.round(seg / dt); while (k < alvo && k < passosTotal) passo(); },
      pularAquecimento: function () { while (k < passosAquece) passo(); },
      aquecido: function () { return k >= passosAquece; },
      terminou: function () { return k >= passosTotal; },
      carros: function () {
        var out = [];
        for (var q = 0; q < N; q++) {
          var t = k * dt;
          out.push({ i: q, x: ((x[q] % Lr) + Lr) % Lr, v: v[q], a: a[q], tipo: NOMES[tipo[q]],
            avisoLigado: tipo[q] === 1 && avisoDe[q] >= 0 && t >= avisoDe[q] && t < avisoAte[q] });
        }
        return out;
      },
      espacos: function () { var out = []; for (var q = 0; q < N; q++) out.push(espacoA(q)); return out; },
      motoristas: function () {
        var out = [];
        for (var q = 0; q < N; q++) out.push({ tau: tau[q], T: T[q], s0: S0[q] });
        return out;
      },
      historico: function () { return { intervalo: 0.5, amostras: tela.slice() }; },
      resultado: resultado
    };
  }

  function simular(op) {
    var a = criarAnel(mesclar(op || {}, { semHistorico: true }));
    while (!a.terminou()) a.passo();
    return a.resultado();
  }

  // Quantil de 97,5% da t de Student (expansão de Cornish-Fisher até 1/gl⁴; erro < 0,005 a partir de 3 graus de
  // liberdade).
  function t975(gl) {
    var z = 1.959963985, z3 = z * z * z, z5 = z3 * z * z, z7 = z5 * z * z, z9 = z7 * z * z;
    return z + (z3 + z) / (4 * gl) + (5 * z5 + 16 * z3 + 3 * z) / (96 * gl * gl) +
      (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * gl * gl * gl) +
      (79 * z9 + 776 * z7 + 1482 * z5 - 1920 * z3 - 945 * z) / (92160 * gl * gl * gl * gl);
  }
  function mediaIC(xs) {
    var n = xs.length, m = 0, i;
    for (i = 0; i < n; i++) m += xs[i];
    m /= n;
    if (n < 2) return { media: m, ic: [m, m], n: n };
    var s2 = 0;
    for (i = 0; i < n; i++) s2 += (xs[i] - m) * (xs[i] - m);
    var h = t975(n - 1) * Math.sqrt(s2 / (n - 1)) / Math.sqrt(n);
    return { media: m, ic: [m - h, m + h], n: n };
  }

  // Comparação pareada: cada sorteio roda em todos os cenários com os mesmos motoristas e o mesmo ruído.
  // op: { periodo ou densidade, sementes (número ou lista), cenarios (nomes de CENARIOS), parametros }.
  // quase em fração (0 a 1), velocidades em km/h. Diferença = cenário menos hoje, sorteio a sorteio.
  function compararCenarios(op) {
    op = op || {};
    var sem = op.sementes === undefined ? 40 : op.sementes, lista = [], i;
    if (typeof sem === 'number') for (i = 1; i <= sem; i++) lista.push(i); else lista = sem.slice();
    var nomes = op.cenarios || Object.keys(CENARIOS);
    if (nomes.indexOf('hoje') < 0) nomes = ['hoje'].concat(nomes);
    var res = {};
    nomes.forEach(function (c) {
      res[c] = lista.map(function (s) {
        return simular({ semente: s, periodo: op.periodo, densidade: op.densidade, parametros: op.parametros,
          fracaoAviso: CENARIOS[c].fracaoAviso, fracaoConectados: CENARIOS[c].fracaoConectados, fracaoAcc: CENARIOS[c].fracaoAcc,
          gatilho: CENARIOS[c].gatilho });
      });
    });
    return resumirComparacao(res, { periodo: op.periodo || (op.densidade ? null : 'pesado') });
  }

  // Resume resultados já rodados: res = { cenario: [resultado do sorteio 1, 2, ...] }, todos na mesma ordem de
  // sementes (serve para quem roda os sorteios em paralelo, como analises/estrada_calibracao.js).
  function resumirComparacao(res, meta) {
    var nomes = Object.keys(CENARIOS).filter(function (c) { return res[c]; });
    var n = res.hoje.length;
    var metr = ['quase', 'vEspaco', 'vazao', 'fracaoAvisoLigado', 'freadasFortes', 'vCelulas'];
    var out = { aviso: AVISO, periodo: meta && meta.periodo !== undefined ? meta.periodo : null, densidade: res.hoje[0].densidade, sementes: n, cenarios: {}, diferencas: {} };
    nomes.forEach(function (c) {
      var rs = res[c], o = { nome: CENARIOS[c].nome };
      metr.forEach(function (m) { o[m] = mediaIC(rs.map(function (r) { return r[m]; })); });
      if (!CENARIOS[c].fracaoConectados) {
        var ondas = rs.map(function (r) { return r.onda; }).filter(function (q) { return q !== null; });
        o.onda = ondas.length ? mediaIC(ondas) : null;
      }
      o.sorteiosComBatida = rs.filter(function (r) { return r.batidas > 0; }).length;
      o.menorEspaco = Math.min.apply(null, rs.map(function (r) { return r.menorEspaco; }));
      o.maxFreio = Math.max.apply(null, rs.map(function (r) { return r.maxFreio; }));
      o.sorteiosNoLimite = rs.filter(function (r) { return r.vezesNoLimite > 0; }).length;
      out.cenarios[c] = o;
    });
    nomes.forEach(function (c) {
      if (c === 'hoje') return;
      var d = {}, ms = metr.slice();
      if (!CENARIOS[c].fracaoConectados) ms.push('onda');
      ms.forEach(function (m) {
        var xs = [];
        for (var q = 0; q < n; q++) {
          var p1 = res[c][q][m], p0 = res.hoje[q][m];
          if (p1 !== null && p0 !== null) xs.push(p1 - p0);
        }
        d[m] = xs.length ? mediaIC(xs) : null;
      });
      out.diferencas[c] = d;
    });
    return out;
  }

  function correl(A, B) {
    var n = A.length, ma = 0, mb = 0, i;
    for (i = 0; i < n; i++) { ma += A[i]; mb += B[i]; }
    ma /= n; mb /= n;
    var sa = 0, sb = 0, sab = 0;
    for (i = 0; i < n; i++) { var da = A[i] - ma, db = B[i] - mb; sa += da * da; sb += db * db; sab += da * db; }
    if (Math.sqrt(sa / n) < 0.5 || Math.sqrt(sb / n) < 0.5) return null;
    return sab / Math.sqrt(sa * sb);
  }
  function mediana(xs) {
    if (!xs.length) return null;
    var s = xs.slice().sort(function (p, q) { return p - q; }), n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  // Quartis de um histograma de 0,01 s.
  function quartisHist(h) {
    var tot = 0, i;
    for (i = 0; i < h.length; i++) tot += h[i];
    if (!tot) return null;
    var out = [];
    [0.25, 0.5, 0.75].forEach(function (f) {
      var c = 0;
      for (var q = 0; q < h.length; q++) { c += h[q]; if (c >= f * tot) { out.push(q / 100); break; } }
    });
    return out;
  }

  // Alertas de um passo do gatilho 'queda'. queda[i] e quedaAntes[i]: 1 se o carro i tem queda à frente neste passo e
  // no anterior. Alerta verdadeiro onde a queda é nova; cada um traz, em média, razaoFalsos alarmes falsos, sorteados
  // entre os carros aptos(q) SEM queda neste passo (nunca para quem tem queda à frente, mesmo que ela comece agora).
  // u: sorteio em [0, 1); alertar(i, falso) é chamado na ordem dos sorteios.
  function alertasDaQueda(queda, quedaAntes, aptos, razaoFalsos, u, alertar) {
    var N = queda.length;
    for (var ii = 0; ii < N; ii++) {
      if (!queda[ii] || quedaAntes[ii]) continue;
      alertar(ii, false);
      var nf = Math.floor(razaoFalsos);
      if (u() < razaoFalsos - nf) nf++;
      for (var k = 0; k < nf; k++) {
        var lista = [];
        for (var q = 0; q < N; q++) if (!queda[q] && aptos(q)) lista.push(q);
        if (lista.length) alertar(lista[Math.floor(u() * lista.length)], true);
      }
    }
  }

  return {
    AVISO: AVISO,
    PADRAO: PADRAO,
    alertasDaQueda: alertasDaQueda,
    ORIGEM: ORIGEM,
    PERIODOS: PERIODOS,
    CENARIOS: CENARIOS,
    criarAnel: criarAnel,
    simular: simular,
    compararCenarios: compararCenarios,
    resumirComparacao: resumirComparacao,
    aceleracaoHDM: aceleracaoHDM,
    aceleracaoACC: aceleracaoACC,
    vEquilibrio: vEquilibrio,
    espacoEquilibrio: espacoEquilibrio,
    mediaIC: mediaIC,
    t975: t975,
    mediana: mediana,
    quartisHist: quartisHist
  };
});
