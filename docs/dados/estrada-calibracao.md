## Calibração do modelo da estrada (HDM em anel) contra a I-80

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Gerado por `node analises/estrada_calibracao.js gerar` a partir de `simulador/estrada.js` e de `docs/dados/ngsim-alvos-estrada.json` (gerado por `analises/ngsim_alvos_estrada.py`). Não edite à mão.

Este arquivo é a CALIBRAÇÃO: usa as sementes dela (1 a 40, as da grade, e 7000 a 7299 para a segurança fora da grade). Os números que as telas e os textos citam são os 200 sorteios de "Os números" (sementes 5000 a 5199; `docs/RESULTADOS-NUMEROS.md`, gerado por `node simulador/experimentos-numeros.js`), decisão de 15/12/2026. Por isso a média de hoje daqui difere da citada nas telas: o sorteio dos motoristas pesa muito.

Todos os números de modelo abaixo são de SIMULAÇÃO, não medição. Os alvos são RUA REAL: NGSIM I-80, Emeryville (EUA), 13/04/2005, faixa 3, licença CC BY-SA 3.0. Um trecho de cerca de 500 m nos EUA: não é o Brasil.

### Modelo

HDM (Treiber, Kesting e Helbing, Physica A 360, 2006, arXiv cond-mat/0404736) sobre o IDM, num anel de uma faixa. A antecipação no espaço segue o artigo: soma das interações com os na carros da frente (eq. 13 a 15), com s0 e T divididos por raiz(soma 1/j²) para não mudar o equilíbrio (eq. 18 a 20); a parcela de aproximação não é dividida. CONFIRMADO (texto) no artigo. Diferença declarada (ESCOLHA DO PROJETO): o motorista sabe a própria posição e velocidade agora; o atraso vale para o que ele vê à frente.

