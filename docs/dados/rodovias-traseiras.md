# Batidas traseiras nas rodovias: onde e quando se repetem

Gerado por `analises/rodovias_traseiras.py`. Atenção: a causa e a classe são as que a concessionária ou o policial registrou. Mostram o tamanho e o lugar do problema; não provam que um aviso evitaria cada caso.

## São Paulo: rodovias concedidas (ARTESP, 2025)

Fonte: ARTESP, dados abertos, conjunto de acidentes, arquivo de 2025 (licença Creative Commons Attribution), baixado em 11/12/2026. Uma linha por ocorrência registrada pela concessionária. RUA REAL (registro operacional).

- Ocorrências: 44.034.
- Colisões traseiras: 10.932 (24,8%), com 6.263 feridos e 285 mortos.
- Engavetamentos: 2.200 (5,0%), com 1.249 feridos e 17 mortos.
- Traseiras e engavetamentos com ferido ou morto: 5.358.
- Engavetamentos com neblina registrada: 66 (3,0% dos engavetamentos; a neblina aparece em 4,0% de todas as ocorrências).
- Traseiras e engavetamentos com congestionamento ou lentidão anotado no momento: 802 (6,1%). O campo é pouco preenchido: o número real deve ser maior (INFERÊNCIA).

Causa provável anotada nas colisões traseiras:

| Causa | Casos | Parte |
|---|---:|---:|
| NÃO INFORMADO | 2.840 | 26,0% |
| IMPRUD. CONDUTOR | 2.184 | 20,0% |
| IMPRUD. CONDUTOR-DIST. INADEQUADA ENTRE VEÍC. | 1.952 | 17,9% |
| IMPRUD. CONDUTOR-FALTA DE ATENÇÃO | 739 | 6,8% |
| IMPRUD. CONDUTOR-PERDA DE CONTROLE | 528 | 4,8% |
| IMPRUD. CONDUTOR-MUDANÇA DE FAIXA | 479 | 4,4% |

Por hora do dia:

| Hora | 00 | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Traseiras e engavetamentos (% do total) | 2 | 1 | 1 | 1 | 1 | 2 | 4 | 9 | 7 | 5 | 4 | 4 | 4 | 4 | 4 | 5 | 6 | 8 | 8 | 7 | 4 | 3 | 3 | 2 |
| Todas as ocorrências (% do total) | 2 | 2 | 2 | 2 | 2 | 3 | 5 | 7 | 6 | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 6 | 7 | 6 | 5 | 4 | 3 | 3 |

Por dia da semana (% das traseiras e engavetamentos): seg 15%; ter 15%; qua 15%; qui 16%; sex 19%; sáb 11%; dom 9%.

Concessionárias com mais traseiras e engavetamentos: L01-AUTOBAN 2.012; L22-ECOVIAS IMIGRANTES 1.367; L34-RAPOSO CASTELLO 1.003; L31-NOROESTE PAULISTA 877; L13-COLINAS 820; L30-EIXO[SP] 709; L23-LESTE PAULISTA 667; L33-ROTA SOROCABANA 649.

### Trechos de 2 km que se repetem (rodovia e sentido)

- Os 1% de trechos com mais casos (37 de 3703 trechos com pelo menos um caso) concentram 9,4% das batidas traseiras e engavetamentos.
- Os 5% de trechos com mais casos (185 de 3703 trechos com pelo menos um caso) concentram 29,4% das batidas traseiras e engavetamentos.
- Os 10% de trechos com mais casos (370 de 3703 trechos com pelo menos um caso) concentram 44,3% das batidas traseiras e engavetamentos.

