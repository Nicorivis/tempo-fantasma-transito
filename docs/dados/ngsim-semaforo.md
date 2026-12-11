# Tempo fantasma no semáforo medido em trajetórias reais (NGSIM: Lankershim e Peachtree)

**RUA REAL.** Trajetórias de carros gravadas por câmeras no alto de prédios, a cada 0,1 s, em duas avenidas com semáforo nos EUA. Gerado por `analises/ngsim_semaforo.py`. Não edite à mão.

## Fonte

- Conjunto: "Next Generation Simulation (NGSIM) Vehicle Trajectories and Supporting Data", Departamento de Transportes dos EUA (USDOT), id 8ect-6jqj.
- Endereço: https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj
- Lankershim: API Socrata (`https://data.transportation.gov/resource/8ect-6jqj.csv`, `$where=location='lankershim'`, páginas de 200.000 linhas).
- Peachtree: anexo `Peachtree-Street-Atlanta-GA.zip` do mesmo conjunto (CSV completo e tempos de sinal).
- Documentação usada: `Lankershim_Blvd_Metadata_Documentation.pdf` e os relatórios de análise de dados de Peachtree (anexos do conjunto).
- Data de acesso: 11/12/2026. Licença: Creative Commons Atribuição-CompartilhaIgual 3.0 (CC BY-SA 3.0). Citar a fonte.
- Valores do campo `location` na API (conferidos): i-80, lankershim, peachtree, us-101.

- Lankershim: 1.607.319 linhas lidas (todas as do local), 2 períodos de gravação.
- Peachtree: 873.887 linhas lidas (todas as do local), 2 períodos de gravação.
- Lankershim Blvd, Los Angeles: 16/06/2005, 8h28 a 9h00, cerca de 500 m, 4 cruzamentos com semáforo.
- Peachtree St, Atlanta: 08/11/2006, 12h45 a 13h00 e 16h00 a 16h15, cerca de 640 m, cruzamentos 1, 2, 3 e 5 com semáforo (10th, 11th, 12th e 14th St); o 4 (13th St) tem placa de PARE e ficou de fora.

## Método, em frases curtas

- Pés viram metros (x 0,3048). Só a rua principal, sentidos norte e sul (Local_Y anda ao longo dela).
- A velocidade é suavizada por média de 0,5 s (5 quadros), para tirar o tremor do vídeo.
- **Parado** = velocidade abaixo de 0,5 m/s por 1 s ou mais. Andar menos de 1 s e parar de novo conta como a mesma parada.
- **Começa a andar** = primeiro quadro em que a velocidade passa de 0,5 m/s e fica acima por 1 s ou mais.
- **Linha de parada** = onde os carros entram na zona do cruzamento (o campo Int_ID passa de 0 para o número do cruzamento); mediana por cruzamento e sentido. É a borda da zona do NGSIM, uma aproximação da faixa pintada.
- Para cada carro, vale a **última parada antes de cruzar a linha**, até 150 m antes dela, e ele precisa cruzar em até 60 s depois de partir.
- **Fila**: cada carro parado é ligado ao carro da frente que também estava parado ao mesmo tempo (campo Preceding; se falhar, o parado mais próximo 3 a 15 m à frente na mesma faixa). A ligação não vale se o de trás partiu mais de 1 s antes do da frente (sinal de erro ou troca de faixa). O 1º da fila não tem líder parado e está até 12 m da linha.
- **O sinal abriu = partida do 1º carro.** O arquivo de trajetórias não traz o semáforo. Assim, o tempo de reação do 1º motorista ao verde não entra nos números principais. Lankershim: os tempos de sinal estão em relatórios ciclo a ciclo que não vêm entre os anexos baixáveis. Peachtree: há arquivos de troca de sinal; uma seção à parte testa e usa esses arquivos.
- **Atraso de partida** da posição n = partida do carro n - partida do carro n-1.
- **Intervalo na linha** da posição n = cruzamento do carro n - cruzamento do carro n-1; para o 1º, é cruzamento - partida do próprio 1º.
- **Intervalo de saturação** = média dos intervalos da 5ª à 15ª posição. **Tempo perdido inicial** (HCM) = soma, nas posições 1 a 4, de (intervalo médio da posição - saturação), contado da partida do 1º (não do verde).
- **Onda de partida**: em cada fila com 4 ou mais carros, reta do instante de partida contra a distância até a linha; velocidade = 1 / inclinação. Mostro a mediana das filas e a reta de todas juntas.
- Tabelas principais: só faixas comuns (Lane_ID 1 a 9). Baias de conversão (11 em diante) aparecem na tabela por aproximação.