| Parâmetro | Valor | Origem |
|---|---|---|
| N | 100 | ESCOLHA DO PROJETO: 100 carros no anel. |
| comprimento | 5,6 | MEDIDO NA I-80: média do comprimento na faixa 3 (5,58 m; NGSIM, 2005). |
| dt | 0,1 | ESCOLHA DO PROJETO: passo de 0,1 s; o artigo do HDM diz que abaixo de 0,2 s o resultado praticamente não muda. Os testes conferem também 0,05 s. |
| aquece | 600 | ESCOLHA DO PROJETO: 10 min antes de medir, para sair da arrumação inicial. |
| mede | 900 | ESCOLHA DO PROJETO: 15 min medidos, como cada período da I-80. |
| idm.v0 | 30 | ESCOLHA DO PROJETO: 30 m/s (108 km/h), perto do limite da I-80 (65 mi/h); quase não pesa no trânsito denso. |
| idm.a | 1,5 | CALIBRADO: 1,5 m/s² na grade, dentro do teto de 1,56 de Kesting e Treiber (2008). O rascunho do HDM usava 1,6 com outra soma da antecipação; com a soma do artigo, 1,6 quase não forma onda. |
| idm.b | 1,5 | PUBLICADO: 1,5 m/s², valor do artigo do HDM (tabela 1). |
| idm.s0 | 3,4 | MEDIDO NA I-80: 3,4 m (3,38), reta da mediana do espaço livre contra a velocidade (5 a 65 km/h), com os ids reusados da base separados (15/12/2026; antes 3,42). |
| idm.T | 1,35 | MEDIDO NA I-80: 1,35 s, mesma reta (docs/dados/ngsim-alvos-estrada.json; antes da separação dos ids reusados, 1,34 s). |
| idm.delta | 4 | PUBLICADO: expoente 4 do IDM (Treiber, Hennecke e Helbing, 2000). |
| idm.sigmaD | 0,4 | CALIBRADO: cada motorista multiplica s0 e T por um fator lognormal de desvio 0,4. |
| reacao.mediana | 1 | CALIBRADO: 1,0 s (o artigo usa de 0 a 2 s). |
| reacao.sigma | 0,2 | CALIBRADO: desvio 0,2 da lognormal do tempo de reação. |
| na | 3 | CALIBRADO: olha 3 carros à frente (o artigo usa de 1 a 7). |
| ruido.Vs | 0,1 | CALIBRADO: 10% de erro no espaço (o dobro dos 5% do artigo; sem fonte própria). |
| ruido.rc | 0,02 | CALIBRADO: 0,02/s de erro no inverso do tempo até a colisão (o dobro dos 0,01/s do artigo). |
| ruido.tauCorr | 20 | PUBLICADO: 20 s de correlação dos erros (artigo do HDM, tabela 1). |
| corteZ | 2 | ESCOLHA DO PROJETO: as lognormais (reação, s0 e T) são cortadas em 2 desvios; sem dado próprio. Ver a cauda medida em docs/dados/estrada-calibracao.md. |
| freioMaximo | 9 | ESCOLHA DO PROJETO: 9 m/s², perto do máximo de um carro em pista seca (ESTIMATIVA). |
| aviso.gatilho | queda | ESCOLHA DO PROJETO: 'queda' (padrão desde 15/12/2026): o aviso dispara quando a velocidade média dos carros à frente cai, como os alertas de fim de fila de verdade (Drivewyze/INRIX, painéis de fim de fila), que usam a lentidão de muitos carros e não a freada de um (INFERÊNCIA, ondas-na-estrada.md). 'freada' é o gatilho antigo (freada forte de um carro), mantido no cenário avisoFreada50. |
| aviso.latencia | 0,5 | ESCOLHA DO PROJETO: 0,5 s entre a freada e o aviso no celular (nota 04: nuvem no Brasil, 150 a 165 ms de ida e volta, mais o app). |
| aviso.reacao | 0,6 | ESCOLHA DO PROJETO: 0,6 s de reação de quem já está atento. |
| aviso.janela | 15 | ESCOLHA DO PROJETO: o motorista fica atento por 15 s depois do aviso. |
| aviso.antecipa | 2 | ESCOLHA DO PROJETO: atento, olha pelo menos 2 carros (com na = 3 não muda nada). |
| aviso.limiar | -3 | ESCOLHA DO PROJETO: só no gatilho 'freada': -3 m/s² de freada efetiva (variação da velocidade no passo); quase não dispara no trânsito denso. |
| aviso.vMinima | 1,3888888888888888 | ESCOLHA DO PROJETO: o app não avisa quem anda a 5 km/h ou menos, e no gatilho 'freada' só conta a freada de quem andava a mais de 5 km/h (abaixo disso o carro já quase parou, como na conta de quase param). |
| aviso.alcance | 500 | ESCOLHA DO PROJETO: olha até 500 m à frente. Gatilho 'queda': a média vai de quedaDe a 500 m; gatilho 'freada': avisa quem está até 500 m atrás da freada. |
| aviso.quedaVelocidade | 6,666666666666666 | ESTIMATIVA: 24 km/h (15 mph), a velocidade crítica do caso principal de Ji et al. 2025 para dizer que há onda nas manhãs do I-24 MOTION ("Scalable analysis of stop-and-go waves", TR Part C, DOI 10.1016/j.trc.2025.105385; CONFIRMADO (resumo); research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md). Lá é a régua de quem mede ondas, não o gatilho de um app. |
| aviso.quedaDiferenca | 2,7777777777777777 | ESCOLHA DO PROJETO: a média à frente tem de ficar pelo menos 10 km/h abaixo da velocidade do próprio carro; quem já anda devagar dentro da onda não recebe o alerta. |
| aviso.quedaDe | 50 | ESCOLHA DO PROJETO: a média começa 50 m à frente, para não contar só os carros que o motorista já vê. |
| aviso.adesao | 0,21 | ESTIMATIVA: 21% dos alertados reagem. Purdue/Drivewyze 2025 (Desai et al., FHWA/IN/JTRP-2025/24, ROSA P dot/89581; CONFIRMADO (texto); research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md): 21,2% dos caminhões com alerta de desaceleração perigosa em Indiana e 21,9% em Ohio reduziram 5 mph ou mais em 30 s. Caminhões nos EUA, sem grupo de controle; não é carro no Brasil. A base dos 21% são todos os alertados, inclusive os falsos (43% dos alertas): entre os alertas verdadeiros, a adesão pode ser maior, até cerca de 0,21/0,57 = 37% se ninguém com alerta falso reduziu (INFERÊNCIA). O modelo usa 21% em todo alerta, verdadeiro ou falso. |
| aviso.tardio.fracao | 0,08 | ESTIMATIVA: 8% dos alertas chegam tarde. Purdue/Drivewyze 2025 (mesma fonte): 8,1% a 8,3% dos alertas chegaram com o caminhão já a 45 mph ou menos. |
| aviso.tardio.atraso | 10 | ESCOLHA DO PROJETO: o alerta tardio chega 10 s depois do normal. A fonte (Purdue/Drivewyze 2025) diz quantos chegaram tarde, não quanto. |
| aviso.falsoAlarme | 0,43 | ESTIMATIVA: 43% dos alertas são falsos. Purdue/Drivewyze 2025 (mesma fonte): 43% dos caminhões com alerta de desaceleração perigosa nunca ficaram abaixo de 45 mph (ou a lentidão não pedia reação, ou o dado exagerou). No modelo, alerta falso é alerta a quem não tem queda à frente. |
| conectado.latencia | 0,1 | HIPÓTESE: 0,1 s de atraso no rádio entre carros. |
| conectado.antecipa | 3 | HIPÓTESE: o conectado olha 3 carros à frente (o mesmo na do motorista). |
| conectado.semRuido | true | HIPÓTESE: o conectado não erra a estimativa (otimista). |
| acc.k1 | 0,052 | PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,052 1/s², ganho do erro de distância do ACC do veículo A na distância mínima, o modelo que foi ao pelotão de 8 carros (instável: 6 mph viraram 25 mph). Gunter et al., "Are commercially implemented adaptive cruise control systems string stable?", tabela II, lida no texto do preprint arXiv 1905.02108v1 (2019) em 15/12/2026. A versão publicada (IEEE T-ITS 22(11):6992-7003, 2021) não foi lida; os números podem ter mudado nela. Carros de 2018, nos EUA. O η (8,03 m) e o tₕ (0,819 s) do mesmo carro não são usados: o ACC usa o s0 e o T do motorista (ESCOLHA DO PROJETO). |
| acc.k2 | 0,338 | PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,338 1/s, ganho da diferença de velocidade, mesmo carro e mesma tabela II de Gunter et al. (preprint arXiv 1905.02108v1, lido em 15/12/2026). |
| acc.atraso | 0,948 | PUBLICADO (SÓ TRECHO quanto à versão de 2021): 0,948 s de atraso dos sensores, mesmo carro e mesma tabela II de Gunter et al. (preprint arXiv 1905.02108v1, lido em 15/12/2026; na tabela, de 0,153 a 0,994 s entre os 7 carros). |
| acc.motoristaFreia | 0 | ESCOLHA DO PROJETO (sem fonte): 0 m/s². O motorista do carro com ACC continua atento (ACC é assistência, nível 1) e pisa no freio por cima do ACC quando o HDM dele, com o tempo de reação e o erro de estimativa dele, pede freada mais forte que esse limiar e que a do ACC. Ele nunca acelera por cima do ACC. A regra não vem de Gunter et al. (no pelotão deles, o último carro desligou o ACC sozinho). Sem ela, o controle linear de Gunter et al. bate centenas de vezes por rodada no anel denso: foi ajustado ao seguir normal e quase não freia com o espaço curto. Sensibilidade (simulação, não medido; muito pesado, sorteios 1 a 3, metade com ACC): com limiar de 0, 1, 2, 3,5 ou 5 m/s², ou sem o motorista, de 85% a 100% dos carros quase param, contra 0,2% a 21,5% hoje. O limiar muda as batidas e as freadas de emergência, não a fila que trava: com 3,5 m/s² (a desaceleração máxima de ACC atribuída à ISO 15622; NÃO ENCONTRADO, norma não lida), o menor espaço cai para 0,3 m, com freadas de até 6 a 9 m/s². Nos sorteios rodados, o 0 deu a menor média de quase paradas entre os limiares sem batida. |
| trecho | 480 | MEDIDO NA I-80: trechos de 480 m para contar quem quase parou: na I-80, quem cruza o trecho filmado é visto em 480 m de pista (mediana; docs/dados/ngsim-alvos-estrada.json, trecho_visto). Decisão de 15/12/2026, para comparar igual com igual com o alvo (antes, 500 m, ESCOLHA DO PROJETO). |
| historico | 120 | ESCOLHA DO PROJETO: a tela guarda os últimos 120 s para o desenho espaço-tempo. |
| aviso.histerese | (sem valor próprio) | ESCOLHA DO PROJETO (sem fonte): nenhuma. O gatilho 'queda' não tem histerese nem intervalo mínimo entre alertas: o alerta sai toda vez que a queda aparece à frente do carro (não havia no passo anterior), mesmo que a anterior tenha sumido segundos antes. Se a média à frente oscila em volta do limiar, o mesmo carro pode receber vários alertas seguidos, e cada um sorteia de novo se o motorista reage. Não é parâmetro próprio: é a regra de alertasPorQueda. |
| acc.teto | (sem valor próprio) | ESCOLHA DO PROJETO (sem fonte): o ACC não acelera mais que o IDM do motorista em pista livre, a·(1 - (v/v0)^delta), para não passar da velocidade desejada. Gunter et al. não dão teto de aceleração. Não é parâmetro próprio: usa idm.a, idm.v0 e idm.delta. Na freada, o freio do ACC só é limitado por freioMaximo (9 m/s²): o modelo não põe o limite de um ACC de série (ver acc.motoristaFreia). |
| período pesado | 52 carros/km | CALIBRADO: 52 carros/km para chegar a cerca de 26 km/h nas células, como no período A da I-80 (lá a densidade medida foi de 42 a 49/km). |
| período muito pesado | 62 carros/km | CALIBRADO: 62 carros/km para chegar a cerca de 18 km/h nas células, como no período B da I-80. |

