# Peachtree por período no NGSIM: fila por faixa, entradas pelas transversais e folga do sinal

**RUA REAL.** Gerado por `analises/ngsim_corredor_detalhe.py`. Não edite à mão. Fonte: NGSIM ("Next Generation Simulation Vehicle Trajectories and Supporting Data"), Departamento de Transportes dos EUA (USDOT), id 8ect-6jqj, anexo `Peachtree-Street-Atlanta-GA.zip`. Licença: CC BY-SA 3.0 (citar a fonte). Acesso em 11/12/2026. Regras de leitura e de parada: as de `docs/dados/ngsim-semaforo.md` e `docs/dados/ngsim-corredor.md`.

Para que serve: separar por período e por faixa o que `docs/dados/ngsim-corredor.md` mostra somado, para comparar com o modelo do corredor. Só agregados por faixa, ciclo e período: nenhum carro, placa ou rota individual.

- Peachtree St, Atlanta, 08/11/2006: 873.887 linhas lidas, 2 períodos de gravação (12h45-13h00 e 16h00-16h15).
- Período 12h45-13h00: 1.017 s de vídeo com carros na rua principal (arquivo de sinal `1245-0100`).
- Período 16h00-16h15: 1.032 s de vídeo com carros na rua principal (arquivo de sinal `0400-0415`).
- Período das trajetórias e arquivo de sinal casados pelo mesmo teste de `docs/dados/ngsim-semaforo.md` (quadro de 0,1 s, sem deslocamento). O script para se o teste der outro arranjo. O casamento foi deduzido dos dados (**INFERÊNCIA**), não está escrito na documentação.

## Quem parou no 1º para de novo no 2º, por período

Mesma conta de `docs/dados/ngsim-corredor.md` (só faixa comum na 1ª linha), separada por período. A linha "soma" de cada par é a de `ngsim-corredor.md`; o script confere e para se não bater.

| Sentido | Par | Período | Carros | Pararam no 1º | Desses, param de novo no 2º | Sem parar no 1º, param no 2º | Tempo entre as linhas (mediana) |
|---|---|---|---:|---:|---:|---:|---:|
| norte | 10th para 11th | 12h45-13h00 | 123 | 53 | 2% (1 de 53) | 29% (20 de 70) | 14,8 s |
| norte | 10th para 11th | 16h00-16h15 | 89 | 21 | 0% (0 de 21) | 24% (16 de 68) | 19,8 s |
| norte | 10th para 11th | **soma** | 212 | 74 | 1% (1 de 74) | 26% (36 de 138) | — |
| norte | 11th para 12th | 12h45-13h00 | 147 | 50 | 4% (2 de 50) | 54% (52 de 97) | 16,4 s |
| norte | 11th para 12th | 16h00-16h15 | 131 | 22 | 27% (6 de 22) | 72% (78 de 109) | 42,4 s |
| norte | 11th para 12th | **soma** | 278 | 72 | 11% (8 de 72) | 63% (130 de 206) | — |
| sul | 11th para 10th | 12h45-13h00 | 108 | 18 | 22% (4 de 18) | 56% (50 de 90) | 21,9 s |
| sul | 11th para 10th | 16h00-16h15 | 144 | 118 | 70% (83 de 118) | 85% (22 de 26) | 76,5 s |
| sul | 11th para 10th | **soma** | 252 | 136 | 64% (87 de 136) | 62% (72 de 116) | — |
| sul | 12th para 11th | 12h45-13h00 | 125 | 10 | 0% (0 de 10) | 15% (17 de 115) | 12,7 s |
| sul | 12th para 11th | 16h00-16h15 | 166 | 42 | 90% (38 de 42) | 77% (95 de 124) | 35,5 s |
| sul | 12th para 11th | **soma** | 291 | 52 | 73% (38 de 52) | 47% (112 de 239) | — |

## Fila parada por faixa no início do verde do 1º semáforo

Carros parados (abaixo de 0,5 m/s, velocidade suavizada em 0,5 s) nos 150 m antes da linha, no instante em que o arquivo de sinal abre o verde em frente. Uma linha por faixa comum; cada ciclo é um valor. Só os verdes dentro do vídeo do período. Faixa com menos de 15% dos carros vistos no trecho fica de fora (**ESCOLHA DO PROJETO**; em Peachtree, a faixa 3 do norte perto de 10th e 11th, onde quase ninguém passa a linha).

