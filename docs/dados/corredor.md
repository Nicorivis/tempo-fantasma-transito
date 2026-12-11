## Corredor de 3 semáforos

Gerado por `node analises/corredor.js` em 2026-12-11. Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Fila de 30 carros parada no 1º semáforo; semáforos a 200 m um do outro; ciclo de 90 s, verde de 30 s e amarelo de 3 s em todos. 100 filas sorteadas por linha. Atraso = tempo para passar o 3º semáforo menos o tempo andando a 50 km/h, média dos 30 carros. Geometria e tempos: ESCOLHA DO PROJETO.

| Defasagem | Cenário | Atraso médio por carro | Paradas depois do 1º semáforo, por carro | Quem parou num semáforo para de novo no seguinte |
|---|---|---:|---:|---:|
| Onda verde (cada verde abre quando a fila chega, a 40 km/h) | Hoje (ninguém com ajuda) | 78 s | 0,05 | 4% |
|  | Aviso no celular para todos | 73 s (−5 s) | 0,03 | 3% |
|  | Proposto: aviso para todos e 1 em cada 4 conectado | 68 s (−10 s) | 0,06 | 4% |
|  | Metade conectados, metade sem ajuda | 63 s (−15 s) | 0,02 | 2% |
|  | Todos conectados | 47 s (−31 s) | 0,00 | 0% |
| Todos abrem juntos | Hoje (ninguém com ajuda) | 153 s | 1,28 | 55% |
|  | Aviso no celular para todos | 145 s (−7 s) | 1,24 | 52% |
|  | Proposto: aviso para todos e 1 em cada 4 conectado | 138 s (−14 s) | 1,24 | 54% |
|  | Metade conectados, metade sem ajuda | 136 s (−17 s) | 1,24 | 54% |
|  | Todos conectados | 112 s (−41 s) | 1,10 | 40% |
| Contra a onda (meio ciclo de diferença) | Hoje (ninguém com ajuda) | 128 s | 2,00 | 100% |
|  | Aviso no celular para todos | 125 s (−4 s) | 2,00 | 100% |
|  | Proposto: aviso para todos e 1 em cada 4 conectado | 118 s (−10 s) | 2,00 | 100% |
|  | Metade conectados, metade sem ajuda | 116 s (−13 s) | 2,00 | 100% |
|  | Todos conectados | 103 s (−26 s) | 2,00 | 100% |

A coordenação dos verdes pesa mais que a ajuda no carro: hoje, com onda verde, o atraso médio é 78 s; com todos abrindo juntos, 153 s. A ajuda soma por cima: com onda verde ela encurta a fila em movimento e menos carros pegam o vermelho do semáforo seguinte. Simulação, não medição.

### O modelo contra o corredor real de Peachtree St (Atlanta, NGSIM)

Mesma distância entre as linhas e o mesmo ciclo, verde, amarelo e defasagem dos arquivos de sinal (docs/dados/ngsim-corredor.md), para cada período gravado (12h45 e 16h00). Modelo: fila de 20 carros no 1º semáforo, só humanos, 100 sorteios. Real: carros na faixa comum que pararam no 1º semáforo do par, os dois períodos juntos.

| Sentido | Par | Distância | Defasagem (12h45 / 16h00) | Param de novo: modelo (12h45 / 16h00) | Param de novo: real |
|---|---|---:|---:|---:|---:|
| norte | 10th para 11th | 155 m | 93 s / 18 s | 41% / 0% | 1% (1 de 74) |
| norte | 11th para 12th | 163 m | 74 s / 59 s | 40% / 88% | 11% (8 de 72) |
| sul | 11th para 10th | 166 m | 2 s / 82 s | 69% / 96% | 64% (87 de 136) |
| sul | 12th para 11th | 141 m | 23 s / 41 s | 24% / 100% | 73% (38 de 52) |

**Todos os pares (pesados pelos carros reais):** modelo 61%, real 40%. O modelo acerta a direção (no sentido sul quem para num semáforo para de novo no seguinte muito mais que no norte), mas exagera no norte. Na rua há carros que viram, que entram pelas transversais e filas de várias faixas; o modelo tem uma faixa e só a fila que saiu junto. Comparação, não calibração.

Lankershim Blvd não tem os tempos de sinal nos anexos baixáveis: fica só a medição (quem parou num semáforo para de novo no seguinte em 17% das vezes; Peachtree, 40%).