## Resultados por local (faixas comuns)

### Lankershim Blvd (Los Angeles, 2005)

- Filas paradas achadas (faixas comuns): **404**; com 4 ou mais carros: 111; com 10 ou mais: 25.
- Ligações carro a carro: 1171 pelo campo Preceding e 31 pela posição (reserva).
- Atraso de partida sobre o carro da frente (2ª posição em diante, 874 casos): mediana **1,0 s** (metade entre 0,5 e 1,5 s).
- Partidas longas (> 2 s depois do da frente): **10%**.
- Ritmo de partida (reta das posições 2 a 10, 833 carros): cada posição começa a andar **1,18 s** depois da anterior, em média. Pela reta, o 10º anda 10,6 s depois do 1º.
- Intervalo de saturação (5ª a 15ª posição, 345 intervalos): **2,06 s** (= 1.744 carros por hora de verde por faixa).
- Tempo perdido inicial (HCM, desde a partida do 1º): **0,80 s** (intervalos médios das posições 1 a 4: 1,66, 2,89, 2,29, 2,22 s).
- Onda de partida para trás: mediana de 111 filas **7,1 m/s (26 km/h)**; todas as filas juntas: 6,4 m/s (23 km/h).

#### Lankershim Blvd (Los Angeles, 2005): por posição na fila

| Posição | Filas | Atraso sobre o da frente: mediana (Q1 a Q3), s | Partidas longas (> 2 s) | Começa a andar, desde o 1º: mediana, s | Cruza a linha, desde a partida do 1º: mediana (Q1 a Q3), s | Intervalo na linha: média, s |
|---|---|---|---|---|---|---|
| 1º | 404 | — (é o 1º) | — | 0,0 | 1,4 (0,8 a 2,2) | 1,66 |
| 2º | 251 | 1,0 (0,5 a 1,5) | 11% | 1,0 | 4,0 (3,5 a 4,8) | 2,89 |
| 3º | 166 | 1,0 (0,6 a 1,5) | 10% | 2,0 | 6,3 (5,8 a 7,1) | 2,29 |
| 4º | 111 | 1,0 (0,6 a 1,6) | 10% | 3,3 | 8,5 (7,8 a 9,3) | 2,22 |
| 5º | 86 | 1,1 (0,6 a 1,5) | 9% | 4,3 | 10,4 (9,8 a 11,4) | 2,09 |
| 6º | 66 | 0,9 (0,2 a 1,5) | 8% | 5,2 | 12,7 (11,6 a 13,8) | 2,06 |
| 7º | 55 | 0,9 (0,1 a 1,4) | 5% | 6,1 | 14,5 (13,3 a 15,8) | 2,04 |
| 8º | 41 | 1,1 (0,7 a 1,6) | 12% | 7,3 | 16,2 (15,2 a 17,6) | 1,92 |
| 9º | 32 | 1,3 (0,8 a 1,8) | 9% | 8,2 | 18,4 (17,3 a 19,2) | 2,02 |
| 10º | 25 | 1,1 (0,7 a 2,0) | 24% | 9,9 | 20,7 (19,8 a 21,6) | 2,25 |
| 11º | 20 | 1,1 (0,6 a 1,7) | 15% | 11,0 | 22,4 (21,3 a 23,8) | 2,04 |
| 12º | 13 | 1,0 (0,6 a 1,4) | 8% | 12,2 | 24,0 (23,4 a 25,6) | 2,37 |
| 13º | 4 | 1,6 (1,5 a 1,7) | 0% | 13,4 | 25,7 (25,6 a 26,2) | 2,02 |
| 14º | 2 | 0,1 (-0,2 a 0,4) | 0% | 13,1 | 26,0 (25,6 a 26,4) | 0,28 |
| 15º | 1 | 3,2 (3,2 a 3,2) | 100% | 14,9 | 29,9 (29,9 a 29,9) | 4,60 |

