# Os números de cada circunstância

Gerado por `node simulador/experimentos-numeros.js`. Não edite à mão. Todo número daqui é **SIMULAÇÃO**. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Cada casa mostra a mudança média contra hoje, com o intervalo de 95% entre parênteses. Os sorteios são os mesmos com e sem a ajuda. "Sem diferença clara" quer dizer que o intervalo passa pelo zero. "A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora, ou que algum carro não saiu no prazo; aí a média perde o sentido e a tabela conta os dias.

## Um semáforo

Fila de 60 carros, para nunca faltar carro no verde. Distraído é o motorista que olhava o celular quando o sinal abriu. 200 sorteios por casa.

### Carros que passam por verde (melhor: mais)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 25% dos carros | Aviso em 50% dos carros | Aviso em 75% dos carros | Aviso em 100% dos carros | 25% dos carros conectados | 50% dos carros conectados | 75% dos carros conectados | 100% dos carros conectados | Reações medidas em Fortaleza | 30% de motos na fila | 50% autônomos sem conexão |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Verde de 15 s | 6,9 (6,0 a 7,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,6 (+0,4 a +0,7) | +0,6 (+0,5 a +0,7) | +1,4 (+1,3 a +1,6) | +2,9 (+2,8 a +3,1) | +5,1 (+5,0 a +5,2) | −1,2 (−1,3 a −1,1) | +0,2 (+0,2 a +0,3) | −0,9 (−1,0 a −0,8) |
| Verde de 30 s | 14,4 (14,0 a 15,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,5 (+0,4 a +0,6) | +0,9 (+0,8 a +1,0) | +2,4 (+2,3 a +2,6) | +5,1 (+4,9 a +5,3) | +9,6 (+9,5 a +9,7) | −2,3 (−2,5 a −2,2) | +0,3 (+0,2 a +0,4) | −2,0 (−2,1 a −1,9) |
| Verde de 45 s | 21,7 (21,0 a 22,0) | +0,1 (+0,1 a +0,2) | +0,2 (+0,1 a +0,3) | +0,3 (+0,2 a +0,4) | +0,4 (+0,3 a +0,5) | +1,3 (+1,2 a +1,4) | +3,5 (+3,4 a +3,7) | +7,4 (+7,2 a +7,6) | +14,3 (+14,2 a +14,4) | −3,2 (−3,4 a −3,0) | +0,7 (+0,6 a +0,8) | −2,8 (−2,9 a −2,7) |
| Verde de 60 s | 29,2 (28,0 a 30,0) | +0,2 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,4 (+0,3 a +0,5) | +0,6 (+0,5 a +0,7) | +1,6 (+1,5 a +1,7) | +4,5 (+4,3 a +4,7) | +9,6 (+9,3 a +9,8) | +17,8 (+17,7 a +17,9) | −4,1 (−4,3 a −3,9) | +0,9 (+0,8 a +1,0) | −3,7 (−3,8 a −3,6) |
| Verde de 30 s, ninguém distraído | 14,9 (14,0 a 15,0) | 0,0 (0,0 a 0,0) | 0,0 (0,0 a +0,1) | 0,0 (0,0 a +0,1) | +0,1 (0,0 a +0,1) | +0,8 (+0,7 a +0,9) | +2,3 (+2,1 a +2,4) | +4,8 (+4,6 a +5,0) | +9,1 (+9,1 a +9,2) | −2,5 (−2,7 a −2,4) | +0,2 (+0,1 a +0,3) | −2,3 (−2,4 a −2,2) |
| Verde de 30 s, 30% distraídos | 14,1 (13,0 a 15,0) | +0,2 (+0,1 a +0,3) | +0,3 (+0,2 a +0,4) | +0,6 (+0,5 a +0,7) | +0,8 (+0,7 a +0,9) | +0,9 (+0,8 a +1,0) | +2,5 (+2,3 a +2,6) | +5,2 (+5,0 a +5,4) | +9,9 (+9,7 a +10,0) | −2,3 (−2,4 a −2,1) | +0,3 (+0,3 a +0,4) | −1,9 (−2,0 a −1,7) |
| Verde de 30 s, rua cheia depois do sinal | 8,0 (8,0 a 8,0) | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | sem diferença clara | +0,5 (+0,4 a +0,5) | −1,9 (−2,0 a −1,9) |
| Verde de 30 s, aviso chegando 2 s depois do verde (como em Hamburgo) | 14,4 (14,0 a 15,0) | +0,1 (0,0 a +0,1) | +0,1 (+0,1 a +0,2) | +0,2 (+0,1 a +0,3) | +0,2 (+0,2 a +0,3) | +0,9 (+0,8 a +1,0) | +2,4 (+2,3 a +2,6) | +5,1 (+4,9 a +5,3) | +9,6 (+9,5 a +9,7) | −2,3 (−2,5 a −2,2) | +0,3 (+0,2 a +0,4) | −2,0 (−2,1 a −1,9) |

Reações medidas em Fortaleza: troca só a reação do motorista pela medida em Fortaleza (Fontes et al. 2022, lida na Tabela 2 da dissertação de Pedrosa, UFC, 2025; CONFIRMADO (texto) em Pedrosa; conversão para a lognormal: INFERÊNCIA; docs/dados/reacoes-fortaleza.md). A reação medida na rua já inclui quem estava distraído, e o modelo sorteia distraídos por cima: nas linhas com distraídos, a conta pesa contra Fortaleza. Para não contar a distração duas vezes, olhe a linha "Verde de 30 s, ninguém distraído". O modelo só conta a reação dos seguintes depois que o da frente anda: o intervalo entre as partidas sai acima do medido.

30% de motos na fila: a fração é ESCOLHA DO PROJETO, para mostrar o efeito; cada moto à frente soma de 0,3 a 0,7 s à partida de quem vem atrás (Torquato et al., Transportes, ANPET, 2020, medido em Fortaleza; CONFIRMADO (texto)) e ocupa 2,2 m (ESCOLHA DO PROJETO). A tabela conta motos e carros que passam.

Metade autônomos sem conexão (a fração de 50% é ESCOLHA DO PROJETO): só sensor, sem rede, com as reações medidas dos robotáxis Waymo atrás de um motorista (Wang et al., TRR 2023; CONFIRMADO (texto) as reações e os 5,2 m parado; o resto é ESCOLHA DO PROJETO): reagem com folga e param mais longe. Não é o carro conectado.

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

## Trânsito denso que trava sozinho

Cem carros numa pista circular de uma faixa, 15 min medidos depois de 10 min de aquecimento. Nada cruza a pista: as freadas nascem dos erros de estimativa e da demora de cada motorista. "Quase para" é passar de mais de 30 km/h a menos de 5 km/h num trecho de 480 m (o que se vê, na I-80, de quem cruza o trecho filmado). A velocidade é a média de todos os carros no espaço, não a média por célula. 200 sorteios por casa.

### Carros que quase param em 480 m (melhor: menos)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 50% dos carros | Aviso antigo (freada forte de um carro) em 50% dos carros | 1% dos carros conectados | 2% dos carros conectados | 5% dos carros conectados | 10% dos carros conectados | 50% dos carros conectados | 100% dos carros conectados | 50% com ACC de fábrica |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Trânsito pesado (52 carros por km) | 7,0 (0,0 a 26,3) | −0,9 (−1,1 a −0,6) | −0,1 (−0,1 a 0,0) | −1,0 (−1,5 a −0,5) | −1,9 (−2,6 a −1,3) | −3,9 (−4,9 a −2,8) | −6,2 (−7,8 a −4,5) | −7,0 (−8,7 a −5,3) | −7,0 (−8,7 a −5,3) | +62,8 (+59,9 a +65,7) |
| Trânsito muito pesado (62 carros por km) | 26,4 (0,1 a 65,7) | −2,0 (−2,4 a −1,6) | sem diferença clara | −2,4 (−3,3 a −1,5) | −4,2 (−5,4 a −3,0) | −11,4 (−13,4 a −9,5) | −19,0 (−21,9 a −16,0) | −26,4 (−30,0 a −22,9) | −26,4 (−30,0 a −22,9) | +67,7 (+63,8 a +71,6) |

### Velocidade média dos carros (melhor: mais)

| Circunstância | Hoje (8 em cada 10 dias) | Aviso em 50% dos carros | Aviso antigo (freada forte de um carro) em 50% dos carros | 1% dos carros conectados | 2% dos carros conectados | 5% dos carros conectados | 10% dos carros conectados | 50% dos carros conectados | 100% dos carros conectados | 50% com ACC de fábrica |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Trânsito pesado (52 carros por km) | 23,4 (22,3 a 24,5) | 0,0 (0,0 a 0,0) | sem diferença clara | 0,0 (0,0 a 0,0) | +0,1 (+0,1 a +0,1) | +0,1 (+0,1 a +0,2) | +0,3 (+0,2 a +0,3) | +0,6 (+0,6 a +0,7) | +0,9 (+0,8 a +0,9) | −5,5 (−5,6 a −5,4) |
| Trânsito muito pesado (62 carros por km) | 16,1 (15,2 a 17,0) | 0,0 (0,0 a 0,0) | sem diferença clara | 0,0 (0,0 a 0,0) | 0,0 (0,0 a 0,0) | +0,1 (+0,1 a +0,1) | +0,2 (+0,2 a +0,2) | +0,5 (+0,4 a +0,5) | +0,6 (+0,6 a +0,6) | −4,0 (−4,1 a −4,0) |

### O modelo (hoje) contra a rodovia real (I-80)

| Circunstância | Período da I-80 | Quase param: modelo | Quase param: I-80 | Onda de freada: modelo | Onda: I-80 | Densidade da I-80 |
|---|---|---:|---:|---:|---:|---:|
| Trânsito pesado (52 carros por km) | período A (17 min) | 7,0% | 24,1% | 21,6 km/h | 21,6 km/h | 43 carros/km |
| Trânsito muito pesado (62 carros por km) | período B (32 min) | 26,4% | 32,5% | 21,6 km/h | 21,6 km/h | 57 carros/km |

Na I-80, "quase param" usa a velocidade suavizada em 1 s e só os carros que cruzam o trecho inteiro, como o anel conta passagens completas por trechos de 480 m. Sem suavizar e contando todos os carros, dá 40,4% e 33,0%: o ruído da transcrição do vídeo infla a conta (medida de 15/12/2026, docs/dados/ngsim.md). A onda do modelo é a média dos sorteios em que ela foi medida, com o mesmo método da I-80; o método só dá degraus (18, 21,6 e 27 km/h). Sem onda nos cenários com carros conectados: o método não serve para eles. MEDIDO NA I-80 (RUA REAL, EUA, 2005) e SIMULAÇÃO lado a lado: não é o Brasil.

**Os dois avisos.** O aviso no celular dispara pela queda de velocidade à frente: a média dos carros entre 50 e 500 m à frente cai abaixo de 24 km/h e fica ao menos 10 km/h abaixo da do próprio carro, como os alertas de fim de fila de verdade. Só 21% dos alertados reagem, 43% dos alertas são falsos e 8% chegam 10 s atrasados (ESTIMATIVA, Purdue/Drivewyze 2025; a origem de cada parâmetro fica em ORIGEM, simulador/estrada.js). O aviso só informa: o motorista decide. Ele ficou em efeito 5,10% do tempo no trânsito pesado e 5,29% do tempo no trânsito muito pesado nos carros com aviso.

**O aviso antigo (freada forte de um carro): o resultado nulo.** Com o gatilho antigo (freada de 3 m/s² ou mais forte de um carro a mais de 5 km/h, até 500 m à frente), o aviso ficou em efeito 0,00% do tempo no trânsito pesado e 0,00% do tempo no trânsito muito pesado nos carros com aviso: no trânsito denso quase ninguém freia assim de repente. Por isso o número dele quase não muda nada. Fica na tabela para comparar.

**ACC de fábrica.** O piloto automático adaptativo comum, com o controle de Gunter et al. (ganhos e atraso publicados; ORIGEM em simulador/estrada.js), sem o erro de estimativa do motorista e sem rede. Ele é instável em fila, como os testes de Gunter et al. mostraram. O motorista freia por cima dele quando o espaço fica curto: essa regra é ESCOLHA DO PROJETO, sem fonte, e pesa nos números. Mesmo assim, houve batida no modelo em 10 dos 200 sorteios no trânsito pesado e 7 dos 200 sorteios no trânsito muito pesado (veja a segurança abaixo). Simulação, sem medição na rua.

Segurança no modelo (nada segura os carros: batida e freio no limite só são contados; os sorteios são os mesmos em todas as casas). Sorteios com problema, de 200: trânsito pesado, 50% com ACC de fábrica: 10 com batida e 0 com freio no limite de 9 m/s²; trânsito muito pesado, Hoje: 1 com batida e 0 com freio no limite de 9 m/s²; trânsito muito pesado, Aviso antigo (freada forte de um carro) em 50% dos carros: 1 com batida e 0 com freio no limite de 9 m/s²; trânsito muito pesado, 1% dos carros conectados: 1 com batida e 0 com freio no limite de 9 m/s²; trânsito muito pesado, 2% dos carros conectados: 1 com batida e 0 com freio no limite de 9 m/s²; trânsito muito pesado, 50% com ACC de fábrica: 7 com batida e 0 com freio no limite de 9 m/s²; nas outras casas, nenhum. Menor espaço livre entre carros: trânsito pesado, 0,01 m (Hoje), 0,57 m (Aviso em 50% dos carros), 0,01 m (Aviso antigo (freada forte de um carro) em 50% dos carros), 0,63 m (1% dos carros conectados), 0,38 m (2% dos carros conectados), 0,34 m (5% dos carros conectados), 0,71 m (10% dos carros conectados), 2,52 m (50% dos carros conectados), 3,91 m (100% dos carros conectados), −0,32 m (50% com ACC de fábrica); trânsito muito pesado, −0,32 m (Hoje), 0,27 m (Aviso em 50% dos carros), −0,32 m (Aviso antigo (freada forte de um carro) em 50% dos carros), −0,32 m (1% dos carros conectados), −0,16 m (2% dos carros conectados), 0,55 m (5% dos carros conectados), 0,77 m (10% dos carros conectados), 1,68 m (50% dos carros conectados), 2,80 m (100% dos carros conectados), −0,73 m (50% com ACC de fábrica).

**Faixa entre modelos (carros que quase param em 480 m).** Os conectados tiram de 6 a 63 pontos, e o aviso de 0 a 12 pontos, conforme o modelo. No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s². Os modelos não usam o mesmo aviso: no HDM desta tela, ele dispara pela queda de velocidade à frente e só 21% dos alertados reagem; o Gipps e o anel IDM rodaram com o aviso da própria abordagem. Parte da diferença vem do aviso, não só do modelo. Modelos rodados pelo projeto em 15/12/2026: o HDM em anel desta tela e os outros dois que respeitam as restrições e se comparam à I-80, com a origem de cada número em docs/dados/estrada-modelos.md. ESTIMATIVA: faixa entre modelos, não intervalo de confiança. Use a faixa, nunca um número só.

O modelo reproduz a velocidade da onda de freada (cerca de 22 km/h) e as distâncias entre carros medidas na I-80 (EUA, 2005). A fração de carros que quase param chega perto da medida num período e não no outro: no trânsito muito pesado, 26,4% no modelo e 32,5% na I-80; no pesado, 7,0% e 24,1%. A densidade não bate: o modelo usa 52 e 62 carros por km, e a I-80 tinha 43,4 e 56,7. O tamanho do ganho do aviso e dos carros conectados depende do modelo: em modelos diferentes ele variou de 6 a 63 pontos (conectados) e de 0 a 12 pontos (aviso). No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s².

Este anel é otimista com os conectados: o carro conectado não erra a estimativa. Com o modelo de Gipps e perturbações tiradas da I-80, os conectados tiraram só 6,9 pontos das quase paradas.

Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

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
