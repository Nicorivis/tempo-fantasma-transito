# Motos e bicicletas: mortes em São Paulo, a Faixa Azul (Infosiga SP) e Brasil e ES (SIM)

Gerado por `analises/moto_ciclo.py`. Não edite à mão.

Fonte: Infosiga SP (Detran-SP), `dados_infosiga.zip`, dados de 13/11/2026, baixado em 11/12/2026. Tudo aqui é **RUA REAL** (registro oficial), contado por este script. Mortes = pessoas com lesão FATAL (até 30 dias), pelo ano do sinistro. **2026 vai só até outubro e ainda pode crescer.**

## 1. Mortes por ano e modo de transporte

### Cidade de São Paulo

| Ano | Total | Motociclistas | Parte moto | Ciclistas | Pedestres | Ocupantes de automóvel |
|---|---:|---:|---:|---:|---:|---:|
| 2015 | 1.075 | 349 | 32,5% | 28 | 451 | 156 |
| 2016 | 925 | 306 | 33,1% | 25 | 384 | 154 |
| 2017 | 822 | 296 | 36,0% | 36 | 355 | 100 |
| 2018 | 838 | 349 | 41,6% | 23 | 340 | 108 |
| 2019 | 795 | 297 | 37,4% | 33 | 336 | 101 |
| 2020 | 706 | 291 | 41,2% | 34 | 246 | 106 |
| 2021 | 726 | 314 | 43,3% | 42 | 224 | 108 |
| 2022 | 866 | 414 | 47,8% | 30 | 302 | 99 |
| 2023 | 933 | 404 | 43,3% | 36 | 353 | 113 |
| 2024 | 1.051 | 493 | 46,9% | 44 | 376 | 104 |
| 2025 | 1.038 | 478 | 46,1% | 35 | 410 | 88 |
| 2026 (até out) | 862 | 408 | 47,3% | 28 | 329 | 75 |

### Resto do estado de SP

| Ano | Total | Motociclistas | Parte moto | Ciclistas | Pedestres | Ocupantes de automóvel |
|---|---:|---:|---:|---:|---:|---:|
| 2015 | 5.212 | 1.514 | 29,0% | 267 | 1.223 | 1.413 |
| 2016 | 4.814 | 1.475 | 30,6% | 324 | 1.097 | 1.312 |
| 2017 | 4.587 | 1.534 | 33,4% | 303 | 1.164 | 1.194 |
| 2018 | 4.398 | 1.490 | 33,9% | 350 | 1.012 | 1.231 |
| 2019 | 4.376 | 1.556 | 35,6% | 339 | 959 | 1.248 |
| 2020 | 4.137 | 1.558 | 37,7% | 358 | 798 | 1.111 |
| 2021 | 4.132 | 1.630 | 39,4% | 278 | 819 | 1.084 |
| 2022 | 4.579 | 1.718 | 37,5% | 332 | 981 | 1.196 |
| 2023 | 4.557 | 1.877 | 41,2% | 324 | 915 | 1.125 |
| 2024 | 5.119 | 2.172 | 42,4% | 356 | 1.014 | 1.262 |
| 2025 | 5.091 | 2.169 | 42,6% | 375 | 968 | 1.217 |
| 2026 (até out) | 4.059 | 1.836 | 45,2% | 276 | 771 | 909 |

Variação 2015 para 2025:

| Recorte | Motociclistas | Ciclistas | Total |
|---|---:|---:|---:|
| Cidade de SP | +37,0% | +25,0% | -3,4% |
| Resto do estado | +43,3% | +40,4% | -2,3% |

Leitura: a contagem não divide pela frota nem pelos quilômetros rodados. A frota de motos e as entregas por app cresceram no período, então a taxa de risco por moto não sai desta tabela. **INFERÊNCIA.**

## 2. Faixa Azul: antes e depois, avenida por avenida

Janela igual antes e depois do mês de início (até 36 meses; o mês de início fica fora). Último mês usado: 09/2026. A avenida inteira entra na conta, não só o trecho com faixa. "Cidade" = todas as outras vias da cidade (sem as avenidas da lista), na mesma janela. Sinistros com vítima só existem desde 2019, então a janela deles pode ser menor.