### Alvos da I-80 e o modelo hoje

Medido na I-80: comprimento médio 5,58 m (mediana 4,54 m); reta do espaço livre parado e em movimento: s0 = 3,38 m, T = 1,35 s.

"Quase param": de mais de 30 km/h a menos de 5 km/h. Na I-80 o número bruto é inflado pelo ruído de posição do NGSIM; o alvo usado é a velocidade suavizada em 1 s, só dos carros que cruzam o trecho inteiro (o modelo conta passagens completas por trechos de 480 m). Média de 40 sorteios, dt 0,1 s.

| | I-80 A (17 min) | Modelo "pesado" | I-80 B (32 min) | Modelo "muito pesado" |
|---|---|---|---|---|
| Densidade (carros/km) | 43,4 | 52 | 56,7 | 62 |
| Velocidade nas células de 20 m × 2 s (km/h) | 27,1 | 25,0 [24,5; 25,6] | 17,6 | 17,5 [17,1; 18,0] |
| Onda de freada (km/h, para trás) | 21,6 | 21,6 [21,6; 21,6] | 21,6 | 21,6 [21,6; 21,6] |
| Quase param, suavizado, quem cruza (%) | 24,1 | 5,2 [1,3; 9,1] | 32,5 | 27,0 [17,9; 36,1] |
| Quase param, bruto, todos (%) | 40,4 | - | 33,0 | - |
| Velocidade no espaço (km/h) | - | 23,4 [23,1; 23,7] | - | 16,1 [15,9; 16,3] |

