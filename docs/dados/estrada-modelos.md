## Estrada: o ganho em modelos diferentes

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Resumo escrito à mão (não é arquivo gerado). Parte do relatório do juiz que escolheu o modelo da estrada em 15/12/2026 e foi refeito no mesmo dia (decisão do coordenador): a faixa de ganho citada nas telas passa a usar só números de modelos que rodaram de verdade, com a origem de cada número abaixo. Os rascunhos das abordagens e as reexecuções do juiz ficaram fora do Git.

Todos os números de modelo são SIMULAÇÃO, não medição. Os alvos são RUA REAL: NGSIM I-80, Emeryville (EUA), 13/04/2005, faixa 3, licença CC BY-SA 3.0.

### Método

Cinco abordagens foram feitas em paralelo, cada uma com a sua calibração contra a I-80, e um juiz rodou de novo cada uma numa cópia (8 a 40 sorteios). Para cada abordagem, o juiz conferiu se os números batiam com o que ela relatou, se ela respeitava as restrições do projeto (sem trava escondida, freio de no máximo 9 m/s², o conectado anda na mesma distância do motorista dele) e quais alvos ela acertava. Os ganhos são diferenças pareadas (mesmos motoristas, cenário menos hoje), com 50% dos carros com a ajuda, em pontos de "quase param" (de mais de 30 km/h a menos de 5 km/h num trecho). Aqui o ganho aparece como pontos a menos de quase paradas; entre colchetes, o intervalo de 95%.

### Os números de cada modelo

| Modelo | Sorteios | Hoje, quase param | Ganho com 50% conectados | Ganho com 50% de aviso | Entra na faixa? |
|---|---|---|---|---|---|
| HDM em anel, o modelo em uso (`simulador/estrada.js`), 52 e 62 carros/km | 200 (sementes 5000 a 5199, as de "Os números") | 7,0% e 26,4% | 7,0 pontos [5,3; 8,7] e 26,4 pontos [22,9; 30,0] (vão a 0%) | Aviso pela queda de velocidade à frente (gatilho em uso desde 15/12/2026): 0,9 ponto [0,6; 1,1] e 2,0 pontos [1,6; 2,4]. Aviso antigo, pela freada de um carro: 0,1 ponto [0,0; 0,1] e sem diferença clara (-0,1 [-0,3; +0,1]); ficou ligado 0% do tempo | Sim. `docs/RESULTADOS-NUMEROS.md` (gerado); a faixa usa os números da rodada. |
| Gipps (1981) com carro-guia real e entradas medidas na I-80, calibração A | 40 | 23,3% no trecho de 500 m | 6,9 pontos [4,1; 9,8] | sem diferença clara (+1,4 pontos [-1,6; +4,4], conta 0) | Sim. Relato da abordagem; a reexecução do juiz, com 10 sorteios, deu 5,4 pontos [-1,3; 12,0] e aviso +0,9 [-3,4; +5,2]. |
| Anel IDM com o erro de estimativa do HDM, 43 e 57 carros/km | 30 | 26,0% e 62,2% | 26,0 pontos [19,1; 32,9] e 62,2 pontos [50,7; 73,7] (vão a 0%) | 3,5 pontos [0,7; 6,3] e 11,6 pontos [4,1; 19,0] | Sim. Rodada da abordagem (`medir.js`, sementes 101 a 130). A reexecução do juiz, com 8 sorteios, deu hoje 27,3% e 70,1%, aviso 4,0 e 24 pontos; a faixa usa a rodada de 30 sorteios. A onda dele anda a 15 km/h (I-80: 22) e o aviso aumentou as freadas a 9 m/s². |
| Motoristas heterogêneos, fila de 150 com uma freada | - | 67,6% da fila | 67,6 pontos [63,1; 72,2] | 17,7 pontos [8,7; 26,7] | Não: uma fila parada por uma freada não se compara à I-80, e o cenário está no fio da navalha (ganhos inflados). |
| Anel com entradas e saídas, ACC | - | 21,8% | 20,4 pontos | 12,4 pontos | Não: o conectado anda mais perto que o motorista dele (fere a restrição) e a onda não chega perto (12 contra 22 km/h). |
| Rascunho do HDM em anel (antes da correção da soma da antecipação) | 40 | 19,2% e 52,2% | 19,2 e 52,2 pontos | 0,3 e 0,5 pontos | Não: foi substituído pela versão em uso (a primeira linha). Era a origem do "52" da faixa antiga. |

