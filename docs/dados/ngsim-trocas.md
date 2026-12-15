# Trocas de faixa medidas em trajetórias reais (NGSIM: Peachtree e Lankershim)

**RUA REAL** nas trajetórias; **ESTIMATIVA** nas contas (filtros nossos, não contagem oficial). Gerado por `analises/trocas_de_faixa_ngsim.py`. Não edite à mão. Fonte: NGSIM Vehicle Trajectories and Supporting Data, USDOT (data.transportation.gov, conjunto 8ect-6jqj), CC BY-SA 3.0, dados baixados em 11/12/2026. Regras completas no começo do script.

- Só a rua principal, entre cruzamentos, em faixa comum (baias fora). Uma faixa conta se o carro fica nela 1 s ou mais.
- Troca = mudança de Lane_ID com deslocamento lateral de 2,0 m ou mais em relação ao centro da faixa antiga, entre 5 s antes e 5 s depois. Filtros de 1,5 a 2,5 m e de 1 a 2 s dão a faixa de valores.
- Fila = carros abaixo de 5 km/h à frente, na mesma seção, 4 s antes da mudança.
- O fim da seção do NGSIM é só uma aproximação da linha de parada.

Peachtree tem 2 faixas comuns por sentido entre cruzamentos e é a referência da avenida de duas faixas. Lankershim tem 3 a 4.

## Peachtree St (Atlanta, 2006)

- **Trocas por veículo-km:** 0,71 (197 trocas em 275,6 veículo-km); 0,51 a 0,89 conforme o filtro.
- **Carros que trocam em cerca de 450 m** (carros com 0,3 km ou mais medidos, média 0,44 km): 23,1% (121 de 523); 16,8% a 28,5% conforme o filtro. Trocas por km nesses carros: 0,62.
- Todos os carros com algum trecho medido: 17,7% (169 de 956) (média 0,29 km). Carros na rua principal: 1414.
- Mudanças de Lane_ID descartadas por deslocamento lateral abaixo do filtro: 174; sem centro de faixa: 0; saltos de mais de uma faixa (contados se passam no filtro): 0. Entradas e saídas de baia, fora da taxa: 221.

| Filtro (deslocamento, corrida mínima) | Trocas | Trocas por veículo-km | Carros que trocam (0,3 km ou mais) |
|---|---:|---:|---:|
| 1,5 m, 1 s | 244 | 0,89 | 28,5% (149 de 523) |
| 2,0 m, 1 s | 197 | 0,71 | 23,1% (121 de 523) |
| 2,5 m, 1 s | 141 | 0,51 | 16,8% (88 de 523) |
| 2,0 m, 2 s | 142 | 0,52 | 18,2% (95 de 523) |

| Seção (sentido, número) | Trocas | Veículo-km | Trocas por veículo-km |
|---|---:|---:|---:|
| norte 1 | 1 | 6,3 | 0,16 |
| norte 2 | 30 | 38,4 | 0,78 |
| norte 3 | 34 | 34,5 | 0,99 |
| norte 4 | 16 | 30,4 | 0,53 |
| norte 5 | 21 | 25,6 | 0,82 |
| sul 2 | 14 | 37,2 | 0,38 |
| sul 3 | 28 | 35,1 | 0,80 |
| sul 4 | 24 | 32,7 | 0,73 |
| sul 5 | 29 | 33,1 | 0,88 |

- **Fila menor (4 s antes):** trocas com carro lento em alguma das duas faixas: 33,0% (65 de 197). Foram para a fila menor 78,5% (51 de 65); iguais 6; maior 8. Sem os empates: 86,4% (51 de 59).
  Só quem reaparece depois do cruzamento seguinte: 79,5% (31 de 39); iguais 4; maior 4.
  Carros à frente na seção (lentos ou não): faixa nova com menos 105, igual 54, com mais 38.
