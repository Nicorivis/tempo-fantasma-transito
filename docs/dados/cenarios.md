## Todos os cenários, nas duas cenas

Gerado por `node analises/cenarios.js` em 2026-12-15. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

### Semáforo: fila de 20 carros, 30 s de verde, 17% de motoristas no celular

| Cenário | Carros que passam por verde (média) | 8 de cada 10 filas | O 10º da fila sai aos (média) |
|---|---:|---:|---:|
| Hoje (ninguém com ajuda) | 14,5 | 13 a 15 | 12,5 s |
| Aviso no celular para todos | 15,0 (+0,5) | 15 a 15 | 11,5 s |
| Proposto: aviso para todos e 1 em cada 4 conectado | 15,6 (+1,2) | 15 a 16 | 10,1 s |
| Metade conectados, metade sem ajuda | 16,8 (+2,3) | 16 a 18 | 8,5 s |
| Todos conectados | 20,0 (+5,5) | 20 a 20 | 0,5 s |
| Reações medidas em Fortaleza | 12,0 (−2,4) | 10 a 14 | 18,5 s |
| Reações medidas em Fortaleza, sem sortear distraídos (a reação medida já os inclui) | 12,3 (−2,2) | 11 a 14 | 17,8 s |
| 30% de motos na fila | 14,7 (+0,2) | 14 a 15 | 13,2 s |
| Metade autônomos sem conexão | 12,4 (−2,1) | 12 a 13 | 15,6 s |

As últimas linhas não são ajudas: mudam quem está na fila, contra o mesmo "Hoje". Fortaleza troca só a reação do motorista pela medida em Fortaleza (Fontes et al. 2022, na Tabela 2 de Pedrosa, UFC, 2025; CONFIRMADO (texto) em Pedrosa; docs/dados/reacoes-fortaleza.md). A reação medida já inclui quem estava distraído; sem sortear distraídos a mais, a conta não pesa a distração duas vezes. 30% de motos: fração ESCOLHA DO PROJETO; cada moto à frente soma de 0,3 a 0,7 s à partida de quem vem atrás (Torquato et al., ANPET, 2020; CONFIRMADO (texto)) e ocupa 2,2 m (ESCOLHA DO PROJETO). Autônomos sem conexão (a fração de 50% é ESCOLHA DO PROJETO): só sensor, com as reações medidas dos robotáxis Waymo (Wang et al., TRR 2023; CONFIRMADO (texto) as reações e os 5,2 m parado; o resto é ESCOLHA DO PROJETO). Com motos, a coluna conta motos e carros.

Com todos conectados a fila de 20 carros passa inteira (teto da fila). Com 40 carros, sem teto, passam 24,0 contra 14,5 de hoje (+66%).

O aviso desta tabela é o caso ideal: chega na hora. Se ele só avisa o verde e chega 2 s depois, como a mediana medida em Hamburgo (docs/dados/hamburgo.md), o ganho do aviso para todos cai para +0,2 carro por verde.

### Semáforo com a rua da frente cheia (engarrafamento de cidade): o fim da fila da frente a 22 m da linha, andando a 3,6 km/h

| Cenário | Carros que passam por verde (média) | 8 de cada 10 filas | Com a rua livre (média) |
|---|---:|---:|---:|
| Hoje (ninguém com ajuda) | 8,0 | 8 a 8 | 14,5 |
| Aviso no celular para todos | 8,0 | 8 a 8 | 15,0 |
| Proposto: aviso para todos e 1 em cada 4 conectado | 8,0 | 8 a 8 | 15,6 |
| Metade conectados, metade sem ajuda | 8,0 | 8 a 8 | 16,8 |
| Todos conectados | 8,0 | 8 a 8 | 20,0 |

Quando a rua da frente está cheia, quem segura a fila é a falta de espaço, não a reação: o aviso e os conectados não aumentam quantos carros passam. A fila da frente é simplificada (anda sempre na mesma velocidade). ESCOLHA DO PROJETO.

### Horário de pico: você chega no começo do vermelho com 20 a 40 carros à frente (média), 8 semáforos assim na ida, ida e volta, 250 dias por ano

Ciclo de 90 s (verde 30 s, amarelo 3 s). Fila simulada de 60 carros, 100 sorteios por cenário. Cada ciclo repete a mesma largada. Os números são a média das filas de 20 a 40 carros, porque com uma fila exata a conta anda aos saltos. Ciclo, fila, semáforos e dias: ESCOLHA DO PROJETO, para dar escala.

