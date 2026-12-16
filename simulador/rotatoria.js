/*
 * Na rotatória: rotatória de 1 faixa e 4 ramos, com aceitação de brecha na entrada, vizinhos colados nas saídas,
 * dosador opcional na entrada forte e falta de seta.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node). Usa só nucleo.js.
 *
 * Modelo simples (de onde vem cada número: ORIGEM):
 * - O anel é uma faixa circular. Cada carro do anel segue o da frente pelo IDM de nucleo.js, a 30 km/h no máximo.
 * - Cada ramo tem uma entrada (fila parada na linha de "dê a preferência") e uma saída. Andando no sentido anti-horário,
 *   o carro do anel passa primeiro pela saída de um ramo e depois pela entrada dele.
 * - Quem está na linha entra se o próximo carro do anel que vai passar na frente dele chega em tc segundos ou mais, se
 *   já passou o seguimento tf desde a última entrada daquele ramo e se há espaço no anel (aceitação de brecha). A
 *   brecha de cada motorista e o anel foram ajustados para a capacidade da entrada seguir a curva do HCM 6 (ORIGEM).
 * - A saída é uma faixa até o vizinho (semáforo de 2 estágios ou PARE) e segue até 120 m do anel. Quando a fila do
 *   vizinho chega ao anel, quem quer sair espera no anel e quem vem atrás para junto: o anel trava.
 * - Seta (HIPÓTESE do modelo, sem medição de campo): quem espera trata o carro sem seta como se fosse seguir no anel até
 *   ele sair; o carro com a seta esquecida ligada parece que vai sair, quem espera começa a entrar e precisa frear.
 * Nada aqui manda ninguém avançar: é um modelo de como o trânsito anda, não um conselho.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./nucleo.js'));
  else raiz.Rotatoria = fabrica(raiz.TempoFantasma);
})(typeof self !== 'undefined' ? self : this, function (TF) {
  'use strict';

  var AVISO = TF.AVISO;
  var NUCLEO = TF.PARAMETROS_PADRAO;

  // Ramos: 0 = leste, 1 = norte, 2 = oeste, 3 = sul (ângulos de 0°, 90°, 180° e 270°).
  var NOMES = ['leste', 'norte', 'oeste', 'sul'];

  var PADRAO = {
    dt: 0.1,
    aquece: 300,
    // Importados de nucleo.js (mesmo objeto): motorista urbano e comprimento do carro.
    comprimento: NUCLEO.geometria.comprimento,
    motorista: NUCLEO.humano,
    freioMaximo: 9,
    geometria: {
      ramos: 4,
      diametroInscrito: 32,
      larguraAnel: 5,
      meiaAberturaGraus: 15,
      comprimentoSaida: 120
    },
    anel: { velocidade: 30 / 3.6, T: 0.8 },
    entrada: {
      tc: 5.0, tf: 2.6, tcMotorista: 3.8, desvioTc: 0.3, desvioTf: 0.2, tfLocal: 3.2, vLivre: 15 / 3.6,
      vMinimaEstimativa: 1,
      impaciencia: { inclinacao: 0.037 / 2.509, reducaoMaxima: 1.0 }
    },
    vizinhos: {
      colados: { leste: 40, norte: 60, oeste: 80 },
      longe: 100,
      semaforo: { ciclo: 90, verde: 40, amarelo: 4, defasagemOeste: 45 },
      pare: { brecha: 6.5, seguimento: 4.0, paradaNaFila: 8 },
      fluxoCruzado: 300,
      frenagemAdmissivel: 3.0,
      margemDecisao: 2
    },
    demanda: { total: 1400, eixoForte: 0.7, movimentos: { direita: 0.2, frente: 0.6, esquerda: 0.2 } },
    dosador: { distanciaLiga: 12, velocidadeFila: 2, vermelhoMinimo: 10, verdeMinimo: 5 },
    seta: { semSeta: 0, setaEsquecida: 0, penalidadeFreada: 1.5, reacaoSaida: NUCLEO.reacao.medianaSeguidor },
    soDireita: { brecha: 6.2, seguimento: 3.3, fracaoDireita: 1 / 3, retornoExtra: 200, vRetorno: 30 / 3.6 },
    medicao: { vParado: 1, idadeMinima: 3 }
  };

  // Origem dos parâmetros importados: a linha da tabela de parâmetros de nucleo.js (marcação, valor e fonte).
  function origemDoNucleo(nome) {
    var linha = null;
    TF.ORIGEM_PARAMETROS.forEach(function (l) { if (l[0] === nome) linha = l; });
    if (!linha) throw new Error('rotatoria: linha "' + nome + '" não está na tabela de nucleo.js');
    return linha[3] + ': importado de nucleo.js (linha "' + linha[0] + '": ' + linha[1] + '). Fonte: ' + linha[2] + '.';
  }

  var WISDOT = 'WisDOT 2020, roundabout-analysis.pdf (https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/' +
    'roundabout-analysis.pdf), via estudo das causas e causas, nota 05';
  var KLOBUCAR = 'Klobučar et al. 2025 (https://www.mdpi.com/2673-7590/5/1/28; SIMULAÇÃO em VISSIM com dados de campo ' +
    'de 7 rotatórias da Croácia), que testou semáforo vizinho de 40 a 120 m da saída';
  var HCM_PARE = 'via estudo (estudo das causas e causas, nota 05; FHWA HPMS, apêndice N, e Bentley CUBE), os ' +
    'mesmos valores de ramos.js.';

  var ORIGEM = {
    dt: 'ESCOLHA DO PROJETO: passo de 0,1 s, o mesmo de ramos.js e da estrada.',
    aquece: 'ESCOLHA DO PROJETO: 5 min antes de medir, para as filas saírem do zero. Só contam os carros que chegam depois.',
    comprimento: origemDoNucleo('Comprimento do carro'),
    'motorista.v0': origemDoNucleo('Velocidade desejada urbana (v0)') + ' Vale na saída; no anel o limite é anel.velocidade.',
    'motorista.T': origemDoNucleo('Intervalo de tempo humano (T)'),
    'motorista.a': origemDoNucleo('Aceleração máxima (a)'),
    'motorista.b': origemDoNucleo('Frenagem confortável (b)'),
    'motorista.delta': origemDoNucleo('Expoente do IDM (delta)'),
    'motorista.s0': origemDoNucleo('Distância parado (s0)'),
    freioMaximo: 'ESCOLHA DO PROJETO: 9 m/s², perto do máximo de um carro em pista seca (ESTIMATIVA), o mesmo de ramos.js ' +
      'e estrada.js. Só limita a freada.',
    'geometria.ramos': 'ESCOLHA DO PROJETO: 4 ramos (estudo, cena C).',
    'geometria.diametroInscrito': 'ESCOLHA DO PROJETO: diâmetro inscrito de 32 m, dentro da faixa de 30 a 35 m da cena C ' +
      'do estudo.',
    'geometria.larguraAnel': 'ESCOLHA DO PROJETO: anel de 5 m de largura; o carro anda no meio dele, num círculo de ' +
      '13,5 m de raio (cerca de 85 m de volta).',
    'geometria.meiaAberturaGraus': 'ESCOLHA DO PROJETO: a saída de cada ramo fica 15° antes do eixo dele e a entrada 15° ' +
      'depois (cerca de 7 m entre as duas, separadas pela ilha do ramo).',
    'geometria.comprimentoSaida': 'ESCOLHA DO PROJETO: o carro sai do modelo 120 m depois do anel, com ou sem vizinho, ' +
      'para o caminho medido ter o mesmo tamanho em todos os casos.',
    'anel.velocidade': 'ESCOLHA DO PROJETO: 30 km/h no anel, no alto da faixa de 20 a 30 km/h do estudo (cena C); valor ' +
      'com fonte NÃO ENCONTRADO. O plano pedia 25 km/h; subiu para 30 no ajuste contra o HCM (regra.ajusteHCM): a 25 km/h ' +
      'o anel fica denso demais e, com 1.200 veíc/h no anel, a entrada passava 25% a menos que a curva com T de 0,8 s ' +
      '(16% a menos mesmo com T de 0,6 s).',
    'anel.T': 'ESCOLHA DO PROJETO (ajustado): intervalo de tempo de 0,8 s no IDM de quem roda no anel, no lugar dos 1,25 s ' +
      'do motorista urbano de nucleo.js. Com 1,25 s o anel não deixa brechas bastantes com 1.200 veíc/h (a entrada passa ' +
      'cerca de um terço a menos que a curva do HCM 6); com 0,8 s fica a menos de 10% dela (regra.ajusteHCM). Sem fonte ' +
      'medida para quem roda em rotatória.',
    'entrada.tc': 'CONFIRMADO (texto): brecha crítica de 5,0 s para entrada de 1 faixa, HCM 6, ' + WISDOT + '. ' +
      'É o tc da fórmula do HCM (capacidadeHCM), a curva que o modelo segue. Os motoristas do modelo usam ' +
      'entrada.tcMotorista (regra.ajusteHCM).',
    'entrada.tcMotorista': 'CONFIRMADO (texto): brecha crítica de 3,8 s medida em Wisconsin quando os carros que saem ' +
      'foram tratados à parte (4,6 s sem separar), ' + WISDOT + '. O modelo separa quem sai com seta, então usa esse valor; ' +
      'cada motorista sorteia o dele em torno de 3,8 s (entrada.desvioTc). Usar 3,8 s no lugar dos 5,0 s do HCM é o ajuste ' +
      'da regra.ajusteHCM (ESCOLHA DO PROJETO): com 5,0 s e os outros valores do plano, a entrada passava 27% a menos que a ' +
      'curva do HCM com 600 veíc/h no anel e 59% a menos com 900.',
    'entrada.tf': 'CONFIRMADO (texto): seguimento de 2,6 s, HCM 6, ' + WISDOT + '. Cada motorista sorteia o dele em torno ' +
      'desse valor (entrada.desvioTf).',
    'entrada.desvioTc': 'ESCOLHA DO PROJETO: desvio de 0,3 s na brecha crítica de cada motorista (normal cortada em 2 ' +
      'desvios, de 3,2 a 4,4 s).',
    'entrada.desvioTf': 'ESCOLHA DO PROJETO: desvio de 0,2 s no seguimento de cada motorista (normal cortada em 2 desvios).',
    'entrada.tfLocal': 'ESCOLHA DO PROJETO: seguimento de 3,2 s no cenário "local", entre o de Wisconsin (3,0 s medido ' +
      'sem separar quem sai, CONFIRMADO (texto), ' + WISDOT + ') e o da Louisiana (3,36 s, SÓ TRECHO, LTRC, ' +
      'https://www.ltrc.lsu.edu/pdf/2021/ts_640.pdf). A brecha crítica do motorista continua a mesma.',
    'entrada.vLivre': 'ESCOLHA DO PROJETO: quem chega sem fila e já acha a brecha entra a 15 km/h; quem esperou entra ' +
      'parado.',
    'entrada.vMinimaEstimativa': 'ESCOLHA DO PROJETO: quem espera estima quando o carro do anel chega dividindo a ' +
      'distância pela velocidade atual dele, com piso de 1 m/s (carro parado a 5 m "chega" em 5 s). O espaço atrás de ' +
      'quem entra é sempre conferido (s0), então isso não cria batida.',
    'entrada.impaciencia.inclinacao': 'CONFIRMADO (texto): no modelo logit de Polus, Shiftan e Shmueli-Lazar, EJTIR ' +
      '5(1), 2005, p. 1-12 (https://journals.open.tudelft.nl/ejtir/article/view/4329; 7 rotatórias em Israel; lido em ' +
      '15/12/2026), tabela 3 e equação 7: Va = −10,34 + 0,03742·tw + 2,509·tg, com tw = espera na fila e na linha. A ' +
      'brecha crítica cai 0,03742/2,509 ≈ 0,0149 s a cada segundo de espera. O código usa 0,037/2,509 ≈ 0,0147 s, ' +
      'arredondado (ESCOLHA DO PROJETO; cerca de 1% a menos, sem efeito visível). Aplicar essa queda sobre a brecha do ' +
      'modelo é ESCOLHA DO PROJETO.',
    'entrada.impaciencia.reducaoMaxima': 'ESCOLHA DO PROJETO: a queda para em 1,0 s, a faixa vista no mesmo artigo (de ' +
      'cerca de 4 s com 10 s de espera para cerca de 3 s com 80 s, CONFIRMADO (texto)); além de 80 s não há dado.',
    'vizinhos.colados.leste': 'ESCOLHA DO PROJETO: semáforo de 2 estágios a 40 m da saída leste, dentro da faixa de 40 a ' +
      '120 m de ' + KLOBUCAR + '. Lá, o semáforo a 40 m levou o tempo de viagem de 74,7 para 97,5 s (CONFIRMADO (texto); ' +
      'SIMULAÇÃO, não rua).',
    'vizinhos.colados.norte': 'ESCOLHA DO PROJETO: cruzamento com PARE a 60 m da saída norte (faixa de 40 a 120 m de ' +
      'Klobučar 2025, SIMULAÇÃO).',
    'vizinhos.colados.oeste': 'ESCOLHA DO PROJETO: terceiro cruzamento, com semáforo de 2 estágios, a 80 m da saída oeste ' +
      '(faixa de 40 a 120 m de Klobučar 2025, SIMULAÇÃO). A saída sul não tem vizinho.',
    'vizinhos.longe': 'ESCOLHA DO PROJETO: os mesmos três vizinhos a 100 m, a "distância crítica" de Klobučar 2025 ' +
      '(CONFIRMADO (texto); SIMULAÇÃO).',
    'vizinhos.semaforo.ciclo': 'ESCOLHA DO PROJETO: ciclo de 90 s com 2 estágios, o mesmo de ramos.js com 4 ramos.',
    'vizinhos.semaforo.verde': 'ESCOLHA DO PROJETO: 40 s de verde para quem sai da rotatória; o outro estágio fica com ' +
      'o resto do ciclo (vermelho de 46 s).',
    'vizinhos.semaforo.amarelo': 'CONFIRMADO (texto): 4 s, o mínimo do MBST para via de 50 ou 60 km/h (nota 23 do tempo ' +
      'fantasma; Contran 2022), a velocidade desejada do motorista na saída. Com 3 s (o valor de ramos.js), quem não ' +
      'conseguia parar com a frenagem admissível às vezes cruzava a linha já no vermelho.',
    'vizinhos.semaforo.defasagemOeste': 'ESCOLHA DO PROJETO: o semáforo da saída oeste anda 45 s defasado do da leste.',
    'vizinhos.pare.brecha': 'SÓ TRECHO: brecha crítica de 6,5 s para seguir em frente com PARE, HCM 2000/2010, ' + HCM_PARE,
    'vizinhos.pare.seguimento': 'SÓ TRECHO: seguimento de 4,0 s em frente com PARE, HCM 2000/2010, ' + HCM_PARE,
    'vizinhos.pare.paradaNaFila': 'ESCOLHA DO PROJETO: conta como parado quem ficou abaixo de 1 m/s a até 8 m da linha, a ' +
      'mesma regra de ramos.js (exigir parada na linha para cada carro deixava o intervalo entre saídas bem acima do HCM).',
    'vizinhos.fluxoCruzado': 'ESCOLHA DO PROJETO: 300 veíc/h ao acaso (Poisson) na via que cruza o vizinho com PARE (e os ' +
      'de "só à direita"). Só conta o momento em que passam; não são desenhados.',
    'vizinhos.frenagemAdmissivel': 'CONFIRMADO (texto): 3,0 m/s², a frenagem admissível dos valores usuais do entreverdes ' +
      'do MBST, Contran 2022 (nota 23). Decide quem para no amarelo.',
    'vizinhos.margemDecisao': 'ESCOLHA DO PROJETO: em "só à direita", o motorista decide se entra quando está a menos da ' +
      'distância de parada com a frenagem admissível mais 2 m.',
    'demanda.total': 'ESCOLHA DO PROJETO: 1.400 veíc/h somando as 4 entradas, o fluxo de Klobučar 2025 (SIMULAÇÃO) e ' +
      'dentro da faixa de 1.000 a 1.800 do estudo (cena C).',
    'demanda.eixoForte': 'ESCOLHA DO PROJETO: 70% no eixo leste-oeste e 30% no norte-sul, a divisão 70:30 de Klobučar ' +
      '2025 (SIMULAÇÃO).',
    'demanda.movimentos.direita': 'ESCOLHA DO PROJETO: 20% saem na primeira saída (à direita).',
    'demanda.movimentos.frente': 'ESCOLHA DO PROJETO: 60% saem na segunda saída (em frente).',
    'demanda.movimentos.esquerda': 'ESCOLHA DO PROJETO: 20% saem na terceira saída (à esquerda). Ninguém dá a volta ' +
      'inteira.',
    'dosador.distanciaLiga': 'ESCOLHA DO PROJETO: o dosador fica na entrada oeste (a que mais manda carros para a saída ' +
      'leste) e fecha quando o detector vê a fila do semáforo leste a 12 m ou menos do anel (cerca de 2 carros). O estudo ' +
      'só diz "semáforo dosador na entrada forte, ligado por detector de fila" (cena C, variação 4).',
    'dosador.velocidadeFila': 'ESCOLHA DO PROJETO: o detector conta como fila quem anda a menos de 2 m/s (7,2 km/h).',
    'dosador.vermelhoMinimo': 'ESCOLHA DO PROJETO: o dosador fica pelo menos 10 s fechado.',
    'dosador.verdeMinimo': 'ESCOLHA DO PROJETO: o dosador fica pelo menos 5 s aberto.',
    'seta.semSeta': 'HIPÓTESE: fração de quem sai sem dar seta; padrão 0. Referências de frequência: 25% das conversões ' +
      'nos EUA (RELATO) e 57,5% das trocas de faixa numa rodovia de SP (AFIRMAÇÃO DE FORNECEDOR). O efeito na entrada é ' +
      'do modelo (regra.semSeta), sem medição de campo.',
    'seta.setaEsquecida': 'HIPÓTESE: fração de carros com a seta ligada sem sair; padrão 0. Frequência NÃO ENCONTRADO; o ' +
      'efeito é do modelo (regra.setaEsquecida).',
    'seta.reacaoSaida': origemDoNucleo('Reação ao carro da frente (atento)') + ' Aqui vale a mediana (0,8 s): quem ' +
      'esperava um carro sem seta só arranca depois de ver que ele saiu (regra.semSeta).',
    'seta.penalidadeFreada': 'ESCOLHA DO PROJETO: quem começa a entrar e freia por causa da seta esquecida perde 1,5 s ' +
      'antes de poder tentar de novo.',
    'soDireita.brecha': 'SÓ TRECHO: brecha crítica de 6,2 s para virar à direita com PARE, HCM 2000/2010, ' + HCM_PARE +
      ' Usada também na conversão à direita que só cede a vez (ESCOLHA DO PROJETO).',
    'soDireita.seguimento': 'SÓ TRECHO: seguimento de 3,3 s à direita, HCM 2000/2010, ' + HCM_PARE,
    'soDireita.fracaoDireita': 'ESCOLHA DO PROJETO: 1 em cada 3 carros que saem para um vizinho queria mesmo virar à ' +
      'direita; os outros viram e fazem o retorno adiante.',
    'soDireita.retornoExtra': 'ESCOLHA DO PROJETO: o retorno adiante soma 200 m de caminho (100 m de ida e 100 m de volta).',
    'soDireita.vRetorno': 'ESCOLHA DO PROJETO: o retorno é feito a 30 km/h; o tempo dele entra na conta sem desenhar.',
    'medicao.vParado': 'ESCOLHA DO PROJETO: carro do anel abaixo de 1 m/s (3,6 km/h) conta como parado.',
    'medicao.idadeMinima': 'ESCOLHA DO PROJETO: o anel conta como parado quando algum carro com mais de 3 s no anel está ' +
      'parado (quem acabou de entrar parado ainda está arrancando).',
    // Regras do modelo (não são números do PADRAO).
    'regra.capacidadeHCM': 'CONFIRMADO (texto) para tc e tf (HCM 6 via WisDOT); INFERÊNCIA para a forma: capacidade = ' +
      'A·e^(−B·vc), com A = 3600/tf e B = (tc − tf/2)/3600 (os coeficientes 1.380 e 1,02×10⁻³ do estudo, tabela B9, são ' +
      'INFERÊNCIA; não vimos o número escrito no HCM). Validação: com a entrada sempre cheia, a capacidade medida no ' +
      'modelo fica a ±15% dessa curva de 0 a 1.200 veíc/h no anel (teste em rotatoria.test.js).',
    'regra.aceitacaoDeBrecha': 'ESCOLHA DO PROJETO: o primeiro da fila entra quando (1) o próximo carro do anel que vai ' +
      'passar na frente dele chega em tc ou mais (tc do motorista menos a queda pela espera; chegada estimada pela ' +
      'velocidade atual); (2) passou o tf dele desde a última entrada do mesmo ramo; (3) cabe no anel com pelo menos 1,5 m ' +
      '(s0) até a traseira do carro da frente e até a frente do de trás; se o de trás sai antes da entrada mas chega à ' +
      'traseira de quem entra, precisa conseguir parar com a frenagem confortável. A faixa de entrada encosta no anel: ' +
      'quem entra ' +
      'logo atrás de um carro que acabou de passar se junta ao anel atrás da traseira dele, até 6 m antes do ponto da ' +
      'entrada. Quem sai antes da entrada não conta como conflito, como no fluxo conflitante do HCM.',
    'regra.ajusteHCM': 'ESCOLHA DO PROJETO (ajuste registrado em 15/12/2026): com os valores do plano (tc 5,0 s por ' +
      'motorista, anel a 25 km/h, T de 1,25 s, chegada estimada acelerando) a capacidade medida ficava de 7% a 99% abaixo ' +
      'da curva do HCM 6 conforme o anel enchia (−27% com 600 veíc/h, −59% com 900, −99% com 1.200), porque o anel do ' +
      'modelo tem intervalo mínimo entre carros e não deixa as brechas que a fórmula do HCM supõe (chegadas ao acaso). ' +
      'Ajustes, nesta ordem de peso: brecha do motorista de 3,8 s (Wisconsin), anel a 30 km/h com T de 0,8 s, chegada ' +
      'estimada pela velocidade atual e impaciência de Polus et al. 2005. Resultado (ESTIMATIVA, simulação deste modelo, ' +
      '1 h por ponto, sementes 11 e 12): −5%, +3%, +7%, +5% e −4% frente à curva com 0, 300, 600, 900 e 1.200 veíc/h no ' +
      'anel. Esses números valem para a fila de 5 carros do ensaio (regra.ensaio): a impaciência conta o tempo na fila, ' +
      'e com fila de 25 carros (a brecha já no piso de 1 s a menos) a capacidade fica em −5%, +6%, +13%, +14% e +4% ' +
      'frente à curva com 0, 300, 600, 900 e 1.200 veíc/h no anel, perto do limite de 15% do teste (ESTIMATIVA, ' +
      'simulação deste modelo, 1 h por ponto, sementes 11 e 12, conferido em 15/12/2026). Na cena, as filas longas ' +
      'recebem essa capacidade maior. A curva do HCM 6 é a referência, não o modelo: o tc de 5,0 s é parâmetro da fórmula com ' +
      'chegadas ao acaso.',
    'regra.anelTravado': 'ESCOLHA DO PROJETO: quem vai sair segue também o último carro da fila da saída. Se não cabe ' +
      'nela, para antes da saída, dentro do anel; quem vem atrás para junto. Carro que saiu e ainda tem a traseira no anel ' +
      'ocupa o anel até sair inteiro.',
    'regra.semSeta': 'HIPÓTESE: quem espera não sabe que o carro sem seta vai sair e trata ele como conflito até ele ' +
      'sair do anel, e só arranca depois de reagir à saída (seta.reacaoSaida). Brecha que daria para entrar e foi ' +
      'perdida por isso conta como "brecha desperdiçada", e cada segundo assim, com a reação, conta como "segundo perdido ' +
      'por falta de seta". Sem medição de campo. Wisconsin mediu brecha e seguimento ' +
      'menores quando separou quem sai (4,6 para 3,8 s e 3,0 para 2,6 s, CONFIRMADO (texto)), o que vai na mesma direção. ' +
      'O estudo de Belz (2017) sobre seta em rotatória foi retratado e não é usado.',
    'regra.setaEsquecida': 'HIPÓTESE: quem espera acha que o carro com a seta esquecida vai sair, começa a entrar, vê ' +
      'que ele segue e freia: perde seta.penalidadeFreada e passa a contar aquele carro como conflito. A conta ' +
      'verdadeira da brecha é sempre feita antes de entrar, então o modelo não tem batida: não mede risco.',
    'regra.dosador': 'ESCOLHA DO PROJETO: o dosador é um semáforo na linha da entrada oeste; fechado, ninguém de lá entra.',
    'regra.vizinhos': 'ESCOLHA DO PROJETO: semáforo: com amarelo, para quem consegue parar com a frenagem admissível; os ' +
      'outros passam. PARE: o primeiro da fila para (vizinhos.pare.paradaNaFila) e sai com brecha no fluxo cruzado e o ' +
      'seguimento desde a última saída.',
    'regra.soDireita': 'ESCOLHA DO PROJETO: com "só à direita", os vizinhos com semáforo viram conversão à direita que ' +
      'cede a vez ao fluxo cruzado, sem semáforo; o PARE continua, com os valores da direita. Quem queria outro destino ' +
      'faz o retorno adiante, que soma soDireita.retornoExtra ao tempo de viagem. Inspirado no que a prefeitura de ' +
      'Cachoeiro fez no trevo do IBC em 2025 (CONFIRMADO (texto) no estudo, declaração da prefeitura), sem copiar o desenho.',
    'regra.ensaio': 'ESCOLHA DO PROJETO: no ensaio de capacidade, a entrada medida fica sempre com fila e os carros dela ' +
      'saem na primeira saída; as outras 3 entradas dividem igual, com chegadas ao acaso (Poisson), o fluxo que passa na ' +
      'frente dela (sai logo depois dela) e o que sai no ramo dela. A fila da entrada medida tem sempre 5 carros; com ' +
      'fila mais longa a impaciência baixa a brecha e a capacidade sobe (regra.ajusteHCM). Serve só para comparar com a ' +
      'curva do HCM. Uma ' +
      'primeira versão punha os carros do anel a 21 m da entrada medida, onde quem espera não os via chegar: a ' +
      'capacidade parecia certa por engano.',
    'regra.tempoDeViagem': 'ESCOLHA DO PROJETO: tempo de viagem = da chegada à linha de entrada até 120 m depois da ' +
      'saída, mais o retorno quando há. Conta todo carro que chega depois do aquecimento; quem ainda não saiu entra com o ' +
      'tempo até agora. Atraso por entrada = espera média na linha.',
    'regra.capacidadeMedida': 'ESCOLHA DO PROJETO: capacidade medida de uma entrada = carros que entraram por hora ' +
      'enquanto ela tinha fila; o fluxo no anel (vc) é contado no mesmo tempo, com os carros que passam na frente dela.'
  };

  // ------------------------------------------------------------------ utilidades

  // Capacidade de uma entrada de 1 faixa pelo HCM 6: A·e^(−B·vc), A = 3600/tf, B = (tc − tf/2)/3600 (veíc/h).
  function capacidadeHCM(vc, p) {
    var tc = p && p.tc !== undefined ? p.tc : PADRAO.entrada.tc;
    var tf = p && p.tf !== undefined ? p.tf : PADRAO.entrada.tf;
    return (3600 / tf) * Math.exp(-((tc - tf / 2) / 3600) * vc);
  }

  function cortado(sorteio, media, desvio) {
    return Math.min(media + 2 * desvio, Math.max(media - 2 * desvio, sorteio.normal(media, desvio)));
  }

  // ------------------------------------------------------------------ motor

  function criar(opcoes) {
    opcoes = opcoes || {};
    var P = PADRAO;
    var vizinhos = opcoes.vizinhos === undefined ? 'nenhum' : opcoes.vizinhos;
    if (['nenhum', 'colados', 'longe'].indexOf(vizinhos) < 0) throw new Error("vizinhos precisa ser 'nenhum', 'colados' ou 'longe'");
    var comDosador = !!opcoes.dosador;
    var soDireita = !!opcoes.soDireita;
    var local = !!opcoes.local;
    var pSemSeta = opcoes.semSeta === undefined ? P.seta.semSeta : opcoes.semSeta;
    var pEsquecida = opcoes.setaEsquecida === undefined ? P.seta.setaEsquecida : opcoes.setaEsquecida;
    var demandaTotal = opcoes.demanda === undefined ? P.demanda.total : opcoes.demanda;
    var aquece = opcoes.aquece === undefined ? P.aquece : opcoes.aquece;
    var ensaio = opcoes.ensaio || null;
    var semente = (opcoes.semente === undefined ? 1 : opcoes.semente) >>> 0;

    var L = P.comprimento;
    var M = P.motorista;
    var pAnel = { v0: P.anel.velocidade, T: P.anel.T, a: M.a, b: M.b, delta: M.delta, s0: M.s0 };
    var V = P.vizinhos;
    var tfMedio = local ? P.entrada.tfLocal : P.entrada.tf;

    // geometria do anel: posição s (m) no sentido anti-horário, a partir do leste
    var G = P.geometria;
    var nR = G.ramos;
    var raio = G.diametroInscrito / 2 - G.larguraAnel / 2;
    var C = 2 * Math.PI * raio;
    var meia = raio * (G.meiaAberturaGraus * Math.PI) / 180;
    function mod(x) { return ((x % C) + C) % C; }
    var sEntrada = [], sSaida = [], angulo = [];
    for (var i = 0; i < nR; i++) {
      angulo.push((i * 2 * Math.PI) / nR);
      sEntrada.push(mod(raio * angulo[i] + meia));
      sSaida.push(mod(raio * angulo[i] - meia));
    }
    var geo = { raio: raio, circunferencia: C, sEntrada: sEntrada, sSaida: sSaida, angulos: angulo, nomes: NOMES.slice() };

    // vizinhos de cada saída
    var saidas = [];
    for (var j = 0; j < nR; j++) {
      var dist = null, tipo = null;
      if (vizinhos !== 'nenhum' && j < 3) {
        dist = vizinhos === 'colados' ? V.colados[NOMES[j]] : V.longe;
        tipo = j === 1 ? 'pare' : 'semaforo';
        if (soDireita && tipo === 'semaforo') tipo = 'direita';
      }
      saidas.push({
        distancia: dist, tipo: tipo, carros: [], defasagem: j === 2 ? V.semaforo.defasagemOeste : 0,
        proximoCruzado: null, ultimaSaida: -Infinity, antesDaLinha: 0
      });
    }

    // sorteios: um fluxo por finalidade, todos tirados da mesma semente
    var sorteioChegada = [], sorteioMotorista = [];
    for (i = 0; i < nR; i++) {
      sorteioChegada.push(TF.criarAleatorio(TF.subSemente(semente, i)));
      sorteioMotorista.push(TF.criarAleatorio(TF.subSemente(semente, nR + i)));
    }
    var sorteioOrdem = TF.criarAleatorio(TF.subSemente(semente, 2 * nR));
    var sorteioCruzado = TF.criarAleatorio(TF.subSemente(semente, 2 * nR + 1));

    function intervaloPoisson(sorteio, fluxo) {
      if (!(fluxo > 0)) return Infinity;
      return -Math.log(1 - sorteio.uniforme()) / (fluxo / 3600);
    }

    saidas.forEach(function (sd) {
      if (sd.tipo === 'pare' || sd.tipo === 'direita') sd.proximoCruzado = intervaloPoisson(sorteioCruzado, V.fluxoCruzado);
    });

    // demanda por entrada
    // No ensaio, as outras 3 entradas dividem igual o fluxo que passa na frente da entrada medida (vc) e o que sai no
    // ramo dela (saindo); a entrada medida fica sempre com fila (gerarChegadas).
    var fluxoEntrada = [0, 0, 0, 0];
    for (i = 0; i < nR; i++) {
      if (!ensaio) fluxoEntrada[i] = (i % 2 === 0 ? P.demanda.eixoForte : 1 - P.demanda.eixoForte) * demandaTotal / 2;
      else if (i !== ensaio.entrada) fluxoEntrada[i] = (ensaio.vc + (ensaio.saindo || 0)) / (nR - 1);
    }

    var t = 0;
    var proximoId = 1;
    var anel = [];
    var filas = [[], [], [], []];
    var proximaChegada = fluxoEntrada.map(function (f, k) { return intervaloPoisson(sorteioChegada[k], f); });
    var ultimaEntrada = [-Infinity, -Infinity, -Infinity, -Infinity];
    var medidos = [];
    var dosador = comDosador ? { cor: 'verde', desde: 0 } : null;
    var anelParado = false;

    var contagem = {
      colisoes: 0, atravessouNoVermelho: 0, brechasDesperdicadas: 0, segundosPerdidosSemSeta: 0,
      freadasSetaEsquecida: 0, tempoAnelParado: 0,
      tempoComFila: [0, 0, 0, 0], entradas: [0, 0, 0, 0], passagens: [0, 0, 0, 0], chegadas: [0, 0, 0, 0],
      filaMaximaVizinho: [0, 0, 0, 0]
    };

    function medindo() { return t >= aquece; }

    function novoCarro(origem, destino, sorteio, extra) {
      var c = {
        id: proximoId++, origem: origem, destino: destino, chegada: t, entrou: null, fim: null,
        tc: cortado(sorteio, P.entrada.tcMotorista, P.entrada.desvioTc),
        tf: cortado(sorteio, tfMedio, P.entrada.desvioTf),
        setaLigada: sorteio.uniforme() < pEsquecida,
        semSeta: false, retorno: false, esperou: false, ensaio: false,
        s: 0, resta: 0, v: 0, x: 0, noAnelDesde: null,
        descobriu: {}, bloqueadoAte: -Infinity, desperdicando: false
      };
      var u = sorteio.uniforme();
      if (!c.setaLigada) c.semSeta = u < pSemSeta;
      var r = sorteio.uniforme();
      if (soDireita && saidas[destino].distancia !== null) c.retorno = r >= P.soDireita.fracaoDireita;
      if (extra) Object.keys(extra).forEach(function (k) { c[k] = extra[k]; });
      return c;
    }

    function sortearDestino(origem, sorteio) {
      var m = P.demanda.movimentos;
      var u = sorteio.uniforme() * (m.direita + m.frente + m.esquerda);
      var passo = u < m.direita ? 1 : u < m.direita + m.frente ? 2 : 3;
      return (origem + passo) % nR;
    }

    // ---------------------------------------------------------------- semáforos e controles

    function corSemaforo(sd) {
      var S = V.semaforo;
      var fase = mod2(t + sd.defasagem, S.ciclo);
      if (fase < S.verde) return 'verde';
      if (fase < S.verde + S.amarelo) return 'amarelo';
      return 'vermelho';
    }
    function mod2(x, m) { return ((x % m) + m) % m; }

    // Decide, para o primeiro carro antes da linha do vizinho, se ele passa. Devolve true se há obstáculo na linha.
    function controleDoVizinho(sd, c) {
      if (sd.tipo === null || c.comprometido) return false;
      var d = sd.distancia - c.x;
      var parar = (c.v * c.v) / (2 * V.frenagemAdmissivel);
      if (sd.tipo === 'semaforo') {
        var cor = corSemaforo(sd);
        if (cor === 'verde') {
          c.vaiParar = false;
          // compromete-se quem está perto e chega à linha antes do fim do amarelo (com 0,5 s de folga)
          var S = V.semaforo;
          var resta = S.verde + S.amarelo - mod2(t + sd.defasagem, S.ciclo) - 0.5;
          var chega = (-c.v + Math.sqrt(c.v * c.v + 2 * M.a * Math.max(d, 0))) / M.a;
          if (d <= parar + V.margemDecisao && chega <= resta) c.comprometido = true;
          return false;
        }
        // no amarelo, quem não consegue parar com a frenagem admissível passa; quem decidiu parar não muda de ideia
        if (cor === 'amarelo' && !c.vaiParar && d <= parar) { c.comprometido = true; return false; }
        c.vaiParar = true;
        return true;
      }
      var brecha = sd.tipo === 'pare' ? (soDireita ? P.soDireita.brecha : V.pare.brecha) : P.soDireita.brecha;
      var seguimento = sd.tipo === 'pare' ? (soDireita ? P.soDireita.seguimento : V.pare.seguimento) : P.soDireita.seguimento;
      if (sd.tipo === 'pare') {
        if (c.v < 1 && d <= V.pare.paradaNaFila) c.parou = true;
        if (!c.parou) return true;
      } else if (d > parar + V.margemDecisao && c.v >= 1) {
        return true;
      }
      if (sd.proximoCruzado - t >= brecha && t - sd.ultimaSaida >= seguimento) {
        c.comprometido = true;
        sd.ultimaSaida = t;
        return false;
      }
      return true;
    }

    // ---------------------------------------------------------------- ocupação do anel

    // Objetos que ocupam o anel: carros do anel e carros que saíram mas ainda têm a traseira no anel.
    function ocupantes() {
      // comp = quanto do carro está no anel; o que já saiu ocupa do ponto da saída para trás
      var lista = anel.map(function (c) { return { s: c.s, comp: L, v: c.v, carro: c, fantasma: false }; });
      saidas.forEach(function (sd, j) {
        sd.carros.forEach(function (c) {
          if (c.x < L) lista.push({ s: sSaida[j], comp: L - c.x, v: c.v, carro: c, fantasma: true });
        });
      });
      return lista;
    }

    // Líder de um carro do anel: o mais próximo à frente cuja traseira ainda está antes da saída dele, ou o último
    // carro da fila da saída dele. Devolve { gap, v } (gap = Infinity se ninguém).
    function liderNoAnel(c, ocup) {
      var melhor = { gap: Infinity, v: null };
      for (var k = 0; k < ocup.length; k++) {
        var o = ocup[k];
        if (o.carro === c) continue;
        var dist = mod(o.s - c.s);
        if (dist === 0 && !o.fantasma) dist = C;
        if (dist - o.comp >= c.resta) continue;
        var gap = dist - o.comp;
        if (gap < melhor.gap) melhor = { gap: gap, v: o.v };
      }
      var sd = saidas[c.destino];
      if (sd.carros.length) {
        var ult = sd.carros[sd.carros.length - 1];
        var g = c.resta + ult.x - L;
        if (g < melhor.gap) melhor = { gap: g, v: ult.v };
      }
      return melhor;
    }

    function aceleracao(v, lider, p) {
      var a = TF.aceleracaoIDM(v, lider.v, lider.gap, p);
      return Math.max(a, -P.freioMaximo);
    }

    // ---------------------------------------------------------------- brecha na entrada

    // Tempo até o carro o do anel chegar ao ponto da entrada i, como quem espera estima: distância dividida pela
    // velocidade atual dele (com um piso, para o carro parado não parecer infinitamente longe).
    function tempoAteEntrada(o, i) {
      return mod(sEntrada[i] - o.s) / Math.max(o.v, P.entrada.vMinimaEstimativa);
    }

    function passaNaEntrada(o, i) {
      var d = mod(sEntrada[i] - o.s);
      return d > 0 && d < o.resta;
    }

    // Avalia a brecha para quem está na linha da entrada i: menor tempo até a entrada entre os conflitos reais e
    // entre os que o motorista enxerga como conflito.
    function brechas(e, i) {
      var real = Infinity, percebido = Infinity, enganos = [];
      for (var k = 0; k < anel.length; k++) {
        var o = anel[k];
        var d = mod(sEntrada[i] - o.s);
        if (d === 0 || d > C - L) continue; // já está na entrada ou passou dela: cuida o espaço à frente
        if (o.juntando === i) continue; // acabou de entrar por aqui e ainda se junta ao anel: está à frente
        var passa = d < o.resta;
        var tempo = tempoAteEntrada(o, i);
        if (passa) {
          real = Math.min(real, tempo);
          if (o.setaLigada && !e.descobriu[o.id]) enganos.push({ carro: o, tempo: tempo });
          else percebido = Math.min(percebido, tempo);
        } else if (o.semSeta) {
          percebido = Math.min(percebido, tempo);
        }
      }
      return { real: real, percebido: percebido, enganos: enganos };
    }

    // Onde o carro que entra cabe no anel. A entrada é uma faixa que encosta no anel: quem entra logo atrás de um carro
    // que acabou de passar se junta ao anel atrás da traseira dele (até L + s0 antes do ponto da entrada). Devolve o
    // recuo (m) em relação ao ponto da entrada, ou null se não cabe.
    function lugarNaEntrada(i, ocup, vEntra) {
      // posição de cada ocupante em relação ao ponto da entrada, em (−C/2, C/2]
      var rel = ocup.map(function (o) {
        var r = mod(o.s - sEntrada[i]);
        return r > C / 2 ? r - C : r;
      });
      var folgaFrente = M.s0 + vEntra * P.anel.T;
      var p = 0, mudou = true;
      while (mudou) {
        mudou = false;
        for (var k = 0; k < ocup.length; k++) {
          if (rel[k] > p && p > rel[k] - ocup[k].comp - folgaFrente) {
            p = rel[k] - ocup[k].comp - folgaFrente;
            mudou = true;
          }
        }
      }
      if (p < 0 && vEntra > 0) return null;
      if (p < -(L + M.s0)) return null;
      // atrás: só quem chega até a traseira de quem entra sem sair antes
      for (var q = 0; q < ocup.length; q++) {
        var o = ocup[q];
        if (o.fantasma || rel[q] > p) continue;
        if (o.carro.resta <= p - L - rel[q]) continue;
        // quem passa na frente da entrada já foi conferido pela brecha; quem sai antes dela, mas chega à traseira de
        // quem entra, precisa conseguir parar com a frenagem confortável
        var folgaAtras = passaNaEntrada(o.carro, i) ? M.s0 : M.s0 + (o.v * o.v) / (2 * M.b);
        if (p - L - rel[q] < folgaAtras) return null;
      }
      return -p;
    }

    function colocarNoAnel(c, i, v, recuo) {
      c.s = mod(sEntrada[i] - (recuo || 0));
      c.juntando = recuo > 0 ? i : null;
      c.resta = mod(sSaida[c.destino] - c.s);
      if (c.resta === 0) c.resta = C;
      c.v = v;
      c.entrou = t;
      c.noAnelDesde = t;
      anel.push(c);
    }

    function decidirEntrada(i, ocup, comFila) {
      var fila = filas[i];
      if (!fila.length) return false;
      var e = fila[0];
      if (dosador && i === 2 && dosador.cor === 'vermelho') return false;
      if (t < e.bloqueadoAte) return false;
      if (t - ultimaEntrada[i] < e.tf - 1e-9) return false;
      var b = brechas(e, i);
      // brecha crítica de quem espera: cai com o tempo de espera (Polus et al. 2005)
      var I = P.entrada.impaciencia;
      var tc = e.tc - Math.min(I.inclinacao * (t - e.chegada), I.reducaoMaxima);
      var percebeOk = b.percebido >= tc;
      var realOk = b.real >= tc;
      if (percebeOk && !realOk) {
        // seta esquecida: começou a entrar, viu que o carro segue e freou
        b.enganos.forEach(function (g) { if (g.tempo < tc) e.descobriu[g.carro.id] = true; });
        e.bloqueadoAte = t + P.seta.penalidadeFreada;
        e.esperou = true;
        if (medindo()) {
          contagem.freadasSetaEsquecida++;
          contagem.segundosPerdidosSemSeta += P.seta.penalidadeFreada;
        }
        e.desperdicando = false;
        return false;
      }
      if (!percebeOk) {
        if (realOk) {
          // brecha boa perdida porque um carro sem seta parecia seguir no anel
          if (medindo()) {
            if (!e.desperdicando) contagem.brechasDesperdicadas++;
            contagem.segundosPerdidosSemSeta += P.dt;
          }
          e.desperdicando = true;
        } else {
          e.desperdicando = false;
        }
        return false;
      }
      if (e.desperdicando) {
        // o carro sem seta saiu: quem espera só agora vê e reage antes de arrancar
        e.desperdicando = false;
        e.bloqueadoAte = t + P.seta.reacaoSaida;
        if (medindo()) contagem.segundosPerdidosSemSeta += P.seta.reacaoSaida;
        return false;
      }
      var vEntra = e.esperou ? 0 : P.entrada.vLivre;
      var recuo = lugarNaEntrada(i, ocup, vEntra);
      if (recuo === null && vEntra > 0) {
        vEntra = 0;
        recuo = lugarNaEntrada(i, ocup, 0);
      }
      if (recuo === null) return false;
      fila.shift();
      colocarNoAnel(e, i, vEntra, recuo);
      ultimaEntrada[i] = t;
      if (comFila[i] && medindo()) contagem.entradas[i]++;
      ocup.push({ s: e.s, comp: L, v: e.v, carro: e, fantasma: false });
      return true;
    }

    // ---------------------------------------------------------------- chegadas e ensaio

    function gerarChegadas() {
      for (var i = 0; i < nR; i++) {
        while (proximaChegada[i] <= t) {
          var s = sorteioMotorista[i];
          var c;
          if (ensaio) {
            // passa na frente da entrada medida e sai logo depois dela, ou sai no ramo dela
            var saindo = ensaio.saindo || 0;
            var sai = s.uniforme() * (ensaio.vc + saindo) < saindo;
            c = novoCarro(i, sai ? ensaio.entrada : (ensaio.entrada + 1) % nR, s, { ensaio: true });
          } else c = novoCarro(i, sortearDestino(i, s), s);
          c.chegada = proximaChegada[i];
          filas[i].push(c);
          if (c.chegada >= aquece && !ensaio) { medidos.push(c); contagem.chegadas[i]++; }
          proximaChegada[i] += intervaloPoisson(sorteioChegada[i], fluxoEntrada[i]);
        }
      }
      if (!ensaio) return;
      var k = ensaio.entrada;
      while (filas[k].length < 5) {
        var e = novoCarro(k, (k + 1) % nR, sorteioMotorista[k], { ensaio: true });
        e.esperou = true;
        filas[k].push(e);
      }
    }

    // ---------------------------------------------------------------- dosador

    function atualizarDosador() {
      if (!dosador) return;
      var D = P.dosador;
      var detecta = saidas[0].carros.some(function (c) { return c.v < D.velocidadeFila && c.x - L <= D.distanciaLiga; });
      if (dosador.cor === 'verde' && detecta && t - dosador.desde >= D.verdeMinimo) {
        dosador.cor = 'vermelho'; dosador.desde = t;
      } else if (dosador.cor === 'vermelho' && !detecta && t - dosador.desde >= D.vermelhoMinimo) {
        dosador.cor = 'verde'; dosador.desde = t;
      }
    }

    // ---------------------------------------------------------------- passo

    function passo(dt) {
      var mede = medindo();
      var comFila = filas.map(function (f) { return f.length > 0; });
      if (mede) for (var i = 0; i < nR; i++) if (comFila[i]) contagem.tempoComFila[i] += dt;

      // fluxo cruzado dos vizinhos com PARE ou "só à direita"
      saidas.forEach(function (sd) {
        while (sd.proximoCruzado !== null && sd.proximoCruzado <= t) {
          sd.proximoCruzado += intervaloPoisson(sorteioCruzado, V.fluxoCruzado);
        }
      });

      // acelerações (todas com o estado do começo do passo)
      var ocup = ocupantes();
      var acAnel = anel.map(function (c) { return aceleracao(c.v, liderNoAnel(c, ocup), pAnel); });
      var acSaida = saidas.map(function (sd) {
        var cabeca = true;
        return sd.carros.map(function (c, k) {
          var lider = { gap: Infinity, v: null };
          if (k > 0) lider = { gap: sd.carros[k - 1].x - L - c.x, v: sd.carros[k - 1].v };
          if (sd.tipo !== null && c.x <= sd.distancia && !c.passou && cabeca) {
            cabeca = false;
            if (controleDoVizinho(sd, c)) {
              var g = sd.distancia - c.x + M.s0;
              if (g < lider.gap) lider = { gap: g, v: 0 };
            }
          }
          return aceleracao(c.v, lider, M);
        });
      });

      // movimento: anel (conta quem passa na frente de cada entrada)
      anel.forEach(function (c, k) {
        var a = acAnel[k];
        var v1 = c.v + a * dt, ds;
        if (v1 < 0) { ds = a < 0 ? (-c.v * c.v) / (2 * a) : 0; v1 = 0; } else ds = c.v * dt + 0.5 * a * dt * dt;
        if (mede) {
          for (var e = 0; e < nR; e++) {
            if (!comFila[e]) continue;
            var d = mod(sEntrada[e] - c.s);
            if (d > 0 && d < c.resta && ds >= d && c.juntando !== e) contagem.passagens[e]++;
          }
        }
        if (c.juntando !== null && c.juntando !== undefined && ds >= mod(sEntrada[c.juntando] - c.s)) c.juntando = null;
        c.s = mod(c.s + ds);
        c.resta -= ds;
        c.v = v1;
      });
      saidas.forEach(function (sd, j) {
        sd.carros.forEach(function (c, k) {
          var a = acSaida[j][k];
          var v1 = c.v + a * dt, dx;
          if (v1 < 0) { dx = a < 0 ? (-c.v * c.v) / (2 * a) : 0; v1 = 0; } else dx = c.v * dt + 0.5 * a * dt * dt;
          var antes = c.x;
          c.x += dx;
          c.v = v1;
          if (sd.tipo !== null && antes <= sd.distancia && c.x > sd.distancia) {
            c.passou = true;
            if (sd.tipo === 'semaforo' && corSemaforo(sd) === 'vermelho') contagem.atravessouNoVermelho++;
          }
        });
      });
      t += dt;

      // saídas: quem passou do ponto de saída deixa o anel; quem chegou ao fim da saída deixa o modelo
      var fica = [];
      anel.forEach(function (c) {
        if (c.resta <= 0) {
          c.x = -c.resta;
          c.passou = false; c.comprometido = false; c.parou = false; c.vaiParar = false;
          saidas[c.destino].carros.push(c);
        } else fica.push(c);
      });
      anel = fica;
      saidas.forEach(function (sd) {
        sd.carros = sd.carros.filter(function (c) {
          if (c.x < P.geometria.comprimentoSaida) return true;
          c.fim = t;
          return false;
        });
      });

      // colisões (folga de 1 cm para o arredondamento)
      ocup = ocupantes();
      anel.forEach(function (c) { if (liderNoAnel(c, ocup).gap < -0.01) contagem.colisoes++; });
      saidas.forEach(function (sd) {
        for (var k = 1; k < sd.carros.length; k++) if (sd.carros[k - 1].x - L - sd.carros[k].x < -0.01) contagem.colisoes++;
      });

      atualizarDosador();
      gerarChegadas();

      // entradas, numa ordem sorteada a cada passo (nenhum ramo ganha pela ordem do laço)
      ocup = ocupantes();
      var ordem = [0, 1, 2, 3];
      for (var q = ordem.length - 1; q > 0; q--) {
        var r = Math.floor(sorteioOrdem.uniforme() * (q + 1));
        var tmp = ordem[q]; ordem[q] = ordem[r]; ordem[r] = tmp;
      }
      ordem.forEach(function (i) { decidirEntrada(i, ocup, comFila); });
      filas.forEach(function (f) { f.forEach(function (c) { c.esperou = true; }); });

      // anel parado e filas dos vizinhos
      var MD = P.medicao;
      anelParado = anel.some(function (c) { return c.v < MD.vParado && t - c.noAnelDesde > MD.idadeMinima; });
      if (mede && anelParado) contagem.tempoAnelParado += dt;
      saidas.forEach(function (sd, j) {
        sd.antesDaLinha = sd.tipo === null ? 0 : sd.carros.filter(function (c) { return !c.passou && c.x <= sd.distancia; }).length;
        if (mede) contagem.filaMaximaVizinho[j] = Math.max(contagem.filaMaximaVizinho[j], sd.antesDaLinha);
      });
    }

    // ---------------------------------------------------------------- leitura

    function posicao(c, onde, j) {
      if (onde === 'anel') {
        var f = c.s / raio;
        return { x: raio * Math.cos(f), y: raio * Math.sin(f), angulo: f + Math.PI / 2 };
      }
      var fs = sSaida[j] / raio;
      var u = [Math.cos(angulo[j]), Math.sin(angulo[j])];
      return { x: raio * Math.cos(fs) + c.x * u[0], y: raio * Math.sin(fs) + c.x * u[1], angulo: angulo[j] };
    }

    function descrever(c, onde, j) {
      var p = posicao(c, onde, j);
      return {
        id: c.id, onde: onde, origem: c.origem, destino: c.destino, saida: onde === 'saida' ? j : null,
        s: onde === 'anel' ? c.s : null, resta: onde === 'anel' ? c.resta : null, distancia: onde === 'saida' ? c.x : null,
        x: p.x, y: p.y, angulo: p.angulo, v: c.v, semSeta: c.semSeta, setaLigada: c.setaLigada
      };
    }

    function estado() {
      var carros = anel.map(function (c) { return descrever(c, 'anel', null); });
      saidas.forEach(function (sd, j) { sd.carros.forEach(function (c) { carros.push(descrever(c, 'saida', j)); }); });
      return {
        aviso: AVISO,
        t: t,
        carros: carros,
        filas: filas.map(function (f) { return f.length; }),
        vizinhos: saidas.map(function (sd) {
          var sinal = null;
          if (sd.tipo === 'semaforo') sinal = corSemaforo(sd);
          return { tipo: sd.tipo, distancia: sd.distancia, sinal: sinal, antesDaLinha: sd.antesDaLinha };
        }),
        dosador: dosador ? dosador.cor : null,
        anelParado: anelParado,
        geometria: geo
      };
    }

    function medir() {
      var soma = 0, qtd = 0, concluidos = 0, somaRetorno = 0;
      var espera = [0, 0, 0, 0], contaEspera = [0, 0, 0, 0];
      var extra = P.soDireita.retornoExtra / P.soDireita.vRetorno;
      medidos.forEach(function (c) {
        var fim = c.fim !== null ? c.fim : t;
        var viagem = fim - c.chegada;
        if (c.fim !== null) {
          concluidos++;
          if (c.retorno) { viagem += extra; somaRetorno += extra; }
        }
        soma += viagem;
        qtd++;
        espera[c.origem] += (c.entrou !== null ? c.entrou : t) - c.chegada;
        contaEspera[c.origem]++;
      });
      return {
        aviso: AVISO,
        t: t,
        veiculos: qtd,
        concluidos: concluidos,
        tempoMedioViagem: qtd ? soma / qtd : 0,
        atrasoPorEntrada: espera.map(function (s, k) { return contaEspera[k] ? s / contaEspera[k] : null; }),
        chegadasPorEntrada: contagem.chegadas.slice(),
        tempoAnelParado: contagem.tempoAnelParado,
        capacidadePorEntrada: contagem.tempoComFila.map(function (tf, k) {
          return {
            tempoComFila: tf,
            capacidade: tf > 0 ? (contagem.entradas[k] / tf) * 3600 : null,
            vc: tf > 0 ? (contagem.passagens[k] / tf) * 3600 : null
          };
        }),
        brechasDesperdicadas: contagem.brechasDesperdicadas,
        segundosPerdidosSemSeta: contagem.segundosPerdidosSemSeta,
        freadasSetaEsquecida: contagem.freadasSetaEsquecida,
        tempoDoRetorno: qtd ? somaRetorno / qtd : 0,
        filaMaximaVizinho: contagem.filaMaximaVizinho.slice(),
        colisoes: contagem.colisoes,
        atravessouNoVermelho: contagem.atravessouNoVermelho
      };
    }

    return { passo: passo, estado: estado, medir: medir, geometria: geo };
  }

  return {
    AVISO: AVISO,
    PADRAO: PADRAO,
    ORIGEM: ORIGEM,
    capacidadeHCM: capacidadeHCM,
    criar: criar
  };
});