Ressalvas: o Gipps e o anel IDM foram calibrados contra os alvos antigos da I-80 (antes da separação dos ids reusados da base, 15/12/2026) e contam as quase paradas num trecho de 500 m; não foram rodados de novo. O HDM em uso foi recalibrado contra os alvos novos e conta em trechos de 480 m.

### A faixa citada nas telas

Conectados: de 6 a 63 pontos. Aviso: de 0 a 12 pontos. Na tela: "em modelos diferentes ele variou de 6 a 63 pontos (conectados) e de 0 a 12 pontos (aviso). No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s²."

- 6 pontos: o Gipps (6,9), arredondado para baixo. A faixa é arredondada para fora (piso do menor, teto do maior; revisão final de 15/12/2026), para todo número citado caber nela: antes ela começava em 7, acima dos 6,9 do Gipps citados no mesmo texto. O HDM em uso no trânsito pesado dá 7,0.
- 63 pontos: o anel IDM a 57 carros/km (62,2), arredondado para cima.
- Aviso, 0: o Gipps (sem diferença clara). O HDM em uso entra com o aviso de hoje, pela queda de velocidade à frente (0,9 e 2,0 pontos); com o aviso antigo, pela freada de um carro, dava 0,1 ponto no pesado e nada claro no muito pesado.
- Aviso, 12 pontos: o anel IDM a 57 carros/km (11,6, arredondado para cima), em que o aviso também aumentou as freadas a 9 m/s² (nas duas densidades: +2,1 episódios por sorteio a 57 carros/km e +2,6 a 43, com intervalo acima de zero; rodada da abordagem, `medir.js`). Segurança viária primeiro: esse ganho vem com menos segurança, e a ressalva vai junto da faixa em todo texto que a cita (`ressalvaAviso`, gerada por `faixaDaEstrada`).

ESTIMATIVA: é uma faixa entre modelos, não um intervalo de confiança.

O cálculo fica em `simulador/experimentos-numeros.js` (`faixaDaEstrada`): junta o HDM da rodada (os 200 sorteios de "Os números") com os outros dois modelos da tabela que entram na faixa, e arredonda para pontos inteiros. Diferença sem intervalo claro conta 0. Se mudar um número dos outros modelos, mude aqui e em `faixaEntreModelos.outros`, e gere de novo os arquivos.

### Faixa antiga (até 15/12/2026)

O texto que o juiz sugeriu dizia "de 7 a 52 pontos (conectados) e de 0 a 20 pontos (aviso)". O 52 vinha do rascunho do HDM, antes da correção da soma da antecipação; o 20 não tinha origem num modelo rodado. Por isso a faixa foi refeita.

### Alvo de quase paradas na I-80

O juiz mostrou que o alvo bruto de 40% era inflado pelo ruído do NGSIM. Com a velocidade suavizada em 1 s, só os carros que cruzam o trecho inteiro, a conta dele deu 31,5% (período A) e 33,8% (B), e a da leitura antiga de `analises/ngsim_ondas.py`, 32,7% e 34,1%. As duas juntavam num só carro os carros diferentes que a base grava com o mesmo `vehicle_id` em gravações diferentes. Com os ids separados (leitura corrigida em 15/12/2026; veja `leitura` em `docs/dados/ngsim-alvos-estrada.json`), o alvo é 24,1% no período A (51 de 212 carros que cruzam) e 32,5% no B (116 de 357).