A onda só tem degraus (18, 21,6 e 27 km/h): o estimador usa trechos de 60 m e passos de 2 s, como na I-80.

Leitura dos alvos, com os ids reusados separados (de `docs/dados/ngsim-alvos-estrada.json`): A base reusa o vehicle_id entre as gravações: o mesmo número volta, outro carro, mais de 5 min depois. Desde 15/12/2026, ngsim_ondas.ler separa esses carros (quebra a trajetória onde o tempo pula mais de 5 min), guarda todas as linhas e liga o carro da frente ao da mesma gravação. Antes, a leitura juntava os carros num só e descartava 11.246 linhas; os alvos antigos eram 32,7% (A) e 34,1% (B) de quase paradas.

Trecho das quase paradas: na I-80, quem cruza o trecho filmado é visto em 480,3 m de pista (mediana; quartis 479,5 e 481,6 m; 569 carros). O modelo conta as quase paradas em trechos de 480 m, para comparar igual com igual (decisão de 15/12/2026; antes, 500 m).

O sorteio dos motoristas pesa muito: no período pesado, 33 de 40 sorteios com menos de 5% e 2 com mais de 50%; no muito pesado, 15 de 40 sorteios com menos de 5% e 9 com mais de 50%. O anel está perto do limite entre andar liso e travar, e poucos motoristas com reação longa e distância curta decidem se a fila trava.

