# Os números do semáforo que se ajusta

Gerado por `node simulador/experimentos-sinal-ajusta.js`. Não edite à mão. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Todo número das tabelas é ESTIMATIVA (SIMULAÇÃO deste modelo, não medição). Cada cenário roda 200 sorteios, com as sementes de 9000 a 9199 (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para "Tempo fixo, sem aviso (hoje)" da mesma demanda, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de `experimentos-numeros.js`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.

A avenida é a de "Na avenida" (`simulador/avenida.js`): duas faixas por sentido, três semáforos e 600 carros por hora em cada faixa (ESCOLHA DO PROJETO; ORIGEM em `simulador/avenida.js`). Em cada cruzamento há a rua que cruza da cena E, uma fila sem quadra que não devolve fila para a avenida, por isso o atraso das duas ruas subestima o pior caso (ESCOLHA DO PROJETO; ORIGEM_CENA_E em `simulador/avenida.js`). Cada sorteio aquece 5 min, mede 60 min e dá até 30 min para os carros medidos saírem (ESCOLHA DO PROJETO).

O semáforo que se ajusta (atuado) usa um laço virtual a 40 m da linha, passagem de 3,0 s, verde de 15 a 60 s na avenida e de 7 a 30 s na rua que cruza (ESCOLHA DO PROJETO; ORIGEM_CONTROLE em `simulador/avenida.js`, faixa da FHWA não conferida). O coordenado mantém o ciclo de 90 s e a onda verde; o isolado ignora os dois (ESCOLHA DO PROJETO, desenho, decisão 6). O "ciclo médio" das tabelas é o tempo médio entre dois começos do verde da avenida (ESCOLHA DO PROJETO). No coordenado, quando ninguém chama na rua que cruza, a avenida segue no verde e esse intervalo junta dois ciclos do plano; por isso a média do coordenado fica perto de 90 s, mas não igual (INFERÊNCIA). Os detectores do modelo nunca falham, e na rua o adaptativo sem boa detecção pode piorar o trânsito (INFERÊNCIA sobre a nota 02 dos agentes). Os detectores contam carros num trecho fixo: nada de placa, rosto ou rota.

O aviso só conta o que já aconteceu: o sinal abriu. Com o semáforo que se ajusta, ele usa a hora em que o verde abriu de fato, sem prever o verde (desenho, decisão 7; ESCOLHA DO PROJETO). O "proposto" junta o aviso em todos os carros com 25% dos carros conectados (ESCOLHA DO PROJETO).

## Hipóteses registradas antes de rodar

As três hipóteses vêm do desenho e foram escritas antes de qualquer rodada (HIPÓTESE, desenho, decisão 15). A regra de cada veredito foi escrita no gerador antes da rodada completa, depois de uma rodada curta de teste, e entrou no Git no mesmo commit dos números, por isso o Git não prova a ordem (ESCOLHA DO PROJETO). Desde então ela não mudou, e um teste a prende: cada parte é uma diferença pareada, sorteio a sorteio, com o intervalo de 95% da média; a hipótese é "confirmada" com todas as partes a favor, "não confirmada" com alguma parte contra e "sem diferença clara" no resto (ESCOLHA DO PROJETO).

- **H1** (HIPÓTESE): Com pouca demanda na transversal, os dois atuados tiram mais atraso das duas ruas que o aviso para todos. Veredito: **confirmada**, pelo intervalo de 95% (ESTIMATIVA (SIMULAÇÃO)).
  - Regra (ESCOLHA DO PROJETO, escrita antes da rodada completa): na pouca demanda, o atraso das duas ruas do coordenado sem aviso e do isolado sem aviso, cada um menos o do tempo fixo com aviso para todos, com o intervalo todo abaixo de zero.
  - Pouca demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje)" menos o de "Tempo fixo, aviso do verde em todos os carros": −25,55 veíc·h por hora (−25,84 a −25,26); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Pouca demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)" menos o de "Tempo fixo, aviso do verde em todos os carros": −25,30 veíc·h por hora (−25,59 a −25,01); a favor (ESTIMATIVA (SIMULAÇÃO)).