### Peachtree St (Atlanta, 2006)

- Filas paradas achadas (faixas comuns): **222**; com 4 ou mais carros: 75; com 10 ou mais: 4.
- Ligações carro a carro: 451 pelo campo Preceding e 97 pela posição (reserva).
- Atraso de partida sobre o carro da frente (2ª posição em diante, 456 casos): mediana **1,0 s** (metade entre 0,3 e 1,9 s).
- Partidas longas (> 2 s depois do da frente): **22%**.
- Ritmo de partida (reta das posições 2 a 10, 450 carros): cada posição começa a andar **1,25 s** depois da anterior, em média. Pela reta, o 10º anda 11,3 s depois do 1º.
- Intervalo de saturação (5ª a 15ª posição, 120 intervalos): **2,40 s** (= 1.498 carros por hora de verde por faixa).
- Tempo perdido inicial (HCM, desde a partida do 1º): **0,78 s** (intervalos médios das posições 1 a 4: 1,78, 3,28, 2,78, 2,56 s).
- Onda de partida para trás: mediana de 75 filas **6,4 m/s (23 km/h)**; todas as filas juntas: 6,3 m/s (23 km/h).

#### Peachtree St (Atlanta, 2006): por posição na fila

| Posição | Filas | Atraso sobre o da frente: mediana (Q1 a Q3), s | Partidas longas (> 2 s) | Começa a andar, desde o 1º: mediana, s | Cruza a linha, desde a partida do 1º: mediana (Q1 a Q3), s | Intervalo na linha: média, s |
|---|---|---|---|---|---|---|
| 1º | 222 | — (é o 1º) | — | 0,0 | 1,4 (0,8 a 2,2) | 1,78 |
| 2º | 154 | 1,0 (0,4 a 1,8) | 19% | 1,0 | 4,5 (3,8 a 5,4) | 3,28 |
| 3º | 107 | 0,9 (0,2 a 2,0) | 24% | 2,5 | 7,3 (6,5 a 8,2) | 2,78 |
| 4º | 75 | 0,9 (0,4 a 1,9) | 23% | 3,5 | 9,6 (8,6 a 11,0) | 2,56 |
| 5º | 42 | 1,0 (0,5 a 1,8) | 21% | 5,2 | 12,1 (11,5 a 13,7) | 2,48 |
| 6º | 32 | 1,0 (0,4 a 2,1) | 25% | 6,7 | 15,0 (13,7 a 16,3) | 2,44 |
| 7º | 17 | 0,5 (0,0 a 1,4) | 24% | 8,4 | 17,6 (15,9 a 18,7) | 2,27 |
| 8º | 10 | 1,4 (1,1 a 2,0) | 20% | 7,9 | 18,7 (16,7 a 22,1) | 3,31 |
| 9º | 9 | 1,3 (0,6 a 2,8) | 44% | 8,7 | 20,6 (19,9 a 23,9) | 2,04 |
| 10º | 4 | 0,4 (0,3 a 0,7) | 0% | 12,5 | 23,9 (22,2 a 25,6) | 2,07 |
| 11º | 3 | 0,3 (-0,1 a 0,6) | 0% | 12,0 | 24,1 (23,4 a 24,2) | 0,35 |
| 12º | 2 | 1,1 (0,9 a 1,3) | 0% | 12,4 | 26,1 (26,0 a 26,2) | 1,86 |
| 13º | 1 | 0,3 (0,3 a 0,3) | 0% | 14,7 | 28,9 (28,9 a 28,9) | 3,01 |

