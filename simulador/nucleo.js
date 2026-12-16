/*
 * Núcleo do simulador "tempo fantasma" (demonstração de estudo, não produto).
 *
 * Dois cenários:
 *   - SEMÁFORO: fila parada no vermelho; o verde acende e cada carro arranca.
 *   - ANEL: carros numa pista circular, como no experimento de Sugiyama et al. (2008);
 *     a onda de para-e-anda nasce sozinha.
 *
 * Sem dependências. Padrão UMD: funciona com <script src="nucleo.js"> (window.TempoFantasma)
 * e com require() no Node (module.exports). Abre por duplo clique (file://).
 *
 * Unidades: metros, segundos, m/s e m/s².
 * Marcações das origens: veja ORIGEM_PARAMETROS no fim da seção de parâmetros.
 */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = fabrica();
  } else {
    raiz.TempoFantasma = fabrica();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AVISO = 'Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.';

  // ------------------------------------------------------------------ gerador aleatório com semente

  // mulberry32: gerador pequeno de 32 bits. Mesma semente, mesma sequência.
  function criarAleatorio(semente) {
    var estado = (semente >>> 0) || 0x9e3779b9;
    var normalGuardada = null;

    function uniforme() {
      estado = (estado + 0x6d2b79f5) >>> 0;
      var t = estado;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    // Box-Muller: duas uniformes viram duas normais padrão.
    function normal(media, desvio) {
      var z;
      if (normalGuardada !== null) {
        z = normalGuardada;
        normalGuardada = null;
      } else {
        var u1 = uniforme();
        var u2 = uniforme();
        if (u1 < 1e-12) u1 = 1e-12;
        var r = Math.sqrt(-2 * Math.log(u1));
        z = r * Math.cos(2 * Math.PI * u2);
        normalGuardada = r * Math.sin(2 * Math.PI * u2);
      }
      return (media || 0) + (desvio === undefined ? 1 : desvio) * z;
    }

    // Lognormal definida pela mediana: mediana * exp(sigma * z).
    function lognormal(mediana, sigma) {
      return mediana * Math.exp(sigma * normal());
    }

    return { uniforme: uniforme, normal: normal, lognormal: lognormal };
  }

  // Mistura de sementes para tirar fluxos independentes da mesma semente.
  function subSemente(semente, canal) {
    var h = (Math.imul((semente >>> 0) ^ 0x85ebca6b, 0xc2b2ae35) + Math.imul(canal + 1, 0x27d4eb2f)) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x45d9f3b) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  // ------------------------------------------------------------------ parâmetros

  // Calibração do cenário "Hoje" (só humanos) feita em 10/12/2026 contra as notas 01 e 10 (RUA REAL).
  // A tabela "medido contra simulado" sai em docs/RESULTADOS-SIMULACAO.md (simulador/calibracao.js).
  // ESCOLHA DO PROJETO = valor sem fonte que o prove; "ajustado" = escolhido para o modelo bater com a medição.
  var PARAMETROS_PADRAO = {
    geometria: {
      comprimento: 4.5, // m. Carro de passeio médio. ESCOLHA DO PROJETO.
      // m. Distância parado entre para-choques. 4,5 + 1,5 = 6,0 m entre as frentes na fila: o valor do
      // MBST (Contran 2022, nota 01, CONFIRMADO (texto)) e de Briggs/Bonneson (5,99 m, nota 10).
      s0: 1.5
    },
    // Motorista humano seguindo o IDM (Intelligent Driver Model, Treiber, Hennecke e Helbing, 2000).
    humano: {
      v0: 50 / 3.6, // m/s. 50 km/h, limite urbano comum. ESCOLHA DO PROJETO.
      // s. Intervalo de tempo desejado. Ajustado para o headway de saturação cair no meio de 1,9 a 2,1 s
      // (notas 01 e 10). Perto do T de 1,30 s calibrado em Stuttgart (Kesting e Treiber 2008, nota 10).
      T: 1.25,
      // m/s². Aceleração máxima. Bonneson 1992: 2,02 m/s² de máxima média na saída da fila; Bogdanović 2013:
      // 1,8 a 2,0 m/s² (nota 10, RUA REAL). Atende a ≥ s0/T² (estabilidade em baixa velocidade, nota 10).
      a: 2.0,
      b: 2.0, // m/s². Frenagem confortável. ESCOLHA DO PROJETO.
      delta: 4, // expoente de aceleração. Valor usual do IDM.
      s0: 1.5 // m. Igual a geometria.s0.
    },
    // Reação para arrancar de um humano atento, depois de perceber o verde ou o carro da frente andar.
    reacao: {
      // s. Reação ao verde do 1º da fila, se atento. Com os distraídos, a média do 1º da fila fica perto de
      // 1,5 s (Izmir 2018: 1,48 s; nota 01, RUA REAL). Ajustado.
      mediana: 1.0,
      // s. Reação depois de perceber o carro da frente andar. Ajustado para o intervalo entre partidas
      // ficar perto de 1,25 s (Greenshields 1946, 1,09 a 1,79 s; Varsóvia 2020, mediana 1,267 s; nota 01).
      medianaSeguidor: 0.8,
      sigma: 0.35, // desvio do logaritmo da reação ao verde. ESCOLHA DO PROJETO (Izmir: lognormal com cauda longa).
      sigmaSeguidor: 0.35 // desvio do logaritmo da reação ao carro da frente. ESCOLHA DO PROJETO.
    },
    // Limiar para o humano perceber que o carro da frente andou.
    percepcao: {
      deslocamento: 0.5, // m. ESCOLHA DO PROJETO.
      velocidade: 0.3 // m/s. ESCOLHA DO PROJETO.
    },
    // Motorista distraído no vermelho (por exemplo, olhando o celular): só volta a olhar a rua num instante
    // sorteado depois do verde (lognormal). Se o carro da frente já andou, ele perde a diferença.
    distracao: {
      // 17% dos humanos. Arlington 2022: distraídos no vermelho em 12% a 22% dos veículos; Erzurum 2023:
      // 17% no celular parados no vermelho (nota 01, RUA REAL). ESCOLHA DO PROJETO dentro da faixa.
      fracao: 0.17,
      // s. Instante em que volta a olhar, contado do verde. Ajustado para 1 distraído nas posições 1 a 5
      // somar 0,6 a 0,95 s ao tempo perdido inicial (Arlington 2022, nota 01, RUA REAL).
      mediana: 2.25,
      sigma: 0.5 // ESCOLHA DO PROJETO.
    },
    // Humano com aviso no celular (app para carro antigo): toca quando o sinal abre e quando o carro
    // da frente anda. O motorista continua decidindo. Sem atraso de distração.
    aviso: {
      // s. Reação ao verde com aviso. ESCOLHA DO PROJETO, conservadora: num teste de tela pela internet
      // (Kuźmiński et al. 2020, nota 01), um bipe baixou a reação mediana de 0,680 para 0,446 s (fator 0,66);
      // aplicado a 1,0 s daria 0,66 s. Medição em rua: NÃO ENCONTRADO.
      medianaReacao: 0.8,
      // s. Atraso do aviso de que o sinal abriu. null = caso ideal: o app sabe na hora do verde e do carro da
      // frente. Com um número, o app só avisa o VERDE, e a mensagem chega esse tempo depois (nuvem). Hamburgo,
      // 11/12/2026: mediana de 2,0 s (docs/dados/hamburgo.md, CONFIRMADO, teste próprio). ESCOLHA DO PROJETO.
      atraso: null
    },
    // Carro conectado ou automatizado.
    conectado: {
      latencia: 0.2, // s. Atraso da rede (verde e aceleração do líder). ESCOLHA DO PROJETO.
      reacaoMaquina: 0.3, // s. Sensor: arranca 0,3 s depois que o da frente anda, sem rede. ESCOLHA DO PROJETO.
      sensorVelocidade: 0.1, // m/s. Velocidade que o sensor reconhece como "andou". ESCOLHA DO PROJETO.
      Tc: 0.7, // s. Intervalo de tempo do CACC. Literatura cita 0,6 a 1,1 s (nota 02). ESCOLHA DO PROJETO.
      TSemRede: 1.0, // s. Intervalo do automatizado sem rede (como um ACC). ESCOLHA DO PROJETO.
      a: null, // m/s². null = a mesma aceleração máxima do humano. ESCOLHA DO PROJETO.
      kDistancia: 0.45, // 1/s². Ganho do erro de distância no CACC. ESCOLHA DO PROJETO.
      kVelocidade: 0.9, // 1/s. Ganho da diferença de velocidade no CACC. ESCOLHA DO PROJETO.
      seguranca: { T: 0.5, s0: 1.0 } // IDM de proteção do CACC: nunca acelera mais que ele. ESCOLHA DO PROJETO.
    },
    // Reações medidas em Fortaleza (opção reacoes: 'fortaleza'). Pedrosa, dissertação UFC, 2025, Tabela 2 (p. 21):
    // Fontes et al. (2022), lognormal com média 1,9 s e desvio 0,9 s no 1º da fila e 1,5 s e 0,9 s nos seguintes
    // (CONFIRMADO (texto) em Pedrosa; o original de Fontes não foi lido). Mediana e sigma saem da média e do desvio
    // (INFERÊNCIA: conversão). Trocam só mediana/sigma do humano; a distração continua a mesma. docs/dados/reacoes-fortaleza.md.
    reacaoFortaleza: {
      mediana: 1.72, // s. 1,9 / raiz(1 + (0,9/1,9)²).
      sigma: 0.45, // raiz(ln(1 + (0,9/1,9)²)).
      medianaSeguidor: 1.29, // s. 1,5 / raiz(1 + (0,9/1,5)²).
      sigmaSeguidor: 0.55 // raiz(ln(1 + (0,9/1,5)²)).
    },
    // Moto na fila (opção fracaoMotos). Fortaleza: uma moto à frente soma de 0,3 a 0,7 s ao tempo perdido
    // (Torquato et al., Transportes 28(5), 2020, ANPET; notas 01 e 10, CONFIRMADO (texto), RUA REAL).
    moto: {
      comprimento: 2.2, // m. Moto urbana comum. ESCOLHA DO PROJETO.
      atrasoExtra: [0.3, 0.7] // s. Uniforme, para o carro logo atrás da moto. Faixa de Torquato et al. 2020.
    },
    // Autônomo sem conexão (tipo 'autonomo', opção fracaoAutonomos): só sensor, sem rede. Robotáxis Waymo,
    // Wang, Farah, Yu, Qiu e van Arem 2023 (TRR 2677(11)), Tabelas 4 e 5, médias; CONFIRMADO (texto), RUA REAL.
    autonomo: {
      reacaoVerde: 1.01, // s. 1º da fila, reação ao verde (Tabela 4, p. 331).
      reacao: 1.82, // s. Reação ao carro da frente andar (Tabela 5, p. 332).
      s0: 5.2 // m. Distância parado até o carro da frente (Tabela 5, p. 332).
    },
    semaforo: {
      N: 20, // carros na fila. ESCOLHA DO PROJETO.
      verde: 30, // s. ESCOLHA DO PROJETO.
      amarelo: 3, // s. ESCOLHA DO PROJETO.
      dt: 0.05, // s. Passo de integração.
      amostrarCada: 0.5 // s. Intervalo das trajetórias guardadas (0 = não guarda).
    },
    // Rua da frente cheia (engarrafamento de cidade): depois da linha há o fim de outra fila, que anda devagar.
    // Quem segura a fila é a falta de espaço à frente, não a reação. Modelo simples: o último carro da fila da
    // frente tem o para-choque traseiro em `espaco` metros da linha no verde e anda a `velocidade` constante.
    ruaCheia: {
      // m. O fim da fila da frente fica 2 m depois da rua de cruzamento (que tem 14 m na tela): cabem uns 3 carros
      // parados, e o 2º e o 3º ficam dentro do cruzamento. ESCOLHA DO PROJETO.
      espaco: 22,
      velocidade: 1.0 // m/s (3,6 km/h). A fila da frente anda a passo de quem sai de outro sinal. ESCOLHA DO PROJETO.
    },
    // Horário de pico: a fila não cabe num verde e quem chega atrás espera vários ciclos (tempoNoPico).
    // Conta simples: cada ciclo repete a largada simulada, com os mesmos motoristas. Todos os valores
    // abaixo são ESCOLHA DO PROJETO, para dar escala; não vêm de uma cidade medida.
    pico: {
      ciclo: 90, // s. Verde 30 + amarelo 3 + vermelho 57. Ciclo comum em avenida no pico. ESCOLHA DO PROJETO.
      carrosAFrente: 30, // carros na sua faixa, à sua frente, quando você chega no vermelho. ESCOLHA DO PROJETO.
      // carros a mais e a menos na média de tempoNoPicoMedio. Com uma fila exata a conta anda aos saltos (um carro
      // a mais pode custar um ciclo), e o ganho dependeria da fila escolhida. ESCOLHA DO PROJETO.
      margem: 10,
      sinais: 8, // semáforos cheios no trajeto de ida. ESCOLHA DO PROJETO.
      viagensPorDia: 2, // ida e volta. ESCOLHA DO PROJETO.
      diasPorAno: 250, // dias úteis. ESCOLHA DO PROJETO.
      sorteios: 100, // filas sorteadas por cenário.
      N: 60 // carros na fila simulada: maior que o que passa num verde, para não ter teto.
    },
    // Cruzamento com duas vias (nota 23). A fila da via A sai no verde; um carro da via B pode ter avançado
    // o vermelho dela. Mede a folga na área onde a faixa de A cruza a faixa de B.
    cruzamento: {
      // s. Vermelho geral entre o fim do amarelo de B e o verde de A. MBST (Contran 2022) dá 1,5 a 2,3 s
      // nos exemplos da nota 23 (ESTIMATIVA lá). ESCOLHA DO PROJETO dentro da faixa.
      vermelhoGeral: 2,
      // s. Quando o carro de B passa a linha dele, contado do início do vermelho: exponencial com 94% nos
      // 2 primeiros segundos (Sacramento, nota 23, SÓ TRECHO). Média = 2 / ln(1/0,06). A cauda real pode ser
      // mais longa (batidas com mediana de 9 s no vermelho, nota 23): ESTIMATIVA.
      mediaAvanco: 2 / Math.log(1 / 0.06),
      velocidadeAvanco: 50 / 3.6, // m/s. Quem avança não freia. ESCOLHA DO PROJETO.
      // m. Da linha de retenção de A até a faixa de B que cruza. Cruzamento de 20 m de largura (exemplo do
      // MBST, nota 23); a faixa de B do meio. ESCOLHA DO PROJETO.
      distanciaA: 8,
      distanciaB: 8, // m. Da linha de retenção de B até a faixa de A. ESCOLHA DO PROJETO.
      larguraFaixaA: 3.5, // m. Faixa de A que o carro de B atravessa. ESCOLHA DO PROJETO.
      larguraFaixaB: 3.5, // m. Faixa de B que o carro de A atravessa. ESCOLHA DO PROJETO.
      // s. Tempo entre um carro sair da área e o outro entrar (PET) abaixo do qual conta conflito grave.
      // Corte usual de 1 a 1,5 s em estudos de conflito. ESCOLHA DO PROJETO.
      limiteConflito: 1.5
    },
    // Anel inspirado em Sugiyama et al. 2008: 22 carros, 230 m, cerca de 30 km/h (nota 03, CONFIRMADO (texto) lá).
    // Calibração de 10/12/2026: velocidade da onda (Sugiyama 2008) e velocidade média e desvio com onda
    // no anel de Stern et al. 2018 (nota 03). O motorista usa v0, a e s0 do humano urbano.
    anel: {
      N: 22,
      L: 230, // m
      // m/s. 50 km/h, igual ao humano urbano. Os motoristas de Sugiyama foram pedidos a rodar a cerca de
      // 30 km/h, mas fora do aglomerado andavam a cerca de 40 km/h (nota 03): com v0 = 30 km/h o modelo
      // não passa de 30 km/h. ESCOLHA DO PROJETO.
      v0: 50 / 3.6,
      // s. Ajustado: com 21 carros em 260 m dá velocidade média e desvio perto do teste A de Stern 2018.
      // Igual ao "típico de estrada" do Flow (nota 10). Menor que o T urbano: no anel todos andam perto.
      T: 1.0,
      a: 2.0, // m/s². Igual ao humano urbano (Bonneson 1992, nota 10).
      b: 1.5, // m/s². "Típico de estrada" do Flow (nota 10, CONFIRMADO (texto)).
      delta: 4,
      s0: 1.5, // m. Igual ao humano urbano.
      // s. Atraso de percepção, uniforme por motorista. ESCOLHA DO PROJETO dentro do limite de estabilidade
      // do HDM olhando 1 carro (até 0,8 s, nota 10). Ajustado junto com T para a onda andar perto de 20 km/h.
      tauMin: 0.4,
      tauMax: 0.8,
      ruido: 0.3, // m/s². Desvio do ruído de aceleração. ESCOLHA DO PROJETO.
      tempoRuido: 0.5, // s. O ruído é sorteado de novo a cada 0,5 s. ESCOLHA DO PROJETO.
      distanciaMinima: 0.5, // m. Regra anti-sobreposição: o carro nunca chega mais perto que isso.
      dt: 0.1, // s
      duracao: 600, // s simulados
      aquecimento: 120, // s descartados nas medidas
      amostrarCada: 1.0, // s
      amortecedores: 0,
      // Carro amortecedor, inspirado em Stern et al. 2018 (nota 03): segue a média móvel da própria velocidade.
      // O alvo vem do "PI com saturação" de Stern et al. 2018 (nota 10, CONFIRMADO (texto)):
      // U = média da própria velocidade em 38 s; alvo = U + v_catch · min(max((espaço − g_l)/(g_u − g_l), 0), 1).
      // A lei que persegue o alvo é simplificada (ganho fixo + IDM de proteção): não é o controle do artigo.
      amortecedor: {
        janela: 38, // s. Stern 2018 (cerca de uma volta no anel deles).
        ganho: 0.1, // 1/s. ESCOLHA DO PROJETO (0,05 a 0,2 dão quase o mesmo resultado).
        alcance: 1.0, // m/s. v_catch de Stern 2018.
        espacoBaixo: 7, // m. g_l de Stern 2018.
        espacoAlto: 30, // m. g_u de Stern 2018.
        T: 0.6, // s. IDM de proteção, sem atraso. ESCOLHA DO PROJETO.
        s0: 1.5 // m. ESCOLHA DO PROJETO.
      },
      // Percepção do humano no anel:
      //   'atrasada': vê a cena toda (a própria velocidade também) com atraso tau;
      //   'liderAtrasado': vê o carro da frente com atraso tau e sabe a própria velocidade agora;
      //   'antecipa': como 'liderAtrasado', mas estima onde o da frente está agora (posição + velocidade x tau),
      //   ideia do Human Driver Model de Treiber, Kesting e Helbing (2006). ESCOLHA DO PROJETO.
      percepcao: 'antecipa',
      paradaAbaixoDe: 1.0, // m/s. Abaixo disso começa uma parada.
      retomadaAcimaDe: 2.0 // m/s. A parada só termina acima disso (histerese). ESCOLHA DO PROJETO.
    }
  };

  // Tabela para relatórios: valor, origem e marcação.
  var ORIGEM_PARAMETROS = [
    ['Comprimento do carro', '4,5 m', 'carro de passeio médio', 'ESCOLHA DO PROJETO'],
    ['Distância parado (s0)', '1,5 m (6,0 m entre as frentes na fila)', 'MBST, Contran 2022: 6 m entre as frentes na fila; Briggs, citado por Bonneson 1992: 5,99 m (notas 01 e 10; RUA REAL)', 'CONFIRMADO (texto) nas notas; usar no modelo é ESCOLHA DO PROJETO'],
    ['Velocidade desejada urbana (v0)', '50 km/h', 'limite urbano comum', 'ESCOLHA DO PROJETO'],
    ['Intervalo de tempo humano (T)', '1,25 s', 'ajustado para o headway de saturação cair no meio de 1,9 a 2,1 s (notas 01 e 10; RUA REAL); Kesting e Treiber 2008 calibraram 1,30 s numa trajetória de Stuttgart (nota 10)', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Aceleração máxima (a)', '2,0 m/s²', 'Bonneson 1992: máxima média de 2,02 m/s² na saída da fila; Bogdanović 2013: 1,8 a 2,0 m/s² (nota 10; RUA REAL). Atende a ≥ s0/T² = 0,96 m/s²', 'CONFIRMADO (texto) na nota 10; a conversão de pés é ESTIMATIVA'],
    ['Frenagem confortável (b)', '2,0 m/s²', 'quase não age na largada', 'ESCOLHA DO PROJETO'],
    ['Expoente do IDM (delta)', '4', 'valor usual do modelo (nota 10)', 'ESCOLHA DO PROJETO'],
    ['Reação ao verde (1º da fila, atento)', 'lognormal, mediana 1,0 s, sigma 0,35', 'ajustada: com os distraídos, a reação média do 1º da fila fica perto de 1,5 s (Izmir 2018: 1,48 s, lognormal; nota 01; RUA REAL)', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Reação ao carro da frente (atento)', 'lognormal, mediana 0,8 s, sigma 0,35, mesmo sorteio do motorista', 'ajustada: intervalo entre partidas perto de 1,25 s (Greenshields 1946: 1,09 a 1,79 s; Varsóvia 2020: mediana 1,267 s; nota 01; RUA REAL)', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Limiar para perceber o carro da frente', '0,5 m andados ou 0,3 m/s', 'sem fonte conferida', 'ESCOLHA DO PROJETO'],
    ['Fração de distraídos no vermelho', '17% dos humanos', 'Arlington 2022: 12% a 22% dos veículos; Erzurum 2023: 17% no celular (nota 01; RUA REAL)', 'ESCOLHA DO PROJETO dentro da faixa medida'],
    ['Quando o distraído volta a olhar a rua', 'lognormal, mediana 2,25 s, sigma 0,5, contado do verde; só atrasa se o carro da frente já andou', 'ajustado: 1 distraído nas posições 1 a 5 soma 0,6 a 0,95 s ao tempo perdido (Arlington 2022); nas posições 4 a 10 quase nada (Dammam 2021) (nota 01; RUA REAL)', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Reação com aviso no celular', 'ao verde: mediana 0,8 s; ao carro da frente: igual ao atento; sem distração', 'um teste de tela daria 0,66 s (Kuźmiński 2020, nota 01; TESTE DE TELA); medição em rua NÃO ENCONTRADO. Que o app tire a distração é HIPÓTESE', 'ESCOLHA DO PROJETO (conservadora)'],
    ['Atraso do aviso do verde', 'nenhum no padrão (caso ideal); 0 a 4 s na tabela de sensibilidade', 'Hamburgo, 11/12/2026: mediana de 2,0 s da troca do sinal até a mensagem chegar (docs/dados/hamburgo.md; CONFIRMADO, teste próprio)', 'ESCOLHA DO PROJETO'],
    ['Latência de rede', '0,2 s', 'sem fonte conferida', 'ESCOLHA DO PROJETO'],
    ['Reação de máquina (sensor)', '0,3 s; percebe 0,1 m/s ou 0,05 m andados', 'sem fonte conferida; Fuzhou 2026 supõe 0,3 a 0,5 s para autônomo, sem medir (nota 01)', 'ESCOLHA DO PROJETO'],
    ['Intervalo de tempo do CACC (Tc)', '0,7 s', 'PATH 2018: CACC baixa o intervalo de cerca de 1,4 s para cerca de 0,7 s (SIMULAÇÃO); Milanés e Shladover 2014: 0,6 s (RUA REAL, teste controlado); PATH 2009 oferece 0,6 a 1,1 s (nota 10)', 'ESCOLHA DO PROJETO dentro da faixa publicada'],
    ['Intervalo do automatizado sem rede', '1,0 s', 'o CACC do SUMO usa 1,0 s quando cai para ACC (nota 10)', 'CONFIRMADO (texto) na nota 10'],
    ['Aceleração máxima do conectado', 'igual à do humano (2,0 m/s²)', 'para o ganho vir só da reação e do intervalo; testado: nenhum conectado passa de 2,0 m/s²', 'ESCOLHA DO PROJETO'],
    ['Reações de Fortaleza (opção, desligada)', 'lognormal: 1º da fila mediana 1,72 s, sigma 0,45 (média 1,9 s, desvio 0,9 s); seguintes mediana 1,29 s, sigma 0,55 (média 1,5 s, desvio 0,9 s); troca só a reação do humano, a distração continua', 'Pedrosa, dissertação UFC, 2025, Tabela 2 (p. 21), citando Fontes et al. (2022), vídeos da prefeitura de Fortaleza (RUA REAL); o original de Fontes não foi lido (docs/dados/reacoes-fortaleza.md)', 'CONFIRMADO (texto) a média e o desvio; mediana e sigma são INFERÊNCIA (conversão)'],
    ['Moto na fila (opção, desligada)', '2,2 m de comprimento; o carro logo atrás da moto ganha de 0,3 a 0,7 s a mais (uniforme) na reação; a moto não tem aviso nem conexão', 'Torquato et al., Transportes 28(5), 2020 (ANPET), Fortaleza: moto à frente soma de 0,3 a 0,7 s ao tempo perdido (notas 01 e 10; RUA REAL)', 'CONFIRMADO (texto) a faixa; o comprimento e a regra são ESCOLHA DO PROJETO'],
    ['Autônomo sem conexão (opção, desligada)', 'só sensor, sem rede: reação ao verde 1,01 s; ao carro da frente 1,82 s; 5,2 m parado; anda como o automatizado sem rede (T 1,0 s)', 'Waymo Open Dataset: Wang, Farah, Yu, Qiu e van Arem 2023, Transportation Research Record 2677(11), Tabelas 4 e 5 (médias; RUA REAL)', 'CONFIRMADO (texto) as reações e os 5,2 m; o resto é ESCOLHA DO PROJETO'],
    ['Lei do CACC','aceleração da cabeça do pelotão (com 0,2 s de atraso) + 0,45 1/s² x erro de distância + 0,9 1/s x diferença de velocidade; nunca acelera mais que um IDM de proteção (T 0,5 s, s0 1,0 m)', 'forma diferente da de Milanés e Shladover 2014 (kp 0,45 e kd 0,25 numa lei de velocidade; nota 10); os ganhos daqui não têm fonte', 'ESCOLHA DO PROJETO'],
    ['Anel: carros e tamanho', '22 carros, 230 m', 'Sugiyama et al. 2008 (nota 03; PISTA OU ANEL DE TESTE)', 'CONFIRMADO (texto) na nota 03'],
    ['Anel: v0', '50 km/h', 'igual ao urbano; em Sugiyama 2008, fora do aglomerado os carros andavam a cerca de 40 km/h (nota 03)', 'ESCOLHA DO PROJETO'],
    ['Anel: T, a, b, s0', '1,0 s; 2,0 m/s²; 1,5 m/s²; 1,5 m', 'T ajustado para o anel de Stern (21 carros, 260 m) dar velocidade média e desvio perto do teste A de 2018 (nota 03); b e T iguais ao "típico de estrada" do Flow (nota 10); a e s0 iguais ao urbano', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Anel: como o motorista enxerga', 'vê o carro da frente com atraso tau e estima onde ele está agora (posição + velocidade x tau)', 'ideia do Human Driver Model (Treiber, Kesting e Helbing 2006; nota 10)', 'ESCOLHA DO PROJETO'],
    ['Anel: atraso de percepção (tau)', '0,4 a 0,8 s (uniforme por motorista)', 'dentro do limite de estabilidade do HDM olhando 1 carro (até 0,8 s; nota 10); ajustado com T para a onda andar perto de 20 km/h para trás', 'ESCOLHA DO PROJETO (ajustado)'],
    ['Anel: ruído de aceleração', 'desvio 0,3 m/s², renovado a cada 0,5 s', 'o Flow usa ruído N(0; 0,2) (nota 10)', 'ESCOLHA DO PROJETO'],
    ['Amortecedor', 'alvo = média da própria velocidade em 38 s + até 1 m/s quando o espaço à frente vai de 7 m a 30 m; ganho 0,1 1/s; IDM de proteção com T 0,6 s e s0 1,5 m', 'janela, 7 m, 30 m e 1 m/s são do "PI com saturação" de Stern et al. 2018 (nota 10, CONFIRMADO (texto)); a lei que persegue o alvo é simplificada', 'ESCOLHA DO PROJETO (a lei); CONFIRMADO (texto) nos números do alvo']
  ];

  // ------------------------------------------------------------------ utilidades

  function copiar(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function mesclar(base, extra) {
    var saida = copiar(base);
    if (!extra) return saida;
    Object.keys(extra).forEach(function (k) {
      var v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && saida[k] && typeof saida[k] === 'object') {
        saida[k] = mesclar(saida[k], v);
      } else if (v !== undefined) {
        saida[k] = v;
      }
    });
    return saida;
  }

  function arred(x, casas) {
    if (x === null || x === undefined) return null;
    var f = Math.pow(10, casas);
    return Math.round(x * f) / f;
  }

  // Conta paradas numa série de velocidades, com histerese: uma parada começa quando a
  // velocidade cai abaixo de `abaixo` e só termina quando passa de `acima`.
  function contarParadas(serie, abaixo, acima) {
    var n = 0;
    var andando = serie.length ? serie[0] >= abaixo : true;
    for (var i = 0; i < serie.length; i++) {
      if (andando && serie[i] < abaixo) { n += 1; andando = false; }
      else if (!andando && serie[i] > acima) andando = true;
    }
    return n;
  }

  // ------------------------------------------------------------------ IDM

  // Aceleração do IDM.
  //   v: velocidade própria; vLider: velocidade do carro da frente (null = ninguém à frente);
  //   s: distância entre para-choques (Infinity = ninguém à frente); p: {v0, T, a, b, delta, s0}.
  function aceleracaoIDM(v, vLider, s, p) {
    var livre = 1 - Math.pow(v / p.v0, p.delta);
    if (vLider === null || vLider === undefined || !isFinite(s)) return p.a * livre;
    var dv = v - vLider;
    var sEstrela = p.s0 + Math.max(0, v * p.T + (v * dv) / (2 * Math.sqrt(p.a * p.b)));
    var sUtil = Math.max(s, 0.01);
    return p.a * (livre - Math.pow(sEstrela / sUtil, 2));
  }

  // Avanço balístico: x += v·dt + a·dt²/2; v = max(0, v + a·dt). Se a velocidade zeraria
  // no meio do passo, o carro para exatamente ali (sem andar para trás).
  function passoBalistico(x, v, a, dt) {
    var vNova = v + a * dt;
    if (vNova < 0) {
      return { x: a < 0 ? x + (-v * v) / (2 * a) : x, v: 0 };
    }
    return { x: x + v * dt + 0.5 * a * dt * dt, v: vNova };
  }

  // ------------------------------------------------------------------ cenário SEMÁFORO

  function criarSemaforo(opcoes) {
    opcoes = opcoes || {};
    var P = mesclar(PARAMETROS_PADRAO, opcoes.parametros);
    var S = P.semaforo;
    var semente = opcoes.semente === undefined ? 1 : opcoes.semente;
    var N = opcoes.N || S.N;
    var verde = opcoes.verde === undefined ? S.verde : opcoes.verde;
    var amarelo = opcoes.amarelo === undefined ? S.amarelo : opcoes.amarelo;
    var dt = opcoes.dt || S.dt;
    var amostrarCada = opcoes.amostrarCada === undefined ? S.amostrarCada : opcoes.amostrarCada;
    var fracaoConectados = opcoes.fracaoConectados || 0;
    var fracaoAviso = opcoes.fracaoAviso || 0;
    // Autônomo sem conexão (só sensor, reações da Waymo). Fração dos carros (as motos ficam de fora).
    var fracaoAutonomos = opcoes.fracaoAutonomos || 0;
    // Motos na fila: fração dos veículos. A moto é curta e o carro logo atrás dela demora mais para sair.
    var fracaoMotos = opcoes.fracaoMotos || 0;
    // De onde vêm as reações do humano: 'ngsim' (padrão, ajustadas com as medições da nota 01) ou 'fortaleza'.
    var reacoes = opcoes.reacoes === undefined ? 'ngsim' : opcoes.reacoes;
    if (reacoes !== 'ngsim' && reacoes !== 'fortaleza') throw new Error("reacoes precisa ser 'ngsim' ou 'fortaleza'");
    var R = reacoes === 'fortaleza' ? P.reacaoFortaleza : P.reacao;
    var fracaoDistraidos = opcoes.fracaoDistraidos === undefined ? P.distracao.fracao : opcoes.fracaoDistraidos;
    // Lista de posições (0 = 1º da fila) forçadas como distraídas; as outras ficam atentas. Para testes e calibração.
    var forcados = Array.isArray(opcoes.distraidos) ? opcoes.distraidos : null;
    // Atraso do aviso do verde (s). null = ideal, na hora e também para o carro da frente.
    var atrasoAviso = opcoes.atrasoAviso === undefined ? P.aviso.atraso : opcoes.atrasoAviso;
    if (atrasoAviso !== null && !(atrasoAviso >= 0)) throw new Error('atrasoAviso precisa ser null ou um número >= 0');
    // Regra de segurança do cruzamento (nota 23): o 1º da fila não recebe ajuda e vê o verde sozinho.
    var primeiroSemAjuda = !!opcoes.primeiroSemAjuda;
    // Outra regra: o 1º recebe ajuda, mas não arranca antes de `esperaMinimaPrimeiro` segundos do verde.
    var esperaMinimaPrimeiro = opcoes.esperaMinimaPrimeiro || 0;
    // Posições paradas (para-choque dianteiro, metros, negativas) vindas de uma fila real. Sem elas, 6 m entre frentes.
    var posicoes = Array.isArray(opcoes.posicoes) ? opcoes.posicoes : null;
    // Rua da frente cheia: true usa P.ruaCheia; um objeto troca espaco e/ou velocidade.
    var ruaCheia = opcoes.ruaCheia ? mesclar(P.ruaCheia, opcoes.ruaCheia === true ? {} : opcoes.ruaCheia) : null;
    var L = P.geometria.comprimento;
    var s0 = P.geometria.s0;
    var tFim = verde + amarelo;
    var passosTotais = Math.round(tFim / dt);
    var passosAmostra = amostrarCada > 0 ? Math.max(1, Math.round(amostrarCada / dt)) : 0;

    var pHumano = mesclar(P.humano, { s0: s0 });
    var aCon = P.conectado.a === null ? P.humano.a : P.conectado.a;
    var pSemRede = mesclar(pHumano, { T: P.conectado.TSemRede, a: aCon });
    var pCabeca = mesclar(pHumano, { a: aCon }); // conectado na frente da fila, estrada livre
    var pSeguranca = mesclar(pHumano, { T: P.conectado.seguranca.T, s0: P.conectado.seguranca.s0, a: aCon });
    // Autônomo sem conexão: anda como o automatizado sem rede, mas para mais longe do carro da frente (Waymo).
    var pAutonomo = mesclar(pSemRede, { s0: P.autonomo.s0 });

    // Motorista de base: depende só da semente (mesmo carro, mesmo motorista em qualquer mistura).
    var gMot = criarAleatorio(subSemente(semente, 1));
    // Equipamento: outro fluxo. Ordem embaralhada fixa: os conectados de 25% estão entre os de 50%.
    var gTipo = criarAleatorio(subSemente(semente, 2));

    var i;
    // Motos: fluxo próprio, só sorteado com motos ligadas (sem motos, os outros sorteios não mudam).
    var ehMoto = new Array(N);
    var atrasoMoto = new Array(N);
    for (i = 0; i < N; i++) { ehMoto[i] = false; atrasoMoto[i] = 0; }
    if (fracaoMotos > 0) {
      var gMoto = criarAleatorio(subSemente(semente, 3));
      var ordemMoto = [];
      for (i = 0; i < N; i++) ordemMoto.push(i);
      for (i = N - 1; i > 0; i--) {
        var jm = Math.floor(gMoto.uniforme() * (i + 1));
        var tm = ordemMoto[i];
        ordemMoto[i] = ordemMoto[jm];
        ordemMoto[jm] = tm;
      }
      var nMotos = Math.min(N, Math.round(fracaoMotos * N));
      for (i = 0; i < nMotos; i++) ehMoto[ordemMoto[i]] = true;
      // O carro logo atrás de uma moto ganha um atraso extra (Torquato et al. 2020). Moto atrás de moto, não.
      var faixaMoto = P.moto.atrasoExtra;
      for (i = 1; i < N; i++) {
        var uMoto = gMoto.uniforme();
        if (ehMoto[i - 1] && !ehMoto[i]) atrasoMoto[i] = faixaMoto[0] + (faixaMoto[1] - faixaMoto[0]) * uMoto;
      }
    }

    // Equipamento só nos carros; a moto fica 'humano' (sem aviso nem conexão). Sem motos, igual a antes.
    var ordem = [];
    for (i = 0; i < N; i++) ordem.push(i);
    for (i = N - 1; i > 0; i--) {
      var j = Math.floor(gTipo.uniforme() * (i + 1));
      var tmp = ordem[i];
      ordem[i] = ordem[j];
      ordem[j] = tmp;
    }
    var ordemCarros = ordem.filter(function (q) { return !ehMoto[q]; });
    var nCarros = ordemCarros.length;
    var nCon = Math.round(fracaoConectados * nCarros);
    var nAviso = Math.round(fracaoAviso * (nCarros - nCon));
    var nAuto = Math.min(nCarros - nCon - nAviso, Math.round(fracaoAutonomos * nCarros));
    var tipos = new Array(N);
    for (i = 0; i < N; i++) tipos[i] = 'humano';
    for (i = 0; i < nCarros; i++) {
      tipos[ordemCarros[i]] = i < nCon ? 'conectado' : i < nCon + nAviso ? 'aviso' : i < nCon + nAviso + nAuto ? 'autonomo' : 'humano';
    }
    // O autônomo já vê o verde sozinho; a regra só tira a ajuda (aviso ou rede) do 1º da fila.
    if (primeiroSemAjuda && N > 0 && tipos[0] !== 'autonomo') tipos[0] = 'humano';

    var comprimentos = [];
    for (i = 0; i < N; i++) comprimentos.push(ehMoto[i] ? P.moto.comprimento : L);
    var xParado = [];
    var desvio = 0; // quanto a fila encurta (motos) ou alonga (autônomos parados mais longe); 0 sem eles
    for (i = 0; i < N; i++) {
      if (i > 0) desvio += (L - comprimentos[i - 1]) - (tipos[i] === 'autonomo' ? P.autonomo.s0 - s0 : 0);
      var xp = posicoes && typeof posicoes[i] === 'number' ? posicoes[i] : -s0 - i * (L + s0) + desvio;
      if (i > 0) xp = Math.min(xp, xParado[i - 1] - comprimentos[i - 1] - 0.5); // nunca encosta no da frente
      xParado.push(xp);
    }

    var carros = [];
    for (i = 0; i < N; i++) {
      var zReacao = gMot.normal();
      var uDistraido = gMot.uniforme();
      var zDistracao = gMot.normal();
      var tipo = tipos[i];
      var distraido = forcados ? forcados.indexOf(i) >= 0 : uDistraido < fracaoDistraidos;
      // Mesmo z para o mesmo motorista: quem é lento no verde também é lento para seguir.
      var fatorVerde = Math.exp(R.sigma * zReacao);
      var fatorSeguidor = Math.exp(R.sigmaSeguidor * zReacao);
      // Distraído (por exemplo, no celular no vermelho): só volta a olhar a rua em `olhaEm`, contado do verde.
      // Se o carro da frente andar antes disso, ele só percebe em `olhaEm`. Se andar depois, não perde nada.
      // Por isso a distração pesa no começo da fila e quase não muda o headway de saturação (nota 01: Dammam 2021).
      var olhaEm = tipo === 'humano' && distraido ? P.distracao.mediana * Math.exp(P.distracao.sigma * zDistracao) : 0;
      var reacao; // reação ao carro da frente
      var reacaoVerde; // reação ao verde (só vale para o primeiro da fila)
      if (tipo === 'humano') {
        reacaoVerde = R.mediana * fatorVerde;
        reacao = R.medianaSeguidor * fatorSeguidor;
      } else if (tipo === 'aviso') {
        // O app avisa o verde e o movimento da frente; o motorista não perde tempo distraído (HIPÓTESE).
        // Para seguir, a reação é a do humano atento (o app não enxerga melhor que o olho).
        reacaoVerde = P.aviso.medianaReacao * fatorVerde;
        reacao = R.medianaSeguidor * fatorSeguidor;
        if (atrasoAviso !== null) {
          // Aviso que chega tarde: vale o que vier primeiro. O motorista pode ver o verde sozinho, como hoje,
          // ou reagir ao aviso. O distraído volta a olhar a rua quando o aviso toca (HIPÓTESE).
          var olhaSozinho = distraido ? P.distracao.mediana * Math.exp(P.distracao.sigma * zDistracao) : 0;
          olhaEm = Math.min(olhaSozinho, atrasoAviso);
          reacaoVerde = Math.min(olhaSozinho + R.mediana * fatorVerde, atrasoAviso + reacaoVerde) - olhaEm;
        }
      } else if (tipo === 'autonomo') {
        // Autônomo sem conexão: só sensor, com as reações medidas nos robotáxis da Waymo (sem sorteio).
        reacaoVerde = P.autonomo.reacaoVerde;
        reacao = P.autonomo.reacao;
      } else {
        reacaoVerde = P.conectado.latencia;
        reacao = P.conectado.reacaoMaquina;
      }
      carros.push({
        indice: i,
        tipo: tipo,
        veiculo: ehMoto[i] ? 'moto' : 'carro',
        comprimento: comprimentos[i],
        atrasoMoto: atrasoMoto[i], // s a mais para sair, se for um carro logo atrás de uma moto
        zReacao: zReacao,
        distraido: tipo === 'humano' && distraido,
        olhaEm: olhaEm,
        reacao: reacao,
        reacaoVerde: reacaoVerde,
        x: xParado[i], // para-choque dianteiro; linha de retenção em x = 0
        x0: xParado[i],
        v: 0,
        a: 0,
        // modo: 'espera' (parado, freio pisado), 'idm', 'semRede' (automatizado sem rede), 'cacc', 'autonomo'
        modo: 'espera',
        tArranque: null, // instante programado para soltar o freio
        inicio: null, // instante em que começou a andar (velocidade passou de 0,01 m/s)
        cruzou: null,
        cabeca: null // índice do carro que lidera o pelotão conectado (CACC)
      });
    }

    // Papéis dos conectados: pelotão = sequência de conectados; a cabeça é o primeiro.
    for (i = 0; i < N; i++) {
      var c = carros[i];
      if (c.tipo !== 'conectado') continue;
      if (i > 0 && carros[i - 1].tipo === 'conectado') {
        c.cabeca = carros[i - 1].cabeca;
        c.modo = 'cacc'; // fica parado até o pelotão andar: erro de distância e antecipação começam em zero
      } else {
        c.cabeca = i;
        if (i === 0) c.tArranque = P.conectado.latencia; // recebe o verde pela rede
      }
    }
    if (carros[0].tipo !== 'conectado') carros[0].tArranque = carros[0].olhaEm + carros[0].reacaoVerde; // humano ou aviso vê o verde
    if (esperaMinimaPrimeiro > 0 && (carros[0].tipo === 'conectado' || carros[0].tipo === 'aviso')) carros[0].tArranque = Math.max(carros[0].tArranque, esperaMinimaPrimeiro);

    // Histórico do comando de aceleração das cabeças, para a antecipação com latência.
    var passosLatencia = Math.max(0, Math.round(P.conectado.latencia / dt));
    var historicoComando = {};
    carros.forEach(function (c) {
      if (c.tipo === 'conectado' && c.cabeca === c.indice) historicoComando[c.indice] = [];
    });

    var k = 0; // passos dados
    var trajetorias = [];
    var tempoParado = 0;

    function amostrar() {
      trajetorias.push({
        t: arred(k * dt, 3),
        x: carros.map(function (c) { return arred(c.x, 3); }),
        v: carros.map(function (c) { return arred(c.v, 3); })
      });
    }
    if (passosAmostra) amostrar();

    function comandoAtrasado(cabeca) {
      var h = historicoComando[cabeca];
      var idx = h.length - 1 - passosLatencia;
      return idx >= 0 ? h[idx] : 0;
    }

    function umPasso() {
      var t = k * dt;
      var acel = new Array(N);
      var idx;

      // 1) Gatilhos de arranque (o que cada um percebe no início do passo).
      for (idx = 0; idx < N; idx++) {
        var c = carros[idx];
        if (c.modo !== 'espera' || c.tArranque !== null) continue;
        var frente = carros[idx - 1];
        if (!frente) continue;
        var andou = frente.x - frente.x0;
        if (c.tipo === 'conectado' || c.tipo === 'autonomo') {
          if (frente.v > P.conectado.sensorVelocidade || andou > 0.05) c.tArranque = t + c.reacao;
        } else if (andou > P.percepcao.deslocamento || frente.v > P.percepcao.velocidade) {
          c.tArranque = Math.max(t, c.olhaEm) + c.reacao + c.atrasoMoto;
        }
      }

      // 2) Solta o freio de quem chegou a hora.
      for (idx = 0; idx < N; idx++) {
        var cc = carros[idx];
        if (cc.modo === 'espera' && cc.tArranque !== null && t >= cc.tArranque - 1e-9) {
          if (cc.tipo === 'conectado') cc.modo = idx === 0 ? 'cabecaLivre' : 'semRede';
          else if (cc.tipo === 'autonomo') cc.modo = 'autonomo';
          else cc.modo = 'idm';
        }
      }

      // 3) Acelerações.
      for (idx = 0; idx < N; idx++) {
        var car = carros[idx];
        var lider = carros[idx - 1];
        if (!lider && ruaCheia) lider = { x: ruaCheia.espaco + ruaCheia.velocidade * t + L, v: ruaCheia.velocidade };
        var s = lider ? lider.x - (lider.comprimento || L) - car.x : Infinity;
        var vL = lider ? lider.v : null;
        var a = 0;
        if (car.modo === 'espera') {
          a = 0;
        } else if (car.modo === 'idm') {
          a = aceleracaoIDM(car.v, vL, s, pHumano);
        } else if (car.modo === 'cabecaLivre') {
          a = aceleracaoIDM(car.v, vL, s, pCabeca);
        } else if (car.modo === 'semRede') {
          a = aceleracaoIDM(car.v, vL, s, pSemRede);
        } else if (car.modo === 'autonomo') {
          a = aceleracaoIDM(car.v, vL, s, pAutonomo);
        } else if (car.modo === 'cacc') {
          var antecipa = comandoAtrasado(car.cabeca);
          var erro = s - (s0 + P.conectado.Tc * car.v);
          var aCacc = antecipa + P.conectado.kDistancia * erro + P.conectado.kVelocidade * (vL - car.v);
          var aSeg = aceleracaoIDM(car.v, vL, s, pSeguranca);
          a = Math.min(aCacc, aSeg, aCon);
          // Ninguém sai antes do carro da frente, mesmo com folga grande na fila.
          if (car.inicio === null && lider.inicio === null) a = Math.min(a, Math.max(0, acel[idx - 1]));
        }
        acel[idx] = a;
      }

      // 4) Guarda o comando das cabeças (a cabeça parada manda 0).
      Object.keys(historicoComando).forEach(function (ci) {
        var cab = carros[ci];
        historicoComando[ci].push(cab.modo === 'espera' ? 0 : acel[ci]);
      });

      // 5) Integra e registra.
      for (idx = 0; idx < N; idx++) {
        var cx = carros[idx];
        var xAntes = cx.x;
        var novo = passoBalistico(cx.x, cx.v, acel[idx], dt);
        cx.x = novo.x;
        cx.v = novo.v;
        cx.a = acel[idx];
        if (cx.inicio === null && cx.v > 0.01) cx.inicio = arred(t, 3);
        if (cx.cruzou === null && xAntes < 0 && cx.x >= 0) {
          // instante exato por interpolação linear dentro do passo
          var frac = (0 - xAntes) / (cx.x - xAntes);
          cx.cruzou = arred(t + frac * dt, 3);
        }
        if (cx.v < 0.1) tempoParado += dt;
      }
      k += 1;
      if (passosAmostra && k % passosAmostra === 0) amostrar();
    }

    function resultado() {
      var lista = carros.map(function (c) {
        return {
          tipo: c.tipo,
          veiculo: c.veiculo,
          distraido: c.distraido,
          olhaEm: c.distraido ? arred(c.olhaEm, 3) : null,
          zReacao: c.zReacao,
          reacao: arred(c.indice === 0 ? c.reacaoVerde : c.reacao, 3),
          inicio: c.inicio,
          cruzou: c.cruzou !== null && c.cruzou <= tFim ? c.cruzou : null
        };
      });
      var cruzaram = lista.filter(function (c) { return c.cruzou !== null; }).length;
      // headway de saturação: média das diferenças entre cruzamentos, do 5º carro em diante
      var difs = [];
      for (var n = 4; n < lista.length; n++) {
        if (lista[n].cruzou !== null && lista[n - 1].cruzou !== null) difs.push(lista[n].cruzou - lista[n - 1].cruzou);
      }
      var headway = difs.length
        ? arred(difs.reduce(function (a, b) { return a + b; }, 0) / difs.length, 4)
        : null;
      return {
        aviso: AVISO,
        semente: semente,
        fracaoConectados: fracaoConectados,
        fracaoAviso: fracaoAviso,
        fracaoAutonomos: fracaoAutonomos,
        fracaoMotos: fracaoMotos,
        reacoes: reacoes,
        atrasoAviso: atrasoAviso,
        fracaoDistraidos: fracaoDistraidos,
        verde: verde,
        amarelo: amarelo,
        ruaCheia: ruaCheia,
        carros: lista,
        cruzaram: cruzaram,
        headwaySaturacao: headway,
        atrasoLargada10: lista.length >= 10 ? lista[9].inicio : null,
        tempoParadoTotal: arred(tempoParado, 2),
        trajetorias: trajetorias
      };
    }

    var sim = {
      carros: carros,
      get t() { return arred(k * dt, 9); },
      dt: dt,
      tFim: tFim,
      // passo(): um passo de dt. passo(segundos): avança esse tempo (sem passar do fim).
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

  function simularSemaforo(opcoes) {
    var sim = criarSemaforo(opcoes);
    while (!sim.terminou()) sim.passo();
    return sim.resultado();
  }

  // ------------------------------------------------------------------ tempo perdido no horário de pico

  // Quanto tempo você espera num semáforo de pico, chegando no começo do vermelho atrás de `carrosAFrente`
  // carros, e quanto isso soma no ano. Para cada fila sorteada: passam `c` carros por verde; você é o
  // (k+1)º, então sai no ciclo n = teto((k+1)/c), na posição j = k+1 − (n−1)·c daquele verde.
  // Espera = vermelho + (n−1)·ciclo + instante em que o j-ésimo passa a linha no verde simulado.
  // Simplificação: cada ciclo repete a mesma largada (mesmos motoristas, fila parada no começo do verde).
  function opcoesDoPico(opcoes) {
    var P = mesclar(PARAMETROS_PADRAO, opcoes.parametros);
    var Q = mesclar(P.pico, {
      ciclo: opcoes.ciclo, carrosAFrente: opcoes.carrosAFrente, sinais: opcoes.sinais,
      viagensPorDia: opcoes.viagensPorDia, diasPorAno: opcoes.diasPorAno, sorteios: opcoes.sorteios, N: opcoes.N
    });
    Q.verde = opcoes.verde === undefined ? P.semaforo.verde : opcoes.verde;
    Q.amarelo = opcoes.amarelo === undefined ? P.semaforo.amarelo : opcoes.amarelo;
    return Q;
  }

  // As filas sorteadas de um cenário: quantos passam por verde e quando cada um passa a linha.
  // Não depende do ciclo, de quantos carros estão à frente nem do trajeto: a página sorteia uma vez só.
  function sortearFilasDoPico(opcoes) {
    opcoes = opcoes || {};
    var Q = opcoesDoPico(opcoes);
    var sementeBase = opcoes.semente === undefined ? 1000 : opcoes.semente;
    var filas = [];
    for (var s = 1; s <= Q.sorteios; s++) {
      var r = simularSemaforo(mesclar(opcoes.cenario || {}, {
        semente: sementeBase + s, N: Q.N, verde: Q.verde, amarelo: Q.amarelo, amostrarCada: 0,
        ruaCheia: opcoes.ruaCheia || undefined, parametros: opcoes.parametros
      }));
      var cruzou = [];
      for (var i = 0; i < r.cruzaram; i++) cruzou.push(r.carros[i].cruzou);
      filas.push({ cruzaram: r.cruzaram, cruzou: cruzou });
    }
    return filas;
  }

  function tempoNoPico(opcoes) {
    opcoes = opcoes || {};
    var Q = opcoesDoPico(opcoes);
    var vermelho = Q.ciclo - Q.verde - Q.amarelo;
    if (!(vermelho >= 0)) throw new Error('ciclo menor que verde + amarelo');
    var filas = opcoes.filas || sortearFilasDoPico(opcoes);
    var posicao = Q.carrosAFrente + 1;
    var somaEspera = 0, somaCiclos = 0, somaPassam = 0, n = 0;
    for (var s = 0; s < filas.length; s++) {
      var c = filas[s].cruzaram;
      if (c < 1) continue; // ninguém passou: a fila não anda (não entra na média)
      var ciclos = Math.ceil(posicao / c);
      var j = posicao - (ciclos - 1) * c;
      somaEspera += vermelho + (ciclos - 1) * Q.ciclo + filas[s].cruzou[j - 1];
      somaCiclos += ciclos;
      somaPassam += c;
      n += 1;
    }
    var espera = n ? somaEspera / n : null;
    var porVerde = n ? somaPassam / n : 0;
    return {
      aviso: AVISO,
      cenario: opcoes.cenario || {},
      ruaCheia: !!opcoes.ruaCheia,
      ciclo: Q.ciclo,
      vermelho: vermelho,
      carrosAFrente: Q.carrosAFrente,
      sinais: Q.sinais,
      sorteiosValidos: n,
      carrosNaFilaSimulada: Q.N,
      porVerde: arred(porVerde, 3),
      carrosPorHora: arred(porVerde * 3600 / Q.ciclo, 3),
      ciclosMedia: n ? arred(somaCiclos / n, 3) : null,
      esperaPorSinal: espera === null ? null : arred(espera, 3),
      minutosPorDia: espera === null ? null : arred(espera * Q.sinais * Q.viagensPorDia / 60, 3),
      horasPorAno: espera === null ? null : arred(espera * Q.sinais * Q.viagensPorDia * Q.diasPorAno / 3600, 3)
    };
  }

  // Média de tempoNoPico nas filas de carrosAFrente − margem a carrosAFrente + margem (sem passar de 0 para baixo).
  // É o número para mostrar: não depende de a fila escolhida cair logo antes ou logo depois de um salto.
  function tempoNoPicoMedio(opcoes) {
    opcoes = opcoes || {};
    var Q = opcoesDoPico(opcoes);
    var margem = opcoes.margem === undefined ? Q.margem : opcoes.margem;
    var de = Math.max(0, Q.carrosAFrente - margem), ate = Q.carrosAFrente + margem;
    var filas = opcoes.filas || sortearFilasDoPico(opcoes);
    var porFila = [];
    for (var q = de; q <= ate; q++) porFila.push(tempoNoPico(Object.assign({}, opcoes, { filas: filas, carrosAFrente: q })));
    var saida = Object.assign({}, porFila[0], { carrosAFrente: Q.carrosAFrente, faixaCarros: [de, ate], porFila: porFila });
    ['ciclosMedia', 'esperaPorSinal', 'minutosPorDia', 'horasPorAno'].forEach(function (k) {
      saida[k] = porFila[0][k] === null ? null
        : arred(porFila.reduce(function (s, r) { return s + r[k]; }, 0) / porFila.length, 3);
    });
    return saida;
  }

  // ------------------------------------------------------------------ cenário CRUZAMENTO (duas vias)

  // Só o 1º carro de A encontra quem avançou o vermelho de B (os de trás chegam bem depois).
  // Instante 0 = verde de A. O vermelho de B começou em −vermelhoGeral.
  function simularCruzamento(opcoes) {
    opcoes = opcoes || {};
    var P = mesclar(PARAMETROS_PADRAO, opcoes.parametros);
    var C = P.cruzamento;
    var L = P.geometria.comprimento;
    var base = mesclar(opcoes, { amostrarCada: 0 });
    var sim = criarSemaforo(base);
    var c0 = sim.carros[0];
    var dA = C.distanciaA, fimA = C.distanciaA + C.larguraFaixaB + L;
    var entra = null, sai = null, xAntes = c0.x;
    while (!sim.terminou() && sai === null) {
      var t0 = sim.t;
      sim.passo();
      if (entra === null && xAntes < dA && c0.x >= dA) entra = t0 + sim.dt * (dA - xAntes) / (c0.x - xAntes);
      if (sai === null && xAntes < fimA && c0.x >= fimA) sai = t0 + sim.dt * (fimA - xAntes) / (c0.x - xAntes);
      xAntes = c0.x;
    }
    while (!sim.terminou()) sim.passo();
    var r = sim.resultado();
    var v = C.velocidadeAvanco, R = C.vermelhoGeral, m = C.mediaAvanco, lim = C.limiteConflito;
    var bEntra = C.distanciaB / v, bSai = (C.distanciaB + C.larguraFaixaA + L) / v;
    var saida = {
      aviso: AVISO,
      semente: r.semente,
      primeiroSemAjuda: !!opcoes.primeiroSemAjuda,
      primeiro: { tipo: r.carros[0].tipo, reacao: r.carros[0].reacao, entra: entra, sai: sai },
      avanco: { entraDepoisDoInicio: bEntra, saiDepoisDoInicio: bSai },
      cruzaram: r.cruzaram,
      carros: r.carros
    };
    if (entra === null || sai === null) {
      saida.probConflito = 0;
      return saida;
    }
    // Conflito grave: as janelas na área, alargadas pelo limite, se tocam. u = instante em que B passa a linha,
    // contado do início do vermelho. Intervalo de u com conflito: (u1, u2).
    var u1 = Math.max(0, entra - lim + R - bSai);
    var u2 = Math.max(0, sai + lim + R - bEntra);
    saida.uConflito = [u1, u2];
    saida.probConflito = Math.exp(-u1 / m) - Math.exp(-u2 / m);
    if (opcoes.avancoEm !== undefined) {
      var u = opcoes.avancoEm;
      var tbE = -R + u + bEntra, tbS = -R + u + bSai;
      saida.avanco.passaLinha = -R + u;
      saida.avanco.entra = tbE;
      saida.avanco.sai = tbS;
      // PET: de quem sai da área até o outro entrar (0 se as janelas se sobrepõem).
      saida.pet = Math.max(0, Math.max(entra - tbS, tbE - sai));
      saida.conflito = saida.pet < lim;
    }
    return saida;
  }

  // ------------------------------------------------------------------ cenário ANEL

  function criarAnel(opcoes) {
    opcoes = opcoes || {};
    var P = mesclar(PARAMETROS_PADRAO, opcoes.parametros);
    var A = P.anel;
    var semente = opcoes.semente === undefined ? 1 : opcoes.semente;
    var N = opcoes.N || A.N;
    var Lanel = opcoes.L || A.L;
    var dt = opcoes.dt || A.dt;
    var duracao = opcoes.duracao === undefined ? A.duracao : opcoes.duracao;
    var aquecimento = opcoes.aquecimento === undefined ? Math.min(A.aquecimento, duracao / 2) : opcoes.aquecimento;
    var amostrarCada = opcoes.amostrarCada === undefined ? A.amostrarCada : opcoes.amostrarCada;
    var nAmort = opcoes.amortecedores === undefined ? A.amortecedores : opcoes.amortecedores;
    var C = P.geometria.comprimento;
    var pIDM = { v0: A.v0, T: A.T, a: A.a, b: A.b, delta: A.delta, s0: A.s0 };
    var pSeg = mesclar(pIDM, { T: A.amortecedor.T, s0: A.amortecedor.s0 });
    var passosTotais = Math.round(duracao / dt);
    var passosAquec = Math.round(aquecimento / dt);
    var passosAmostra = amostrarCada > 0 ? Math.max(1, Math.round(amostrarCada / dt)) : 0;
    var passosRuido = Math.max(1, Math.round(A.tempoRuido / dt));
    var passosJanela = Math.max(1, Math.round(A.amortecedor.janela / dt));

    var gMot = criarAleatorio(subSemente(semente, 11));
    var gRuido = criarAleatorio(subSemente(semente, 12));

    // Velocidade de equilíbrio para o espaçamento uniforme (bisseção na aceleração do IDM).
    var gapUniforme = Lanel / N - C;
    var lo = 0, hi = A.v0;
    for (var it = 0; it < 60; it++) {
      var meio = (lo + hi) / 2;
      if (aceleracaoIDM(meio, meio, gapUniforme, pIDM) > 0) lo = meio; else hi = meio;
    }
    var vEq = lo;

    // Amortecedores espalhados pelo anel; o carro 0 é o primeiro.
    var ehAmort = new Array(N).fill(false);
    for (var m = 0; m < nAmort && m < N; m++) ehAmort[Math.floor((m * N) / Math.max(1, nAmort))] = true;

    var carros = [];
    var i;
    for (i = 0; i < N; i++) {
      var tau = A.tauMin + (A.tauMax - A.tauMin) * gMot.uniforme();
      var jitter = (gMot.uniforme() - 0.5) * 0.2; // ±0,1 m
      var xi = (i * Lanel) / N + jitter;
      carros.push({
        indice: i,
        tipo: ehAmort[i] ? 'amortecedor' : 'humano',
        tau: tau,
        atraso: Math.max(1, Math.round(tau / dt)),
        dist: xi, // posição desenrolada (distância total)
        x: ((xi % Lanel) + Lanel) % Lanel,
        v: vEq,
        a: 0,
        ruido: 0,
        somaJanela: 0,
        janela: [],
        andando: vEq >= A.paradaAbaixoDe
      });
    }

    // Histórico de (posição desenrolada, velocidade) para a percepção atrasada.
    var tamHist = Math.round(A.tauMax / dt) + 2;
    var hist = carros.map(function (c) {
      var h = [];
      for (var q = 0; q < tamHist; q++) h.push({ d: c.dist, v: c.v });
      return h;
    });
    var cursor = 0;

    function lerAtrasado(idx, atraso) {
      var pos = (cursor - atraso + tamHist * 4) % tamHist;
      return hist[idx][pos];
    }

    var k = 0;
    var velocidades = [];
    var soma = 0, somaQuad = 0, nAmostras = 0, vMin = Infinity;
    var paradas = 0, distMedida = 0, pkeSoma = 0, correcoes = 0;
    // Somas acumuladas passo a passo (desde t = 0), para medir uma janela recente (medidasRecentes).
    var acum = { v: [0], v2: [0], n: [0], paradas: [0], dist: [0], pke: [0] };

    function amostrar() {
      velocidades.push({
        t: arred(k * dt, 3),
        x: carros.map(function (c) { return arred(c.x, 2); }),
        v: carros.map(function (c) { return arred(c.v, 3); })
      });
    }
    if (passosAmostra) amostrar();

    function umPasso() {
      var acel = new Array(N);
      var idx;
      if (k % passosRuido === 0) {
        for (idx = 0; idx < N; idx++) carros[idx].ruido = gRuido.normal(0, A.ruido);
      }
      for (idx = 0; idx < N; idx++) {
        var c = carros[idx];
        var fi = (idx + 1) % N;
        var frente = carros[fi];
        var distAgora = frente.dist - c.dist + (fi === 0 ? Lanel : 0) - C;
        var a;
        if (c.tipo === 'amortecedor') {
          // Alvo = média móvel da própria velocidade + um "alcance" que cresce com o espaço à frente.
          // Sem o alcance, a média escorrega para baixo e o anel inteiro fica mais lento.
          var AM = A.amortecedor;
          var media = c.janela.length ? c.somaJanela / c.janela.length : c.v;
          var folga = Math.min(1, Math.max(0, (distAgora - AM.espacoBaixo) / (AM.espacoAlto - AM.espacoBaixo)));
          var alvo = media + AM.alcance * folga;
          var aCtrl = AM.ganho * (alvo - c.v);
          var aSeg = aceleracaoIDM(c.v, frente.v, distAgora, pSeg);
          a = Math.min(aCtrl, aSeg, A.a);
        } else {
          // humano: enxerga o carro da frente com atraso tau
          var ele = lerAtrasado(fi, c.atraso);
          var volta = fi === 0 ? Lanel : 0;
          var vEu, distVista;
          if (A.percepcao === 'atrasada') {
            var eu = lerAtrasado(idx, c.atraso);
            vEu = eu.v;
            distVista = ele.d - eu.d + volta - C;
          } else if (A.percepcao === 'liderAtrasado') {
            vEu = c.v;
            distVista = ele.d - c.dist + volta - C;
          } else {
            vEu = c.v;
            distVista = ele.d + ele.v * c.tau - c.dist + volta - C;
          }
          a = aceleracaoIDM(vEu, ele.v, distVista, pIDM) + c.ruido;
        }
        acel[idx] = a;
      }
      // Integra.
      for (idx = 0; idx < N; idx++) {
        var cx = carros[idx];
        cx.vAntes = cx.v;
        cx.dAntes = cx.dist;
        var novoA = passoBalistico(cx.dist, cx.v, acel[idx], dt);
        cx.dist = novoA.x;
        cx.v = novoA.v;
        cx.a = acel[idx];
      }
      // Regra anti-sobreposição: ninguém chega a menos de distanciaMinima do carro da frente.
      // Percorre de trás para frente a partir do carro que estiver mais livre.
      for (var rodada = 0; rodada < 2; rodada++) {
        for (idx = 0; idx < N; idx++) {
          var cy = carros[idx];
          var fj = (idx + 1) % N;
          var fr = carros[fj];
          var limite = fr.dist + (fj === 0 ? Lanel : 0) - C - A.distanciaMinima;
          if (cy.dist > limite) {
            correcoes += 1;
            cy.dist = Math.max(limite, cy.dAntes);
            cy.v = Math.min(cy.v, fr.v);
          }
        }
      }
      // Registro, histórico e janela do amortecedor.
      cursor = (cursor + 1) % tamHist;
      var pV = 0, pV2 = 0, pParadas = 0, pDist = 0, pPke = 0;
      for (idx = 0; idx < N; idx++) {
        var cz = carros[idx];
        cz.andou = cz.dist - cz.dAntes;
        cz.x = ((cz.dist % Lanel) + Lanel) % Lanel;
        if (cz.x >= Lanel) cz.x = 0;
        hist[idx][cursor] = { d: cz.dist, v: cz.v };
        if (cz.tipo === 'amortecedor') {
          cz.janela.push(cz.v);
          cz.somaJanela += cz.v;
          if (cz.janela.length > passosJanela) cz.somaJanela -= cz.janela.shift();
        }
        var parou = cz.andando && cz.v < A.paradaAbaixoDe;
        var ganhoKin = Math.max(0, cz.v * cz.v - cz.vAntes * cz.vAntes);
        pV += cz.v;
        pV2 += cz.v * cz.v;
        if (parou) pParadas += 1;
        pDist += Math.max(0, cz.andou);
        pPke += ganhoKin;
        if (k >= passosAquec) {
          soma += cz.v;
          somaQuad += cz.v * cz.v;
          nAmostras += 1;
          if (cz.v < vMin) vMin = cz.v;
          if (parou) paradas += 1;
          distMedida += Math.max(0, cz.andou);
          pkeSoma += ganhoKin;
        }
        if (cz.v < A.paradaAbaixoDe) cz.andando = false;
        else if (cz.v > A.retomadaAcimaDe) cz.andando = true;
      }
      var ultimo = acum.v.length - 1;
      acum.v.push(acum.v[ultimo] + pV);
      acum.v2.push(acum.v2[ultimo] + pV2);
      acum.n.push(acum.n[ultimo] + N);
      acum.paradas.push(acum.paradas[ultimo] + pParadas);
      acum.dist.push(acum.dist[ultimo] + pDist);
      acum.pke.push(acum.pke[ultimo] + pPke);
      k += 1;
      if (passosAmostra && k % passosAmostra === 0) amostrar();
    }

    // Medidas dos últimos `segundos` simulados (ou do que já foi simulado, se for menos).
    // Mesmas contas de resultado(), mas numa janela que anda com o tempo. Para a página.
    function medidasRecentes(segundos) {
      var n = Math.min(k, Math.round(segundos / dt));
      var de = k - n;
      var dif = function (serie) { return serie[k] - serie[de]; };
      var nAm = dif(acum.n);
      var mediaJ = nAm ? dif(acum.v) / nAm : null;
      var desvioJ = nAm ? Math.sqrt(Math.max(0, dif(acum.v2) / nAm - mediaJ * mediaJ)) : null;
      var distJ = dif(acum.dist);
      var paradasJ = dif(acum.paradas);
      return {
        aviso: AVISO,
        segundos: arred(n * dt, 9),
        velocidadeMedia: arred(mediaJ, 4),
        desvioVelocidade: arred(desvioJ, 4),
        paradas: paradasJ,
        paradasPorCarroKm: distJ > 0 ? arred(paradasJ / (distJ / 1000), 4) : null,
        indiceEnergia: distJ > 0 ? arred(dif(acum.pke) / (2 * distJ), 5) : null
      };
    }

    // Liga (n > 0) ou desliga (n = 0) carros amortecedores no meio da simulação.
    // Quem vira amortecedor começa a média móvel do zero, a partir da própria velocidade.
    function definirAmortecedores(n) {
      var marcar = new Array(N).fill(false);
      for (var q = 0; q < n && q < N; q++) marcar[Math.floor((q * N) / Math.max(1, n))] = true;
      carros.forEach(function (c, ic) {
        var novo = marcar[ic] ? 'amortecedor' : 'humano';
        if (novo === 'amortecedor' && c.tipo !== 'amortecedor') { c.janela = []; c.somaJanela = 0; }
        c.tipo = novo;
      });
      nAmort = n;
      return sim;
    }

    function resultado() {
      var mediaV = nAmostras ? soma / nAmostras : null;
      var desvio = nAmostras ? Math.sqrt(Math.max(0, somaQuad / nAmostras - mediaV * mediaV)) : null;
      var km = distMedida / 1000;
      return {
        aviso: AVISO,
        semente: semente,
        amortecedores: nAmort,
        velocidadeEquilibrio: arred(vEq, 4),
        velocidadeMedia: arred(mediaV, 4),
        desvioVelocidade: arred(desvio, 4),
        velocidadeMinima: arred(vMin === Infinity ? null : vMin, 4),
        paradas: paradas,
        paradasPorCarroKm: km > 0 ? arred(paradas / km, 4) : null,
        // Energia cinética positiva (PKE) por distância: soma de aumentos de v² / (2·distância). Índice relativo, não litros.
        indiceEnergia: distMedida > 0 ? arred(pkeSoma / (2 * distMedida), 5) : null,
        distanciaKm: arred(km, 4),
        // Vezes em que a regra anti-sobreposição segurou um carro (o modelo sozinho teria batido).
        correcoesAntiColisao: correcoes,
        velocidades: velocidades
      };
    }

    var sim = {
      carros: carros,
      L: Lanel,
      get t() { return arred(k * dt, 9); },
      dt: dt,
      tFim: duracao,
      passo: function (segundos) {
        var n = segundos === undefined ? 1 : Math.round(segundos / dt);
        for (var q = 0; q < n && k < passosTotais; q++) umPasso();
        return sim;
      },
      terminou: function () { return k >= passosTotais; },
      resultado: resultado,
      medidasRecentes: medidasRecentes,
      definirAmortecedores: definirAmortecedores
    };
    return sim;
  }

  function simularAnel(opcoes) {
    var sim = criarAnel(opcoes);
    while (!sim.terminou()) sim.passo();
    return sim.resultado();
  }

  // Velocidade da onda no anel (m/s; negativa = anda para trás, contra o trânsito).
  // Acompanha a fase do 1º modo de Fourier da velocidade ao longo do anel (onde fica o aglomerado)
  // nas amostras de `resultado.velocidades` a partir de `desde` segundos. Mede bem quando há uma onda dominante.
  function velocidadeOnda(resultado, L, desde) {
    var amostras = resultado.velocidades.filter(function (a) { return a.t >= (desde || 0); });
    if (amostras.length < 2) return null;
    var total = 0, faseAntes = null;
    amostras.forEach(function (a) {
      var re = 0, im = 0;
      for (var i = 0; i < a.x.length; i++) {
        var th = (2 * Math.PI * a.x[i]) / L;
        re += a.v[i] * Math.cos(th);
        im += a.v[i] * Math.sin(th);
      }
      var fase = Math.atan2(im, re);
      if (faseAntes !== null) {
        var d = fase - faseAntes;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        total += d;
      }
      faseAntes = fase;
    });
    var duracao = amostras[amostras.length - 1].t - amostras[0].t;
    return ((total / duracao) * L) / (2 * Math.PI);
  }

  return {
    AVISO: AVISO,
    PARAMETROS_PADRAO: PARAMETROS_PADRAO,
    ORIGEM_PARAMETROS: ORIGEM_PARAMETROS,
    criarAleatorio: criarAleatorio,
    subSemente: subSemente,
    aceleracaoIDM: aceleracaoIDM,
    contarParadas: contarParadas,
    criarSemaforo: criarSemaforo,
    simularSemaforo: simularSemaforo,
    simularCruzamento: simularCruzamento,
    tempoNoPico: tempoNoPico,
    tempoNoPicoMedio: tempoNoPicoMedio,
    sortearFilasDoPico: sortearFilasDoPico,
    criarAnel: criarAnel,
    simularAnel: simularAnel,
    velocidadeOnda: velocidadeOnda
  };
});