- **H2** (HIPÓTESE): Com muita demanda na transversal, o atuado isolado perde a onda verde e pode ficar pior que o fixo na avenida; o coordenado não. Veredito: **não confirmada**, pelo intervalo de 95% (ESTIMATIVA (SIMULAÇÃO)).
  - Regra (ESCOLHA DO PROJETO, escrita antes da rodada completa): na muita demanda, o atraso na avenida do isolado sem aviso menos o do tempo fixo sem aviso com o intervalo todo acima de zero, e o do coordenado sem aviso menos o do tempo fixo sem aviso sem ficar todo acima de zero.
  - Muita demanda na rua que cruza: atraso na avenida (viagem menos a mesma viagem com a rua vazia e tudo verde) de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)" menos o de "Tempo fixo, sem aviso (hoje)": −46,50 s por viagem (−47,04 a −45,95); contra (ESTIMATIVA (SIMULAÇÃO)).
  - Muita demanda na rua que cruza: atraso na avenida (viagem menos a mesma viagem com a rua vazia e tudo verde) de "Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje)" menos o de "Tempo fixo, sem aviso (hoje)": −50,57 s por viagem (−51,11 a −50,03); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Por que não se confirmou (INFERÊNCIA): neste modelo, o tempo fixo de base dá à avenida 45 s de verde em 90 s qualquer que seja a demanda da rua que cruza, sem reajuste (ESCOLHA DO PROJETO). Com 400 veíc/h, a rua que cruza não satura: no tempo fixo, quem atravessa por ela espera em média 20,1 s, contra 18,6 s com 150 veíc/h (ESTIMATIVA (SIMULAÇÃO)). Contra um plano fixo reajustado para essa demanda, o isolado poderia perder (INFERÊNCIA). Na avenida, o isolado sem aviso fica com 30,0 s de atraso por viagem e 0,90 paradas, contra 25,9 s e 0,71 paradas do coordenado sem aviso (médias; ESTIMATIVA (SIMULAÇÃO)). A parte "perde a onda verde" aparece só contra o coordenado, não contra o tempo fixo (INFERÊNCIA).
- **H3** (HIPÓTESE): O aviso soma por cima de qualquer controle. No atuado, ele encurta o ciclo médio (fila mais junta acha a brecha antes). Veredito: **confirmada**, pelo intervalo de 95% (ESTIMATIVA (SIMULAÇÃO)).
  - Regra (ESCOLHA DO PROJETO, escrita antes da rodada completa): nas duas demandas e nos três controles, o atraso das duas ruas com aviso para todos menos o sem aviso, com o intervalo todo abaixo de zero; e, no isolado, o ciclo médio com aviso menos o sem aviso, com o intervalo todo abaixo de zero. O coordenado fica fora da parte do ciclo porque mantém o ciclo de 90 s do plano (ESCOLHA DO PROJETO, desenho, decisão 6).
  - Pouca demanda na rua que cruza: atraso das duas ruas juntas de "Tempo fixo, aviso do verde em todos os carros" menos o de "Tempo fixo, sem aviso (hoje)": −1,92 veíc·h por hora (−2,07 a −1,76); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Pouca demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje)": −0,32 veíc·h por hora (−0,33 a −0,31); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Pouca demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)": −0,47 veíc·h por hora (−0,53 a −0,41); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Muita demanda na rua que cruza: atraso das duas ruas juntas de "Tempo fixo, aviso do verde em todos os carros" menos o de "Tempo fixo, sem aviso (hoje)": −1,92 veíc·h por hora (−2,09 a −1,76); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Muita demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje)": −0,42 veíc·h por hora (−0,44 a −0,40); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Muita demanda na rua que cruza: atraso das duas ruas juntas de "Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)": −0,74 veíc·h por hora (−0,82 a −0,66); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Pouca demanda na rua que cruza: ciclo médio do semáforo de "Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)": −0,35 s (−0,53 a −0,16); a favor (ESTIMATIVA (SIMULAÇÃO)).
  - Muita demanda na rua que cruza: ciclo médio do semáforo de "Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros" menos o de "Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)": −0,98 s (−1,17 a −0,78); a favor (ESTIMATIVA (SIMULAÇÃO)).