## Por aproximação e faixa

Cruzamentos numerados do sul (1) para o norte. Grupo de faixa: comum (1 a 9), baia à esquerda (11 em diante, 101), baia à direita (31 em diante).

| Local | Cruzamento | Sentido | Faixa | Filas | Maior fila | Atraso mediano sobre o da frente, s | Partidas longas | 10º cruza a linha (mediana), s |
|---|---|---|---|---|---|---|---|---|
| Lankershim | 1 | norte | 1 (comum) | 10 | 1 | — | — | — |
| Lankershim | 1 | norte | 2 (comum) | 30 | 1 | — | — | — |
| Lankershim | 1 | sul | 1 (comum) | 19 | 7 | 1,1 | 11% | — |
| Lankershim | 1 | sul | 2 (comum) | 17 | 5 | 1,0 | 14% | — |
| Lankershim | 1 | sul | 3 (comum) | 19 | 9 | 1,1 | 9% | — |
| Lankershim | 2 | norte | 1 (comum) | 20 | 12 | 1,1 | 5% | 19,8 (n=1) |
| Lankershim | 2 | norte | 2 (comum) | 21 | 12 | 1,0 | 13% | 20,7 (n=7) |
| Lankershim | 2 | norte | 3 (comum) | 22 | 13 | 1,0 | 10% | 20,9 (n=10) |
| Lankershim | 2 | norte | 4 (comum) | 20 | 12 | 1,2 | 14% | 42,1 (n=1) |
| Lankershim | 2 | norte | 11 (esquerda) | 9 | 2 | 0,9 | 0% | — |
| Lankershim | 2 | sul | 0 (outra) | 1 | 1 | — | — | — |
| Lankershim | 2 | sul | 1 (comum) | 19 | 9 | 1,0 | 2% | — |
| Lankershim | 2 | sul | 2 (comum) | 16 | 8 | 1,1 | 11% | — |
| Lankershim | 2 | sul | 3 (comum) | 17 | 16 | 1,1 | 9% | 20,4 (n=5) |
| Lankershim | 2 | sul | 11 (esquerda) | 18 | 13 | 0,9 | 8% | 21,9 (n=1) |
| Lankershim | 2 | sul | 12 (esquerda) | 20 | 14 | 1,0 | 9% | 18,9 (n=6) |
| Lankershim | 2 | sul | 31 (direita) | 3 | 1 | — | — | — |
| Lankershim | 3 | norte | 1 (comum) | 6 | 2 | 3,1 | 100% | — |
| Lankershim | 3 | norte | 2 (comum) | 9 | 6 | 1,0 | 17% | — |
| Lankershim | 3 | norte | 3 (comum) | 7 | 4 | 1,6 | 20% | — |
| Lankershim | 3 | norte | 11 (esquerda) | 1 | 2 | -0,9 | 0% | — |
| Lankershim | 3 | norte | 31 (direita) | 7 | 5 | 1,0 | 20% | — |
| Lankershim | 3 | sul | 1 (comum) | 12 | 10 | 0,7 | 7% | 21,4 (n=1) |
| Lankershim | 3 | sul | 2 (comum) | 10 | 3 | 0,9 | 0% | — |
| Lankershim | 3 | sul | 3 (comum) | 9 | 1 | — | — | — |
| Lankershim | 3 | sul | 11 (esquerda) | 1 | 1 | — | — | — |
| Lankershim | 4 | norte | 1 (comum) | 10 | 8 | 1,2 | 29% | — |
| Lankershim | 4 | norte | 2 (comum) | 11 | 7 | 0,8 | 14% | — |
| Lankershim | 4 | norte | 3 (comum) | 17 | 7 | 1,0 | 13% | — |
| Lankershim | 4 | norte | 4 (comum) | 18 | 8 | 1,0 | 10% | — |
| Lankershim | 4 | sul | 1 (comum) | 19 | 3 | 0,8 | 0% | — |
| Lankershim | 4 | sul | 2 (comum) | 17 | 3 | 0,7 | 8% | — |
| Lankershim | 4 | sul | 3 (comum) | 20 | 2 | 0,5 | 9% | — |
| Lankershim | 4 | sul | 4 (comum) | 9 | 2 | 1,8 | 0% | — |
| Lankershim | 4 | sul | 11 (esquerda) | 5 | 1 | — | — | — |
| Peachtree | 1 (10th St) | norte | 1 (comum) | 17 | 4 | 0,9 | 8% | — |
| Peachtree | 1 (10th St) | norte | 2 (comum) | 17 | 4 | 0,7 | 5% | — |
| Peachtree | 1 (10th St) | norte | 11 (esquerda) | 7 | 1 | — | — | — |
| Peachtree | 1 (10th St) | sul | 1 (comum) | 20 | 13 | 0,8 | 19% | 22,4 (n=1) |
| Peachtree | 1 (10th St) | sul | 2 (comum) | 21 | 9 | 1,3 | 35% | — |
| Peachtree | 1 (10th St) | sul | 11 (esquerda) | 20 | 6 | 0,8 | 29% | — |
| Peachtree | 2 (11th St) | norte | 1 (comum) | 18 | 5 | 0,8 | 19% | — |
| Peachtree | 2 (11th St) | norte | 2 (comum) | 11 | 6 | 1,0 | 25% | — |
| Peachtree | 2 (11th St) | sul | 1 (comum) | 13 | 12 | 0,9 | 15% | 21,8 (n=1) |
| Peachtree | 2 (11th St) | sul | 2 (comum) | 15 | 11 | 1,1 | 32% | 26,0 (n=1) |
| Peachtree | 2 (11th St) | sul | 11 (esquerda) | 11 | 3 | -0,1 | 25% | — |
| Peachtree | 3 (12th St) | norte | 1 (comum) | 18 | 7 | 0,8 | 24% | — |
| Peachtree | 3 (12th St) | norte | 2 (comum) | 17 | 7 | 0,8 | 20% | — |
| Peachtree | 3 (12th St) | norte | 11 (esquerda) | 8 | 2 | 0,3 | 0% | — |
| Peachtree | 3 (12th St) | sul | 1 (comum) | 9 | 4 | 0,6 | 31% | — |
| Peachtree | 3 (12th St) | sul | 2 (comum) | 8 | 3 | 0,3 | 12% | — |
| Peachtree | 3 (12th St) | sul | 11 (esquerda) | 4 | 2 | 1,0 | 50% | — |
| Peachtree | 5 (14th St) | norte | 1 (comum) | 19 | 10 | 1,2 | 27% | 25,5 (n=1) |
| Peachtree | 5 (14th St) | norte | 2 (comum) | 19 | 6 | 1,2 | 20% | — |
| Peachtree | 5 (14th St) | norte | 11 (esquerda) | 12 | 4 | 0,6 | 8% | — |

