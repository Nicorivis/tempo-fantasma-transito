# Cruzamento com tráfego cruzado: batidas em ângulo e conta de ciclo

Gerado por `analises/cruzamento.py` (rodar com `python -I`). Não edite à mão.
Dados abertos: NHTSA (FARS e CRSS 2024), DfT (STATS19 2025), ONISR (BAAC 2024), Detran-SP (Infosiga, dados de 13/11/2026).
A parte de Webster é **ESTIMATIVA** de papel, com números de exemplo. Não mede cruzamento real.

## 1. EUA, CRSS 2024: batidas em cruzamento com semáforo (estimativa ponderada)

Filtro: algum veículo com semáforo de cores (VTRAFCON 1 a 3) e batida em cruzamento ou ligada a ele. Batidas com gravidade conhecida: 1.342.699 (amostra de 11.969 casos).

| Tipo (MAN_COLL) | Batidas (ponderado) | Parte | Com morte (K) | % com morte | Com morte ou ferido grave (K+A) | % K+A |
|---|---|---|---|---|---|---|
| traseira | 565.191 | 42,1% | 243 | 0,04% | 3.261 | 0,58% |
| ângulo | 453.991 | 33,8% | 1.576 | 0,35% | 13.927 | 3,07% |
| raspão mesmo sentido | 158.005 | 11,8% | 25 | 0,02% | 491 | 0,31% |
| outro (sem colisão entre veículos, etc.) | 98.215 | 7,3% | 1.731 | 1,76% | 9.528 | 9,70% |
| frontal | 54.870 | 4,1% | 339 | 0,62% | 2.756 | 5,02% |
| raspão sentido oposto | 12.428 | 0,9% | 0 | 0,00% | 63 | 0,51% |

Por batida, a de ângulo teve 8,1 vezes a chance de ter morte e 5,3 vezes a de ter morte ou ferido grave, comparada com a traseira. A amostra de batidas com morte é pequena: use a razão K+A como a mais estável.

## 2. EUA, FARS 2024: mortes em cruzamento com semáforo

Mortes no país em 2024 (FARS): 39.254. Em cruzamento com semáforo (mesmo filtro): 4.074 mortes em 3.827 batidas (10,4% das mortes).

| Tipo (MAN_COLL) | Batidas com morte | Mortes | Parte das mortes no cruzamento com semáforo |
|---|---|---|---|
| ângulo | 1.812 | 1.977 | 48,5% |
| outro (sem colisão entre veículos, etc.) | 1.470 | 1.507 | 37,0% |
| traseira | 262 | 286 | 7,0% |
| frontal | 240 | 255 | 6,3% |
| raspão mesmo sentido | 35 | 40 | 1,0% |
| raspão sentido oposto | 8 | 9 | 0,2% |

"Outro" reúne sobretudo atropelamentos e batidas de um veículo só (MAN_COLL 0).

## 3. Reino Unido, STATS19 2025: batidas com vítima em cruzamento com semáforo, 2 veículos

Filtro: junction_control = 2 (semáforo automático) e exatamente 2 veículos: 7.389 batidas. Tipo pelo primeiro ponto de impacto dos dois veículos.

| Tipo | Batidas | Parte | Fatais | % fatal | Fatais ou graves | % fatal ou grave |
|---|---|---|---|---|---|---|
| ângulo | 2.227 | 30,1% | 13 | 0,58% | 566 | 25,4% |
| outro | 2.092 | 28,3% | 3 | 0,14% | 287 | 13,7% |
| traseira | 1.734 | 23,5% | 2 | 0,12% | 166 | 9,6% |
| frontal | 1.336 | 18,1% | 4 | 0,30% | 330 | 24,7% |

## 4. França, BAAC 2024: batidas com vítima em área urbana, 2 veículos

Sem campo de semáforo: "cruzamento" junta cruzamentos em X, T, Y e com mais de 4 ramos, com ou sem semáforo. Rotatórias ficam fora.

| Lugar e tipo | Batidas | Com morte | % com morte | Mortos | Mortos por 1.000 batidas |
|---|---|---|---|---|---|
| cruzamento | frontal | 1.021 | 19 | 1,86% | 19 | 18,6 |
| cruzamento | lateral (de lado) | 6.266 | 73 | 1,17% | 74 | 11,8 |
| cruzamento | traseira | 805 | 5 | 0,62% | 6 | 7,5 |
| fora de cruzamento | frontal | 1.797 | 88 | 4,90% | 96 | 53,4 |
| fora de cruzamento | lateral (de lado) | 4.010 | 46 | 1,15% | 46 | 11,5 |
| fora de cruzamento | traseira | 2.481 | 39 | 1,57% | 41 | 16,5 |

