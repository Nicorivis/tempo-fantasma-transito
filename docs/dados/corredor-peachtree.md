## Peachtree no norte: por que o modelo de uma faixa exagerava, passo a passo

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Gerado por `node analises/corredor_peachtree.js 8 > docs/dados/corredor-peachtree.md`. Não edite à mão.

**Comparação, não calibração.** Nenhum parâmetro de motorista foi mexido para bater a rua (desenho do corredor com transversais, decisão 10). Cada coluna soma um passo à anterior e mostra quanto o modelo muda.

Rua real: Next Generation Simulation (NGSIM) Vehicle Trajectories and Supporting Data, Departamento de Transportes dos EUA (USDOT), id 8ect-6jqj, anexo Peachtree-Street-Atlanta-GA.zip (https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj), licença CC BY-SA 3.0, acesso em 11/12/2026 (docs/dados/ngsim-corredor-detalhe.md e docs/dados/ngsim-corredor.md). Medida: de quem parou no 1º semáforo do par (nos 150 m antes da linha, faixa comum), quantos param de novo no 2º.

### Os passos

1. **Modelo antigo (1 faixa, fila de 20)** (ESCOLHA DO PROJETO): o modelo de docs/dados/corredor.md: 1 faixa, fila de 20 carros parada no 1º semáforo, tempos de ngsim-corredor.json; real com os dois períodos juntos.
2. **1 faixa, fila medida por faixa** (HIPÓTESE): a fila do modelo passa a ser a medida por faixa no 1º semáforo do par (percentil 90 por ciclo, arredondado, no mínimo 1 carro).
3. **Real separado por período** (HIPÓTESE): o mesmo modelo do passo 2, comparado com o real de cada período, e não com os dois períodos juntos.
4. **Avenida de 2 faixas, chegadas medidas** (HIPÓTESE): a avenida de duas faixas com os três semáforos em sequência, tempos do período, chegadas sorteadas no fluxo medido por faixa, sem entradas nem saídas entre as linhas.
5. **Mais entradas e saídas pelas transversais** (HIPÓTESE): o passo 4 mais as entradas e saídas medidas entre as linhas (veíc/h e fração que sai, por cruzamento).

### Quem parou num semáforo para de novo no seguinte

Cada célula: modelo (diferença para o real de referência, em pontos percentuais). Nos passos 1 e 2 a referência é o real dos dois períodos juntos, como em docs/dados/corredor.md; do passo 3 em diante, o real do período. Modelo: simulação; real: rua (NGSIM).

| Sentido | Par | Período | 1. Modelo antigo (1 faixa, fila de 20) | 2. 1 faixa, fila medida por faixa | 3. Real separado por período | 4. Avenida de 2 faixas, chegadas medidas | 5. Mais entradas e saídas pelas transversais | Real no período | Real, os dois períodos juntos | Folga do sinal no 2º (rua, mediana) |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| norte | 10th para 11th | 12h45 | 41% (+39) | 0% (−1) | 0% (−2) | 4% (+2) | 3% (+1) | 2% (1 de 53) | 1% (1 de 74) | 1,9 s |
| norte | 11th para 12th | 12h45 | 40% (+29) | 0% (−11) | 0% (−4) | 0% (−4) | 0% (−4) | 4% (2 de 50) | 11% (8 de 72) | 1,3 s |
| norte | 10th para 11th | 16h00 | 0% (−1) | 0% (−1) | 0% (0) | 0% (0) | 2% (+2) | 0% (0 de 21) | 1% (1 de 74) | 4,5 s |
| norte | 11th para 12th | 16h00 | 88% (+77) | 39% (+28) | 39% (+12) | 0% (−27) | 14% (−13) | 27% (6 de 22) | 11% (8 de 72) | 1,5 s |
| sul | 12th para 11th | 12h45 | 24% (−49) | 80% (+7) | 80% (+80) | 36% (+36) | 49% (+49) | 0% (0 de 10) | 73% (38 de 52) | 3,5 s |
| sul | 11th para 10th | 12h45 | 69% (+5) | 0% (−64) | 0% (−22) | 4% (−18) | 6% (−16) | 22% (4 de 18) | 64% (87 de 136) | 2,5 s |
| sul | 12th para 11th | 16h00 | 100% (+27) | 100% (+27) | 100% (+10) | 100% (+10) | 100% (+10) | 90% (38 de 42) | 73% (38 de 52) | 1,8 s |
| sul | 11th para 10th | 16h00 | 96% (+32) | 90% (+26) | 90% (+19) | 82% (+11) | 79% (+9) | 70% (83 de 118) | 64% (87 de 136) | 3,2 s |
| **Todos os pares (pesados pelos carros reais)** |  |  | 61% contra 40% (+21) | 36% contra 40% (−4) | 49% contra 40% (+9) | 43% contra 40% (+3) | 44% contra 40% (+4) |  |  |  |