## Semáforo de Peachtree: os arquivos de sinal batem com as partidas?

O pacote de Peachtree traz o início de cada verde (coluna BG_Thru) por cruzamento e sentido, em "quadros". A documentação não diz como esses quadros se alinham aos do arquivo de trajetórias. Testei: cada período das trajetórias contra cada arquivo de sinal, com quadro de 0,1 s ou de 0,05 s. A folga é "partida do 1º carro - último verde antes dela". Alinhamento claro = mediana entre 0,5 e 4 s e 3º quartil abaixo de 6 s.

| Período das trajetórias | Arquivo de sinal | Quadro | Filas | Folga mediana (Q1 a Q3), s |
|---|---|---|---|---|
| 1 | 1245-0100 | 0,10 s | 112 | 2,0 (0,9 a 4,0) |
| 1 | 1245-0100 | 0,05 s | 110 | 26,7 (20,1 a 28,9) |
| 1 | 0400-0415 | 0,10 s | 111 | 40,5 (13,2 a 81,7) |
| 1 | 0400-0415 | 0,05 s | 109 | 26,4 (14,6 a 43,6) |
| 2 | 1245-0100 | 0,10 s | 108 | 64,5 (13,9 a 81,2) |
| 2 | 1245-0100 | 0,05 s | 108 | 28,1 (15,3 a 39,8) |
| 2 | 0400-0415 | 0,10 s | 110 | 2,9 (1,6 a 4,9) |
| 2 | 0400-0415 | 0,05 s | 106 | 19,1 (12,2 a 47,7) |