## 5. São Paulo, Infosiga: sinistros com vítima em vias urbanas, 2022 a 2025

Sem campo de cruzamento nem de semáforo. "Transversal" é a batida de lado entre quem cruza; "lateral" é de lado entre quem anda no mesmo sentido ou em sentidos opostos. Um sinistro pode ter mais de um tipo.

A coluna de colisão traseira (tp_sinistro_colisao_traseira) está vazia em todos os arquivos de 2015 a 2026: o Infosiga não permite comparar com a traseira.

| Lugar e tipo | Sinistros | Sinistros fatais | % fatal | Mortes |
|---|---|---|---|---|
| cidade de SP | frontal | 26.992 | 248 | 0,92% | 269 |
| cidade de SP | lateral | 35.870 | 241 | 0,67% | 245 |
| cidade de SP | transversal | 18.481 | 226 | 1,22% | 233 |
| estado inteiro | frontal | 95.702 | 1.099 | 1,15% | 1.205 |
| estado inteiro | lateral | 143.838 | 898 | 0,62% | 920 |
| estado inteiro | transversal | 66.602 | 799 | 1,20% | 822 |
| resto do estado | frontal | 68.710 | 851 | 1,24% | 936 |
| resto do estado | lateral | 107.968 | 657 | 0,61% | 675 |
| resto do estado | transversal | 48.121 | 573 | 1,19% | 589 |

## 6. Conta de papel (ESTIMATIVA): fila que sai mais rápido e a via transversal

Cruzamento de exemplo com 2 estágios, uma faixa crítica por estágio. Fluxo de saturação 1.800 veíc/h. Demanda 630 veíc/h na via principal e 450 veíc/h na transversal (y = 0,35 e 0,25). Tempo perdido no fim de cada estágio 3,15 s e no início 2,4 s (exemplo do MBST Vol. V, 2022, seção 6.2.1). Ciclo ótimo de Webster: (1,5 × Tp + 5) / (1 − Y). Atraso de Webster (1958) com verde efetivo proporcional a y.

### 6a. Ciclo reotimizado (o técnico refaz a programação)

| Cenário | Tempo perdido inicial por estágio (s) | Tempo perdido total (s) | Ciclo ótimo (s) | Capacidade transversal (veíc/h) | Atraso médio, todos (s/veíc) | Atraso na transversal (s/veíc) |
|---|---|---|---|---|---|---|
| hoje (exemplo do MBST) | 2,4 | 11,1 | 54,1 | 596 | 18,6 | 21,9 |
| aviso corta 0,3 s por estágio | 2,1 | 10,5 | 51,9 | 598 | 18,0 | 21,1 |
| aviso corta 1,0 s por estágio | 1,4 | 9,1 | 46,6 | 604 | 16,3 | 19,3 |
| todos conectados: 2,0 s a menos | 0,4 | 7,1 | 39,1 | 614 | 14,0 | 16,6 |

### 6b. Ciclo fixo de 90 s (programação não muda; cada estágio ganha o tempo como verde efetivo)

| Cenário | Verde efetivo transversal (s) | Capacidade transversal (veíc/h) | Ganho de capacidade | Atraso na transversal (s/veíc) |
|---|---|---|---|---|
| hoje (exemplo do MBST) | 32,9 | 658 | - | 27,4 |
| aviso corta 0,3 s por estágio | 33,2 | 664 | +0,9% | 27,0 |
| aviso corta 1,0 s por estágio | 33,9 | 678 | +3,0% | 26,2 |
| todos conectados: 2,0 s a menos | 34,9 | 698 | +6,1% | 25,1 |

Leitura: com o ciclo fixo (6b), cada estágio, o da transversal inclusive, ganha a própria partida mais rápida como verde efetivo. A capacidade sobe, mas o atraso da transversal quase não cai, porque o vermelho que ela espera continua do mesmo tamanho. O atraso cai mais quando alguém refaz os tempos e encurta o ciclo (6a) ou quando o controlador é adaptativo. Com ciclo fixo, a partida mais rápida de uma via não encurta o vermelho da outra; com ciclo refeito, encurta, porque o ciclo inteiro fica menor.