| Rua da frente | Cenário | Carros por hora na faixa | Espera por semáforo | Por dia | Por ano | A menos que hoje, por ano | Conforme a fila |
|---|---|---:|---:|---:|---:|---:|---:|
| Livre | Hoje (ninguém com ajuda) | 577 | 3,7 min | 59 min | 244 h |  |  |
| Livre | Aviso no celular para todos | 598 (+4%) | 3,5 min | 57 min | 236 h | 8 h | 2 a 26 h |
| Livre | Proposto: aviso para todos e 1 em cada 4 conectado | 625 (+8%) | 3,4 min | 55 min | 229 h | 15 h | 4 a 45 h |
| Livre | Metade conectados, metade sem ajuda | 673 (+17%) | 3,3 min | 52 min | 217 h | 27 h | 7 a 71 h |
| Livre | Todos conectados | 960 (+66%) | 2,4 min | 39 min | 163 h | 82 h | 29 a 113 h |
| Cheia | Hoje (ninguém com ajuda) | 320 | 6,1 min | 98 min | 409 h |  |  |
| Cheia | Aviso no celular para todos | 320 (+0%) | 6,1 min | 98 min | 409 h | 1 h | 0 a 1 h |
| Cheia | Proposto: aviso para todos e 1 em cada 4 conectado | 320 (+0%) | 6,1 min | 98 min | 408 h | 1 h | 1 a 1 h |
| Cheia | Metade conectados, metade sem ajuda | 320 (+0%) | 6,1 min | 98 min | 408 h | 1 h | 1 a 1 h |
| Cheia | Todos conectados | 320 (+0%) | 6,1 min | 97 min | 406 h | 3 h | 2 a 4 h |

A conta anda aos saltos: um carro a mais na fila pode custar um ciclo inteiro. Por isso o ganho com uma fila exata varia muito (última coluna), e a tabela usa a média. Com a rua da frente cheia, a ajuda quase não devolve tempo. Simulação, não medição.

### Estrada: trânsito denso que trava sozinho (100 carros numa pista circular de uma faixa, 15 min medidos depois de 10 min)

Nada cruza a pista: as freadas nascem dos erros de estimativa e da demora de cada motorista (modelo HDM de Treiber, Kesting e Helbing, 2006; `simulador/estrada.js`). "Quase para" é passar de mais de 30 km/h a menos de 5 km/h num trecho de 480 m (o que se vê, na I-80, de quem cruza o trecho filmado), contado por passagem completa. A velocidade é a média de todos os carros no espaço; a vazão é a densidade vezes essa velocidade.

