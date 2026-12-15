# Os números de cada circunstância

Gerado por `node simulador/experimentos-numeros.js`. Não edite à mão. Todo número daqui é **SIMULAÇÃO**. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Cada casa mostra a mudança média contra hoje, com o intervalo de 95% entre parênteses. Os sorteios são os mesmos com e sem a ajuda. "Sem diferença clara" quer dizer que o intervalo passa pelo zero. "A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora, ou que algum carro não saiu no prazo; aí a média perde o sentido e a tabela conta os dias.

## Um semáforo

Fila de 60 carros, para nunca faltar carro no verde. Distraído é o motorista que olhava o celular quando o sinal abriu. 200 sorteios por casa.

### Carros que passam por verde (melhor: mais)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Verde de 15 s | 6,9 (6,0 a 7,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,6 (+0,4 a +0,7) | +0,6 (+0,5 a +0,7) | +1,4 (+1,3 a +1,6) | +2,9 (+2,8 a +3,1) | +5,1 (+5,0 a +5,2) |
| Verde de 30 s | 14,4 (14,0 a 15,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,5 (+0,4 a +0,6) | +0,9 (+0,8 a +1,0) | +2,4 (+2,3 a +2,6) | +5,1 (+4,9 a +5,3) | +9,6 (+9,5 a +9,7) |
| Verde de 45 s | 21,7 (21,0 a 22,0) | +0,1 (+0,1 a +0,2) | +0,2 (+0,1 a +0,3) | +0,3 (+0,2 a +0,4) | +0,4 (+0,3 a +0,5) | +1,3 (+1,2 a +1,4) | +3,5 (+3,4 a +3,7) | +7,4 (+7,2 a +7,6) | +14,3 (+14,2 a +14,4) |
| Verde de 60 s | 29,2 (28,0 a 30,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,6 (+0,5 a +0,7) | +1,6 (+1,5 a +1,7) | +4,5 (+4,3 a +4,7) | +9,6 (+9,3 a +9,8) | +17,8 (+17,7 a +17,9) |
| Verde de 30 s, ninguém distraído | 14,9 (14,0 a 15,0) | 0,0 (0,0 a 0,0) | 0,0 (0,0 a +0,1) | 0,0 (0,0 a +0,1) | +0,1 (0,0 a +0,1) | +0,8 (+0,7 a +0,9) | +2,3 (+2,1 a +2,4) | +4,8 (+4,6 a +5,0) | +9,1 (+9,1 a +9,2) |
| Verde de 30 s, 30% distraídos | 14,1 (13,0 a 15,0) | +0,2 (+0,1 a +0,3) | +0,3 (+0,2 a +0,4) | +0,6 (+0,5 a +0,7) | +0,8 (+0,7 a +0,9) | +0,9 (+0,8 a +1,0) | +2,5 (+2,3 a +2,6) | +5,2 (+5,0 a +5,4) | +9,9 (+9,7 a +10,0) |
| Verde de 30 s, rua cheia depois do sinal | 8,0 (8,0 a 8,0) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |
| Verde de 30 s, aviso chegando 2 s depois do verde (como em Hamburgo) | 14,4 (14,0 a 15,0) | +0,1 (0,0 a +0,1) | +0,1 (+0,1 a +0,2) | +0,2 (+0,1 a +0,3) | +0,2 (+0,2 a +0,3) | +0,9 (+0,8 a +1,0) | +2,4 (+2,3 a +2,6) | +5,1 (+4,9 a +5,3) | +9,6 (+9,5 a +9,7) |

## Alguém avança o vermelho

A chance de conflito grave com o primeiro carro da fila, a cada 100 motoristas que avançam o vermelho da outra rua. O tempo é o intervalo em que todos os sinais ficam vermelhos. 200 sorteios por casa.

### Conflitos graves a cada 100 avanços (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 s de vermelho para todos | 2,7 (0,2 a 5,0) | +0,4 (+0,3 a +0,6) | +0,9 (+0,7 a +1,1) | +1,3 (+1,1 a +1,5) | +1,5 (+1,3 a +1,7) | +1,9 (+1,4 a +2,4) | +4,2 (+3,6 a +4,7) | +5,8 (+5,3 a +6,3) | +7,3 (+7,1 a +7,6) |
| 2 s de vermelho para todos | 0,7 (0,1 a 1,2) | +0,1 (+0,1 a +0,1) | +0,2 (+0,2 a +0,3) | +0,3 (+0,3 a +0,4) | +0,4 (+0,3 a +0,4) | +0,5 (+0,3 a +0,6) | +1,0 (+0,9 a +1,1) | +1,4 (+1,3 a +1,5) | +1,8 (+1,7 a +1,9) |
| 3 s de vermelho para todos | 0,2 (0,0 a 0,3) | 0,0 (0,0 a 0,0) | +0,1 (0,0 a +0,1) | +0,1 (+0,1 a +0,1) | +0,1 (+0,1 a +0,1) | +0,1 (+0,1 a +0,1) | +0,2 (+0,2 a +0,3) | +0,3 (+0,3 a +0,4) | +0,4 (+0,4 a +0,5) |

## Três semáforos seguidos

Fila de 30 carros e semáforos a 200 m um do outro, com 30 s de verde a cada 90 s. 100 sorteios por casa.

### Atraso por carro (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Onda verde | 77 (73 a 82) | −1 (−1 a 0) | −2 (−3 a −1) | −3 (−4 a −2) | −4 (−5 a −3) | −6 (−7 a −6) | −15 (−15 a −14) | −23 (−23 a −22) | −30 (−31 a −30) |
| Todos abrem juntos | 151 (145 a 157) | −1 (−2 a −1) | −3 (−3 a −2) | −4 (−5 a −3) | −6 (−7 a −5) | −7 (−8 a −6) | −16 (−17 a −14) | −29 (−30 a −28) | −39 (−40 a −38) |
| Sinais desencontrados | 128 (125 a 132) | −1 (−1 a 0) | −1 (−2 a −1) | −3 (−3 a −2) | −3 (−4 a −2) | −6 (−7 a −5) | −12 (−13 a −12) | −19 (−20 a −18) | −25 (−26 a −25) |

### Paradas depois do 1º semáforo, por carro (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Onda verde | 0,05 (0,00 a 0,10) | sem diferença clara | −0,01 (−0,01 a 0,00) | −0,01 (−0,02 a 0,00) | −0,02 (−0,03 a −0,01) | sem diferença clara | −0,03 (−0,04 a −0,02) | −0,04 (−0,04 a −0,03) | −0,05 (−0,05 a −0,04) |
| Todos abrem juntos | 1,27 (1,23 a 1,30) | −0,01 (−0,01 a 0,00) | −0,01 (−0,02 a −0,01) | −0,02 (−0,02 a −0,01) | −0,03 (−0,04 a −0,02) | sem diferença clara | −0,03 (−0,04 a −0,02) | −0,13 (−0,14 a −0,12) | −0,17 (−0,18 a −0,16) |
| Sinais desencontrados | 2,00 (2,00 a 2,00) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | 0,00 (0,00 a 0,00) | sem diferença clara |

## Uma freada na estrada

Quarenta carros a 54 km/h. O primeiro freia, segura por 2 s e volta a andar. 200 sorteios por casa.

### Carros que param por completo (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| O primeiro cai para 30 km/h | 24,9 (22,0 a 28,0) | −7,9 (−8,5 a −7,3) | −16,0 (−16,7 a −15,3) | −22,8 (−23,3 a −22,3) | −24,9 (−25,3 a −24,6) | −24,9 (−25,3 a −24,6) | −24,9 (−25,3 a −24,6) | −24,9 (−25,3 a −24,6) | −24,9 (−25,3 a −24,6) |
| O primeiro cai para 20 km/h | 32,1 (30,0 a 34,0) | −8,6 (−9,2 a −8,0) | −16,4 (−17,1 a −15,7) | −23,4 (−24,0 a −22,8) | −29,5 (−29,9 a −29,2) | −31,5 (−31,9 a −31,2) | −32,1 (−32,4 a −31,9) | −32,1 (−32,4 a −31,9) | −32,1 (−32,4 a −31,9) |
| O primeiro cai para 11 km/h | 36,7 (35,0 a 39,0) | −8,1 (−8,8 a −7,5) | −16,2 (−16,9 a −15,6) | −22,5 (−23,1 a −22,0) | −27,9 (−28,2 a −27,7) | −34,0 (−34,4 a −33,6) | −36,4 (−36,6 a −36,2) | −36,6 (−36,8 a −36,4) | −36,7 (−36,9 a −36,5) |

### Atraso por carro (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| O primeiro cai para 30 km/h | 16,3 (14,3 a 18,2) | −4,4 (−4,7 a −4,1) | −7,8 (−8,1 a −7,5) | −10,1 (−10,3 a −9,9) | −11,3 (−11,5 a −11,1) | −10,0 (−10,2 a −9,8) | −11,6 (−11,8 a −11,3) | −12,3 (−12,5 a −12,0) | −12,8 (−13,0 a −12,6) |
| O primeiro cai para 20 km/h | 22,7 (20,9 a 24,5) | −5,0 (−5,3 a −4,6) | −8,7 (−9,0 a −8,3) | −11,1 (−11,4 a −10,9) | −12,8 (−12,9 a −12,6) | −11,7 (−12,0 a −11,3) | −14,6 (−14,9 a −14,4) | −15,9 (−16,1 a −15,7) | −16,8 (−17,0 a −16,6) |
| O primeiro cai para 11 km/h | 26,6 (25,1 a 28,1) | −4,8 (−5,1 a −4,4) | −7,8 (−8,2 a −7,5) | −9,8 (−10,1 a −9,6) | −11,3 (−11,5 a −11,2) | −11,0 (−11,4 a −10,6) | −14,8 (−15,0 a −14,5) | −16,6 (−16,8 a −16,4) | −17,9 (−18,0 a −17,7) |

## A avenida do dia a dia

Avenida de 800 m com duas faixas por sentido, três semáforos, ônibus, trocas de faixa, ruas laterais, distraídos e decisão no amarelo. Cada dia mede uma hora. 20 sorteios por casa.

### Viagem de 800 m (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300 carros por hora em cada faixa | 107 (104 a 109) | −1 (−1 a 0) | −1 (−1 a −1) | −2 (−2 a −2) | −3 (−3 a −2) | −2 (−2 a −2) | −4 (−5 a −4) | −7 (−7 a −6) | −9 (−10 a −9) |
| 400 carros por hora em cada faixa | 116 (114 a 119) | −1 (−1 a −1) | −1 (−2 a −1) | −2 (−2 a −2) | −3 (−3 a −3) | −3 (−3 a −2) | −6 (−6 a −5) | −9 (−10 a −9) | −13 (−14 a −13) |
| 500 carros por hora em cada faixa | 125 (122 a 129) | −1 (−1 a 0) | −1 (−1 a −1) | −2 (−2 a −2) | −3 (−3 a −2) | −3 (−3 a −3) | −6 (−7 a −6) | −11 (−11 a −10) | −16 (−16 a −15) |
| 600 carros por hora em cada faixa | 138 (133 a 145) | sem diferença clara | −2 (−3 a −1) | −3 (−4 a −2) | −3 (−4 a −2) | −5 (−6 a −4) | −10 (−11 a −9) | −16 (−17 a −14) | −21 (−23 a −20) |
| 700 carros por hora em cada faixa | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 1 de 20 dias | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias |
| 600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo) | 138 (133 a 145) | sem diferença clara | −1 (−1 a 0) | −1 (−1 a 0) | −2 (−2 a −1) | −5 (−6 a −4) | −10 (−11 a −9) | −16 (−17 a −14) | −21 (−23 a −20) |
| 600 carros por faixa, conectado só com a informação (mesma distância de um motorista) | 138 (133 a 145) | sem diferença clara | −2 (−3 a −1) | −3 (−4 a −2) | −3 (−4 a −2) | −2 (−3 a −1) | −4 (−6 a −3) | −6 (−7 a −5) | −8 (−9 a −7) |

### Paradas por carro (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300 carros por hora em cada faixa | 1,13 (1,08 a 1,19) | −0,01 (−0,01 a 0,00) | −0,02 (−0,02 a −0,02) | −0,03 (−0,03 a −0,03) | −0,04 (−0,04 a −0,03) | −0,02 (−0,03 a −0,02) | −0,05 (−0,06 a −0,04) | −0,08 (−0,08 a −0,07) | −0,10 (−0,11 a −0,09) |
| 400 carros por hora em cada faixa | 1,28 (1,24 a 1,34) | −0,01 (−0,01 a −0,01) | −0,02 (−0,03 a −0,02) | −0,03 (−0,04 a −0,03) | −0,04 (−0,05 a −0,04) | −0,03 (−0,04 a −0,03) | −0,07 (−0,08 a −0,06) | −0,11 (−0,12 a −0,10) | −0,16 (−0,17 a −0,15) |
| 500 carros por hora em cada faixa | 1,42 (1,36 a 1,49) | −0,01 (−0,01 a 0,00) | −0,02 (−0,02 a −0,01) | −0,03 (−0,04 a −0,03) | −0,04 (−0,05 a −0,04) | −0,04 (−0,04 a −0,03) | −0,08 (−0,09 a −0,07) | −0,13 (−0,14 a −0,12) | −0,19 (−0,20 a −0,18) |
| 600 carros por hora em cada faixa | 1,64 (1,51 a 1,80) | sem diferença clara | −0,03 (−0,04 a −0,01) | −0,04 (−0,06 a −0,02) | −0,05 (−0,07 a −0,02) | −0,06 (−0,08 a −0,04) | −0,14 (−0,17 a −0,11) | −0,21 (−0,24 a −0,18) | −0,27 (−0,30 a −0,24) |
| 700 carros por hora em cada faixa | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 1 de 20 dias | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias |
| 600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo) | 1,64 (1,51 a 1,80) | sem diferença clara | sem diferença clara | sem diferença clara | −0,02 (−0,04 a −0,01) | −0,06 (−0,08 a −0,04) | −0,14 (−0,17 a −0,11) | −0,21 (−0,24 a −0,18) | −0,27 (−0,30 a −0,24) |
| 600 carros por faixa, conectado só com a informação (mesma distância de um motorista) | 1,64 (1,51 a 1,80) | sem diferença clara | −0,03 (−0,04 a −0,01) | −0,04 (−0,06 a −0,02) | −0,05 (−0,07 a −0,02) | sem diferença clara | −0,09 (−0,12 a −0,06) | −0,12 (−0,15 a −0,10) | −0,16 (−0,18 a −0,14) |