**Leitura.** Diferença total para a rua: passo 1, +21 pontos; passo 2, −4 pontos; passo 3, +9 pontos; passo 4, +3 pontos; passo 5, +4 pontos. O passo 1 repete a conta de docs/dados/corredor.md (modelo 61%, real 40%). Mudança a cada passo, com sinal e no tamanho da diferença (em módulo): passo 2, de +21 para −4 pontos (−25 com sinal; o tamanho cai 18; o modelo passa de acima para abaixo da rua); passo 3, de −4 para +9 pontos (+13 com sinal; o tamanho sobe 5; o modelo passa de abaixo para acima da rua); passo 4, de +9 para +3 pontos (−6 com sinal; o tamanho cai 6); passo 5, de +3 para +4 pontos (+1 com sinal; o tamanho sobe 1). Atenção: a parte atribuída a cada passo depende da ordem dos passos (INFERÊNCIA). Outra ordem daria outra divisão do mesmo total.

**Meta de leitura (decisão 10: diferença ponderada de até 10 pontos no total e a direção norte contra sul certa):** no passo 5, o modelo dá 3% no norte e 75% no sul; a rua, 6% e 66%. Acerta a direção, e a diferença total é de +4 pontos: chegou à meta. Isso é leitura, não teste: nada foi ajustado para chegar.

**O par que sobrava no diagnóstico preliminar** (desenho, seção 1.1: norte, 11th para 12th, 16h00). Passo a passo, o modelo dá 88% → 39% → 39% → 0% → 14%; a rua, 27% (6 de 22; intervalo de 95% de Wilson, 13% a 48%). No passo 5 fica a −13 pontos: fecha dentro do limite de 15 pontos. Leitura: **INFERÊNCIA**; simulação contra rua, sem ajuste.

### Pares que continuam longe (mais de 15 pontos no passo 5)

**sul, 12th para 11th, 12h45:** o modelo dá 49% no último passo e a rua, 0% (0 de 10); diferença de +49 pontos. Suspeitos que sobram (**INFERÊNCIA**):
- **número por período:** o real é 0 de 10 carros; o intervalo de 95% (Wilson) vai de 0% a 28%. O modelo fica fora dele.
- **alinhamento do sinal da 11th:** folga mediana de 3,5 s entre o verde do arquivo e a partida do 1º da fila (quartis 2,5 a 4,2 s, 7 ciclos). O alinhamento continua suspeito: só 7 ciclos medidos.
- **entradas pelas transversais:** na rua entraram 13 e saíram 14 carros entre as linhas no período; somar as entradas e saídas medidas (passo 5) mudou este par em +13 pontos. No modelo, quem entra vem só pela direita, no verde da transversal; na rua vem também de garagens, de outras faixas e de quem vira dentro do cruzamento (docs/dados/ngsim-corredor-detalhe.md).

**sul, 11th para 10th, 12h45:** o modelo dá 6% no último passo e a rua, 22% (4 de 18); diferença de −16 pontos. Suspeitos que sobram (**INFERÊNCIA**):
- **número por período:** o real é 4 de 18 carros; o intervalo de 95% (Wilson) vai de 9% a 45%. O modelo fica fora dele.
- **alinhamento do sinal da 10th:** folga mediana de 2,5 s entre o verde do arquivo e a partida do 1º da fila (quartis 1,3 a 16,1 s, 20 ciclos). O alinhamento continua suspeito: o 3º quartil passa de 10 s (folga espalhada).
- **entradas pelas transversais:** na rua entraram 27 e saíram 11 carros entre as linhas no período; somar as entradas e saídas medidas (passo 5) mudou este par em +2 pontos. No modelo, quem entra vem só pela direita, no verde da transversal; na rua vem também de garagens, de outras faixas e de quem vira dentro do cruzamento (docs/dados/ngsim-corredor-detalhe.md).

### Alinhamento do sinal: folga por cruzamento (rua real, NGSIM)