## Pouca demanda na rua que cruza

A rua que cruza recebe 150 veíc/h por cruzamento, somando os dois lados (ESCOLHA DO PROJETO, desenho, decisão 8).

### Atraso na avenida (viagem menos a mesma viagem com a rua vazia e tudo verde) (s por viagem; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 76,5 | 69,6 a 86,2 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 72,8 | 67,0 a 83,2 | −3,7 (−4,0 a −3,4) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 68,7 | 63,6 a 75,6 | −7,8 (−8,1 a −7,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 18,7 | 17,4 a 20,1 | −57,9 (−58,4 a −57,3) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 18,0 | 16,9 a 19,3 | −58,5 (−59,0 a −57,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 17,4 | 16,3 a 18,6 | −59,1 (−59,7 a −58,6) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 23,8 | 22,3 a 25,3 | −52,7 (−53,3 a −52,2) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 23,0 | 21,6 a 24,4 | −53,5 (−54,1 a −53,0) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 22,3 | 20,8 a 23,6 | −54,2 (−54,8 a −53,7) | ESTIMATIVA (SIMULAÇÃO) |

### Espera de quem atravessa pela rua que cruza (s por carro; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 18,6 | 17,0 a 20,3 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 18,6 | 16,9 a 20,4 | sem diferença clara | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 18,5 | 16,9 a 20,2 | −0,08 (−0,11 a −0,05) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 38,9 | 36,5 a 41,3 | +20,3 (+20,1 a +20,5) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 38,9 | 36,5 a 41,2 | +20,3 (+20,1 a +20,5) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 38,9 | 36,5 a 41,3 | +20,3 (+20,1 a +20,5) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 19,7 | 17,8 a 21,5 | +1,0 (+0,9 a +1,2) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 19,3 | 17,5 a 21,4 | +0,7 (+0,5 a +0,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 18,8 | 16,9 a 20,9 | +0,21 (+0,02 a +0,41) | ESTIMATIVA (SIMULAÇÃO) |

### Atraso das duas ruas juntas (veíc·h por hora; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 42,0 | 37,8 a 48,1 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 40,1 | 36,5 a 45,5 | −1,9 (−2,1 a −1,8) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 38,0 | 34,7 a 42,6 | −4,0 (−4,2 a −3,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 14,5 | 13,4 a 15,6 | −27,5 (−27,8 a −27,2) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 14,2 | 13,2 a 15,2 | −27,8 (−28,1 a −27,5) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 13,9 | 12,8 a 14,8 | −28,1 (−28,4 a −27,8) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 14,8 | 13,7 a 15,8 | −27,2 (−27,5 a −26,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 14,3 | 13,3 a 15,3 | −27,7 (−28,0 a −27,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 13,9 | 12,9 a 14,9 | −28,1 (−28,4 a −27,8) | ESTIMATIVA (SIMULAÇÃO) |

### Paradas por viagem na avenida (paradas por viagem; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 1,67 | 1,53 a 1,90 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 1,61 | 1,48 a 1,82 | −0,06 (−0,07 a −0,05) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 1,54 | 1,43 a 1,68 | −0,12 (−0,13 a −0,12) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 0,47 | 0,42 a 0,51 | −1,20 (−1,22 a −1,19) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 0,44 | 0,39 a 0,48 | −1,23 (−1,24 a −1,22) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 0,44 | 0,39 a 0,48 | −1,23 (−1,24 a −1,22) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 0,68 | 0,60 a 0,75 | −0,99 (−1,01 a −0,98) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 0,64 | 0,56 a 0,72 | −1,03 (−1,04 a −1,02) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 0,64 | 0,57 a 0,71 | −1,03 (−1,04 a −1,02) | ESTIMATIVA (SIMULAÇÃO) |

### Ciclo médio do semáforo (s; só no semáforo que se ajusta, não se compara com o tempo fixo)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 91,0 | 89,8 a 92,8 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 91,0 | 89,8 a 92,9 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 91,0 | 89,8 a 92,8 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 56,8 | 53,4 a 60,4 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 56,5 | 52,9 a 60,1 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 55,6 | 52,7 a 59,2 | não se compara | ESTIMATIVA (SIMULAÇÃO) |