**Resultado:** um único arranjo alinha em cada período (período 1 das trajetórias = arquivo 1245-0100, quadro de 0,10 s; período 2 das trajetórias = arquivo 0400-0415, quadro de 0,10 s), sem deslocamento. Os quadros do sinal são os mesmos quadros das trajetórias. O alinhamento foi **deduzido dos dados**, não está escrito na documentação. Use com cautela.

### Peachtree contado do verde (faixas comuns, só verde em frente)

- Filas com verde achado: 187. Ficaram fora 35 filas em que o 1º carro partiu mais de 10 s depois do verde (provavelmente parou já no verde).
- **1º carro começa a andar 2,0 s depois do verde** (mediana; metade entre 1,0 e 3,5 s). Inclui a reação do motorista e o tempo para passar de 0,5 m/s.
- Tempo perdido inicial (HCM, desde o verde): **2,89 s** (saturação 2,41 s; intervalos médios das posições 1 a 4: 3,94, 3,24, 2,76, 2,58 s).

| Posição | Filas | Começa a andar, desde o verde: mediana (Q1 a Q3), s |
|---|---|---|
| 1º | 187 | 2,0 (1,0 a 3,5) |
| 2º | 141 | 3,2 (2,0 a 4,6) |
| 3º | 97 | 4,1 (3,1 a 5,5) |
| 4º | 69 | 5,6 (4,1 a 7,1) |
| 5º | 39 | 7,6 (6,3 a 8,7) |
| 6º | 30 | 9,2 (7,4 a 10,1) |
| 7º | 16 | 10,2 (8,6 a 11,8) |
| 8º | 9 | 11,0 (8,3 a 13,3) |
| 9º | 8 | 14,1 (10,9 a 16,7) |
| 10º | 3 | 17,2 (15,8 a 18,1) |
| 11º | 2 | 16,1 (15,0 a 17,1) |
| 12º | 1 | 19,0 (19,0 a 19,0) |
| 13º | 1 | 19,3 (19,3 a 19,3) |

## Comparação com os números que o projeto usa

| Medida | Projeto (literatura ou simulação) | Lankershim (RUA REAL) | Peachtree (RUA REAL) |
|---|---|---|---|
| Tempo perdido inicial | 2,0 s (HCM) | 0,80 s | 0,78 s |
| Intervalo de saturação | cerca de 1,9 a 2,0 s | 2,06 s | 2,40 s |
| Atraso de partida mediano sobre o da frente | cerca de 1,0 s (reação medida no I-80 pelo projeto, em freadas) | 1,0 s | 1,0 s |
| 10º carro começa a andar | 12,5 s depois do verde (simulação, cenário "hoje") | 9,9 s depois do 1º (n=25) | 12,5 s depois do 1º (n=4) |
| Partidas longas (> 2 s) | — | 10% | 22% |
| Ritmo de partida por posição (reta, posições 2 a 10) | 1,09 a 1,25 s (estimativa da nota 01, usada para conferir a simulação) | 1,18 s | 1,25 s |
| 10º carro começa a andar, desde o verde, pela conta (1º ao verde + 9 x ritmo) | 12,5 s (simulação) | não medido (sem sinal) | 13,3 s (conta, não medida direta) |
| 1º carro começa a andar depois do verde | 1,5 s (estimativa usada na conta do 10º carro) | não medido (sem sinal) | 2,0 s (n=187; sinal deduzido) |
| Tempo perdido inicial contado do verde | 2,0 s (HCM) | não medido (sem sinal) | 2,89 s (sinal deduzido) |
| 10º carro começa a andar, desde o verde | 12,5 s (simulação) | não medido (sem sinal) | 17,2 s (só 3 filas) |

