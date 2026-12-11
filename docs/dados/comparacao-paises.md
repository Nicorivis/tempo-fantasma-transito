# Batidas traseiras: Brasil e países desenvolvidos

Gerado por `analises/comparacao_paises.py`. Bases oficiais abertas, baixadas em 11/12/2026. RUA REAL (registro policial ou da concessionária).

| Base | Recorte | Acidentes com ferido ou morto | Traseira, entre os com ferido | Em cadeia (3+ carros), entre os com ferido | Traseira, entre os com morte | Traseira ou em cadeia, em via expressa | Traseiras com ferido no pico (6h-10h e 16h-20h) | Acidentes com morte por 1.000 traseiras com ferido |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Brasil, rodovias federais (PRF) | 2024-2025, todos os registrados | 122.811 | 19,5% | 1,6% | 11,3% | 21,1% | 49,9% | 49,4 |
| Brasil, rodovias concedidas de SP (ARTESP) | 2025, todos os registrados | 19.256 | 24,2% | 3,6% | 22,7% | 27,8% | 50,9% | 57,7 |
| França (BAAC) | 2024, só com ferido; expressa = autoroute | 54.402 | 13,2% | 3,3% | 6,4% | 46,8% | 47,7% | 28,6 |
| Alemanha (Unfallatlas) | 2024, só com ferido; sem tipo de via | 268.519 | 16,0% | - | 7,0% | - | 46,9% | 4,0 |
| EUA (FARS) | 2023, só com morte | 37.769 | - | - | 7,2% | - | 35,1% | - |

EUA, só Interstate: as traseiras são 20,2% dos acidentes com morte (949 de 4.692).

Como ler:
- "Traseira" segue o código de cada país: PRF "colisão traseira"; ARTESP "colisão-traseira"; França col = 2 (dois veículos, por trás) e col = 4 (três ou mais, em cadeia); Alemanha UART = 2 (batida com veículo à frente ou parado esperando); EUA MAN_COLL = 1 (frente contra traseira). Os códigos não são iguais: compare a ordem de grandeza, não a casa decimal.
- O pico de 6h a 10h e de 16h a 20h cobre 8 das 24 horas (33% do dia). Acima de 33% quer dizer que a batida traseira se concentra no horário de fila.
- Na Alemanha, o Unfallatlas não traz o tipo de via (não separa a Autobahn) nem a batida em cadeia. Nos EUA, a FARS só tem acidentes com morte, então as colunas "com ferido" ficam vazias.
- Os números da PRF e da ARTESP com ferido incluem só o acidente em que o registro anotou pelo menos um ferido ou morto.
