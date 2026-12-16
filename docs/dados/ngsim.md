## Ondas de freada medidas numa rodovia real (NGSIM I-80)

Fonte: U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), 13/04/2005; licença CC BY-SA 3.0. Baixado pela API do portal data.transportation.gov em 10/12/2026. Faixa 3 (uma faixa comum, sem ser a exclusiva). RUA REAL (trajetórias transcritas de vídeo, com ruído conhecido na aceleração).

- Veículos na faixa: 1111; pontos de trajetória (a cada 0,1 s): 719.832. Leitura corrigida em 15/12/2026: a base reusa o número do veículo entre as gravações; agora cada carro é separado (antes eram 982 veículos e 708.586 pontos, com carros diferentes juntos num só).
- Período de 17 min: velocidade média nas células 27 km/h; 8% das células (20 m x 2 s) abaixo de 15 km/h.
- Período de 32 min: velocidade média nas células 18 km/h; 40% das células (20 m x 2 s) abaixo de 15 km/h.
- Velocidade das ondas de freada, andando para trás: mediana 22 km/h (de 15 a 54 km/h em 45 pares de trechos; os valores altos vêm de pares com pouca variação).
- Carros que andaram acima de 30 km/h e, no mesmo trecho de cerca de 500 m, chegaram a quase parar (abaixo de 5 km/h): 398 de 1111 (36%). Conta bruta: o ruído da velocidade transcrita do vídeo a infla (veja a linha abaixo).
- Quase param, período de 17 min (medida de 15/12/2026): todos os carros, velocidade bruta 40,4% (172 de 426), suavizada em 1 s 16,9% (72 de 426); só os que cruzam o trecho inteiro, bruta 55,7% (118 de 212), suavizada em 1 s 24,1% (51 de 212).
- Quase param, período de 32 min (medida de 15/12/2026): todos os carros, velocidade bruta 33,0% (226 de 685), suavizada em 1 s 22,2% (152 de 685); só os que cruzam o trecho inteiro, bruta 47,1% (168 de 357), suavizada em 1 s 32,5% (116 de 357).
- Buracos de tempo dentro de um mesmo carro (mais de 2 s sem pontos, achado da revisão de 15/12/2026): 11 carros, 6 deles contados entre os que cruzam o trecho. O comprimento não muda no buraco: parece o carro saindo da faixa 3 e voltando (INFERÊNCIA). As contas acima tratam essas trajetórias como contínuas; sem esses carros, quase param (suavizado, só quem cruza) daria 24,2% e 33,0%.
- Quem cruza o trecho inteiro é visto em 480 m de pista (mediana, 569 carros). O modelo da estrada conta as quase paradas em trechos desse comprimento.
- Por que suavizar: um só ponto de velocidade errado no NGSIM basta para um carro "quase parar" na conta bruta. Com a velocidade suavizada em 1 s (média de 11 amostras), a fração cai. O modelo da estrada conta passagens completas pelo trecho, por isso o alvo comparável é o dos carros que cruzam o trecho, suavizado. Achado da avaliação dos modelos (juiz) de 15/12/2026.
- Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear: mediana 1,0 s (metade dos casos entre 0,3 e 2,0 s; 12.914 casos).

Limites: um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. A aceleração do NGSIM tem ruído conhecido; por isso o tempo de reação usa só freadas claras e é uma aproximação. Não é o Brasil.