- **Fila à frente (4 s antes, até 100 m, faixa antiga):** 26,9% (53 de 197); na antiga ou na nova 28,9% (57 de 197). Taxa com fila à frente 1,32 e sem fila 0,58 por veículo-km. Parte da distância andada com fila à frente: 13,8% (do tempo: 39,0%).
- **Onde:** distância até o fim da seção mediana 61,8 m (p25 39,6; p75 84,5; p5 18,9; p95 113,9; n = 197); a menos de 30 m 14,7% (29 de 197); a menos de 50 m 32,0% (63 de 197). Não reaparecem depois do cruzamento seguinte: 28,4% (56 de 197). Para a direita: 62,9% (124 de 197).
- **Velocidade na mudança:** mediana 34,6 km/h (p25 25,0; p75 42,3; p5 10,9; p95 49,8; n = 197); abaixo de 20 km/h 15,7% (31 de 197); abaixo de 5 km/h 1.
- **Duração sobre a linha:** mediana 3,00 s (p25 2,20; p75 4,00; p5 1,50; p95 5,76; n = 148); sempre acima de 10 km/h: mediana 3,00 s (p25 2,10; p75 3,90; p5 1,50; p95 5,80; n = 113).
- **Duração de 10% a 90% do deslocamento** (5 s ou mais em cada faixa): mediana 4,80 s (p25 4,00; p75 5,70; p5 2,76; p95 7,92; n = 53); sempre acima de 10 km/h: mediana 5,10 s (p25 4,40; p75 6,05; p5 3,20; p95 8,10; n = 31).
- **Brecha à frente, faixa nova:** mediana 20,7 m (p25 10,4; p75 38,0; p5 2,4; p95 62,2; n = 113); em segundos (2 m/s ou mais): mediana 2,68 s (p25 1,33; p75 4,43; p5 0,51; p95 6,51; n = 108). Sem carro na seção: 42,6% (84 de 197); negativas (erro de vídeo): 2.
- **Brecha atrás, faixa nova:** mediana 20,8 m (p25 12,2; p75 32,8; p5 5,8; p95 69,3; n = 67); em segundos (2 m/s ou mais): mediana 1,99 s (p25 1,27; p75 3,56; p5 0,74; p95 7,24; n = 64). Sem carro na seção: 66,0% (130 de 197); negativas (erro de vídeo): 0.
- **Brecha à frente, faixa antiga:** mediana 13,6 m (p25 6,8; p75 26,0; p5 2,1; p95 55,0; n = 143). Sem carro na seção: 27,4% (54 de 197); negativas (erro de vídeo): 2.
- **Desaceleração que o novo seguidor precisaria** ((dif. de velocidade)² / (2 x brecha), zero se não é mais rápido): p95 0,56 m/s²; acima de 2 m/s² 0 e acima de 4 m/s² 0 de 67; seguidor mais rápido em 53,7% (36 de 67).
- **Teste de b_safe = 4 m/s² com o IDM do simulador** (a 2,0, b 2,0 m/s², s0 1,5 m, v0 50 km/h ou 1,1 x a velocidade): trocas reais que o modelo recusaria, só trocas com seguidor na seção: T 1,25 s: 14,9% (10 de 67); T 1,00 s: 6,0% (4 de 67); T 0,80 s: 4,5% (3 de 67); T 0,50 s: 1,5% (1 de 67).
- Deslocamento lateral das mudanças descartadas: mediana 1,12 m (p25 0,55; p75 1,54; p5 -0,18; p95 1,93; n = 174).

## Lankershim Blvd (Los Angeles, 2005)

- **Trocas por veículo-km:** 1,18 (713 trocas em 606,0 veículo-km); 0,88 a 1,28 conforme o filtro.
- **Carros que trocam em cerca de 450 m** (carros com 0,3 km ou mais medidos, média 0,35 km): 29,4% (374 de 1272); 24,4% a 31,5% conforme o filtro. Trocas por km nesses carros: 1,03.
- Todos os carros com algum trecho medido: 26,0% (593 de 2279) (média 0,27 km). Carros na rua principal: 2351.
- Mudanças de Lane_ID descartadas por deslocamento lateral abaixo do filtro: 200; sem centro de faixa: 0; saltos de mais de uma faixa (contados se passam no filtro): 2. Entradas e saídas de baia, fora da taxa: 734.

| Filtro (deslocamento, corrida mínima) | Trocas | Trocas por veículo-km | Carros que trocam (0,3 km ou mais) |
|---|---:|---:|---:|
| 1,5 m, 1 s | 775 | 1,28 | 31,5% (401 de 1272) |
| 2,0 m, 1 s | 713 | 1,18 | 29,4% (374 de 1272) |
| 2,5 m, 1 s | 607 | 1,00 | 25,6% (326 de 1272) |
| 2,0 m, 2 s | 535 | 0,88 | 24,4% (311 de 1272) |

| Seção (sentido, número) | Trocas | Veículo-km | Trocas por veículo-km |
|---|---:|---:|---:|
| norte 2 | 132 | 61,2 | 2,16 |
| norte 3 | 232 | 116,2 | 2,00 |
| norte 4 | 110 | 76,5 | 1,44 |
| norte 5 | 0 | 3,4 | 0,00 |
| sul 2 | 48 | 57,7 | 0,83 |
| sul 3 | 101 | 148,4 | 0,68 |
| sul 4 | 90 | 133,3 | 0,68 |
| sul 5 | 0 | 9,1 | 0,00 |