| Densidade | Cenário | Quase param (média) | 8 de cada 10 sorteios | Velocidade no espaço | Vazão | Onda de freada, para trás |
|---|---|---:|---:|---:|---:|---:|
| pesado (52 carros/km) | Hoje (ninguém com ajuda) | 7,0% | 0,0% a 26,3% | 23,4 km/h | 1217 carros/h | 21,6 km/h |
| pesado (52 carros/km) | Aviso no celular para todos | 5,3% | 0,0% a 22,8% | 23,4 km/h | 1219 carros/h | 21,6 km/h |
| pesado (52 carros/km) | Proposto: aviso para todos e 1 em cada 4 conectado | 0,0% | 0,0% a 0,0% | 23,9 km/h | 1241 carros/h | não se aplica |
| pesado (52 carros/km) | Metade conectados, metade sem ajuda | 0,0% | 0,0% a 0,0% | 24,1 km/h | 1251 carros/h | não se aplica |
| pesado (52 carros/km) | Todos conectados | 0,0% | 0,0% a 0,0% | 24,3 km/h | 1263 carros/h | não se aplica |
| pesado (52 carros/km) | Aviso no celular para metade (queda de velocidade à frente) | 6,1% | 0,0% a 26,8% | 23,4 km/h | 1218 carros/h | 21,6 km/h |
| pesado (52 carros/km) | Aviso antigo para metade (freada forte de um carro) | 6,9% | 0,0% a 26,3% | 23,4 km/h | 1217 carros/h | 21,6 km/h |
| pesado (52 carros/km) | 1% conectados | 6,0% | 0,0% a 26,3% | 23,4 km/h | 1219 carros/h | não se aplica |
| pesado (52 carros/km) | 2% conectados | 5,0% | 0,0% a 21,3% | 23,5 km/h | 1220 carros/h | não se aplica |
| pesado (52 carros/km) | 5% conectados | 3,1% | 0,0% a 11,0% | 23,6 km/h | 1225 carros/h | não se aplica |
| pesado (52 carros/km) | 10% conectados | 0,8% | 0,0% a 1,0% | 23,7 km/h | 1231 carros/h | não se aplica |
| pesado (52 carros/km) | Metade com ACC de fábrica | 69,8% | 47,0% a 93,1% | 17,9 km/h | 930 carros/h | 16,3 km/h |
| muito pesado (62 carros/km) | Hoje (ninguém com ajuda) | 26,4% | 0,1% a 65,7% | 16,1 km/h | 1000 carros/h | 21,6 km/h |
| muito pesado (62 carros/km) | Aviso no celular para todos | 22,7% | 0,0% a 61,5% | 16,1 km/h | 1001 carros/h | 21,6 km/h |
| muito pesado (62 carros/km) | Proposto: aviso para todos e 1 em cada 4 conectado | 0,3% | 0,0% a 0,0% | 16,5 km/h | 1021 carros/h | não se aplica |
| muito pesado (62 carros/km) | Metade conectados, metade sem ajuda | 0,0% | 0,0% a 0,0% | 16,6 km/h | 1028 carros/h | não se aplica |
| muito pesado (62 carros/km) | Todos conectados | 0,0% | 0,0% a 0,0% | 16,7 km/h | 1037 carros/h | não se aplica |
| muito pesado (62 carros/km) | Aviso no celular para metade (queda de velocidade à frente) | 24,4% | 0,0% a 62,1% | 16,1 km/h | 1001 carros/h | 21,6 km/h |
| muito pesado (62 carros/km) | Aviso antigo para metade (freada forte de um carro) | 26,5% | 0,1% a 65,7% | 16,1 km/h | 1000 carros/h | 21,6 km/h |
| muito pesado (62 carros/km) | 1% conectados | 24,0% | 0,0% a 63,9% | 16,1 km/h | 1001 carros/h | não se aplica |
| muito pesado (62 carros/km) | 2% conectados | 22,2% | 0,0% a 59,3% | 16,2 km/h | 1002 carros/h | não se aplica |
| muito pesado (62 carros/km) | 5% conectados | 15,0% | 0,0% a 45,6% | 16,2 km/h | 1006 carros/h | não se aplica |
| muito pesado (62 carros/km) | 10% conectados | 7,5% | 0,0% a 25,2% | 16,3 km/h | 1012 carros/h | não se aplica |
| muito pesado (62 carros/km) | Metade com ACC de fábrica | 94,1% | 79,9% a 100,0% | 12,1 km/h | 750 carros/h | 15,6 km/h |

200 sorteios por linha (sementes 5000 a 5199, as mesmas da tela "Os números"), os mesmos em todos os cenários. O aviso no celular dispara pela queda de velocidade à frente, como os alertas de fim de fila de verdade, e só 21% dos alertados reagem (ESTIMATIVA, Purdue/Drivewyze 2025; ORIGEM em simulador/estrada.js). O aviso antigo disparava com a freada forte de um carro (3 m/s² ou mais) e quase não dispara no trânsito denso: é o resultado nulo. O ACC de fábrica segue o controle publicado de Gunter et al.; a regra de o motorista frear por cima dele é ESCOLHA DO PROJETO, sem fonte, e pesa nos números. Sem onda nos cenários com conectados: o método da onda não serve para eles.

O tamanho do ganho depende do modelo: em modelos diferentes ele variou de 6 a 63 pontos (conectados) e de 0 a 12 pontos (aviso) (3 modelos rodados, 15/12/2026, `docs/dados/estrada-modelos.md`; ESTIMATIVA, faixa entre modelos). No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s². Os modelos não usam o mesmo aviso: no HDM desta tela, ele dispara pela queda de velocidade à frente e só 21% dos alertados reagem; o Gipps e o anel IDM rodaram com o aviso da própria abordagem. Parte da diferença vem do aviso, não só do modelo. Este anel é otimista com os conectados: o carro conectado não erra a estimativa. Com o modelo de Gipps e perturbações tiradas da I-80, os conectados tiraram só 6,9 pontos.

Segurança no modelo (nada segura os carros: batida e freio no limite só são contados). Sorteios com problema, de 200: pesado, Metade com ACC de fábrica: 10 com batida e 0 com freio no limite de 9 m/s²; muito pesado, Hoje (ninguém com ajuda): 1 com batida e 0 com freio no limite de 9 m/s²; muito pesado, Aviso no celular para todos: 1 com batida e 0 com freio no limite de 9 m/s²; muito pesado, Aviso antigo para metade (freada forte de um carro): 1 com batida e 0 com freio no limite de 9 m/s²; muito pesado, 1% conectados: 1 com batida e 0 com freio no limite de 9 m/s²; muito pesado, 2% conectados: 1 com batida e 0 com freio no limite de 9 m/s²; muito pesado, Metade com ACC de fábrica: 7 com batida e 0 com freio no limite de 9 m/s²; nos outros, nenhum. Menor espaço livre entre carros, hoje: pesado 0,01 m, muito pesado −0,32 m.