Cuidados na comparação:
- A simulação conta o 10º carro **desde o verde**. As linhas principais contam **desde a partida do 1º**. Para comparar, some a demora do 1º ao verde (medida só em Peachtree, com o sinal deduzido).
- A reação de 1,0 s do I-80 é de **freada** na rodovia. Aqui é **partida** de fila parada. São gestos diferentes.
- O tempo perdido do HCM conta do início do verde. As linhas principais contam da partida do 1º; por isso ficam menores. A linha "contado do verde" de Peachtree é a comparável.
- Poucas filas chegam à 10ª posição. Veja o n de cada número antes de usar.

## Sensibilidade ao limiar de "parado" (faixas comuns, desde a partida do 1º)

| Limiar | Local | Filas | Atraso mediano (Q1 a Q3), s | Partidas longas | Saturação, s | Tempo perdido, s | Onda, km/h | 10º começa a andar, s |
|---|---|---|---|---|---|---|---|---|
| 0,3 m/s | Lankershim | 403 | 1,0 (0,6 a 1,6) | 13% | 2,13 | 0,81 | 25 | 9,9 |
| 0,3 m/s | Peachtree | 221 | 0,9 (0,2 a 1,9) | 22% | 2,39 | 1,32 | 24 | 12,6 |
| 0,5 m/s | Lankershim | 404 | 1,0 (0,5 a 1,5) | 10% | 2,06 | 0,80 | 26 | 9,9 |
| 0,5 m/s | Peachtree | 222 | 1,0 (0,3 a 1,9) | 22% | 2,40 | 0,78 | 23 | 12,5 |
| 1,0 m/s | Lankershim | 398 | 1,0 (0,6 a 1,5) | 8% | 2,05 | 0,39 | 25 | 9,8 |
| 1,0 m/s | Peachtree | 222 | 1,0 (0,5 a 2,0) | 23% | 2,38 | 0,70 | 23 | 12,9 |

O atraso mediano, a saturação e a onda mudam pouco. O tempo perdido muda bastante: ele é uma soma de pequenas diferenças e depende de onde se marca a partida. Trate o tempo perdido como faixa, não como número exato.

## Limites

- Só duas avenidas dos EUA, 30 min cada, em 2005 e 2006. Carros, motoristas e regras de lá. **Não é o Brasil.**
- Usei todos os dados dos dois locais na rua principal (sentidos norte e sul). As ruas que cruzam ficaram de fora: a coordenada Local_Y não acompanha o movimento delas.
- A filmagem tem erro de posição de cerca de 0,6 m (lado) e 1,2 m (ao longo da via), segundo a documentação de Lankershim. A velocidade tem tremor; a média de 0,5 s ajuda, mas o instante de partida tem erro de alguns décimos de segundo.
- A linha de parada é a borda da zona do cruzamento do NGSIM, não a faixa pintada. Isso desloca todos os cruzamentos da linha por igual; os intervalos entre carros quase não mudam.
- Filas longas são raras: a área filmada entre cruzamentos é curta (às vezes menos de 150 m). Posições altas têm poucos casos; veja a coluna "Filas".
- Sem o sinal, o 1º carro não tem atraso medido. Carros que entram na fila depois que ela já começou a andar não contam (precisam ter estado parados junto com o da frente).
- Filas em baias de conversão à esquerda podem esperar brecha no fluxo contrário; por isso ficam fora das tabelas principais.
- Em Peachtree, o ângulo forte das câmeras fez o próprio NGSIM juntar algumas faixas nas contagens por movimento (relatório de análise de dados). A faixa de cada carro lá é menos confiável.
- Peachtree com semáforo: o alinhamento entre os arquivos de sinal e as trajetórias foi deduzido dos dados. Filas em que o 1º carro partiu mais de 10 s depois do verde ficaram fora dessa parte.
- O limiar de 0,5 m/s define "parado" e "andando". A tabela de sensibilidade mostra o efeito de 0,3 e 1,0 m/s.