Folga = partida do 1º carro da fila (faixa comum) menos o último início de verde antes dela, no arquivo de sinal do período (docs/dados/ngsim-corredor-detalhe.md). Folga de 0 a 5 s é a de quem sai na frente; folga espalhada ou grande aponta arquivo de sinal fora do lugar (INFERÊNCIA; o casamento dos arquivos com as trajetórias foi deduzido dos dados). Régua usada acima para "não aponta desalinhamento" (ESCOLHA DO PROJETO): mediana de 0 a 5 s, 3º quartil até 10 s e 10 ciclos ou mais.

| Cruzamento | Sentido | Período | Folga mediana | Quartis | Ciclos |
|---|---|---|---:|---:|---:|
| 10th | norte | 12h45 | 1,3 s | 0,7 a 53,2 s | 20 |
| 10th | norte | 16h00 | 5,3 s | 4,6 a 5,6 s | 14 |
| 10th | sul | 12h45 | 2,5 s | 1,3 a 16,1 s | 20 |
| 10th | sul | 16h00 | 3,2 s | 2,4 a 4,7 s | 21 |
| 11th | norte | 12h45 | 1,9 s | 0,9 a 2,8 s | 18 |
| 11th | norte | 16h00 | 4,5 s | 1,8 a 6,1 s | 11 |
| 11th | sul | 12h45 | 3,5 s | 2,5 a 4,2 s | 7 |
| 11th | sul | 16h00 | 1,8 s | 0,9 a 2,6 s | 21 |
| 12th | norte | 12h45 | 1,3 s | 0,5 a 3,5 s | 20 |
| 12th | norte | 16h00 | 1,5 s | 1,2 a 2,2 s | 15 |
| 12th | sul | 12h45 | 3,5 s | 2,7 a 82,0 s | 5 |
| 12th | sul | 16h00 | 2,6 s | 1,6 a 4,0 s | 12 |
| 14th | norte | 12h45 | 3,0 s | 1,1 a 4,0 s | 22 |
| 14th | norte | 16h00 | 3,4 s | 2,6 a 4,8 s | 16 |

### Como foi feito

- Passos 1 e 2: o modelo de uma faixa (simulador/corredor.js), 100 sorteios por par e período, sementes 2001 a 2100 (as de analises/corredor.js), média da fração por sorteio, como lá.
- Fila do passo 2 (ESCOLHA DO PROJETO): percentil 90 da fila parada por faixa e por ciclo no 1º semáforo do par, arredondado, no mínimo 1 carro. A medida conta carros, e o carro de uma fila longa pesa mais que o de uma curta; a mediana por ciclo subestimaria a fila que o carro típico enfrenta. Filas usadas: norte 10th→11th 12h45, 4; norte 11th→12th 12h45, 5; norte 10th→11th 16h00, 2; norte 11th→12th 16h00, 3; sul 12th→11th 12h45, 1; sul 11th→10th 12h45, 2; sul 12th→11th 16h00, 2; sul 11th→10th 16h00, 8.
- Passos 4 e 5: a avenida de duas faixas (simulador/avenida.js, opção `corredor`), 100 sorteios por sentido e período, sementes 3001 a 3100, 300 s de aquecimento e 900 s de medida (15 min, como cada período gravado); fração = soma de quem parou de novo / soma de quem parou no 1º, nos sorteios juntos (ESCOLHA DO PROJETO). Sem ônibus, sem a rua que cruza, tempo fixo; os motoristas, a troca de faixa e o amarelo são os da avenida, sem ajuste.
- Geometria: 200 m livres antes da 1ª linha e as distâncias medidas entre as linhas; 200 m depois da última (ESCOLHA DO PROJETO). Tempos de cada sinal: verde e amarelo em frente do período; ciclo do par que começa no sinal (no último, o do par que acaba nele); defasagem somada par a par (docs/dados/ngsim-corredor-detalhe.json). No passo 4 o sinal de 10th no norte passa a ter o seu verde (o gerador antigo usava o de 11th, por falta do par anterior).
- Demanda: fluxo por faixa comum na 1ª linha; entradas por hora = carros que entraram entre as linhas / duração do vídeo do período; fração que sai = saíram / (passaram as duas + saíram). Depois da última linha nada entra nem sai. O outro sentido roda com os mesmos tempos e fica fora da conta.
- Limites: 30 minutos de vídeo num só dia; poucos ciclos por período; na avenida, quem entra vem só pela direita e só no verde da transversal. A parada no 2º semáforo pode ser por fila de quem vira, pedestre ou ônibus, não só pelo vermelho.

Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