| Sentido | Semáforo | Período | Faixa | Ciclos | Fila mediana | Percentil 90 | Maior |
|---|---|---|---:|---:|---:|---:|---:|
| norte | 10th | 12h45-13h00 | 1 | 11 | 3,0 | 4,0 | 4 |
| norte | 10th | 12h45-13h00 | 2 | 11 | 2,0 | 4,0 | 4 |
| norte | 10th | 16h00-16h15 | 1 | 11 | 1,0 | 2,0 | 2 |
| norte | 10th | 16h00-16h15 | 2 | 11 | 0,0 | 2,0 | 2 |
| norte | 11th | 12h45-13h00 | 1 | 11 | 3,0 | 5,0 | 6 |
| norte | 11th | 12h45-13h00 | 2 | 11 | 1,0 | 5,0 | 6 |
| norte | 11th | 16h00-16h15 | 1 | 10 | 1,0 | 3,1 | 4 |
| norte | 11th | 16h00-16h15 | 2 | 10 | 0,0 | 1,1 | 2 |
| sul | 11th | 12h45-13h00 | 1 | 11 | 0,0 | 1,0 | 3 |
| sul | 11th | 12h45-13h00 | 2 | 11 | 0,0 | 2,0 | 3 |
| sul | 11th | 16h00-16h15 | 1 | 10 | 4,5 | 8,1 | 9 |
| sul | 11th | 16h00-16h15 | 2 | 10 | 4,0 | 7,0 | 7 |
| sul | 12th | 12h45-13h00 | 1 | 11 | 0,0 | 1,0 | 2 |
| sul | 12th | 12h45-13h00 | 2 | 11 | 0,0 | 0,0 | 2 |
| sul | 12th | 16h00-16h15 | 1 | 10 | 2,0 | 2,1 | 3 |
| sul | 12th | 16h00-16h15 | 2 | 10 | 1,0 | 2,0 | 2 |

## Fluxo, entradas e saídas entre as linhas

- **Fluxo por faixa**: carros que cruzam a linha do 1º semáforo numa faixa comum, divididos pelo número de faixas comuns usadas (com 15% ou mais desses carros; **ESCOLHA DO PROJETO**) e pela duração do vídeo do período.
- **Entraram**: passam a linha do 2º sem ter passado a do 1º e aparecem entre as duas (vêm de uma transversal, de uma garagem ou viram para a rua principal dentro do 1º cruzamento).
- **Saíram**: passam a linha do 1º e somem antes da do 2º (viram no 1º cruzamento, entram numa transversal ou garagem no meio da quadra).
- Entradas e saídas contam todas as faixas (inclusive as baias); o filtro de faixa comum vale só para a tabela de cima.

| Sentido | Par | Período | Carros na 1ª linha, por faixa | Fluxo por faixa | Passaram as duas | Entraram | Saíram |
|---|---|---|---|---:|---:|---:|---:|
| norte | 10th para 11th | 12h45-13h00 | faixa 1: 83, faixa 2: 65, faixa 3: 1 | 264 veíc/h | 123 | 43 | 44 |
| norte | 10th para 11th | 16h00-16h15 | faixa 1: 65, faixa 2: 37 | 178 veíc/h | 89 | 50 | 32 |
| norte | 11th para 12th | 12h45-13h00 | faixa 1: 97, faixa 2: 69 | 294 veíc/h | 147 | 7 | 19 |
| norte | 11th para 12th | 16h00-16h15 | faixa 1: 81, faixa 2: 58 | 242 veíc/h | 131 | 5 | 8 |
| sul | 11th para 10th | 12h45-13h00 | faixa 1: 67, faixa 2: 51 | 209 veíc/h | 127 | 27 | 11 |
| sul | 11th para 10th | 16h00-16h15 | faixa 1: 81, faixa 2: 70 | 263 veíc/h | 164 | 44 | 10 |
| sul | 12th para 11th | 12h45-13h00 | faixa 1: 74, faixa 2: 61 | 239 veíc/h | 125 | 13 | 14 |
| sul | 12th para 11th | 16h00-16h15 | faixa 1: 91, faixa 2: 85 | 307 veíc/h | 166 | 8 | 21 |

## Tempos do sinal por período (arquivos de sinal)

Medianas, em s (quadros de 0,1 s). Verde e amarelo em frente; ciclo do 1º semáforo; defasagem = quanto o verde do 2º abre depois do verde do 1º.