Antes desta versão, o rascunho do HDM (abordagem escolhida pelo juiz em 15/12/2026) dividia também a parcela de aproximação por raiz(soma 1/j²); com a soma do artigo o anel fica mais estável, e a calibração de "hoje" foi refeita (a de 1,6 para 1,5 m/s²; T de 1,33 para 1,34 s, medido de novo).

### Sensibilidade ao T (o "hoje" depende muito dele)

Só "hoje", dt 0,1 s, nas sementes de "Os números" (sementes 5000 a 5199, 200 sorteios): a linha do T em uso é a que as telas citam. T é o intervalo de tempo desejado até o carro da frente, MEDIDO NA I-80 pela reta do espaço livre: 1,347 s sem arredondar, 1,35 s no modelo.

| T | Trecho das quase paradas | Pesado: quase param | Muito pesado: quase param |
|---|---|---|---|
| 1,33 s | 480 m | 11,2% | 40,0% |
| 1,34 s | 480 m | 9,3% | 33,0% |
| 1,34 s | 500 m | 9,6% | 34,9% |
| 1,347 s (medido na I-80, sem arredondar) | 480 m | 7,7% | 28,1% |
| 1,35 s (em uso) | 480 m | 7,0% | 26,4% |
| 1,35 s | 500 m | 7,2% | 28,0% |
| 1,36 s | 480 m | 5,1% | 21,2% |

No muito pesado, 0,01 s a menos em T aumenta as quase paradas em 6,6 pontos; contar em trechos de 500 m em vez de 480 m aumenta 1,6 pontos. Por isso a queda de "hoje" de 15/12/2026 (de 34,9% para 26,4% no muito pesado) veio sobretudo do T medido de novo (1,34 para 1,35 s), não do trecho. O resultado de "hoje" é tão sensível a T quanto ao sorteio dos motoristas: leia-o como ordem de grandeza.

Recalibração de 15/12/2026 contra os alvos corrigidos (ids reusados separados; período A: 24,1% de quase paradas, B: 32,5%), só em "hoje", com as mesmas restrições (sem trava, freio de no máximo 9 m/s², parâmetros publicados ou medidos, menor espaço livre acima de 0,5 m). Grade de 1.080 pontos com 12 sorteios (a de 1,3 a 1,56; na 3 e 4; erro de estimativa de 1,5 a 3 vezes o do artigo; reação de 1,0 a 1,2 s; 48 a 64 carros/km) e confirmação com 40 sorteios dos melhores. Com as sementes 1 a 40, alguns pontos pareciam melhores (nota 4,9 a 5,5 contra 9,6), mas nas sementes 101 a 200, fora da grade, nenhum ficou claramente melhor: notas de 5,6 a 5,9 contra 5,8 do atual, diferença do tamanho do sorteio. O de nota mais baixa (5,6: a de 1,45 m/s², erro de estimativa 1,25 vez o do artigo, 54 carros/km no período pesado) muda uma densidade que não foi medida (a I-80 tinha 43,4) e deixa o menor espaço livre em 0,51 m, no limite de 0,5 m. Nessas sementes ficaram abaixo de 0,5 m o mesmo ponto com 52 carros/km (0,42 m) e o de 1,4 m/s² com erro 1,5 vez (0,22 m); na grade, também os de erro 3 vezes o do artigo. Por isso os parâmetros ficaram os mesmos; mudaram só os medidos (T de 1,34 para 1,35 s; s0 3,38 m, que continua 3,4) e o trecho das quase paradas (480 m). A grade e a conferência fora da amostra (saída de recalib/fora.js) ficaram fora do Git.

Distância em segundos (espaço livre ÷ velocidade, sem freada nem arrancada forte): quartis da I-80 e do modelo (todos os sorteios de hoje, dt 0,1 s, os dois períodos juntos pela média dos quartis).