### Freadas fortes a cada 100 carros (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300 carros por hora em cada faixa | 0,83 (0,54 a 1,22) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | −0,17 (−0,33 a 0,00) | sem diferença clara |
| 400 carros por hora em cada faixa | 0,79 (0,49 a 1,06) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,15 (+0,04 a +0,26) | +0,29 (+0,12 a +0,46) |
| 500 carros por hora em cada faixa | 0,70 (0,40 a 0,95) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,17 (+0,05 a +0,30) | +0,32 (+0,18 a +0,45) | +0,85 (+0,66 a +1,05) |
| 600 carros por hora em cada faixa | 0,60 (0,38 a 0,81) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,22 (+0,10 a +0,35) | +0,48 (+0,34 a +0,62) | +1,05 (+0,92 a +1,19) |
| 700 carros por hora em cada faixa | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 1 de 20 dias | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias |
| 600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo) | 0,60 (0,38 a 0,81) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,22 (+0,10 a +0,35) | +0,48 (+0,34 a +0,62) | +1,05 (+0,92 a +1,19) |
| 600 carros por faixa, conectado só com a informação (mesma distância de um motorista) | 0,60 (0,38 a 0,81) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |

### Passagens no vermelho a cada mil (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300 carros por hora em cada faixa | 5,3 (4,3 a 6,0) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | −0,9 (−1,4 a −0,5) |
| 400 carros por hora em cada faixa | 5,5 (4,5 a 6,6) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,4 (0,0 a +0,8) | sem diferença clara | sem diferença clara | sem diferença clara |
| 500 carros por hora em cada faixa | 4,8 (3,7 a 5,7) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |
| 600 carros por hora em cada faixa | 4,8 (4,0 a 5,3) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |
| 700 carros por hora em cada faixa | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 1 de 20 dias | a rua não dá conta em 2 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias | a rua não dá conta em 0 de 20 dias |
| 600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo) | 4,8 (4,0 a 5,3) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |
| 600 carros por faixa, conectado só com a informação (mesma distância de um motorista) | 4,8 (4,0 a 5,3) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara |

### Quanto cada coisa custa na viagem, por movimento (s)

| O que | 300 carros por hora em cada faixa | 400 carros por hora em cada faixa | 500 carros por hora em cada faixa | 600 carros por hora em cada faixa | 700 carros por hora em cada faixa | 600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo) | 600 carros por faixa, conectado só com a informação (mesma distância de um motorista) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ônibus parando na faixa | +1 | +2 | +4 | +10 | a rua não dá conta em 2 de 20 dias com isso, e em 0 sem isso | +10 | +10 |
| Cada um decide de um jeito no amarelo | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | a rua não dá conta em 2 de 20 dias com isso, e em 3 sem isso | sem diferença clara | sem diferença clara |
| Troca de faixa | −12 | −17 | −32 | a rua não dá conta em 0 de 20 dias com isso, e em 9 sem isso | a rua não dá conta em 2 de 20 dias com isso, e em 20 sem isso | a rua não dá conta em 0 de 20 dias com isso, e em 9 sem isso | a rua não dá conta em 0 de 20 dias com isso, e em 9 sem isso |
| Ruas laterais | −1 | −1 | −2 | −2 | a rua não dá conta em 2 de 20 dias com isso, e em 0 sem isso | −2 | −2 |
| Motoristas distraídos | +2 | +2 | +2 | +2 | a rua não dá conta em 2 de 20 dias com isso, e em 1 sem isso | +2 | +2 |