| Via | Início | Janela (meses) | Mortes antes / depois | Motociclistas mortos antes / depois | Pedestres mortos antes / depois | Sinistros com vítima antes / depois | Mortes no resto da cidade |
|---|---|---:|---:|---:|---:|---:|---:|
| Av. 23 de Maio | 01/2022 | 36 | 8 / 6 | 2 / 4 | 4 / 1 | 424 / 577 (+36,1%) | +28,8% |
| Av. dos Bandeirantes | 10/2022 | 36 | 11 / 8 | 6 / 5 | 5 / 2 | 454 / 464 (+2,2%) | +29,6% |
| Av. Sumaré e Av. Paulo VI | 11/2023 | 34 | 3 / 1 | 1 / 1 | 0 / 0 | 66 / 62 (-6,1%) | +28,0% |
| Av. Miguel Yunes | 11/2023 | 34 | 3 / 7 | 2 / 5 | 1 / 2 | 89 / 120 (+34,8%) | +28,0% |
| Av. Brig. Faria Lima | 12/2023 | 33 | 1 / 2 | 0 / 1 | 1 / 1 | 185 / 170 (-8,1%) | +26,6% |
| Av. Zaki Narchi | 12/2023 | 33 | 0 / 1 | 0 / 1 | 0 / 0 | 49 / 31 (-36,7%) | +26,6% |
| Av. Luiz Dumont Villares | 12/2023 | 33 | 1 / 2 | 1 / 1 | 0 / 1 | 92 / 120 (+30,4%) | +26,6% |
| Av. Jacu-Pêssego | 12/2023 | 33 | 18 / 30 | 10 / 13 | 8 / 13 | 533 / 525 (-1,5%) | +26,6% |
| Av. Washington Luís | 05/2024 | 28 | 6 / 11 | 2 / 8 | 2 / 1 | 433 / 481 (+11,1%) | +16,6% |
| Elevado João Goulart (Minhocão) | 06/2024 | 27 | 2 / 0 | 1 / 0 | 0 / 0 | 70 / 65 (-7,1%) | +12,0% |
| Av. Salim Farah Maluf | 07/2024 | 26 | 13 / 6 | 10 / 5 | 1 / 1 | 239 / 317 (+32,6%) | +9,4% |
| Av. Sen. Teotônio Vilela | 09/2024 | 24 | 21 / 17 | 8 / 7 | 10 / 9 | 545 / 450 (-17,4%) | +8,7% |
| Av. Escola Politécnica | 09/2024 | 24 | 9 / 4 | 3 / 4 | 4 / 0 | 110 / 94 (-14,5%) | +8,7% |
| Av. Prof. Abraão de Morais | 10/2024 | 23 | 4 / 2 | 0 / 1 | 4 / 1 | 73 / 116 (+58,9%) | +8,1% |
| Av. Dr. Ricardo Jafet | 10/2024 | 23 | 0 / 1 | 0 / 0 | 0 / 1 | 103 / 103 (0,0%) | +8,1% |

### Soma das avenidas (cada uma com sua janela) contra o resto da cidade nas mesmas janelas

O "resto da cidade" entra uma vez por avenida (soma das janelas), só para dar a variação de referência.

| Medida | Avenidas com Faixa Azul: antes | depois | variação | Resto da cidade: variação | Razão (avenidas / cidade) |
|---|---:|---:|---:|---:|---:|
| Mortes (todos) | 100 | 98 | -2,0% | +20,1% | 0,82 |
| Motociclistas mortos | 46 | 56 | +21,7% | +26,9% | 0,96 |
| Pedestres mortos | 40 | 33 | -17,5% | +26,2% | 0,65 |
| Sinistros com vítima | 3.465 | 3.695 | +6,6% | -6,6% | 1,14 |

Razão abaixo de 1 = as avenidas foram melhor que o resto da cidade; acima de 1 = pior. Com poucas mortes por avenida, a variação de uma avenida sozinha é quase só acaso: olhe a soma. Esta conta é **INFERÊNCIA** a partir de **RUA REAL**, sem volume de tráfego e sem grupo de controle escolhido a dedo. Não é avaliação causal.