| Velocidade | I-80: p1 / p5 / p10 | I-80: quartis | Modelo: quartis |
|---|---|---|---|
| 20 a 30 km/h | 0,49 / 0,83 / 1,01 | 1,37 / 1,88 / 2,58 | 1,42 / 1,91 / 2,59 |
| 30 a 40 km/h | 0,54 / 0,77 / 0,92 | 1,23 / 1,70 / 2,35 | 1,31 / 1,75 / 2,33 |
| 40 a 55 km/h | 0,48 / 0,73 / 0,88 | 1,15 / 1,61 / 2,33 | 1,30 / 1,66 / 2,12 |

### Segurança (sem trava: espaço livre ≤ 0 conta batida)

40 sorteios por linha: as sementes 1 a 40, as mesmas da grade da calibração, que descartou os pontos com batida ou com espaço livre de 0,5 m ou menos. Por isso a segurança fora da grade vem logo abaixo. Freio máximo do carro: 9 m/s². O freio é o efetivo (velocidade perdida no passo ÷ dt): um carro parado a quem o modelo manda frear não está freando.

| dt | Período | Cenário | Sorteios com batida | Menor espaço livre (m) | Freio efetivo máximo (m/s²) | Sorteios com freada efetiva de 9 m/s² |
|---|---|---|---|---|---|---|
| 0,10 s | pesado | hoje | 0 | 1,09 | 4,5 | 0 |
| 0,10 s | pesado | 50% com aviso | 0 | 1,12 | 4,7 | 0 |
| 0,10 s | pesado | 50% com aviso por freada (antigo) | 0 | 1,09 | 4,5 | 0 |
| 0,10 s | pesado | 1% conectados | 0 | 1,08 | 4,5 | 0 |
| 0,10 s | pesado | 2% conectados | 0 | 1,13 | 4,5 | 0 |
| 0,10 s | pesado | 5% conectados | 0 | 1,10 | 4,5 | 0 |
| 0,10 s | pesado | 10% conectados | 0 | 1,28 | 4,6 | 0 |
| 0,10 s | pesado | 50% conectados | 0 | 2,92 | 5,2 | 0 |
| 0,10 s | pesado | 100% conectados | 0 | 3,92 | 5,2 | 0 |
| 0,10 s | pesado | 50% com ACC de fábrica | 0 | 0,34 | 4,5 | 0 |
| 0,10 s | muito pesado | hoje | 0 | 0,70 | 4,9 | 0 |
| 0,10 s | muito pesado | 50% com aviso | 0 | 0,82 | 4,9 | 0 |
| 0,10 s | muito pesado | 50% com aviso por freada (antigo) | 0 | 0,69 | 4,9 | 0 |
| 0,10 s | muito pesado | 1% conectados | 0 | 0,79 | 4,9 | 0 |
| 0,10 s | muito pesado | 2% conectados | 0 | 0,81 | 4,9 | 0 |
| 0,10 s | muito pesado | 5% conectados | 0 | 0,82 | 4,9 | 0 |
| 0,10 s | muito pesado | 10% conectados | 0 | 1,15 | 4,9 | 0 |
| 0,10 s | muito pesado | 50% conectados | 0 | 2,21 | 5,3 | 0 |
| 0,10 s | muito pesado | 100% conectados | 0 | 2,84 | 5,3 | 0 |
| 0,10 s | muito pesado | 50% com ACC de fábrica | 0 | 0,24 | 4,9 | 0 |
| 0,05 s | pesado | hoje | 0 | 1,02 | 4,5 | 0 |
| 0,05 s | pesado | 50% com aviso | 0 | 1,03 | 4,5 | 0 |
| 0,05 s | pesado | 50% com aviso por freada (antigo) | 0 | 1,02 | 4,5 | 0 |
| 0,05 s | pesado | 1% conectados | 0 | 1,10 | 4,5 | 0 |
| 0,05 s | pesado | 2% conectados | 0 | 1,16 | 4,5 | 0 |
| 0,05 s | pesado | 5% conectados | 0 | 1,32 | 4,5 | 0 |
| 0,05 s | pesado | 10% conectados | 0 | 1,39 | 4,6 | 0 |
| 0,05 s | pesado | 50% conectados | 0 | 2,64 | 5,2 | 0 |
| 0,05 s | pesado | 100% conectados | 0 | 3,92 | 5,2 | 0 |
| 0,05 s | pesado | 50% com ACC de fábrica | 0 | 0,41 | 4,5 | 0 |
| 0,05 s | muito pesado | hoje | 0 | 0,92 | 4,9 | 0 |
| 0,05 s | muito pesado | 50% com aviso | 0 | 0,93 | 4,9 | 0 |
| 0,05 s | muito pesado | 50% com aviso por freada (antigo) | 0 | 0,92 | 4,9 | 0 |
| 0,05 s | muito pesado | 1% conectados | 0 | 0,94 | 4,9 | 0 |
| 0,05 s | muito pesado | 2% conectados | 0 | 0,96 | 4,9 | 0 |
| 0,05 s | muito pesado | 5% conectados | 0 | 1,06 | 4,9 | 0 |
| 0,05 s | muito pesado | 10% conectados | 0 | 0,98 | 4,9 | 0 |
| 0,05 s | muito pesado | 50% conectados | 0 | 1,95 | 5,3 | 0 |
| 0,05 s | muito pesado | 100% conectados | 0 | 2,84 | 5,3 | 0 |
| 0,05 s | muito pesado | 50% com ACC de fábrica | 0 | 0,16 | 4,9 | 0 |
| 0,05 s, sem o corte das lognormais | pesado | hoje | 1 | -0,72 | 9,0 | 3 |
| 0,05 s, sem o corte das lognormais | muito pesado | hoje | 0 | 0,04 | 9,0 | 5 |