### Fração do tempo com verde na avenida (fração do tempo; só no semáforo que se ajusta, não se compara com o tempo fixo)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 0,79 | 0,79 a 0,80 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 0,79 | 0,79 a 0,80 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 0,79 | 0,79 a 0,80 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 0,68 | 0,66 a 0,69 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 0,68 | 0,66 a 0,69 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 0,67 | 0,65 a 0,69 | não se compara | ESTIMATIVA (SIMULAÇÃO) |

Saturação no modelo: somando os 9 cenários desta demanda, 0 sorteios saturaram; no pior cenário, ficaram em média 0,0 carros na fila da rua que cruza ao fim da rodada, fora do atraso (ESTIMATIVA (SIMULAÇÃO)).

## Muita demanda na rua que cruza

A rua que cruza recebe 400 veíc/h por cruzamento, somando os dois lados (ESCOLHA DO PROJETO, desenho, decisão 8).

### Atraso na avenida (viagem menos a mesma viagem com a rua vazia e tudo verde) (s por viagem; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 76,5 | 69,6 a 86,2 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 72,8 | 67,0 a 83,2 | −3,7 (−4,0 a −3,4) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 68,7 | 63,6 a 75,6 | −7,8 (−8,1 a −7,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 25,9 | 24,2 a 27,8 | −50,6 (−51,1 a −50,0) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 25,1 | 23,4 a 26,9 | −51,4 (−51,9 a −50,8) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 24,3 | 22,7 a 26,0 | −52,2 (−52,8 a −51,7) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 30,0 | 28,2 a 32,2 | −46,5 (−47,0 a −46,0) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 28,9 | 26,9 a 31,1 | −47,6 (−48,1 a −47,0) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 27,9 | 26,1 a 29,7 | −48,6 (−49,2 a −48,1) | ESTIMATIVA (SIMULAÇÃO) |

### Espera de quem atravessa pela rua que cruza (s por carro; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 20,1 | 19,1 a 21,4 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 20,1 | 19,1 a 21,5 | sem diferença clara | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 20,0 | 19,0 a 21,1 | −0,1 (−0,1 a −0,1) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 36,4 | 34,8 a 38,0 | +16,3 (+16,2 a +16,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 36,4 | 34,8 a 37,8 | +16,3 (+16,2 a +16,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 36,4 | 34,8 a 37,9 | +16,3 (+16,1 a +16,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 20,6 | 18,9 a 22,2 | +0,5 (+0,3 a +0,6) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 20,0 | 18,5 a 22,1 | sem diferença clara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 19,5 | 17,8 a 21,3 | −0,6 (−0,7 a −0,4) | ESTIMATIVA (SIMULAÇÃO) |

### Atraso das duas ruas juntas (veíc·h por hora; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 46,4 | 42,3 a 52,5 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 44,5 | 40,8 a 49,8 | −1,9 (−2,1 a −1,8) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 42,3 | 39,0 a 47,2 | −4,1 (−4,2 a −3,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 25,6 | 24,0 a 27,1 | −20,8 (−21,1 a −20,5) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 25,1 | 23,6 a 26,5 | −21,2 (−21,5 a −20,9) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 24,7 | 23,2 a 26,1 | −21,7 (−22,0 a −21,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 22,4 | 20,8 a 24,4 | −24,0 (−24,2 a −23,7) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 21,7 | 20,1 a 23,4 | −24,7 (−25,0 a −24,4) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 21,0 | 19,3 a 22,6 | −25,4 (−25,7 a −25,1) | ESTIMATIVA (SIMULAÇÃO) |

