# Os números das cenas de ramos e da rotatória

Gerado por `node simulador/experimentos-cruzamentos.js`. Não edite à mão. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Todo número das tabelas é ESTIMATIVA (simulação deste modelo, não medição). Cada cenário roda 200 sorteios, com as sementes de 7000 a 7199 (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para a base da cena, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de `experimentos-numeros.js`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.

## Muitos ramos

Cruzamento de 4 ou 6 ramos, uma faixa por sentido, com 600 veíc/h em cada aproximação da via principal e 250 nas outras (ESCOLHA DO PROJETO; ORIGEM em simulador/ramos.js). Cada sorteio aquece 5 min e mede 10 min (ESCOLHA DO PROJETO). A base da cena é "4 ramos com semáforo" (ESCOLHA DO PROJETO). Modelo: `simulador/ramos.js`.

Com o mesmo fluxo por aproximação, chegam 1.700 veíc/h com 4 ramos, 2.200 com 6 e 1.950 com 6 e um fechado (ESCOLHA DO PROJETO): com seis ramos chegam mais carros no total, e o ciclo passa de 90 para 120 s (ESCOLHA DO PROJETO). A diferença entre quatro e seis ramos junta mais estágios, mais conflitos e mais demanda.

A demanda padrão satura os quatro cenários: chegam mais carros do que o cruzamento escoa, a fila cresce durante a rodada e parte dos carros medidos ainda não saiu no fim (tabela de concluídos; quem não saiu entra com o atraso até ali). Por isso o atraso cresce com a duração medida, e a ordem entre PARE e semáforo muda com ela: com 4 ramos, o PARE fica abaixo do semáforo com 10 min medidos e acima com 30 e 60 min (ESTIMATIVA, simulação deste modelo, 3 sorteios; ORIGEM em `simulador/ramos.js`, regra.capacidadeDaEsquerda). Os números só se comparam com a mesma duração, e a tabela não diz qual controle é melhor com este fluxo. A espera parada na linha só conta quem cede e já passou da linha: o tempo na fila atrás dele fica no atraso, e por isso ela também não diz qual controle faz esperar menos.

### Atraso por carro (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| 4 ramos com PARE | 93,6 | 75,6 a 111,6 | −15,7 (−19,0 a −12,4) | ESTIMATIVA (simulação) |
| 4 ramos com semáforo | 109,4 | 67,7 a 152,8 | é a base | ESTIMATIVA (simulação) |
| 6 ramos com semáforo | 224,9 | 192,0 a 257,1 | +115,5 (+112,2 a +118,8) | ESTIMATIVA (simulação) |
| 6 ramos com semáforo e um ramo fechado | 194,0 | 157,0 a 228,6 | +84,7 (+80,9 a +88,4) | ESTIMATIVA (simulação) |

### Tempo parado na linha esperando brecha, por carro que cede e passou da linha (s; não se compara entre cenários: em cada um cede um grupo diferente)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| 4 ramos com PARE | 4,5 | 0,9 a 11,5 | não se compara | ESTIMATIVA (simulação) |
| 4 ramos com semáforo | 10,3 | 5,9 a 15,0 | não se compara | ESTIMATIVA (simulação) |
| 6 ramos com semáforo | 4,3 | 0,0 a 10,3 | não se compara | ESTIMATIVA (simulação) |
| 6 ramos com semáforo e um ramo fechado | 4,8 | 0,7 a 8,4 | não se compara | ESTIMATIVA (simulação) |

### Carros medidos que já saíram (%; melhor: mais)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| 4 ramos com PARE | 67 | 62 a 73 | −1 (−2 a 0) | ESTIMATIVA (simulação) |
| 4 ramos com semáforo | 69 | 58 a 80 | é a base | ESTIMATIVA (simulação) |
| 6 ramos com semáforo | 31 | 23 a 41 | −37 (−38 a −36) | ESTIMATIVA (simulação) |
| 6 ramos com semáforo e um ramo fechado | 42 | 33 a 52 | −27 (−28 a −25) | ESTIMATIVA (simulação) |

Segurança no modelo: somando os sorteios de todos os cenários, 0 colisões e 0 passagens no vermelho (ESTIMATIVA, simulação deste modelo). O modelo só deixa entrar quem tem brecha ou sinal: ele não mede risco.

## Na rotatória

Rotatória de 1 faixa e 4 ramos com 1.400 veíc/h somando as entradas (ESCOLHA DO PROJETO; ORIGEM em simulador/rotatoria.js). Colados: semáforo a 40 m da saída leste, PARE a 60 m da norte e semáforo a 80 m da oeste; longe: os mesmos três a 100 m (ESCOLHA DO PROJETO, dentro da faixa de 40 a 120 m testada por Klobučar 2025 em simulação). Cada sorteio aquece 5 min e mede 15 min (ESCOLHA DO PROJETO). A base da cena é "Sem vizinhos" (ESCOLHA DO PROJETO). Modelo: `simulador/rotatoria.js`.

As frações de quem sai sem seta são ESCOLHA DO PROJETO, perto das referências: 25% das conversões nos EUA (RELATO) e 57,5% das trocas de faixa numa rodovia de SP (AFIRMAÇÃO DE FORNECEDOR). O efeito da falta de seta na entrada é HIPÓTESE do modelo, sem medição de campo. No cenário "local", cada motorista leva em média 3,2 s para entrar atrás do da frente, em vez de 2,6 s, entre o seguimento medido em Wisconsin e o da Louisiana, onde o HCM superestimou a capacidade (ESCOLHA DO PROJETO; ORIGEM em `simulador/rotatoria.js`).

### Tempo médio de viagem (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem vizinhos | 18,1 | 17,3 a 19,3 | é a base | ESTIMATIVA (simulação) |
| Vizinhos colados | 32,1 | 29,0 a 36,2 | +14,0 (+13,3 a +14,7) | ESTIMATIVA (simulação) |
| Vizinhos longe | 30,5 | 28,1 a 33,5 | +12,4 (+12,2 a +12,5) | ESTIMATIVA (simulação) |
| Vizinhos colados, com dosador na entrada forte | 33,3 | 29,6 a 40,2 | +15,2 (+14,8 a +15,5) | ESTIMATIVA (simulação) |
| Vizinhos colados, só à direita com retorno adiante | 38,1 | 36,2 a 40,6 | +20,1 (+19,9 a +20,2) | ESTIMATIVA (simulação) |
| Vizinhos colados, 25% saem sem seta | 32,5 | 29,5 a 36,8 | +14,4 (+13,8 a +15,0) | ESTIMATIVA (simulação) |
| Vizinhos colados, 50% saem sem seta | 33,0 | 30,0 a 38,1 | +15,0 (+14,7 a +15,2) | ESTIMATIVA (simulação) |
| Vizinhos colados, 57,5% saem sem seta | 33,2 | 30,1 a 38,6 | +15,2 (+14,9 a +15,4) | ESTIMATIVA (simulação) |
| Vizinhos colados, seguimento local de 3,2 s | 32,4 | 29,3 a 36,6 | +14,3 (+13,7 a +14,9) | ESTIMATIVA (simulação) |

### Anel parado (min; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem vizinhos | 0,00 | 0,00 a 0,00 | é a base | ESTIMATIVA (simulação) |
| Vizinhos colados | 0,93 | 0,07 a 2,08 | +0,93 (+0,84 a +1,02) | ESTIMATIVA (simulação) |
| Vizinhos longe | 0,00 | 0,00 a 0,00 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, com dosador na entrada forte | 0,61 | 0,00 a 1,79 | +0,61 (+0,54 a +0,67) | ESTIMATIVA (simulação) |
| Vizinhos colados, só à direita com retorno adiante | 0,03 | 0,00 a 0,35 | +0,03 (+0,01 a +0,04) | ESTIMATIVA (simulação) |
| Vizinhos colados, 25% saem sem seta | 0,91 | 0,00 a 2,11 | +0,91 (+0,82 a +0,99) | ESTIMATIVA (simulação) |
| Vizinhos colados, 50% saem sem seta | 0,92 | 0,03 a 2,20 | +0,92 (+0,84 a +1,00) | ESTIMATIVA (simulação) |
| Vizinhos colados, 57,5% saem sem seta | 0,93 | 0,00 a 2,13 | +0,93 (+0,85 a +1,00) | ESTIMATIVA (simulação) |
| Vizinhos colados, seguimento local de 3,2 s | 0,92 | 0,00 a 1,99 | +0,92 (+0,83 a +1,01) | ESTIMATIVA (simulação) |

### Segundos perdidos por falta de seta (s; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem vizinhos | 0 | 0 a 0 | é a base | ESTIMATIVA (simulação) |
| Vizinhos colados | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos longe | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, com dosador na entrada forte | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, só à direita com retorno adiante | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, 25% saem sem seta | 66 | 38 a 95 | +66 (+63 a +68) | ESTIMATIVA (simulação) |
| Vizinhos colados, 50% saem sem seta | 140 | 97 a 185 | +140 (+136 a +143) | ESTIMATIVA (simulação) |
| Vizinhos colados, 57,5% saem sem seta | 164 | 119 a 216 | +164 (+160 a +167) | ESTIMATIVA (simulação) |
| Vizinhos colados, seguimento local de 3,2 s | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |

### Brechas desperdiçadas (brechas; melhor: menos)

| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |
|---|---:|---:|---:|---|
| Sem vizinhos | 0 | 0 a 0 | é a base | ESTIMATIVA (simulação) |
| Vizinhos colados | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos longe | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, com dosador na entrada forte | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, só à direita com retorno adiante | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |
| Vizinhos colados, 25% saem sem seta | 31 | 18 a 45 | +31 (+30 a +32) | ESTIMATIVA (simulação) |
| Vizinhos colados, 50% saem sem seta | 63 | 44 a 84 | +63 (+62 a +64) | ESTIMATIVA (simulação) |
| Vizinhos colados, 57,5% saem sem seta | 73 | 55 a 96 | +73 (+72 a +75) | ESTIMATIVA (simulação) |
| Vizinhos colados, seguimento local de 3,2 s | 0 | 0 a 0 | sem diferença clara | ESTIMATIVA (simulação) |

Segurança no modelo: somando os sorteios de todos os cenários, 0 colisões e 0 passagens no vermelho (ESTIMATIVA, simulação deste modelo). O modelo só deixa entrar quem tem brecha ou sinal: ele não mede risco.

Nada aqui manda ninguém avançar ou entrar: é um modelo de como o trânsito anda, não um conselho.

Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