- **Fila menor (4 s antes):** trocas com carro lento em alguma das duas faixas: 29,6% (211 de 713). Foram para a fila menor 56,9% (120 de 211); iguais 25; maior 66. Sem os empates: 64,5% (120 de 186).
  Só quem reaparece depois do cruzamento seguinte: 52,9% (64 de 121); iguais 18; maior 39.
  Carros à frente na seção (lentos ou não): faixa nova com menos 271, igual 181, com mais 261.
- **Fila à frente (4 s antes, até 100 m, faixa antiga):** 19,5% (139 de 713); na antiga ou na nova 24,3% (173 de 713). Taxa com fila à frente 2,40 e sem fila 1,00 por veículo-km. Parte da distância andada com fila à frente: 9,2% (do tempo: 35,4%).
- **Onde:** distância até o fim da seção mediana 62,9 m (p25 45,5; p75 84,2; p5 23,8; p95 143,5; n = 713); a menos de 30 m 10,2% (73 de 713); a menos de 50 m 30,4% (217 de 713). Não reaparecem depois do cruzamento seguinte: 35,6% (254 de 713). Para a direita: 61,2% (436 de 713).
- **Velocidade na mudança:** mediana 42,0 km/h (p25 33,3; p75 54,0; p5 17,5; p95 57,0; n = 713); abaixo de 20 km/h 6,5% (46 de 713); abaixo de 5 km/h 1.
- **Duração sobre a linha:** mediana 2,60 s (p25 2,00; p75 3,35; p5 1,45; p95 5,00; n = 571); sempre acima de 10 km/h: mediana 2,50 s (p25 2,00; p75 3,30; p5 1,40; p95 4,91; n = 460).
- **Duração de 10% a 90% do deslocamento** (5 s ou mais em cada faixa): mediana 4,85 s (p25 4,00; p75 5,92; p5 2,97; p95 7,43; n = 108); sempre acima de 10 km/h: mediana 5,50 s (p25 4,50; p75 6,30; p5 3,61; p95 7,68; n = 43).
- **Brecha à frente, faixa nova:** mediana 16,1 m (p25 7,6; p75 32,8; p5 3,1; p95 70,9; n = 481); em segundos (2 m/s ou mais): mediana 1,70 s (p25 0,79; p75 3,11; p5 0,33; p95 7,53; n = 466). Sem carro na seção: 32,5% (232 de 713); negativas (erro de vídeo): 9.
- **Brecha atrás, faixa nova:** mediana 15,2 m (p25 9,8; p75 26,6; p5 4,4; p95 57,1; n = 391); em segundos (2 m/s ou mais): mediana 1,30 s (p25 0,84; p75 2,21; p5 0,49; p95 5,55; n = 361). Sem carro na seção: 45,2% (322 de 713); negativas (erro de vídeo): 6.
- **Brecha à frente, faixa antiga:** mediana 16,8 m (p25 9,8; p75 31,1; p5 3,1; p95 72,6; n = 491). Sem carro na seção: 31,1% (222 de 713); negativas (erro de vídeo): 3.
- **Desaceleração que o novo seguidor precisaria** ((dif. de velocidade)² / (2 x brecha), zero se não é mais rápido): p95 0,28 m/s²; acima de 2 m/s² 1 e acima de 4 m/s² 1 de 385; seguidor mais rápido em 34,5% (133 de 385).
- **Teste de b_safe = 4 m/s² com o IDM do simulador** (a 2,0, b 2,0 m/s², s0 1,5 m, v0 50 km/h ou 1,1 x a velocidade): trocas reais que o modelo recusaria, só trocas com seguidor na seção: T 1,25 s: 24,4% (94 de 385); T 1,00 s: 16,1% (62 de 385); T 0,80 s: 11,4% (44 de 385); T 0,50 s: 5,7% (22 de 385).
- Deslocamento lateral das mudanças descartadas: mediana 1,14 m (p25 0,58; p75 1,63; p5 0,03; p95 1,95; n = 200).

## Limites

- Duas avenidas dos EUA (2005 e 2006), 30 minutos de gravação em cada uma. Usar no Brasil é transferência, não medição.
- Os filtros pesam: muitas mudanças de Lane_ID ficam abaixo de 2 m de deslocamento. Parte é erro de vídeo, parte pode ser troca real começada dentro do cruzamento. Use a faixa de valores, não só o número central.
- Trocas dentro do cruzamento e entradas em baia não entram na taxa. Não separamos troca opcional de obrigatória.
- Brechas são as aceitas, não as críticas: as recusadas não foram medidas.
- A fila 4 s antes mostra associação, não que a fila causou a troca.