- Intervalo aproximado de 95% da razão de mortes (todos): 0,62 a 1,08 (Poisson; ignora que as janelas se sobrepõem). Se o intervalo inclui 1, os dados não separam efeito de acaso.
- Intervalo aproximado de 95% da razão de motociclistas mortos: 0,65 a 1,42 (Poisson; ignora que as janelas se sobrepõem). Se o intervalo inclui 1, os dados não separam efeito de acaso.

## 3. Brasil e Espírito Santo: óbitos de motociclistas e ciclistas no SIM (DATASUS)

Fonte: Ministério da Saúde, SIM, TabNet "Óbitos por causas externas" (ext10uf.def), Grupo CID-10 V10-V19 (ciclista) e V20-V29 (motociclista), por residência, baixado em 11/12/2026. **2025 é preliminar (extração de 28/07/2026). 2026 é parcial e preliminar.** O SIM conta todas as mortes por esses códigos, em rua e estrada, e não depende do registro policial. Ele não diz onde foi a batida nem se havia faixa de moto ou ciclovia.

| Ano | Brasil: motociclistas | Brasil: ciclistas | ES: motociclistas | ES: ciclistas |
|---|---:|---:|---:|---:|
| 2010 | 10.825 | 1.513 | 315 | 19 |
| 2011 | 11.433 | 1.475 | 363 | 12 |
| 2012 | 12.480 | 1.492 | 364 | 23 |
| 2013 | 11.983 | 1.348 | 309 | 26 |
| 2014 | 12.604 | 1.357 | 289 | 19 |
| 2015 | 12.066 | 1.311 | 290 | 24 |
| 2016 | 12.036 | 1.262 | 272 | 27 |
| 2017 | 12.154 | 1.306 | 328 | 27 |
| 2018 | 11.435 | 1.363 | 223 | 22 |
| 2019 | 11.182 | 1.358 | 210 | 21 |
| 2020 | 11.853 | 1.352 | 226 | 37 |
| 2021 | 11.942 | 1.381 | 304 | 46 |
| 2022 | 12.058 | 1.346 | 277 | 35 |
| 2023 | 13.477 | 1.510 | 322 | 36 |
| 2024 | 15.459 | 1.549 | 476 | 41 |
| 2025 (preliminar) | 15.799 | 1.491 | 506 | 49 |
| 2026 (parcial) | 8.829 | 788 | 263 | 13 |

Variação 2019 para 2024 (último ano fechado): Brasil, motociclistas +38,2%, ciclistas +14,1%; ES, motociclistas +126,7%, ciclistas +95,2%. Contagem bruta, sem dividir por frota ou população. **RUA REAL** (registro de óbito).

### Cuidado: parte da alta no ES é mudança de código, não mais mortes

Mesmo TabNet, ES, todos os grupos de acidente de transporte (V01-V99), por residência. "Outros terrestres" = V80-V89, onde cai a morte em que o atestado não diz o tipo de veículo da vítima (V87 a V89). Quando o atestado melhora, a morte sai de "outros" e entra em "motociclista".

| Ano | Motociclistas (V20-V29) | Outros terrestres (V80-V89) | Soma das duas | Todos os acidentes de transporte |
|---|---:|---:|---:|---:|
| 2015 | 290 | 150 | 440 | 853 |
| 2016 | 272 | 151 | 423 | 839 |
| 2017 | 328 | 94 | 422 | 924 |
| 2018 | 223 | 197 | 420 | 779 |
| 2019 | 210 | 243 | 453 | 776 |
| 2020 | 226 | 299 | 525 | 762 |
| 2021 | 304 | 90 | 394 | 799 |
| 2022 | 277 | 186 | 463 | 828 |
| 2023 | 322 | 111 | 433 | 818 |
| 2024 | 476 | 32 | 508 | 934 |
| 2025 | 506 | 46 | 552 | 973 |

De 2019 para 2024, no ES: motociclistas +126,7%; motociclistas + outros terrestres +12,1%; todos os acidentes de transporte +20,4%. A alta real de mortes de motociclistas no ES deve estar mais perto dos dois últimos números que do primeiro. **INFERÊNCIA.**