| Rodovia | Sentido | Trecho (km) | Concessionária | Traseiras e engavetamentos | Feridos | Mortos |
|---|---|---|---|---:|---:|---:|
| SP322 | LESTE | 310 a 312 | L28-ENTREVIAS | 52 | 14 | 0 |
| SP280 | OESTE | 24 a 26 | L34-RAPOSO CASTELLO | 48 | 15 | 1 |
| SP280 | OESTE | 22 a 24 | L34-RAPOSO CASTELLO | 47 | 25 | 1 |
| SP280 | LESTE | 20 a 22 | L34-RAPOSO CASTELLO | 45 | 23 | 1 |
| SP280 | LESTE | 30 a 32 | L34-RAPOSO CASTELLO | 45 | 22 | 0 |
| SP310 | NORTE | 444 a 446 | L31-NOROESTE PAULISTA | 42 | 5 | 0 |
| SP280 | LESTE | 26 a 28 | L34-RAPOSO CASTELLO | 41 | 34 | 1 |
| SP160 | NORTE | 48 a 50 | L22-ECOVIAS IMIGRANTES | 40 | 5 | 1 |
| SP310 | NORTE | 446 a 448 | L31-NOROESTE PAULISTA | 40 | 10 | 0 |
| SP348 | SUL | 50 a 52 | L01-AUTOBAN | 36 | 7 | 0 |
| SP150 | NORTE | 18 a 20 | L22-ECOVIAS IMIGRANTES | 35 | 23 | 0 |
| SP300 | OESTE | 62 a 64 | L01-AUTOBAN | 34 | 10 | 0 |
| SP021 | EXTERNO | 24 a 26 | L24-RODOANEL | 34 | 13 | 0 |
| SP160 | SUL | 68 a 70 | L22-ECOVIAS IMIGRANTES | 33 | 19 | 0 |
| SP270 | LESTE | 26 a 28 | L34-RAPOSO CASTELLO | 33 | 9 | 0 |

Nos 5% de trechos com mais casos houve 1.731 feridos em traseiras e engavetamentos em 2025. Se um alerta de fim de fila cortasse de 20% a 30% das batidas com ferido ali, seriam de 346 a 519 feridos a menos por ano (ESTIMATIVA: aplica a faixa da nota 19 aos feridos, que não é a mesma medida; serve só para dar ordem de grandeza).

## Espírito Santo: BR-101 (PRF, 2024, 2025)

Fonte: PRF, dados abertos de acidentes agrupados por ocorrência, baixados em 10/12/2026. RUA REAL (registro policial).

- Acidentes na BR-101 no ES: 3.891; colisões traseiras: 749 (19,2%), com 921 feridos e 29 mortos.
- Causas mais anotadas nas traseiras: Condutor deixou de manter distância do veículo da frente 33%; Ausência de reação do condutor 23%; Reação tardia ou ineficiente do condutor 16%; Ingestão de álcool pelo condutor 5%.

Por hora do dia:

| Hora | 00 | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Colisões traseiras (% do total) | 1 | 1 | 1 | 1 | 1 | 2 | 6 | 7 | 5 | 5 | 5 | 5 | 3 | 5 | 7 | 5 | 7 | 8 | 9 | 5 | 3 | 3 | 3 | 2 |
| Todas as ocorrências (% do total) | 2 | 1 | 1 | 1 | 2 | 3 | 5 | 8 | 6 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 6 | 7 | 8 | 6 | 5 | 4 | 3 | 2 |

### Trechos de 2 km que se repetem (sentido da via)

- Os 1% de trechos com mais casos (2 de 229 trechos com pelo menos um caso) concentram 6,1% das colisões traseiras.
- Os 5% de trechos com mais casos (11 de 229 trechos com pelo menos um caso) concentram 25,2% das colisões traseiras.
- Os 10% de trechos com mais casos (23 de 229 trechos com pelo menos um caso) concentram 41,8% das colisões traseiras.

| Sentido | Trecho (km) | Município | Traseiras | Feridos | Mortos |
|---|---|---|---:|---:|---:|
| Crescente | 268 a 270 | SERRA | 24 | 31 | 0 |
| Crescente | 270 a 272 | SERRA | 22 | 26 | 0 |
| Crescente | 146 a 148 | LINHARES | 22 | 31 | 0 |
| Crescente | 144 a 146 | LINHARES | 19 | 20 | 0 |
| Crescente | 296 a 298 | CARIACICA | 18 | 18 | 1 |
| Decrescente | 270 a 272 | SERRA | 15 | 15 | 0 |
| Decrescente | 266 a 268 | SERRA | 15 | 16 | 0 |
| Crescente | 266 a 268 | SERRA | 15 | 16 | 0 |
| Crescente | 294 a 296 | CARIACICA | 13 | 15 | 1 |
| Crescente | 264 a 266 | SERRA | 13 | 15 | 0 |
| Decrescente | 296 a 298 | CARIACICA | 13 | 12 | 0 |
| Decrescente | 264 a 266 | SERRA | 13 | 12 | 0 |

Limites: um ano em SP e dois no ES; o km registrado pode ter erro; trechos de 2 km são ESCOLHA DO PROJETO. Sem dado aberto de velocidade por minuto, não dá para ligar cada batida a uma onda de freada; isso pede os dados dos radares das concessionárias.
