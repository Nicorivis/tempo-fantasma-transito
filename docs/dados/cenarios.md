## Todos os cenários, nas duas cenas

Gerado por `node analises/cenarios.js` em 2026-12-14. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

### Semáforo: fila de 20 carros, 30 s de verde, 17% de motoristas no celular

| Cenário | Carros que passam por verde (média) | 8 de cada 10 filas | O 10º da fila sai aos (média) |
|---|---:|---:|---:|
| Hoje (ninguém com ajuda) | 14,5 | 13 a 15 | 12,5 s |
| Aviso no celular para todos | 15,0 (+0,5) | 15 a 15 | 11,5 s |
| Proposto: aviso para todos e 1 em cada 4 conectado | 15,6 (+1,2) | 15 a 16 | 10,1 s |
| Metade conectados, metade sem ajuda | 16,8 (+2,3) | 16 a 18 | 8,5 s |
| Todos conectados | 20,0 (+5,5) | 20 a 20 | 0,5 s |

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

### Estrada: 40 carros a 54 km/h, o primeiro freia forte por um animal (de 54 para 11 km/h)

| Cenário | Carros que param (média, de 39) | Atraso médio por carro | Menor velocidade na fila (média) |
|---|---:|---:|---:|
| Hoje (ninguém com ajuda) | 36,9 | 26,6 s | 0,0 km/h |
| Aviso no celular para todos | 8,9 | 15,3 s | 0,0 km/h |
| Proposto: aviso para todos e 1 em cada 4 conectado | 0,0 | 11,8 s | 11,7 km/h |
| Metade conectados, metade sem ajuda | 0,4 | 12,0 s | 7,9 km/h |
| Todos conectados | 0,0 | 8,8 s | 14,2 km/h |

### O modelo da estrada contra a rodovia real (I-80)

| O que | Medido na I-80 (NGSIM) | No modelo ("Hoje") |
|---|---:|---:|
| Velocidade da onda de freada, para trás | mediana 22 km/h | 17 km/h (média de 20 sorteios) |
| Tempo até o de trás começar a frear | mediana 1,0 s | mediana 1,0 s (parâmetro de entrada) |

O tempo de reação do modelo foi escolhido antes de medir a I-80 e bateu com ela; a velocidade da onda é um resultado do modelo, não um ajuste.