#### Fora da grade da calibração (sementes 7000 a 7299)

300 sorteios por linha, só hoje. Estas sementes não entraram na grade: medem a segurança fora da amostra. A batida, quando há, vem da percepção (atraso e erro de estimativa do motorista), não do limite do freio: veja o freio efetivo máximo.

| dt | Período | Sorteios com batida | Sorteios com espaço livre de 0,5 m ou menos | Menor espaço livre (m) | Freio efetivo máximo (m/s²) | Quase param (%) |
|---|---|---|---|---|---|---|
| 0,10 s | pesado | 0 | 3 | 0,18 | 5,2 | 6,8 |
| 0,10 s | muito pesado | 0 | 3 | 0,27 | 5,4 | 30,0 |
| 0,05 s | pesado | 0 | 1 | 0,37 | 5,2 | 8,3 |
| 0,05 s | muito pesado | 0 | 4 | 0,43 | 5,4 | 30,3 |

### Hoje, aviso e conectados (diferença pareada, IC 95%)

40 sorteios, dt 0,1 s. Cada sorteio roda em todos os cenários com os mesmos motoristas e o mesmo ruído; a diferença é cenário menos hoje, sorteio a sorteio. O aviso de "50% com aviso" usa o gatilho 'queda' (o padrão): a velocidade média dos carros entre 50 e 500 m à frente cai abaixo de 24 km/h e fica ao menos 10 km/h abaixo da do próprio carro; só 21% dos alertados reagem, 43% dos alertas são falsos e 8% chegam 10 s atrasados (ESTIMATIVA, Purdue/Drivewyze 2025). "50% com aviso por freada (antigo)" usa o gatilho 'freada' (freada efetiva mais forte que 3 m/s², de um carro que andava a mais de 5 km/h), que quase não dispara no trânsito denso. "50% com ACC de fábrica" depende da regra acc.motoristaFreia (o motorista freia por cima do ACC), ESCOLHA DO PROJETO sem fonte, que pesa muito nos números dele: ainda não é número para tela. O conectado é otimista (não erra a estimativa). Com conectados a onda não é dada.

Período pesado (52 carros/km):

