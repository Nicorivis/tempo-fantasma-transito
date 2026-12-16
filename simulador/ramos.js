/*
 * Muitos ramos: cruzamento de 4 ou 6 ramos, controlado por PARE ou por semáforo.
 * Demonstração de estudo, não produto. JavaScript puro no padrão UMD (navegador e Node). Usa só nucleo.js.
 *
 * Modelo simples (de onde vem cada número: ORIGEM):
 * - Cada ramo tem uma faixa que chega e uma que sai. Os carros chegam ao acaso (Poisson) com o fluxo do ramo e
 *   escolhem o destino na chegada: em frente, à direita ou à esquerda.
 * - Os carros andam pelo IDM de nucleo.js (aceleração limitada, sem ultrapassar), com a reação para arrancar e o
 *   motorista urbano do núcleo, importados, não copiados.
 * - Dentro do cruzamento cada par origem-destino tem um caminho (curva de Bézier). Onde dois caminhos de ramos
 *   diferentes passam a menos de 2,5 m há uma área de conflito.
 * - Um carro só se compromete a entrar se: o sinal deixa (semáforo) ou ele já parou (PARE); ele chega a cada área de
 *   conflito do caminho dele depois de os carros já comprometidos de outros ramos saírem dela, com folga; e, se ele
 *   cede a vez, a brecha até o próximo carro com preferência é maior que a brecha crítica. Quem não se comprometeu não
 *   passa da linha. Por isso o modelo não tem batida: não mede risco. A cada passo o sinal de todas as cabeças de fila é
 *   decidido antes das brechas, e a ordem em que elas decidem é sorteada (nenhum ramo ganha pela ordem do laço).
 * - Semáforo: estágios com verde, amarelo e vermelho geral; 5,55 s perdidos por estágio (MBST). O verde útil por ciclo
 *   é a conta (ciclo − estágios × 5,55)/ciclo, não é medido dos carros.
 * - PARE: a via principal (ramos 0 e n/2) não para; as outras param na linha e esperam brecha (HCM).
 * Nada aqui manda ninguém avançar: é um modelo de como o trânsito anda, não um conselho.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./nucleo.js'));
  else raiz.Ramos = fabrica(raiz.TempoFantasma);
})(typeof self !== 'undefined' ? self : this, function (TF) {
  'use strict';

  var AVISO = TF.AVISO;
  var NUCLEO = TF.PARAMETROS_PADRAO;

  var PADRAO = {
    dt: 0.1,
    aquece: 300,
    // Importados de nucleo.js (mesmo objeto): motorista urbano, comprimento do carro e reação para arrancar.
    comprimento: NUCLEO.geometria.comprimento,
    motorista: NUCLEO.humano,
    reacao: NUCLEO.reacao,
    vCurva: 15 / 3.6,
    frenagemAdmissivel: 3.0,
    freioMaximo: 9,
    geometria: {
      larguraFaixa: 3.5,
      raio4: 10,
      raio6: 14,
      angulos6: [0, 75, 120, 180, 255, 300],
      comprimentoChegada: 200,
      comprimentoSaida: 60,
      distanciaConflito: 2.5,
      limiteFrente: 30
    },
    decisao: { paradaAntesDaLinha: 0.5, margem: 2, folgaTempo: 0.5, paradaNaFila: 8, folgaArea: 1 },
    pare: {
      brecha: { frente: 6.5, esquerda: 7.1, direita: 6.2 },
      seguimento: { frente: 4.0, esquerda: 3.5, direita: 3.3 },
      esquerdaPrincipal: { brecha: 4.1, seguimento: 2.2 }
    },
    semaforo: {
      perdidoPorEstagio: 5.55,
      amarelo: 3,
      vermelhoGeral: 1.5,
      ciclo4: 90,
      ciclo6: 120,
      estagios4: [[0, 2], [1, 3]],
      estagios6: [[0, 3], [1, 4], [2], [5]]
    },
    fluxos: { principal: 600, secundaria: 250 },
    movimentos: { frente: 0.7, direita: 0.15, esquerda: 0.15 },
    medicao: { velocidadeFila: 2 }
  };

  // Origem dos parâmetros importados: a linha da tabela de parâmetros de nucleo.js (marcação, valor e fonte).
  function origemDoNucleo(nome) {
    var linha = null;
    TF.ORIGEM_PARAMETROS.forEach(function (l) { if (l[0] === nome) linha = l; });
    if (!linha) throw new Error('ramos: linha "' + nome + '" não está na tabela de nucleo.js');
    return linha[3] + ': importado de nucleo.js (linha "' + linha[0] + '": ' + linha[1] + '). Fonte: ' + linha[2] + '.';
  }

  var BRECHA_HCM = 'via estudo (estudo das causas e causas, nota 05; FHWA HPMS, apêndice N, e Bentley CUBE), carro de ' +
    'passeio na via secundária com PARE.';
  var SEGUIMENTO = ' No modelo é o intervalo mínimo entre dois carros que cedem a vez saindo do mesmo ramo; o tempo de ' +
    'encostar na linha e parar pode passar dele.';
  var CUBE = 'Bentley CUBE 7, tabela de brecha crítica e seguimento base do HCM para PARE em via de duas faixas ' +
    '(https://docs.bentley.com/LiveContent/web/CUBE%207-v1/en/GUID-3BE70300-5C19-411E-B811-29E5A57819A5.html, lida em ' +
    '15/12/2026; a página avisa que os valores são dos EUA e podem pedir ajuste local).';

  var ORIGEM = {
    dt: 'ESCOLHA DO PROJETO: passo de 0,1 s, o mesmo do anel e da estrada.',
    aquece: 'ESCOLHA DO PROJETO: 5 min antes de medir, para as filas saírem do zero. Só contam os carros que chegam depois.',
    comprimento: origemDoNucleo('Comprimento do carro'),
    'motorista.v0': origemDoNucleo('Velocidade desejada urbana (v0)'),
    'motorista.T': origemDoNucleo('Intervalo de tempo humano (T)') + ' Aqui o headway de saturação não é imposto: sai do IDM com esse T e da reação.',
    'motorista.a': origemDoNucleo('Aceleração máxima (a)'),
    'motorista.b': origemDoNucleo('Frenagem confortável (b)'),
    'motorista.delta': origemDoNucleo('Expoente do IDM (delta)'),
    'motorista.s0': origemDoNucleo('Distância parado (s0)'),
    'reacao.mediana': origemDoNucleo('Reação ao verde (1º da fila, atento)'),
    'reacao.sigma': origemDoNucleo('Reação ao verde (1º da fila, atento)'),
    'reacao.medianaSeguidor': origemDoNucleo('Reação ao carro da frente (atento)'),
    'reacao.sigmaSeguidor': origemDoNucleo('Reação ao carro da frente (atento)'),
    vCurva: 'ESCOLHA DO PROJETO (sem fonte): 15 km/h dentro do cruzamento em qualquer conversão; quem segue em frente ' +
      'mantém a velocidade desejada. Antes da curva o carro freia com a frenagem confortável do motorista.',
    frenagemAdmissivel: 'CONFIRMADO (texto): 3,0 m/s², a frenagem admissível (aad) dos valores usuais do entreverdes do ' +
      'MBST, Contran 2022 (nota 23). Aqui decide quem para no amarelo e a que distância o motorista se compromete a entrar.',
    freioMaximo: 'ESCOLHA DO PROJETO: 9 m/s², perto do máximo de um carro em pista seca (ESTIMATIVA), o mesmo de estrada.js. ' +
      'Só limita a freada.',
    'geometria.larguraFaixa': 'ESCOLHA DO PROJETO: faixa de 3,5 m, a mesma do cruzamento de duas vias de nucleo.js.',
    'geometria.raio4': 'ESCOLHA DO PROJETO: linha de retenção a 10 m do centro; cruzamento de 20 m de largura, como o ' +
      'exemplo do MBST usado em nucleo.js (nota 23).',
    'geometria.raio6': 'ESCOLHA DO PROJETO: linha de retenção a 14 m do centro, para as faixas de ramos a 45° não se ' +
      'encostarem.',
    'geometria.angulos6': 'ESCOLHA DO PROJETO: três vias retas de mão dupla que se cruzam em 75°, 45° e 60°, como o ' +
      'exemplo de ângulos desiguais do estudo (cena B: "por exemplo 45°/75°"). Com 4 ramos, ângulos de 90°.',
    'geometria.comprimentoChegada': 'ESCOLHA DO PROJETO: 200 m de via antes da linha; quem não cabe espera numa fila ' +
      'fora da tela, e essa espera conta como atraso.',
    'geometria.comprimentoSaida': 'ESCOLHA DO PROJETO: o carro sai do modelo 60 m depois do cruzamento; a saída nunca enche.',
    'geometria.distanciaConflito': 'ESCOLHA DO PROJETO: dois caminhos de ramos diferentes a menos de 2,5 m (largura de ' +
      'um carro, cerca de 1,8 m, mais folga) formam uma área de conflito.',
    'geometria.limiteFrente': 'ESCOLHA DO PROJETO: mudança de direção de até 30° conta como seguir em frente.',
    'decisao.paradaAntesDaLinha': 'ESCOLHA DO PROJETO: quem não pode entrar para 0,5 m antes da linha de retenção.',
    'decisao.margem': 'ESCOLHA DO PROJETO: o motorista se compromete a entrar quando está a menos da distância de ' +
      'parada com a frenagem admissível, mais 2 m. Antes disso ainda pode desistir e parar.',
    'decisao.paradaNaFila': 'ESCOLHA DO PROJETO: no PARE, conta como parado quem chegou abaixo de 1 m/s (3,6 km/h, ' +
      'quase parado) a até 8 m da linha (o primeiro da fila ou o logo atrás dele: 0,5 + 4,5 + 1,5 m e folga). Exigir ' +
      'parada total na linha para cada carro da fila deixava o intervalo entre saídas em cerca de 5,6 s, bem acima do ' +
      'seguimento do HCM (3,3 a 4,0 s); com esta regra fica perto dele.',
    'decisao.folgaArea': 'ESCOLHA DO PROJETO: folga de 1 s entre um carro sair de uma área de conflito e o de outro ramo ' +
      'chegar a ela.',
    'decisao.folgaTempo': 'ESCOLHA DO PROJETO: no semáforo, só se compromete quem chega à linha pelo menos 0,5 s antes ' +
      'do fim do amarelo (sem isso, alguém passaria no vermelho).',
    'pare.brecha.frente': 'SÓ TRECHO: brecha crítica de 6,5 s para seguir em frente, HCM 2000/2010, ' + BRECHA_HCM,
    'pare.brecha.esquerda': 'SÓ TRECHO: brecha crítica de 7,1 s para virar à esquerda, HCM 2000/2010, ' + BRECHA_HCM +
      ' Na esquerda da via principal vale pare.esquerdaPrincipal.',
    'pare.brecha.direita': 'SÓ TRECHO: brecha crítica de 6,2 s para virar à direita, HCM 2000/2010, ' + BRECHA_HCM,
    'pare.esquerdaPrincipal.brecha': 'SÓ TRECHO: brecha crítica de 4,1 s para a esquerda que sai da via principal, ' +
      'HCM, via ' + CUBE + ' Valor fora do estudo, buscado nesta tarefa. Usar o mesmo valor na esquerda que cede no verde ' +
      'do semáforo é ESCOLHA DO PROJETO (as duas cedem a quem vem de frente sem parar antes).',
    'pare.esquerdaPrincipal.seguimento': 'SÓ TRECHO: seguimento de 2,2 s para a esquerda que sai da via principal, HCM, ' +
      'via ' + CUBE + SEGUIMENTO,
    'pare.seguimento.frente': 'SÓ TRECHO: seguimento de 4,0 s em frente, HCM 2000/2010, ' + BRECHA_HCM + SEGUIMENTO,
    'pare.seguimento.esquerda': 'SÓ TRECHO: seguimento de 3,5 s à esquerda, HCM 2000/2010, ' + BRECHA_HCM + SEGUIMENTO,
    'pare.seguimento.direita': 'SÓ TRECHO: seguimento de 3,3 s à direita, HCM 2000/2010, ' + BRECHA_HCM + SEGUIMENTO,
    'semaforo.perdidoPorEstagio': 'CONFIRMADO (texto): 5,55 s perdidos por estágio (2,4 s no início e 3,15 s no fim), ' +
      'exemplo do MBST, Contran 2022, seção 6.2.1, via nota 23; exemplo didático com uma contagem. O verde útil por ciclo ' +
      'do modelo é essa conta, (ciclo − estágios × 5,55)/ciclo; não é medido dos carros que passam.',
    'semaforo.amarelo': 'ESCOLHA DO PROJETO: 3 s, o valor da cena do estudo. O MBST pede no mínimo 3 s só em via de até ' +
      '40 km/h e 4 s em 50 ou 60 km/h (CONFIRMADO (texto), nota 23): com os 50 km/h do motorista, o amarelo daqui fica ' +
      'abaixo do mínimo do manual. Quem não consegue parar com 3,0 m/s² e chega à linha no amarelo passa; quem não ' +
      'chegaria a tempo freia.',
    'semaforo.vermelhoGeral': 'ESCOLHA DO PROJETO: 1,5 s, dentro da faixa de 1,5 a 2,3 s dos exemplos do MBST na nota 23 ' +
      '(ESTIMATIVA lá).',
    'semaforo.ciclo4': 'ESCOLHA DO PROJETO: 90 s com 4 ramos e 2 estágios (estudo, cena A: ciclo de 60 a 90 s).',
    'semaforo.ciclo6': 'ESCOLHA DO PROJETO: 120 s com 6 ramos e 4 estágios (estudo, cena B: ciclo de 90 a 120 s). Com um ' +
      'ramo fechado o ciclo continua o mesmo.',
    'semaforo.estagios4': 'ESCOLHA DO PROJETO: 2 estágios, um por via (ramos 0 e 2, depois 1 e 3); a esquerda cede ' +
      'para quem vem de frente.',
    'semaforo.estagios6': 'ESCOLHA DO PROJETO: 4 estágios (o estudo dá 3 a 4): via principal (ramos 0 e 3), via B ' +
      '(1 e 4) e um estágio para cada sentido da via C (2, depois 5), a que corta a via B em 45°. Fechar o ramo 2 ou o 5 ' +
      'tira um estágio; fechar outro ramo deixa os 4.',
    'fluxos.principal': 'ESCOLHA DO PROJETO: 600 veíc/h em cada aproximação da via principal (ramos 0 e n/2; estudo: ' +
      '300 a 900).',
    'fluxos.secundaria': 'ESCOLHA DO PROJETO: 250 veíc/h em cada aproximação das outras vias (estudo: 150 a 300).',
    'movimentos.frente': 'ESCOLHA DO PROJETO: 70% seguem em frente.',
    'movimentos.direita': 'ESCOLHA DO PROJETO: 15% viram à direita; com 6 ramos, divididos igual entre os dois ramos ' +
      'à direita.',
    'movimentos.esquerda': 'ESCOLHA DO PROJETO: 15% viram à esquerda; com 6 ramos, divididos igual entre os dois ramos ' +
      'à esquerda. Com um ramo fechado, os outros destinos dividem a parte dele.',
    'medicao.velocidadeFila': 'ESCOLHA DO PROJETO: na fila conta quem ainda não entrou no cruzamento e anda a menos de ' +
      '2 m/s (7,2 km/h), mais quem espera fora da tela.',
    // Regras do modelo (não são números do PADRAO).
    'regra.pontosDeConflito': 'ESTIMATIVA: fórmula do estudo das causas (causas, nota 05; conta própria do estudo): cruzamento = n²(n−1)(n−2)/6; ' +
      'convergência = divergência = n(n−2). Dá 9, 32, 80 e 168 pontos para 3 a 6 ramos.',
    'regra.chegadas': 'ESCOLHA DO PROJETO: chegadas ao acaso (Poisson) em cada ramo, com o fluxo do ramo.',
    'regra.seguirCarro': 'ESCOLHA DO PROJETO: cada carro segue o da frente pelo IDM de nucleo.js (aceleracaoIDM), com ' +
      'aceleração limitada; uma faixa por sentido, sem ultrapassar.',
    'regra.areasDeConflito': 'ESCOLHA DO PROJETO: só se compromete a entrar quem, acelerando o mais que pode, chega a ' +
      'cada área de conflito do caminho dele pelo menos 1 s (decisao.folgaArea) depois de o último carro já comprometido ' +
      'de outro ramo sair dela, contado sem acelerar. Quem não se comprometeu não passa da linha. O modelo não tem batida ' +
      'por construção; não mede risco.',
    'regra.prioridade': 'ESCOLHA DO PROJETO: no PARE, a secundária cede a toda a via principal, e a esquerda da principal ' +
      'cede a quem vem de frente; entre duas secundárias, passa quem se compromete primeiro. No semáforo, a esquerda cede ' +
      'a quem tem verde e não vira à esquerda. Quem cede espera também o carro com preferência parado na linha à espera ' +
      'de brecha (ele pode sair a qualquer momento); os carros atrás de quem está parado não contam.',
    'regra.capacidadeDaSecundaria': 'ESCOLHA DO PROJETO: aceitar o modelo como está. Só com carros seguindo em frente e uma ' +
      'secundária só, ela escoava perto da conta do HCM com as brechas acima; com as duas secundárias disputando a vez, ou ' +
      'com conversões à esquerda (que andam a 15 km/h na curva e esperam brecha maior), escoa menos que a conta. Conferido de novo em 15/12/2026, depois da correção da ' +
      'ordem de decisão (ESTIMATIVA, simulação deste modelo, 3 sorteios, as duas secundárias com fila sempre cheia, ' +
      'disputando entre si, principal a 300 veíc/h por sentido): cerca de 330 veíc/h por secundária só em frente e cerca ' +
      'de 270 com a divisão 70/15/15, contra 417 da conta do HCM para quem segue em frente (principal a 150: 560 e 480; ' +
      'a 450: 200 e 155). A primeira conferência (uma secundária só, 5 sorteios) dava 450 e 300.',
    'regra.setaConhecida': 'HIPÓTESE: quem cede sabe para onde vai o carro com preferência, como se todos usassem a ' +
      'seta direito. A falta de seta fica para a cena da rotatória.',
    'regra.esquerdaNoAmarelo': 'ESCOLHA DO PROJETO: quem esperou brecha parado na linha (pela brecha crítica ou pela área ' +
      'ainda ocupada por quem tem preferência) pode terminar a conversão no amarelo enquanto ainda está na linha, parado ou ' +
      'arrancando, se chega a ela a tempo e a área está livre (no real, esse carro já estaria no meio do cruzamento). Não ' +
      'passa no vermelho geral: o modelo não deixa ninguém cruzar a linha no vermelho.',
    'regra.ordemDeDecisao': 'ESCOLHA DO PROJETO: a cada passo, primeiro o sinal (ou o PARE) de todas as cabeças de fila; ' +
      'depois áreas e brechas, numa ordem sorteada a cada passo com um fluxo próprio da semente. Quem o sinal segura neste ' +
      'passo não conta como quem vai chegar; quem acabou de ganhar o verde conta. Uma ordem fixa ou que gira com os passos ' +
      'voltava ao mesmo ramo em todo início de estágio (ciclo múltiplo do número de ramos) e dava a vez sempre à esquerda ' +
      'do mesmo ramo (conferido em 15/12/2026: com 450 veíc/h em todos os ramos de 4, o ramo 2 ficava com o dobro do ' +
      'atraso do ramo 0).',
    'regra.brechaConferida': 'ESCOLHA DO PROJETO: a brecha é conferida de novo a cada passo até o compromisso (quem ' +
      'arrancou e viu a brecha fechar para de novo antes da linha). Quem tem preferência e já passou da linha não entra na ' +
      'conta da brecha crítica: dele cuidam as áreas de conflito (sai da área com 1 s de folga antes de quem cede chegar).',
    'regra.capacidadeDaEsquerda': 'ESTIMATIVA (simulação deste modelo, 15/12/2026): numa faixa só por sentido, a esquerda ' +
      'que cede no verde bloqueia quem vem atrás, e a via oposta com fila contínua não abre brecha no verde inteiro. As duas ' +
      'aproximações da via principal se alternam: num ciclo uma escoa e a outra quase para. Capacidade de cada aproximação ' +
      'da principal com fila sempre cheia nos dois sentidos (4 ramos, ciclo de 90 s, 3 sorteios): cerca de 620 veíc/h com ' +
      'a divisão 70/15/15, 1.290 sem esquerda (85/15/0) e 1.410 só em frente. A conta do HCM 2000 para faixa compartilhada ' +
      'com esquerda permitida (fator f_LT do cap. 16, apêndice C; fórmulas aplicadas de memória, NÃO conferidas no texto do ' +
      'manual) daria cerca de 0,86 do fluxo sem esquerda, perto de 930 veíc/h com 600 veíc/h na oposta: o modelo escoa ' +
      'cerca de dois terços disso. Por isso a demanda padrão (600 e 250) satura: o atraso médio cresce com a duração da ' +
      'rodada (4 ramos: cerca de 100, 160 e 270 s com 10, 20 e 40 min medidos; 6 ramos satura já com 200 e 150). Com 300 e ' +
      '250 em 4 ramos o atraso fica parado em cerca de 28 s. As comparações usam duração fixa (5 min de aquecimento e 10 ' +
      'min medidos) e sorteios pareados. Com 4 ramos o PARE também satura: a capacidade da secundária pela conta do HCM, ' +
      'com a brecha de 6,5 s e o seguimento de 4,0 s de quem segue em frente, dá cerca de 187 veíc/h com 1.200 na ' +
      'principal, abaixo dos 250 que chegam. Por isso a ordem entre PARE e semáforo ' +
      'muda com a duração (sementes 7000 a 7002, conferido em 15/12/2026): 84,8 contra 115,6 s com 10 min medidos, 258,4 ' +
      'contra 217,1 s com 30 min e 495,1 contra 375,5 s com 60 min. A tabela não diz qual controle é melhor com este ' +
      'fluxo.',
    'regra.esperandoBrecha': 'ESCOLHA DO PROJETO: conta como esperando brecha quem cede a vez, está parado na linha e é ' +
      'segurado pela brecha crítica ou pela área ainda ocupada por quem tem preferência. A média divide só pelos carros ' +
      'medidos que cedem e já passaram da linha: quem ainda está na fila não chegou à linha, e o tempo dele na fila ' +
      'não entra aqui (entra no atraso). Com a demanda padrão saturada, a rua menor do PARE espera muito mais na fila ' +
      'do que na linha.',
    'regra.divisaoDoVerde': 'ESCOLHA DO PROJETO: o verde útil se divide entre os estágios na proporção do maior fluxo de ' +
      'cada estágio, como na conta de Webster (nota 23).',
    'regra.reacao': 'ESCOLHA DO PROJETO: parado, o motorista arranca depois da reação ao verde (se esperava o sinal) ou ' +
      'ao carro da frente, sorteadas por motorista com os valores de nucleo.js. Quem esperava brecha parado na linha (pela ' +
      'brecha ou pela área ocupada por quem tem preferência) arranca sem reação extra: a brecha crítica do HCM já inclui a ' +
      'decisão. Não há distraídos (o núcleo tem 17%).',
    'regra.atraso': 'ESCOLHA DO PROJETO: atraso de um carro = soma no tempo de (1 − v/v desejada), inclusive a espera ' +
      'fora da tela. Conta todo carro que chega depois do aquecimento; quem ainda não saiu entra com o atraso até agora ' +
      '(valor cortado no fim da rodada: com a demanda padrão saturada, parte dos carros medidos ainda não saiu, e medir ' +
      'devolve essa fração em fracaoConcluidos).'
  };

  // ------------------------------------------------------------------ utilidades

  function copiar(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function mesclar(base, extra) {
    var saida = copiar(base);
    if (!extra) return saida;
    Object.keys(extra).forEach(function (k) {
      var v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && saida[k] && typeof saida[k] === 'object' && !Array.isArray(saida[k])) {
        saida[k] = mesclar(saida[k], v);
      } else if (v !== undefined) {
        saida[k] = v;
      }
    });
    return saida;
  }

  // Pontos de conflito de um cruzamento com n ramos de mão dupla e todos os movimentos (fórmula da causas, nota 05).
  function conflitos(n) {
    var cruzamento = (n * n * (n - 1) * (n - 2)) / 6;
    var convergencia = n * (n - 2);
    var divergencia = n * (n - 2);
    return { cruzamento: cruzamento, convergencia: convergencia, divergencia: divergencia, total: cruzamento + convergencia + divergencia };
  }

  // Tempo para andar d metros saindo a v, acelerando com a até vMax (estimativa de chegada de quem tem preferência).
  function tempoPercorrer(d, v, a, vMax) {
    if (d <= 0) return 0;
    var tAcel = Math.max(0, (vMax - v) / a);
    var dAcel = v * tAcel + 0.5 * a * tAcel * tAcel;
    if (dAcel >= d) return (-v + Math.sqrt(v * v + 2 * a * d)) / a;
    return tAcel + (d - dAcel) / vMax;
  }

  // ------------------------------------------------------------------ geometria

  var cacheGeometria = {};

  function geometria(n, G) {
    var chave = n + ':' + JSON.stringify(G);
    if (cacheGeometria[chave]) return cacheGeometria[chave];
    var angulos = n === 4 ? [0, 90, 180, 270] : G.angulos6;
    var raio = n === 4 ? G.raio4 : G.raio6;
    var meia = G.larguraFaixa / 2;
    var pernas = angulos.map(function (g) {
      var th = (g * Math.PI) / 180;
      var u = [Math.cos(th), Math.sin(th)];
      return {
        angulo: g,
        u: u,
        // mão direita: quem chega anda para o centro (-u) e fica à direita dessa direção
        entrada: [raio * u[0] - meia * u[1], raio * u[1] + meia * u[0]],
        saida: [raio * u[0] + meia * u[1], raio * u[1] - meia * u[0]]
      };
    });

    var PASSO = 0.25;
    var caminhos = [];
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        if (i === j) continue;
        caminhos.push(montarCaminho(i, j));
      }
    }

    function montarCaminho(i, j) {
      var p0 = pernas[i].entrada, p2 = pernas[j].saida;
      var dEnt = [-pernas[i].u[0], -pernas[i].u[1]];
      var dSai = pernas[j].u;
      var dx = p2[0] - p0[0], dy = p2[1] - p0[1];
      var det = dEnt[0] * dSai[1] - dEnt[1] * dSai[0];
      var c = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
      if (Math.abs(det) > 1e-9) {
        var t1 = (dx * dSai[1] - dy * dSai[0]) / det;
        var t2 = (dEnt[0] * dy - dEnt[1] * dx) / det;
        if (t1 > 0 && t2 > 0) c = [p0[0] + t1 * dEnt[0], p0[1] + t1 * dEnt[1]];
      }
      // amostra fina da Bézier quadrática e reamostra a cada 0,25 m
      var finos = [], acum = [0];
      var K = 400;
      for (var k = 0; k <= K; k++) {
        var tau = k / K, a = (1 - tau) * (1 - tau), b = 2 * (1 - tau) * tau, cc = tau * tau;
        finos.push([a * p0[0] + b * c[0] + cc * p2[0], a * p0[1] + b * c[1] + cc * p2[1]]);
        if (k > 0) acum.push(acum[k - 1] + Math.hypot(finos[k][0] - finos[k - 1][0], finos[k][1] - finos[k - 1][1]));
      }
      var L = acum[K];
      var pontos = [];
      var m = 0;
      for (var s = 0; s <= L + 1e-9; s += PASSO) {
        while (m < K - 1 && acum[m + 1] < s) m++;
        var f = (s - acum[m]) / Math.max(acum[m + 1] - acum[m], 1e-12);
        pontos.push([finos[m][0] + f * (finos[m + 1][0] - finos[m][0]), finos[m][1] + f * (finos[m + 1][1] - finos[m][1])]);
      }
      var delta = angulos[j] - (angulos[i] + 180);
      while (delta > 180) delta -= 360;
      while (delta <= -180) delta += 360;
      var movimento = Math.abs(delta) <= G.limiteFrente ? 'frente' : delta < 0 ? 'direita' : 'esquerda';
      return { id: i * n + j, origem: i, destino: j, movimento: movimento, L: L, pontos: pontos, passo: PASSO };
    }

    // Áreas de conflito: trechos onde caminhos de ramos diferentes passam a menos de distanciaConflito.
    var porId = [];
    caminhos.forEach(function (c) { porId[c.id] = c; });
    var areas = [];
    var areasPorCaminho = [];
    var par = [];
    caminhos.forEach(function (c) { areasPorCaminho[c.id] = []; par[c.id] = []; });
    var lim2 = G.distanciaConflito * G.distanciaConflito;
    for (var x = 0; x < caminhos.length; x++) {
      for (var y = x + 1; y < caminhos.length; y++) {
        var A = caminhos[x], B = caminhos[y];
        if (A.origem === B.origem) continue;
        var zA = [Infinity, -Infinity], zB = [Infinity, -Infinity];
        for (var ka = 0; ka < A.pontos.length; ka += 2) {
          var pa = A.pontos[ka];
          for (var kb = 0; kb < B.pontos.length; kb += 2) {
            var pb = B.pontos[kb];
            var ex = pa[0] - pb[0], ey = pa[1] - pb[1];
            if (ex * ex + ey * ey < lim2) {
              var sa = ka * PASSO, sb = kb * PASSO;
              if (sa < zA[0]) zA[0] = sa;
              if (sa > zA[1]) zA[1] = sa;
              if (sb < zB[0]) zB[0] = sb;
              if (sb > zB[1]) zB[1] = sb;
            }
          }
        }
        if (zA[0] === Infinity) continue;
        // folga de uma amostra (0,5 m) de cada lado, sem sair do cruzamento
        zA = [Math.max(0, zA[0] - 2 * PASSO), Math.min(A.L, zA[1] + 2 * PASSO)];
        zB = [Math.max(0, zB[0] - 2 * PASSO), Math.min(B.L, zB[1] + 2 * PASSO)];
        var area = { id: areas.length, a: A.id, b: B.id, zonaA: zA, zonaB: zB };
        areas.push(area);
        areasPorCaminho[A.id].push({ area: area, lado: 0, zona: zA, outro: B.id });
        areasPorCaminho[B.id].push({ area: area, lado: 1, zona: zB, outro: A.id });
        par[A.id][B.id] = { area: area, zonaPropria: zA, zonaOutro: zB };
        par[B.id][A.id] = { area: area, zonaPropria: zB, zonaOutro: zA };
      }
    }

    var geo = {
      ramos: n, raio: raio, larguraFaixa: G.larguraFaixa, angulos: angulos.slice(), pernas: pernas,
      caminhos: porId, areas: areas, areasPorCaminho: areasPorCaminho, par: par
    };
    cacheGeometria[chave] = geo;
    return geo;
  }

  // ------------------------------------------------------------------ motor

  function criar(opcoes) {
    opcoes = opcoes || {};
    var n = opcoes.ramos;
    if (n !== 4 && n !== 6) throw new Error('ramos: use 4 ou 6 ramos');
    var controle = opcoes.controle;
    if (controle !== 'pare' && controle !== 'semaforo') throw new Error('ramos: controle é "pare" ou "semaforo"');
    var fechado = opcoes.fechado === null || opcoes.fechado === undefined ? null : opcoes.fechado;
    var P = mesclar(PADRAO, opcoes.parametros);
    var fluxos = mesclar(P.fluxos, opcoes.fluxos);
    var M = P.motorista;
    var aad = P.frenagemAdmissivel;
    var len = P.comprimento;
    var D = P.decisao;
    var geo = geometria(n, P.geometria);
    var semente = (opcoes.semente === undefined ? 1 : opcoes.semente) >>> 0;

    function aberto(i) { return i !== fechado; }
    function principal(i) { return i === 0 || i === n / 2; }

    var fluxoRamo = [];
    for (var i = 0; i < n; i++) fluxoRamo.push(aberto(i) ? (principal(i) ? fluxos.principal : fluxos.secundaria) : 0);

    // Destinos de cada ramo: a parte de cada movimento dividida igual entre os ramos abertos daquele lado.
    var destinos = [];
    for (i = 0; i < n; i++) {
      var lista = [];
      var porClasse = { frente: 0, direita: 0, esquerda: 0 };
      for (var j = 0; j < n; j++) {
        if (j === i || !aberto(j)) continue;
        var cam = geo.caminhos[i * n + j];
        lista.push({ j: j, caminho: cam });
        porClasse[cam.movimento]++;
      }
      var soma = 0;
      lista.forEach(function (d) { d.peso = P.movimentos[d.caminho.movimento] / porClasse[d.caminho.movimento]; soma += d.peso; });
      var acum = 0;
      lista.forEach(function (d) { acum += d.peso / soma; d.acum = acum; });
      destinos.push(lista);
    }

    // Plano do semáforo: estágios sem o ramo fechado; verde útil dividido pelo maior fluxo de cada estágio.
    var S = P.semaforo;
    var ciclo = n === 4 ? S.ciclo4 : S.ciclo6;
    var estagios = (n === 4 ? S.estagios4 : S.estagios6)
      .map(function (g) { return g.filter(aberto); })
      .filter(function (g) { return g.length > 0; });
    var plano = [];
    if (controle === 'semaforo') {
      var pesos = estagios.map(function (g) { return Math.max.apply(null, g.map(function (r) { return fluxoRamo[r]; })); });
      var somaPesos = pesos.reduce(function (a, b) { return a + b; }, 0);
      var utilTotal = ciclo - estagios.length * S.perdidoPorEstagio;
      var inicio = 0;
      estagios.forEach(function (g, k) {
        var util = somaPesos > 0 ? (utilTotal * pesos[k]) / somaPesos : utilTotal / estagios.length;
        var verde = util + S.perdidoPorEstagio - S.amarelo - S.vermelhoGeral;
        plano.push({ ramos: g, inicio: inicio, verde: verde, util: util });
        inicio += verde + S.amarelo + S.vermelhoGeral;
      });
    }

    // Sorteios: um fluxo por ramo para as chegadas, outro para os destinos e outro para os motoristas.
    var sorteioChegada = [], sorteioDestino = [], sorteioMotorista = [];
    for (i = 0; i < n; i++) {
      sorteioChegada.push(TF.criarAleatorio(TF.subSemente(semente, i)));
      sorteioDestino.push(TF.criarAleatorio(TF.subSemente(semente, n + i)));
      sorteioMotorista.push(TF.criarAleatorio(TF.subSemente(semente, 2 * n + i)));
    }
    // e um para a ordem em que as cabeças de fila decidem dentro do passo
    var sorteioOrdem = TF.criarAleatorio(TF.subSemente(semente, 3 * n));
    function intervalo(r) {
      if (fluxoRamo[r] <= 0) return Infinity;
      return -Math.log(1 - sorteioChegada[r].uniforme()) / (fluxoRamo[r] / 3600);
    }

    var t = 0;
    var proximoId = 1;
    var proximaChegada = [];
    var foraDaTela = [], naVia = [], naSaida = [];
    var ultimoCedendo = [];
    for (i = 0; i < n; i++) {
      proximaChegada.push(intervalo(i));
      foraDaTela.push([]);
      naVia.push([]);
      naSaida.push([]);
      ultimoCedendo.push(-Infinity);
    }
    var comprometidos = [];
    var medidos = [];
    var sinais = [];
    var restoVerde = [], restoAmarelo = [];
    var estagioAtual = null;
    var filasAgora = [], filaMaxima = [];
    for (i = 0; i < n; i++) { filasAgora.push(0); filaMaxima.push(0); restoVerde.push(0); restoAmarelo.push(0); }
    var contagem = { colisoes: 0, atravessouNoVermelho: 0, freadasForcadas: 0, passos: 0 };
    var pIDM = { v0: M.v0, a: M.a, b: M.b, s0: M.s0, T: M.T, delta: M.delta };

    // ---------------------------------------------------------------- sinais

    function atualizarSinais() {
      for (var r = 0; r < n; r++) {
        if (!aberto(r)) { sinais[r] = 'fechado'; continue; }
        if (controle === 'pare') { sinais[r] = principal(r) ? 'livre' : 'pare'; continue; }
        sinais[r] = 'vermelho';
        restoVerde[r] = 0;
        restoAmarelo[r] = 0;
      }
      if (controle !== 'semaforo') return;
      var tc = t % ciclo;
      for (var k = 0; k < plano.length; k++) {
        var e = plano[k];
        var dentro = tc - e.inicio;
        if (dentro < 0 || dentro >= e.verde + S.amarelo + S.vermelhoGeral) continue;
        estagioAtual = k;
        e.ramos.forEach(function (r) {
          if (dentro < e.verde) {
            sinais[r] = 'verde';
            restoVerde[r] = e.verde - dentro;
            restoAmarelo[r] = S.amarelo;
          } else if (dentro < e.verde + S.amarelo) {
            sinais[r] = 'amarelo';
            restoAmarelo[r] = e.verde + S.amarelo - dentro;
          }
        });
      }
    }

    // ---------------------------------------------------------------- chegadas

    function novoCarro(r, chegada) {
      var u = sorteioDestino[r].uniforme();
      var lista = destinos[r];
      var d = lista[lista.length - 1];
      for (var k = 0; k < lista.length; k++) if (u < lista[k].acum) { d = lista[k]; break; }
      var mot = sorteioMotorista[r];
      var R = P.reacao;
      var c = {
        id: proximoId++, ramo: r, destino: d.j, movimento: d.caminho.movimento, caminho: d.caminho,
        chegada: chegada, s: -P.geometria.comprimentoChegada, v: 0, trecho: 'fora',
        comprometido: false, paradaFeita: false, decidiuParar: false, bloqueado: false,
        motivo: null, motivoControle: null, tipoReacao: 'seguidor', partirEm: null, esperandoBrecha: false, cedeuNaLinha: false,
        reacaoVerde: mot.lognormal(R.mediana, R.sigma), reacaoSeguidor: mot.lognormal(R.medianaSeguidor, R.sigmaSeguidor),
        atraso: 0, esperaBrecha: 0, saiu: false
      };
      if (chegada >= P.aquece) medidos.push(c);
      return c;
    }

    function gerarChegadas() {
      for (var r = 0; r < n; r++) {
        while (proximaChegada[r] <= t) {
          foraDaTela[r].push(novoCarro(r, proximaChegada[r]));
          proximaChegada[r] += intervalo(r);
        }
        // entra na via um por passo, se couber
        if (!foraDaTela[r].length) continue;
        var via = naVia[r];
        var ultimo = via[via.length - 1];
        var inicio = -P.geometria.comprimentoChegada;
        var v = M.v0;
        if (ultimo) {
          var espaco = ultimo.s - len - inicio;
          if (espaco < M.s0 + 1) continue;
          if (espaco < M.s0 + M.v0 * M.T) v = Math.max(0, Math.min(M.v0, ultimo.v, (espaco - M.s0) / M.T));
        }
        var c = foraDaTela[r].shift();
        c.s = inicio;
        c.v = v;
        c.trecho = 'chegada';
        via.push(c);
      }
    }

    // ---------------------------------------------------------------- decisão de quem está na frente da fila

    function ehPrincipal(c) { return principal(c.ramo); }

    function cede(c) {
      if (controle === 'semaforo') return c.movimento === 'esquerda';
      return !ehPrincipal(c) || c.movimento === 'esquerda';
    }

    function temPreferencia(c, p) {
      if (p.ramo === c.ramo) return false;
      if (controle === 'semaforo') {
        return p.movimento !== 'esquerda' && (sinais[p.ramo] === 'verde' || sinais[p.ramo] === 'amarelo');
      }
      if (!ehPrincipal(c)) return principal(p.ramo);
      return principal(p.ramo) && p.movimento !== 'esquerda';
    }

    function lider(c) {
      var via = naVia[c.ramo];
      var k = via.indexOf(c);
      return k > 0 ? via[k - 1] : null;
    }

    function tempoAteLinha(c) {
      var d = -c.s;
      if (d <= 0) return 0;
      var v = c.v;
      var l = lider(c);
      if (l) v = Math.min(v, l.v);
      if (c.movimento !== 'frente') v = (v + Math.min(v, P.vCurva)) / 2;
      return d / Math.max(v, 0.5);
    }

    // Velocidade com que um carro comprometido vai cruzar: a menor entre a dele, a da curva (se vira) e a dos carros
    // do mesmo ramo à frente dele ainda no cruzamento. Nunca abaixo de 1 m/s (quem acabou de sair conta devagar).
    function velocidadeDeTravessia(q) {
      var v = q.v;
      if (q.movimento !== 'frente') v = Math.min(v, P.vCurva);
      var via = naVia[q.ramo];
      for (var k = 0; k < via.length && via[k] !== q; k++) v = Math.min(v, via[k].v);
      return Math.max(v, 1);
    }

    // Área livre: cada carro comprometido de outro ramo que ainda vai ocupar uma área comum sai dela (com folga)
    // antes de c chegar lá. c chega no mais cedo possível (acelerando); o outro sai no mais tarde (sem acelerar).
    function areaLivre(c) {
      var pares = geo.par[c.caminho.id];
      for (var k = 0; k < comprometidos.length; k++) {
        var q = comprometidos[k];
        if (q.ramo === c.ramo) continue;
        var p = pares[q.caminho.id];
        if (!p) continue;
        var falta = p.zonaOutro[1] + len - q.s;
        if (falta <= 0) continue;
        var sai = falta / velocidadeDeTravessia(q);
        var chega = tempoPercorrer(p.zonaPropria[0] - c.s, c.v, M.a, M.v0);
        if (chega < sai + D.folgaArea) return false;
      }
      return true;
    }

    // Brecha: todo carro com preferência cujo caminho cruza o de c chega à linha depois da brecha crítica.
    // A esquerda da via principal (e a esquerda no verde) usa a brecha da esquerda da principal; o resto, a da secundária.
    function esquerdaDaPrincipal(c) {
      return c.movimento === 'esquerda' && (controle === 'semaforo' || ehPrincipal(c));
    }

    function brechaOk(c) {
      var EP = P.pare.esquerdaPrincipal;
      var tf = esquerdaDaPrincipal(c) ? EP.seguimento : P.pare.seguimento[c.movimento];
      if (controle === 'pare' && t - ultimoCedendo[c.ramo] < tf) return false;
      var tc = esquerdaDaPrincipal(c) ? EP.brecha : P.pare.brecha[c.movimento];
      var pares = geo.par[c.caminho.id];
      for (var k = 0; k < comprometidos.length; k++) {
        var q = comprometidos[k];
        if (q.ramo === c.ramo || !temPreferencia(c, q)) continue;
        var par = pares[q.caminho.id];
        if (!par || q.s - len >= par.zonaOutro[1]) continue;
        if (q.s < 0 && tempoPercorrer(-q.s, q.v, M.a, M.v0) < tc) return false;
      }
      for (var r = 0; r < n; r++) {
        if (r === c.ramo) continue;
        var via = naVia[r];
        for (var k = 0; k < via.length; k++) {
          var p = via[k];
          if (p.comprometido) continue;
          // Quem o sinal (ou o PARE) segura neste passo não chega, nem os carros atrás dele: vale o sinal de agora,
          // decidido na 1ª passada de avaliarCabecas, não o motivo do passo anterior. Quem tem preferência e espera
          // brecha na linha pode sair a qualquer momento: c espera por ele; os de trás dele não chegam antes.
          if (p.motivoControle) break;
          if (p.bloqueado && p.motivo === 'brecha') {
            if (temPreferencia(c, p) && pares[p.caminho.id]) return false;
            break;
          }
          if (!temPreferencia(c, p) || !pares[p.caminho.id]) continue;
          if (tempoPercorrer(-p.s, p.v, M.a, M.v0) < tc) return false;
        }
      }
      return true;
    }

    function comprometer(c) {
      c.comprometido = true;
      c.bloqueado = false;
      c.motivoControle = null;
      c.cedeuNaLinha = false;
      c.esperandoBrecha = false;
      comprometidos.push(c);
      if (cede(c)) ultimoCedendo[c.ramo] = t;
    }

    // 1ª passada: o que o controle (sinal ou PARE) pede a quem está na frente da fila, sem olhar os outros carros.
    function motivoDoControle(c) {
      var d = -c.s;
      var motivo = null;
      if (controle === 'semaforo') {
        var sinal = sinais[c.ramo];
        if (sinal === 'verde') {
          c.decidiuParar = false;
          if (tempoAteLinha(c) > restoVerde[c.ramo] + S.amarelo - D.folgaTempo) motivo = 'sinal';
        } else if (sinal === 'amarelo') {
          var naoParaMais = d < (c.v * c.v) / (2 * aad);
          // quem esperou brecha parado na linha e ainda está nela (parado ou arrancando) pode terminar no amarelo
          var esquerdaEsperando = c.cedeuNaLinha && d <= D.paradaAntesDaLinha + 1;
          if (c.decidiuParar || !(naoParaMais || esquerdaEsperando) || tempoAteLinha(c) > restoAmarelo[c.ramo] - D.folgaTempo) {
            motivo = 'sinal';
            c.decidiuParar = true;
          }
        } else {
          motivo = 'sinal';
        }
      } else if (!ehPrincipal(c) && !c.paradaFeita) {
        motivo = 'pare';
      }
      return motivo;
    }

    // 2ª passada: áreas de conflito e brecha, com o sinal de todos já decidido neste passo.
    function avaliar(c) {
      var d = -c.s;
      var naLinha = d <= D.paradaAntesDaLinha + 1 && c.v < 0.3;
      var perto = d <= (c.v * c.v) / (2 * aad) + D.margem;
      var motivo = c.motivoControle;
      if (!motivo && !areaLivre(c)) motivo = 'area';
      // A brecha se decide perto da linha, onde o motorista ainda consegue parar, e é conferida de novo a cada passo
      // até o compromisso: quem arrancou e viu a brecha fechar para de novo antes da linha.
      if (!motivo && cede(c) && perto && !brechaOk(c)) motivo = 'brecha';
      if (motivo) {
        c.bloqueado = true;
        c.motivo = motivo;
        // quem cede e está parado na linha espera brecha, seja pela brecha crítica, seja pela área ainda ocupada
        c.esperandoBrecha = (motivo === 'brecha' || (motivo === 'area' && cede(c))) && naLinha;
        if (c.esperandoBrecha) c.cedeuNaLinha = true;
        return;
      }
      c.bloqueado = false;
      c.esperandoBrecha = false;
      if (c.motivo) {
        // Quem esperava brecha parado na linha (pela brecha ou pela área ainda ocupada por quem tem preferência) arranca
        // sem reação extra: a brecha crítica já inclui a decisão.
        c.tipoReacao = c.motivo === 'sinal' ? 'verde' : c.motivo === 'area' && !c.cedeuNaLinha ? 'seguidor' : 'nenhuma';
        c.motivo = null;
      }
      if ((c.v >= 0.5 && perto) || d <= 0.2) comprometer(c);
    }

    // PARE: conta como parado quem parou na linha ou na fila logo atrás do primeiro (paradaNaFila).
    function marcarParadas() {
      if (controle !== 'pare') return;
      for (var r = 0; r < n; r++) {
        if (principal(r)) continue;
        var via = naVia[r];
        for (var k = 0; k < via.length; k++) {
          var c = via[k];
          if (!c.comprometido && !c.paradaFeita && c.v < 1.0 && -c.s <= D.paradaNaFila) c.paradaFeita = true;
        }
      }
    }

    function avaliarCabecas() {
      var cabecas = [];
      for (var r = 0; r < n; r++) {
        var via = naVia[r];
        for (var k = 0; k < via.length; k++) {
          if (!via[k].comprometido) { cabecas.push(via[k]); break; }
        }
      }
      // 1ª passada: o sinal de todas as cabeças antes de qualquer brecha (quem acabou de ganhar o verde já conta como
      // quem vai sair, seja qual for a ordem).
      cabecas.forEach(function (c) { c.motivoControle = motivoDoControle(c); });
      // 2ª passada em ordem sorteada a cada passo (fluxo próprio da semente): uma ordem fixa ou que gira com os passos
      // volta ao mesmo ramo em todo início de estágio quando o ciclo é múltiplo do número de ramos.
      for (var i = cabecas.length - 1; i > 0; i--) {
        var j = Math.floor(sorteioOrdem.uniforme() * (i + 1));
        var troca = cabecas[i];
        cabecas[i] = cabecas[j];
        cabecas[j] = troca;
      }
      cabecas.forEach(avaliar);
    }

    // ---------------------------------------------------------------- movimento

    function vDesejada(c) {
      if (c.movimento === 'frente') return M.v0;
      if (c.s < 0) return Math.min(M.v0, Math.sqrt(P.vCurva * P.vCurva + 2 * M.b * -c.s));
      if (c.s <= c.caminho.L) return P.vCurva;
      return M.v0;
    }

    function idm(c, vLider, espaco) {
      return TF.aceleracaoIDM(c.v, vLider, espaco, pIDM);
    }

    function aceleracao(c, anterior) {
      pIDM.v0 = vDesejada(c);
      var a = idm(c, null, Infinity);
      if (c.trecho === 'saida') {
        if (anterior) a = Math.min(a, idm(c, anterior.v, anterior.s - anterior.caminho.L - len - (c.s - c.caminho.L)));
      } else {
        if (anterior) a = Math.min(a, idm(c, anterior.v, anterior.s - len - c.s));
        if (!c.comprometido && c.bloqueado) {
          a = Math.min(a, idm(c, 0, -D.paradaAntesDaLinha + M.s0 - c.s));
        }
        var fila = naSaida[c.destino];
        var ultimo = fila[fila.length - 1];
        if (ultimo) a = Math.min(a, idm(c, ultimo.v, c.caminho.L - c.s + (ultimo.s - ultimo.caminho.L) - len));
      }
      a = Math.max(a, -P.freioMaximo);
      // parado: só arranca depois da reação
      if (c.v < 0.1) {
        if (a < 0.3) {
          c.partirEm = null;
          return Math.min(a, 0);
        }
        if (c.partirEm === null) {
          var reacao = c.tipoReacao === 'verde' ? c.reacaoVerde : c.tipoReacao === 'nenhuma' ? 0 : c.reacaoSeguidor;
          c.partirEm = t + reacao;
        }
        if (t < c.partirEm) return 0;
      }
      return a;
    }

    function mover(dt) {
      var lista = [];
      var r, k, c;
      for (r = 0; r < n; r++) {
        for (k = 0; k < naVia[r].length; k++) lista.push([naVia[r][k], k > 0 ? naVia[r][k - 1] : null]);
        for (k = 0; k < naSaida[r].length; k++) lista.push([naSaida[r][k], k > 0 ? naSaida[r][k - 1] : null]);
      }
      var acel = lista.map(function (par) { return aceleracao(par[0], par[1]); });
      for (k = 0; k < lista.length; k++) {
        c = lista[k][0];
        var a = acel[k];
        var vNova = c.v + a * dt;
        var sNovo;
        if (vNova < 0) {
          sNovo = a < 0 ? c.s - (c.v * c.v) / (2 * a) : c.s;
          vNova = 0;
        } else {
          sNovo = c.s + c.v * dt + 0.5 * a * dt * dt;
        }
        if (vNova >= 0.1) {
          c.partirEm = null;
          c.tipoReacao = 'seguidor';
        }
        if (c.s < 0 && sNovo >= 0) {
          if (!c.comprometido) {
            // rede de segurança: sem permissão, não passa da linha
            contagem.freadasForcadas++;
            sNovo = -0.01;
            vNova = 0;
          } else {
            if (controle === 'semaforo' && sinais[c.ramo] === 'vermelho') contagem.atravessouNoVermelho++;
            c.trecho = 'meio';
          }
        }
        c.s = sNovo;
        c.v = vNova;
      }
      // trocas de trecho depois de todos andarem
      for (k = 0; k < lista.length; k++) {
        c = lista[k][0];
        if (c.trecho === 'meio' && c.s > c.caminho.L) {
          naVia[c.ramo].splice(naVia[c.ramo].indexOf(c), 1);
          naSaida[c.destino].push(c);
          c.trecho = 'saida';
        } else if (c.trecho === 'saida' && c.s - c.caminho.L > P.geometria.comprimentoSaida) {
          naSaida[c.destino].splice(naSaida[c.destino].indexOf(c), 1);
          c.trecho = 'saiu';
          c.saiu = true;
        }
      }
      comprometidos = comprometidos.filter(function (q) { return q.s - len <= q.caminho.L; });
    }

    // ---------------------------------------------------------------- medidas do passo

    function ocupacao() {
      var ocupantes = geo.areas.map(function () { return [[], []]; });
      for (var r = 0; r < n; r++) {
        var grupos = [naVia[r], naSaida[r]];
        for (var g = 0; g < 2; g++) {
          for (var k = 0; k < grupos[g].length; k++) {
            var c = grupos[g][k];
            if (c.s <= 0 || c.s - len >= c.caminho.L) continue;
            var lista = geo.areasPorCaminho[c.caminho.id];
            for (var m = 0; m < lista.length; m++) {
              var z = lista[m].zona;
              if (c.s >= z[0] && c.s - len <= z[1]) ocupantes[lista[m].area.id][lista[m].lado].push(c.id);
            }
          }
        }
      }
      return ocupantes;
    }

    function medirPasso(dt) {
      var r, k, c;
      for (r = 0; r < n; r++) {
        var fila = foraDaTela[r].length;
        for (k = 0; k < foraDaTela[r].length; k++) foraDaTela[r][k].atraso += dt;
        var via = naVia[r];
        for (k = 0; k < via.length; k++) {
          c = via[k];
          c.atraso += dt * Math.max(0, 1 - c.v / vDesejada(c));
          if (c.esperandoBrecha) c.esperaBrecha += dt;
          if (!c.comprometido && c.v < P.medicao.velocidadeFila) fila++;
        }
        for (k = 0; k < naSaida[r].length; k++) {
          c = naSaida[r][k];
          c.atraso += dt * Math.max(0, 1 - c.v / vDesejada(c));
        }
        filasAgora[r] = fila;
        if (t >= P.aquece && fila > filaMaxima[r]) filaMaxima[r] = fila;
      }
      var oc = ocupacao();
      for (k = 0; k < oc.length; k++) if (oc[k][0].length && oc[k][1].length) contagem.colisoes++;
    }

    function passo(dt) {
      dt = dt || P.dt;
      t += dt;
      atualizarSinais();
      gerarChegadas();
      marcarParadas();
      avaliarCabecas();
      mover(dt);
      medirPasso(dt);
      contagem.passos++;
    }

    // ---------------------------------------------------------------- leitura

    function posicao(c) {
      var cam = c.caminho, pe;
      if (c.s < 0) {
        pe = geo.pernas[c.ramo];
        return { x: pe.entrada[0] - c.s * pe.u[0], y: pe.entrada[1] - c.s * pe.u[1], angulo: Math.atan2(-pe.u[1], -pe.u[0]) };
      }
      if (c.s > cam.L) {
        pe = geo.pernas[c.destino];
        var u = c.s - cam.L;
        return { x: pe.saida[0] + u * pe.u[0], y: pe.saida[1] + u * pe.u[1], angulo: Math.atan2(pe.u[1], pe.u[0]) };
      }
      var k = Math.min(cam.pontos.length - 2, Math.floor(c.s / cam.passo));
      var f = (c.s - k * cam.passo) / cam.passo;
      var a = cam.pontos[k], b = cam.pontos[k + 1];
      return { x: a[0] + f * (b[0] - a[0]), y: a[1] + f * (b[1] - a[1]), angulo: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }

    function estado() {
      var carros = [];
      for (var r = 0; r < n; r++) {
        naVia[r].concat(naSaida[r]).forEach(function (c) {
          var p = posicao(c);
          carros.push({
            id: c.id, ramo: c.ramo, destino: c.destino, movimento: c.movimento, s: c.s, v: c.v,
            x: p.x, y: p.y, angulo: p.angulo, trecho: c.trecho, esperandoBrecha: c.esperandoBrecha,
            comprometido: c.comprometido, motivo: c.bloqueado ? c.motivo : null
          });
        });
      }
      var oc = ocupacao();
      return {
        aviso: AVISO, t: t, ramos: n, controle: controle, fechado: fechado,
        sinais: sinais.slice(), estagio: controle === 'semaforo' ? estagioAtual : null,
        filas: filasAgora.slice(), foraDaTela: foraDaTela.map(function (f) { return f.length; }),
        carros: carros,
        areas: geo.areas.map(function (a) { return { id: a.id, caminhos: [a.a, a.b], ocupantes: oc[a.id] }; })
      };
    }

    function medir() {
      var soma = 0, somaEspera = 0, concluidos = 0, cedemQuePassaram = 0;
      var porRamo = [], contaRamo = [];
      for (var r = 0; r < n; r++) { porRamo.push(0); contaRamo.push(0); }
      medidos.forEach(function (c) {
        soma += c.atraso;
        porRamo[c.ramo] += c.atraso;
        contaRamo[c.ramo]++;
        if (c.saiu) concluidos++;
        // regra.esperandoBrecha: só quem cede e já passou da linha (comprometido ou saído); quem está preso na fila
        // ainda não chegou à linha e entraria com espera zero.
        if (cede(c) && (c.comprometido || c.saiu)) { cedemQuePassaram++; somaEspera += c.esperaBrecha; }
      });
      var qtd = medidos.length;
      var verdeUtil = null;
      if (controle === 'semaforo') {
        verdeUtil = plano.reduce(function (a, e) { return a + e.verde + S.amarelo + S.vermelhoGeral - S.perdidoPorEstagio; }, 0) / ciclo;
      }
      return {
        aviso: AVISO,
        t: t,
        veiculos: qtd,
        concluidos: concluidos,
        fracaoConcluidos: qtd ? concluidos / qtd : null,
        atrasoMedio: qtd ? soma / qtd : null,
        atrasoPorRamo: porRamo.map(function (s, k) { return contaRamo[k] ? s / contaRamo[k] : null; }),
        filaMaxima: Math.max.apply(null, filaMaxima),
        filaMaximaPorRamo: filaMaxima.slice(),
        verdeUtilPorCiclo: verdeUtil,
        estagios: controle === 'semaforo' ? plano.length : null,
        ciclo: controle === 'semaforo' ? ciclo : null,
        tempoEsperandoBrecha: cedemQuePassaram ? somaEspera / cedemQuePassaram : null,
        tempoEsperandoBrechaTotal: somaEspera,
        cedemQuePassaram: cedemQuePassaram,
        colisoes: contagem.colisoes,
        atravessouNoVermelho: contagem.atravessouNoVermelho,
        freadasForcadas: contagem.freadasForcadas
      };
    }

    atualizarSinais();
    return { passo: passo, estado: estado, medir: medir, geometria: geo };
  }

  return {
    AVISO: AVISO,
    PADRAO: PADRAO,
    ORIGEM: ORIGEM,
    conflitos: conflitos,
    criar: criar
  };
});