| Sentido | Par | Período | Verde no 1º | Amarelo no 1º | Verde no 2º | Amarelo no 2º | Ciclo | Defasagem |
|---|---|---|---:|---:|---:|---:|---:|---:|
| norte | 10th para 11th | 12h45-13h00 | 26,0 s | 3,6 s | 36,4 s | 3,2 s | 95,1 s | 92,8 s |
| norte | 10th para 11th | 16h00-16h15 | 34,7 s | 3,6 s | 41,4 s | 3,2 s | 100,4 s | 18,2 s |
| norte | 11th para 12th | 12h45-13h00 | 36,4 s | 3,2 s | 56,8 s | 3,2 s | 95,0 s | 73,7 s |
| norte | 11th para 12th | 16h00-16h15 | 41,4 s | 3,2 s | 60,9 s | 3,2 s | 100,1 s | 58,6 s |
| sul | 11th para 10th | 12h45-13h00 | 36,4 s | 3,2 s | 26,0 s | 3,6 s | 95,0 s | 2,3 s |
| sul | 11th para 10th | 16h00-16h15 | 41,4 s | 3,2 s | 34,7 s | 3,6 s | 100,1 s | 82,3 s |
| sul | 12th para 11th | 12h45-13h00 | 57,6 s | 3,2 s | 36,4 s | 3,2 s | 95,4 s | 23,0 s |
| sul | 12th para 11th | 16h00-16h15 | 61,4 s | 3,2 s | 41,4 s | 3,2 s | 100,2 s | 41,1 s |

## Folga do sinal por cruzamento

Folga = partida do 1º carro da fila (faixa comum) - último início de verde antes dela, no arquivo do período. Uma folga curta e estável (de 1 a 4 s) indica que o arquivo de sinal daquele cruzamento se alinha com as partidas; folga longa ou espalhada indica problema no arquivo ou fila que parou já no verde. Leitura: **INFERÊNCIA**.

| Cruzamento | Sentido | Período | Filas | Folga mediana (Q1 a Q3) |
|---|---|---|---:|---|
| 10th | norte | 16h00-16h15 | 14 | 5,3 s (4,6 a 5,6 s) |
| 10th | norte | 12h45-13h00 | 20 | 1,3 s (0,7 a 53,2 s) |
| 10th | sul | 16h00-16h15 | 21 | 3,2 s (2,4 a 4,7 s) |
| 10th | sul | 12h45-13h00 | 20 | 2,5 s (1,3 a 16,1 s) |
| 11th | norte | 16h00-16h15 | 11 | 4,5 s (1,8 a 6,1 s) |
| 11th | norte | 12h45-13h00 | 18 | 1,9 s (0,9 a 2,8 s) |
| 11th | sul | 16h00-16h15 | 21 | 1,8 s (0,9 a 2,6 s) |
| 11th | sul | 12h45-13h00 | 7 | 3,5 s (2,5 a 4,2 s) |
| 12th | norte | 16h00-16h15 | 15 | 1,5 s (1,2 a 2,2 s) |
| 12th | norte | 12h45-13h00 | 20 | 1,3 s (0,5 a 3,5 s) |
| 12th | sul | 16h00-16h15 | 12 | 2,6 s (1,6 a 4,0 s) |
| 12th | sul | 12h45-13h00 | 5 | 3,5 s (2,7 a 82,0 s) |
| 14th | norte | 16h00-16h15 | 16 | 3,4 s (2,6 a 4,8 s) |
| 14th | norte | 12h45-13h00 | 22 | 3,0 s (1,1 a 4,0 s) |

## Limites

- 30 minutos de vídeo num só dia (dois períodos de 15 min). Cada período tem poucos ciclos; a fila e o fluxo por período são amostras pequenas.
- A linha de parada é a borda da zona do cruzamento no NGSIM (aproximação), como em `ngsim-corredor.md`.
- "Saíram" inclui quem vira no 1º cruzamento (passa a borda da zona e some dentro dela); "entraram" inclui quem entra na rua principal dentro do 1º cruzamento. Um carro cujo rastro se perde no vídeo (buraco nos dados) também pode aparecer como entrada ou saída.
- A fila conta só quem está parado no instante do verde e dentro do vídeo; carros que chegam depois do verde e param atrás da fila não entram.
- No sentido norte, o vídeo começa só 39 m antes da linha de 10th: a fila ali é vista só até essa distância e pode estar cortada.
- O casamento dos arquivos de sinal com as trajetórias foi deduzido dos dados (**INFERÊNCIA**).
- A parada no 2º semáforo pode ser por fila de quem vira, pedestre ou ônibus, não só pelo vermelho.
