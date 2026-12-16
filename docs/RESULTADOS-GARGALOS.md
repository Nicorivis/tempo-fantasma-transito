# Os números das cenas Fila dupla e No gargalo

Gerado por `node simulador/experimentos-gargalos.js`. Não edite à mão. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Todo número das tabelas é ESTIMATIVA (simulação deste modelo, não medição). Cada cenário roda 200 sorteios, com as sementes de 8000 a 8199 (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para a base da cena, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de `experimentos-cruzamentos.js`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.

## Fila dupla

Avenida de duas faixas por sentido e três semáforos (simulador/avenida.js, com a demanda e os motoristas de "Na avenida"; ORIGEM em simulador/avenida.js). Na fila dupla, uma van de 6 m fica parada a hora toda na faixa da direita do primeiro sentido, a 20 m ou a 100 m da linha do semáforo do meio (ESCOLHA DO PROJETO; ORIGEM_CENA_E em simulador/avenida.js). Em todos os cenários, cada cruzamento tem uma rua que cruza com 400 veíc/h somando os dois lados (ESCOLHA DO PROJETO), e uma fração de 0% a 40% dos motoristas da avenida não espera espaço do outro lado para entrar no cruzamento no verde: se a fila de baixo estiver cheia, para no meio dele (ESCOLHA DO PROJETO, a faixa das cenas sugeridas no estudo das causas). Cada sorteio aquece 5 min e mede 60 min (ESCOLHA DO PROJETO). A base da cena é "Sem fila dupla, ninguém para no meio do cruzamento" (ESCOLHA DO PROJETO). Modelo: `simulador/avenida.js`.

A van fica parada a hora toda, do começo ao fim da rodada (ESCOLHA DO PROJETO, o "enquanto durar" do estudo das causas): uma entrega curta atrasa menos, e quanto fica "a medir" (NÃO ENCONTRADO).

A rua que cruza é uma fila sem quadra em cada cruzamento (ESCOLHA DO PROJETO): só passa no verde dela e com a caixa do cruzamento livre, não ocupa a avenida e não devolve fila para ela. Sem rede de quadras não há travamento em grade, e a cena subestima o pior caso (INFERÊNCIA). Parar no meio do cruzamento só pesa quando a fila de baixo chega até ele.

Numa simulação da Universidade da Flórida, o atraso fica estável até cerca de 20% de veículos bloqueando o cruzamento e dispara depois disso (SÓ TRECHO; SIMULAÇÃO, não rua). Este modelo não reproduz esse número: sem rede de quadras, ele não tem o travamento em grade daquela simulação (INFERÊNCIA).

Em Washington, zonas de carga em 9 locais levaram a −64% de fila dupla e de retornos ilegais (SÓ TRECHO; RUA). Isso mede infrações, não tempo: a cena não transforma esse número em minutos (ESCOLHA DO PROJETO).

Com a demanda de "Na avenida", o semáforo do meio dá conta de quem chega quando não há van: o que passa por ele sem a van é a demanda, não a vazão máxima da aproximação (INFERÊNCIA). Para ver a vazão, o gerador roda também a avenida saturada, com 1000 veíc/h chegando por faixa, 5 min de aquecimento e 20 min de medida, em 200 sorteios (ESCOLHA DO PROJETO). Saturada, passam pelo semáforo do meio 1585 veíc/h sem a van, 799 com a van perto e 1267 com a van no meio da quadra (ESTIMATIVA (simulação deste modelo, não medição)). Com a van perto, a vazão cai 50% contra sem a van, sorteio a sorteio (faixa dos sorteios de 45% a 54%; ESTIMATIVA (simulação deste modelo, não medição)), perto da metade que a conta simples da nota 02 das causas previa (HIPÓTESE).

O tempo médio de viagem conta só quem saiu da avenida até o fim da rodada. Quem ficou preso entra em "Concluídos", e quando muitos ficam presos o tempo de viagem fica menor do que seria (INFERÊNCIA, da conta de resultado() em simulador/avenida.js).

### Tempo médio de viagem na avenida (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem fila dupla, ninguém para no meio do cruzamento | 139,1 | 132,7 a 148,6 | é a base | ESTIMATIVA (simulação) |
| Sem fila dupla, 10% param no meio do cruzamento se faltar espaço | 139,2 | 132,6 a 149,3 | sem diferença clara | ESTIMATIVA (simulação) |
| Sem fila dupla, 20% param no meio do cruzamento se faltar espaço | 138,8 | 132,7 a 148,0 | −0,3 (−0,5 a 0,0) | ESTIMATIVA (simulação) |
| Sem fila dupla, 40% param no meio do cruzamento se faltar espaço | 137,8 | 131,9 a 146,1 | −1,3 (−1,6 a −1,0) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, ninguém para no meio do cruzamento | 494,9 | 430,6 a 576,8 | +355,9 (+350,1 a +361,6) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 499,8 | 428,6 a 597,9 | +360,7 (+354,4 a +367,0) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 495,2 | 414,3 a 581,1 | +356,1 (+350,0 a +362,2) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 488,5 | 418,4 a 578,7 | +349,4 (+343,3 a +355,5) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, ninguém para no meio do cruzamento | 225,4 | 174,9 a 283,7 | +86,4 (+82,8 a +89,9) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 224,6 | 174,8 a 277,9 | +85,6 (+82,0 a +89,1) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 222,6 | 175,7 a 274,3 | +83,5 (+80,0 a +87,1) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 218,9 | 176,8 a 271,1 | +79,9 (+76,4 a +83,4) | ESTIMATIVA (simulação) |

### Carros que passam pelo semáforo do meio, no sentido da van (veíc/h; melhor: mais)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem fila dupla, ninguém para no meio do cruzamento | 1254 | 1197 a 1307 | é a base | ESTIMATIVA (simulação) |
| Sem fila dupla, 10% param no meio do cruzamento se faltar espaço | 1254 | 1199 a 1307 | sem diferença clara | ESTIMATIVA (simulação) |
| Sem fila dupla, 20% param no meio do cruzamento se faltar espaço | 1254 | 1199 a 1307 | sem diferença clara | ESTIMATIVA (simulação) |
| Sem fila dupla, 40% param no meio do cruzamento se faltar espaço | 1255 | 1199 a 1305 | 0 (0 a +1) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, ninguém para no meio do cruzamento | 771 | 744 a 794 | −484 (−488 a −479) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 769 | 745 a 791 | −486 (−490 a −481) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 769 | 745 a 794 | −485 (−489 a −481) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 768 | 740 a 793 | −486 (−490 a −482) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, ninguém para no meio do cruzamento | 1179 | 1147 a 1205 | −75 (−79 a −71) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 1180 | 1152 a 1204 | −74 (−78 a −71) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 1182 | 1152 a 1206 | −73 (−76 a −69) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 1185 | 1157 a 1210 | −69 (−73 a −65) | ESTIMATIVA (simulação) |

### Espera média de quem atravessa pela rua que cruza (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem fila dupla, ninguém para no meio do cruzamento | 20,1 | 19,3 a 21,4 | é a base | ESTIMATIVA (simulação) |
| Sem fila dupla, 10% param no meio do cruzamento se faltar espaço | 20,2 | 19,3 a 21,4 | 0,0 (0,0 a +0,1) | ESTIMATIVA (simulação) |
| Sem fila dupla, 20% param no meio do cruzamento se faltar espaço | 20,2 | 19,3 a 21,6 | +0,1 (+0,1 a +0,1) | ESTIMATIVA (simulação) |
| Sem fila dupla, 40% param no meio do cruzamento se faltar espaço | 20,3 | 19,3 a 21,6 | +0,2 (+0,1 a +0,2) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, ninguém para no meio do cruzamento | 21,1 | 19,6 a 24,8 | +0,9 (+0,7 a +1,1) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 24,5 | 20,2 a 33,9 | +4,3 (+3,7 a +4,9) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 29,6 | 22,2 a 48,5 | +9,4 (+8,5 a +10,3) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 42,8 | 26,5 a 82,4 | +22,7 (+20,8 a +24,6) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, ninguém para no meio do cruzamento | 20,7 | 19,6 a 22,1 | +0,5 (+0,5 a +0,6) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 20,9 | 19,8 a 22,5 | +0,8 (+0,7 a +0,8) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 21,3 | 20,0 a 22,7 | +1,2 (+1,1 a +1,2) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 22,4 | 20,8 a 24,7 | +2,3 (+2,1 a +2,4) | ESTIMATIVA (simulação) |

### Tempo de cruzamento bloqueado no verde da rua que cruza, somando os três (min; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem fila dupla, ninguém para no meio do cruzamento | 0,17 | 0,00 a 0,58 | é a base | ESTIMATIVA (simulação) |
| Sem fila dupla, 10% param no meio do cruzamento se faltar espaço | 0,22 | 0,01 a 0,71 | +0,05 (+0,04 a +0,07) | ESTIMATIVA (simulação) |
| Sem fila dupla, 20% param no meio do cruzamento se faltar espaço | 0,29 | 0,01 a 0,87 | +0,12 (+0,09 a +0,15) | ESTIMATIVA (simulação) |
| Sem fila dupla, 40% param no meio do cruzamento se faltar espaço | 0,40 | 0,04 a 1,06 | +0,23 (+0,20 a +0,27) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, ninguém para no meio do cruzamento | 0,89 | 0,20 a 2,25 | +0,72 (+0,65 a +0,80) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 2,83 | 0,82 a 5,73 | +2,66 (+2,49 a +2,84) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 4,95 | 2,58 a 7,85 | +4,79 (+4,58 a +4,99) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 8,54 | 5,44 a 12,16 | +8,37 (+8,12 a +8,63) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, ninguém para no meio do cruzamento | 0,88 | 0,15 a 1,74 | +0,71 (+0,65 a +0,76) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 1,31 | 0,52 a 2,40 | +1,15 (+1,08 a +1,22) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 2,00 | 0,85 a 3,10 | +1,83 (+1,74 a +1,92) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 3,32 | 1,92 a 4,95 | +3,16 (+3,04 a +3,27) | ESTIMATIVA (simulação) |

### Concluídos (% dos carros medidos que saíram; melhor: mais)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem fila dupla, ninguém para no meio do cruzamento | 100 | 100 a 100 | é a base | ESTIMATIVA (simulação) |
| Sem fila dupla, 10% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Sem fila dupla, 20% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Sem fila dupla, 40% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, ninguém para no meio do cruzamento | 86 | 84 a 89 | −14 (−14 a −14) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 86 | 83 a 89 | −14 (−14 a −14) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 86 | 83 a 88 | −14 (−14 a −14) | ESTIMATIVA (simulação) |
| Van a 20 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 86 | 83 a 88 | −14 (−15 a −14) | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, ninguém para no meio do cruzamento | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 10% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 20% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |
| Van no meio da quadra, a 100 m do semáforo, 40% param no meio do cruzamento se faltar espaço | 100 | 100 a 100 | sem diferença clara | ESTIMATIVA (simulação) |

Segurança no modelo: somando os sorteios de todos os cenários, 0 vezes em que um carro encostou no da frente (ESTIMATIVA, simulação deste modelo). Por construção, a rua que cruza só sai com a caixa do cruzamento vazia e no verde dela, e o modelo não conta conflito entre ela e a avenida (ESCOLHA DO PROJETO). O modelo não mede risco.

## No gargalo

Uma faixa de rodovia com um gargalo de 2.000 veíc/h sem queda; a demanda fica 5% acima da capacidade por 60 min e cai para 75% dela depois, até a fila sumir, com limite de 4 h (ESCOLHA DO PROJETO; ORIGEM em simulador/gargalo.js). A queda de capacidade liga quando a fila chega a 5 carros e desliga só quando ela zera (ESCOLHA DO PROJETO e INFERÊNCIA; ORIGEM em simulador/gargalo.js). Cada sorteio começa com a rodovia vazia, mede a hora de pico de 60 min e segue até a fila sumir (ESCOLHA DO PROJETO). A base da cena é "Queda toda (10%, hoje)" (ESCOLHA DO PROJETO). Modelo: `simulador/gargalo.js`.

Este é um modelo de fila: aplica a queda medida, não a faz nascer (ESCOLHA DO PROJETO). A queda de 8% a 15% quando a fila se forma é CONFIRMADO (resumo), RUA (Yuan, Knoop e Hoogendoorn, 2015). Anderson e Davis não acharam queda de capacidade no início da fila em três gargalos da Califórnia (CONFIRMADO (resumo)): a queda não aparece em todo gargalo.

A fila acumulada no pico é a medida principal (ESCOLHA DO PROJETO). Com queda, a fila também demora mais a sumir.
Em %, se a queda de 10% sumisse, os minutos até sumir encolheriam 79,5% neste modelo, maior que os 64,8% da fila no pico (ESTIMATIVA (simulação deste modelo, sorteio a sorteio com a mesma semente)). Isso também é um teto teórico, e não um resultado esperado: nenhum teste de rua chegou a esse teto com informação ao motorista.

### Fila acumulada na hora de pico (veíc·h; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 147,1 | 123,2 a 167,2 | é a base | ESTIMATIVA (simulação) |
| Metade da queda (5%, e se) | 99,5 | 77,9 a 119,1 | −47,6 (−47,8 a −47,3) | ESTIMATIVA (simulação) |
| Sem queda (0%) | 52,2 | 32,6 a 70,9 | −95,0 (−95,4 a −94,5) | ESTIMATIVA (simulação) |
| Queda de 8% | 128,1 | 104,9 a 148,0 | −19,0 (−19,1 a −18,9) | ESTIMATIVA (simulação) |
| Queda de 15% | 194,7 | 168,9 a 215,5 | +47,5 (+47,3 a +47,8) | ESTIMATIVA (simulação) |

### Atraso médio de quem chega na hora de pico (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 294 | 248 a 335 | é a base | ESTIMATIVA (simulação) |
| Metade da queda (5%, e se) | 189 | 148 a 226 | −106 (−106 a −105) | ESTIMATIVA (simulação) |
| Sem queda (0%) | 94 | 59 a 128 | −200 (−201 a −199) | ESTIMATIVA (simulação) |
| Queda de 8% | 251 | 206 a 289 | −44 (−44 a −43) | ESTIMATIVA (simulação) |
| Queda de 15% | 412 | 358 a 457 | +118 (+117 a +119) | ESTIMATIVA (simulação) |

### Maior fila (carros; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 299 | 263 a 338 | é a base | ESTIMATIVA (simulação) |
| Metade da queda (5%, e se) | 201 | 166 a 240 | −97 (−98 a −97) | ESTIMATIVA (simulação) |
| Sem queda (0%) | 105 | 69 a 143 | −194 (−195 a −193) | ESTIMATIVA (simulação) |
| Queda de 8% | 260 | 224 a 299 | −39 (−39 a −39) | ESTIMATIVA (simulação) |
| Queda de 15% | 397 | 357 a 435 | +98 (+98 a +98) | ESTIMATIVA (simulação) |

### Minutos até a fila sumir, contados do fim do pico (min; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 59,4 | 47,3 a 70,9 | é a base | ESTIMATIVA (simulação) |
| Metade da queda (5%, e se) | 29,9 | 23,2 a 38,3 | −29,5 (−30,0 a −29,0) | ESTIMATIVA (simulação) |
| Sem queda (0%) | 12,3 | 7,6 a 18,4 | −47,1 (−47,8 a −46,5) | ESTIMATIVA (simulação) |
| Queda de 8% | 45,4 | 35,4 a 55,7 | −14,0 (−14,3 a −13,7) | ESTIMATIVA (simulação) |
| Queda de 15% | 117,8 | 95,2 a 139,7 | +58,4 (+57,4 a +59,5) | ESTIMATIVA (simulação) |

### Vazão no gargalo com fila (veíc/h; não se compara entre cenários: é a capacidade que cada cenário aplica, e a diferença só repetiria a queda escolhida)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 1800 | 1790 a 1809 | não se compara | ESTIMATIVA (simulação) |
| Metade da queda (5%, e se) | 1900 | 1888 a 1911 | não se compara | ESTIMATIVA (simulação) |
| Sem queda (0%) | 2000 | 1986 a 2013 | não se compara | ESTIMATIVA (simulação) |
| Queda de 8% | 1840 | 1830 a 1851 | não se compara | ESTIMATIVA (simulação) |
| Queda de 15% | 1700 | 1694 a 1708 | não se compara | ESTIMATIVA (simulação) |

### Parte da fila no pico que some sem a queda (%, teto teórico)

Se a queda de 10% sumisse, a fila acumulada no pico encolheria 66,7%, pela conta da nota 04 das causas (ESTIMATIVA (conta da nota 04 das causas: queda / (excesso + queda), teto teórico)); com 8% seriam 61,5% e com 15%, 75,0% (ESTIMATIVA). Neste modelo, com os sorteios, a fila no pico fica 64,8% menor sem a queda de 10% (ESTIMATIVA (simulação deste modelo, sorteio a sorteio com a mesma semente)). Isso é um teto teórico, o que se teria se a queda sumisse inteira: nenhum teste de rua chegou a esse teto com informação ao motorista.

O cenário "metade da queda" (5%) é um "e se": quanto um aviso ao motorista reduz a queda de capacidade é NÃO ENCONTRADO. Com a queda pela metade, a fila acumulada no pico muda −47,6 veíc·h em média contra a queda toda (intervalo de 95% de −47,8 a −47,3; ESTIMATIVA, simulação deste modelo), e isso não é previsão. Isso é 32% da fila no pico com a queda toda (ESTIMATIVA, simulação deste modelo). A tabela abaixo é outra conta: em cada linha, quanto some se a queda daquele cenário sumisse inteira (ESTIMATIVA).

| Cenário | Se a queda do cenário sumisse inteira: pela conta | Neste modelo, média | Faixa dos sorteios | Marcação |
|---|---:|---:|---:|---|
| Queda toda (10%, hoje) | 66,7 | 64,8 | 57,5 a 74,5 | ESTIMATIVA (conta; simulação) |
| Metade da queda (5%, e se) | 50,0 | 48,1 | 39,7 a 59,3 | ESTIMATIVA (conta; simulação) |
| Sem queda (0%) | 0,0 | 0,0 | 0,0 a 0,0 | ESTIMATIVA (conta; simulação) |
| Queda de 8% | 61,5 | 59,6 | 51,9 a 70,0 | ESTIMATIVA (conta; simulação) |
| Queda de 15% | 75,0 | 73,4 | 67,0 a 81,4 | ESTIMATIVA (conta; simulação) |

Nada aqui manda ninguém avançar, entrar ou acelerar: é um modelo de como o trânsito anda, não um conselho.

Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