### Paradas por viagem na avenida (paradas por viagem; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Tempo fixo, sem aviso (hoje) | 1,67 | 1,53 a 1,90 | é a base | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso do verde em todos os carros | 1,61 | 1,48 a 1,82 | −0,06 (−0,07 a −0,05) | ESTIMATIVA (SIMULAÇÃO) |
| Tempo fixo, aviso em todos e 25% dos carros conectados | 1,54 | 1,43 a 1,68 | −0,12 (−0,13 a −0,12) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 0,71 | 0,64 a 0,77 | −0,96 (−0,97 a −0,95) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 0,68 | 0,61 a 0,74 | −0,99 (−1,00 a −0,98) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 0,68 | 0,61 a 0,74 | −0,99 (−1,01 a −0,98) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 0,90 | 0,82 a 1,00 | −0,77 (−0,79 a −0,76) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 0,85 | 0,75 a 0,93 | −0,82 (−0,83 a −0,81) | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 0,84 | 0,75 a 0,94 | −0,83 (−0,84 a −0,81) | ESTIMATIVA (SIMULAÇÃO) |

### Ciclo médio do semáforo (s; só no semáforo que se ajusta, não se compara com o tempo fixo)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 89,9 | 89,8 a 90,1 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 89,9 | 89,8 a 90,1 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 89,9 | 89,8 a 90,1 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 51,0 | 48,4 a 53,8 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 50,1 | 47,9 a 52,6 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 49,1 | 47,0 a 52,0 | não se compara | ESTIMATIVA (SIMULAÇÃO) |

### Fração do tempo com verde na avenida (fração do tempo; só no semáforo que se ajusta, não se compara com o tempo fixo)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Semáforo que se ajusta (atuado), coordenado, sem aviso (hoje) | 0,72 | 0,72 a 0,73 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso do verde em todos os carros | 0,72 | 0,71 a 0,73 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), coordenado, aviso em todos e 25% dos carros conectados | 0,72 | 0,71 a 0,73 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, sem aviso (hoje) | 0,59 | 0,58 a 0,61 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso do verde em todos os carros | 0,59 | 0,57 a 0,60 | não se compara | ESTIMATIVA (SIMULAÇÃO) |
| Semáforo que se ajusta (atuado), isolado, aviso em todos e 25% dos carros conectados | 0,58 | 0,57 a 0,60 | não se compara | ESTIMATIVA (SIMULAÇÃO) |

Saturação no modelo: somando os 9 cenários desta demanda, 0 sorteios saturaram; no pior cenário, ficaram em média 0,0 carros na fila da rua que cruza ao fim da rodada, fora do atraso (ESTIMATIVA (SIMULAÇÃO)).

## Sensibilidade da passagem

"Semáforo que se ajusta (atuado), isolado, sem aviso (hoje)", com pouca demanda na rua que cruza, rodado com outras passagens e 50 sorteios, sementes de 9000 a 9049 (ESCOLHA DO PROJETO, desenho, risco 6). Fica fora da página: mostra quanto o resultado do atuado depende de um valor escolhido sem faixa conferida (ESTIMATIVA (SIMULAÇÃO)). Usa só as 50 primeiras sementes da grade, por isso a linha da passagem do padrão (3,0 s) difere um pouco do número da grade, que usa 200 sorteios (ESCOLHA DO PROJETO). O parêntese depois do atraso é a faixa dos sorteios; o da coluna "Contra a passagem do padrão" é o intervalo de 95% da diferença (ESCOLHA DO PROJETO).

| Passagem | Atraso das duas ruas (veíc·h por hora; média e faixa dos sorteios) | Contra a passagem do padrão | Ciclo médio (s) | Fração de verde na avenida | Espera na rua que cruza (s) | Marcação |
|---:|---:|---:|---:|---:|---:|---|
| 2,0 s | 15,5 (14,5 a 16,8) | +0,6 (+0,4 a +0,7) | 48,1 | 0,62 | 13,4 | ESTIMATIVA (SIMULAÇÃO) |
| 3,0 s | 14,9 (13,9 a 16,0) | é o padrão | 56,8 | 0,68 | 19,8 | ESTIMATIVA (SIMULAÇÃO) |
| 4,0 s | 15,4 (14,1 a 16,3) | +0,4 (+0,3 a +0,5) | 69,8 | 0,73 | 27,5 | ESTIMATIVA (SIMULAÇÃO) |

Nada aqui manda ninguém avançar ou entrar: é um modelo de como o trânsito anda, não um conselho. O custo de ligar um controlador atuado e de mandar a hora do verde para os carros fica a preencher.

Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