### O modelo da estrada contra a rodovia real (I-80)

Cada densidade do modelo imita um período da I-80 (faixa 3, Emeryville, Califórnia, 13/04/2005; NGSIM, U.S. DOT, CC BY-SA 3.0). Medido na I-80: RUA REAL, nos EUA, não é o Brasil. Modelo: "Hoje", média de 200 sorteios. Alvos gerados por `analises/ngsim_alvos_estrada.py` (`docs/dados/ngsim-alvos-estrada.json`).

| O que | I-80, período A (17 min) | Modelo, pesado | I-80, período B (32 min) | Modelo, muito pesado |
|---|---:|---:|---:|---:|
| Densidade | 43,4 carros/km | 52 carros/km (CALIBRADO) | 56,7 carros/km | 62 carros/km (CALIBRADO) |
| Velocidade da onda de freada, para trás | 21,6 km/h | 21,6 km/h | 21,6 km/h | 21,6 km/h |
| Quase param: velocidade suavizada em 1 s, só quem cruza o trecho (o alvo comparável) | 24,1% | 7,0% | 32,5% | 26,4% |
| Quase param: velocidade bruta, todos os carros (inflado pelo ruído do NGSIM) | 40,4% | não se aplica | 33,0% | não se aplica |
| Velocidade média nas células de 20 m x 2 s (só para calibrar; na tela, a velocidade no espaço) | 27,1 km/h | 25,1 km/h | 17,6 km/h | 17,6 km/h |
| Velocidade no espaço | não medida | 23,4 km/h | não medida | 16,1 km/h |

Distância até o carro da frente, em segundos (quartis: 1º, mediana, 3º), sem freada nem arrancada forte, como em `analises/ngsim_distancias.py`. Na I-80, todos os períodos juntos; no modelo, a média dos quartis dos sorteios.

| Faixa de velocidade | I-80 | Modelo, pesado | Modelo, muito pesado |
|---|---:|---:|---:|
| 20 a 30 km/h | 1,37 / 1,88 / 2,58 s | 1,40 / 1,90 / 2,59 s (200 sorteios) | 1,44 / 1,93 / 2,61 s (200 sorteios) |
| 30 a 40 km/h | 1,23 / 1,70 / 2,35 s | 1,32 / 1,78 / 2,39 s (200 sorteios) | 1,33 / 1,74 / 2,30 s (196 sorteios) |
| 40 a 55 km/h | 1,15 / 1,61 / 2,33 s | 1,26 / 1,66 / 2,21 s (193 sorteios) | 1,25 / 1,56 / 1,98 s (113 sorteios) |

| Parâmetro | Medido na I-80 | No modelo | Origem no modelo |
|---|---:|---:|---|
| Tempo até o de trás começar a frear | mediana 1,0 s | mediana 1,0 s | CALIBRADO: 1,0 s (o artigo usa de 0 a 2 s). |
| Espaço parado (s0) e distância em segundos (T) | 3,38 m e 1,35 s | 3,4 m e 1,35 s | MEDIDO NA I-80: 3,4 m (3,38), reta da mediana do espaço livre contra a velocidade (5 a 65 km/h), com os ids reusados da base separados (15/12/2026; antes 3,42). |
| Comprimento do carro | média 5,58 m | 5,6 m | MEDIDO NA I-80: média do comprimento na faixa 3 (5,58 m; NGSIM, 2005). |

O modelo reproduz a velocidade da onda de freada (cerca de 22 km/h) e as distâncias entre carros medidas na I-80 (EUA, 2005). A fração de carros que quase param chega perto da medida num período e não no outro: no trânsito muito pesado, 26,4% no modelo e 32,5% na I-80; no pesado, 7,0% e 24,1%. A densidade não bate: o modelo usa 52 e 62 carros por km, e a I-80 tinha 43,4 e 56,7. O tamanho do ganho do aviso e dos carros conectados depende do modelo: em modelos diferentes ele variou de 6 a 63 pontos (conectados) e de 0 a 12 pontos (aviso). No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s².

A onda sai do modelo com o mesmo método da I-80 (`analises/ngsim_ondas.py`: trechos de 20 m e 2 s, pares a 60 m); o método só dá degraus (18, 21,6 e 27 km/h), por isso a onda bate "por um degrau". A densidade do modelo é maior que a medida: foi ajustada para dar a velocidade das células de cada período. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