| Cenário | Quase param (%) | Diferença (pontos) | Velocidade no espaço (km/h) | Diferença (km/h) | Onda (km/h) | Aviso ligado (% do tempo) |
|---|---|---|---|---|---|---|
| hoje | 5,2 [1,3; 9,1] | - | 23,4 [23,1; 23,7] | - | 21,6 [21,6; 21,6] | - |
| 50% com aviso | 4,4 [0,9; 7,8] | -0,8 [-1,3; -0,3] | 23,4 [23,2; 23,7] | 0,03 [0,01; 0,04] | 21,6 [21,6; 21,6] | 5,35 |
| 50% com aviso por freada (antigo) | 5,2 [1,2; 9,1] | -0,0 [-0,0; 0,0] | 23,4 [23,1; 23,7] | 0,00 [0,00; 0,00] | 21,6 [21,6; 21,6] | 0,00 |
| 1% conectados | 4,0 [0,6; 7,5] | -1,1 [-2,0; -0,3] | 23,4 [23,2; 23,7] | 0,04 [0,03; 0,05] | - | - |
| 2% conectados | 3,5 [0,5; 6,5] | -1,7 [-3,0; -0,3] | 23,5 [23,2; 23,7] | 0,06 [0,05; 0,08] | - | - |
| 5% conectados | 2,4 [-0,1; 4,9] | -2,8 [-4,5; -1,0] | 23,6 [23,3; 23,8] | 0,15 [0,11; 0,19] | - | - |
| 10% conectados | 1,1 [-0,9; 3,2] | -4,0 [-7,1; -1,0] | 23,7 [23,4; 24,0] | 0,26 [0,19; 0,33] | - | - |
| 50% conectados | 0,0 [0,0; 0,0] | -5,2 [-9,1; -1,3] | 24,0 [23,7; 24,4] | 0,62 [0,52; 0,72] | - | - |
| 100% conectados | 0,0 [0,0; 0,0] | -5,2 [-9,1; -1,3] | 24,3 [23,9; 24,6] | 0,86 [0,76; 0,96] | - | - |
| 50% com ACC de fábrica | 70,7 [65,5; 75,8] | 65,5 [58,9; 72,1] | 17,9 [17,7; 18,1] | -5,50 [-5,69; -5,30] | 16,3 [15,9; 16,7] | - |

Período muito pesado (62 carros/km):

| Cenário | Quase param (%) | Diferença (pontos) | Velocidade no espaço (km/h) | Diferença (km/h) | Onda (km/h) | Aviso ligado (% do tempo) |
|---|---|---|---|---|---|---|
| hoje | 27,0 [17,9; 36,1] | - | 16,1 [15,9; 16,3] | - | 21,6 [21,6; 21,6] | - |
| 50% com aviso | 25,3 [16,4; 34,2] | -1,7 [-2,4; -1,0] | 16,1 [15,9; 16,4] | 0,01 [0,01; 0,02] | 21,6 [21,6; 21,6] | 5,32 |
| 50% com aviso por freada (antigo) | 26,7 [17,7; 35,8] | -0,3 [-0,5; 0,0] | 16,1 [15,9; 16,3] | 0,00 [0,00; 0,00] | 21,6 [21,6; 21,6] | 0,00 |
| 1% conectados | 24,3 [15,3; 33,3] | -2,7 [-4,9; -0,5] | 16,2 [15,9; 16,4] | 0,02 [0,01; 0,03] | - | - |
| 2% conectados | 22,1 [13,3; 30,9] | -4,9 [-7,5; -2,3] | 16,2 [16,0; 16,4] | 0,04 [0,03; 0,06] | - | - |
| 5% conectados | 13,8 [6,9; 20,8] | -13,2 [-17,9; -8,5] | 16,2 [16,0; 16,5] | 0,10 [0,08; 0,12] | - | - |
| 10% conectados | 7,4 [2,3; 12,4] | -19,6 [-25,8; -13,5] | 16,3 [16,1; 16,5] | 0,18 [0,14; 0,22] | - | - |
| 50% conectados | 0,0 [0,0; 0,0] | -27,0 [-36,1; -17,9] | 16,6 [16,3; 16,8] | 0,43 [0,37; 0,50] | - | - |
| 100% conectados | 0,0 [0,0; 0,0] | -27,0 [-36,1; -17,9] | 16,7 [16,5; 17,0] | 0,58 [0,51; 0,65] | - | - |
| 50% com ACC de fábrica | 94,3 [91,8; 96,7] | 67,3 [58,2; 76,3] | 12,1 [12,0; 12,3] | -3,99 [-4,13; -3,85] | 15,6 [15,4; 15,7] | - |

Limites: um anel de uma faixa não tem entradas, saídas nem trocas de faixa (na I-80, 30 a 37% dos carros entram no meio do trecho); por isso a densidade do modelo é maior que a medida. O tempo de reação é dado de entrada, não resultado. O ganho dos conectados depende do modelo: com perturbações reais (Gipps, conferência do juiz em 15/12/2026) foi bem menor. Mostrar a faixa entre modelos, nunca um número único.
