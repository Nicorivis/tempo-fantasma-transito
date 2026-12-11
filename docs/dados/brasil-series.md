# Séries do Brasil: batidas traseiras, frota e idade da frota

Gerado por `analises/brasil_series.py`. Dados baixados em 11/12/2026. Não edite à mão: rode o script de novo.

Marcação: **RUA REAL** = contagem de registro oficial (boletim da PRF ou cadastro do Renavam), feita por este script. **ESTIMATIVA** = conta sobre esses dados, com hipótese declarada. **RELATO** = dado informado, não conferido aqui.

## Fontes

- PRF, "Dados abertos da PRF", arquivos "Documento CSV de Acidentes AAAA (Agrupados por ocorrência)", 2007 a 2025: https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf (links para o Google Drive da PRF). Acesso em 11/12/2026. A página diz que dados abertos não têm restrição de licença; o rodapé do site gov.br usa Creative Commons Atribuição-SemDerivações 3.0 para o conteúdo do site. Arquivos: `prf/datatranAAAA.csv` (latin-1, separador `;`). Existe também o arquivo de 2026, parcial; não entra aqui.
- Senatran/Renavam, "Frota de veículos": https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/estatisticas-frota-de-veiculos-senatran (páginas `frota-de-veiculos-AAAA`, 2013 a 2025; pacotes `renavam/2007/frota2007.zip` e `renavam/2008/frota2008.zip`). Acesso em 11/12/2026. Licença no portal dados.transportes.gov.br (conjunto "registro-nacional-de-veiculos-automotores-renavam"): "Outra (Domínio Público)".
- 2009 a 2012 não estão no site atual. Vieram do antigo site do Denatran, pela cópia do Internet Archive (capturas de 29/05/2019: https://web.archive.org/web/20190529222950/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2009/FROTA_2009.zip , https://web.archive.org/web/20190529222942/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2010/FROTA_2010.zip , https://web.archive.org/web/20190529223008/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2011/FROTA_2011.zip , https://web.archive.org/web/20190529222937/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2012/FROTA_2012.zip ). É o arquivo oficial da época, mas guardado por terceiro.
- Tabelas usadas da Senatran: "Frota por UF e Tipo de Veículo" de dezembro de cada ano (pasta `senatran/uf_tipo/`) e "Quantidade de veículos por UF, município, ano de fabricação e ano modelo" de dezembro de 2015 e de 2025 (pasta `senatran/ano_fab/`). Em 2007 há duas versões de dezembro; usei a marcada "new".
- Mudança de registro da PRF em 2015: notícia "PRF lança sistema para registro de acidentes sem vítimas", Portal do Trânsito, 30/06/2015, https://www.portaldotransito.com.br/noticias/prf-lanca-sistema-para-registro-de-acidentes-sem-vitimas-2/ ; e serviço https://www.gov.br/pt-br/servicos/declarar-acidente-de-transito (hoje "Comunicação de Sinistro de Trânsito").

## Método

- Uma linha do arquivo da PRF = uma ocorrência. Conto linhas. Há de 0 a 7 `id` repetidos por ano, em linhas com conteúdo diferente; mantive todas.
- Tipo e causa são comparados em minúsculas e sem acento. Assim "Colisão traseira" e "Colisão Traseira" contam juntos.
- **Traseira** = tipo "Colisão traseira". **Engavetamento** é tipo separado e só existe de 2017 em diante; fica em coluna própria e não entra nas traseiras.
- **Com vítimas** = classificação "Com Vítimas Feridas" ou "Com Vítimas Fatais". Feridos = leves + graves (coluna `feridos`).
- **Causa distância** = "Não guardar distância de segurança" (lista antiga) ou "Condutor deixou de manter distância do veículo da frente" (lista nova). **Causa reação** = "Reação tardia ou ineficiente do condutor" ou "Ausência de reação do condutor". **Falta de atenção** = "Falta de atenção" ou "Falta de Atenção à Condução" (só lista antiga; mostro porque, HIPÓTESE, é onde a reação tardia caía antes de 2021).
- ES = coluna `uf` igual a ES. BR-101/ES = ES e coluna `br` igual a 101.
- Frota = veículos registrados no Renavam em dezembro, todos os tipos (coluna TOTAL). Traseiras por 100 mil veículos = traseiras ÷ frota × 100.000. A PRF só cobre rodovias federais; a frota é de todo o estado. É um indicador de tendência, não um risco por quilômetro rodado.
- Datas, km e latitude não são usados. Formatos diferentes de data (dd/mm/aaaa, aaaa-mm-dd, dd/mm/aa em 2016) e km com ponto ou vírgula não afetam as contas.

## Batidas traseiras nas rodovias federais, por ano (RUA REAL)

Leia a coluna "Com vítimas" para comparar anos. O total de acidentes cai muito de 2015 a 2019 porque a PRF deixou de registrar boa parte das batidas sem vítimas (veja Limites).

### Brasil (todas as rodovias federais)

| Ano | Acidentes | Com vítimas | Traseiras | % traseiras | Traseiras c/ vítimas | % traseiras entre c/ vítimas | Engavetamentos | Mortos traseiras | Feridos traseiras | Mortos por 1.000 traseiras | Mortos por 1.000 traseiras c/ vítimas | Frota (dez.) | Traseiras por 100 mil veíc. | Traseiras c/ vítimas por 100 mil veíc. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 127.675 | 51.800 | 33.501 | 26,2% | 7.726 | 14,9% | não existe | 514 | 12.223 | 15,3 | 66,5 | 49.644.025 | 67,5 | 15,6 |
| 2008 | 141.043 | 55.222 | 37.710 | 26,7% | 8.468 | 15,3% | não existe | 494 | 13.087 | 13,1 | 58,3 | 54.506.661 | 69,2 | 15,5 |
| 2009 | 158.646 | 60.848 | 44.130 | 27,8% | 9.678 | 15,9% | não existe | 568 | 15.195 | 12,9 | 58,7 | 59.361.642 | 74,3 | 16,3 |
| 2010 | 183.469 | 69.359 | 52.681 | 28,7% | 11.604 | 16,7% | não existe | 696 | 17.503 | 13,2 | 60,0 | 64.817.974 | 81,3 | 17,9 |
| 2011 | 192.326 | 72.416 | 55.927 | 29,1% | 12.532 | 17,3% | não existe | 694 | 18.427 | 12,4 | 55,4 | 70.543.535 | 79,3 | 17,8 |
| 2012 | 184.568 | 70.771 | 55.286 | 30,0% | 12.490 | 17,6% | não existe | 720 | 18.714 | 13,0 | 57,6 | 76.137.191 | 72,6 | 16,4 |
| 2013 | 186.748 | 71.155 | 56.006 | 30,0% | 12.914 | 18,1% | não existe | 690 | 18.902 | 12,3 | 53,4 | 81.600.729 | 68,6 | 15,8 |
| 2014 | 169.201 | 69.217 | 49.396 | 29,2% | 12.581 | 18,2% | não existe | 693 | 18.402 | 14,0 | 55,1 | 86.700.490 | 57,0 | 14,5 |
| 2015 | 122.161 | 62.222 | 30.314 | 24,8% | 11.059 | 17,8% | não existe | 520 | 16.096 | 17,2 | 47,0 | 90.686.936 | 33,4 | 12,2 |
| 2016 | 96.363 | 60.228 | 19.142 | 19,9% | 10.873 | 18,1% | não existe | 628 | 15.545 | 32,8 | 57,8 | 93.867.016 | 20,4 | 11,6 |
| 2017 | 89.567 | 58.883 | 16.149 | 18,0% | 10.323 | 17,5% | 1.196 | 605 | 14.600 | 37,5 | 58,6 | 97.091.956 | 16,6 | 10,6 |
| 2018 | 69.333 | 54.079 | 12.947 | 18,7% | 9.949 | 18,4% | 992 | 540 | 14.034 | 41,7 | 54,3 | 100.746.553 | 12,9 | 9,9 |
| 2019 | 67.558 | 55.874 | 13.134 | 19,4% | 10.734 | 19,2% | 922 | 633 | 14.962 | 48,2 | 59,0 | 104.784.375 | 12,5 | 10,2 |
| 2020 | 63.585 | 51.981 | 11.462 | 18,0% | 9.217 | 17,7% | 898 | 571 | 12.452 | 49,8 | 62,0 | 107.948.371 | 10,6 | 8,5 |
| 2021 | 64.567 | 52.875 | 12.315 | 19,1% | 9.979 | 18,9% | 1.054 | 580 | 13.443 | 47,1 | 58,1 | 111.446.870 | 11,1 | 9,0 |
| 2022 | 64.606 | 53.099 | 12.090 | 18,7% | 9.828 | 18,5% | 1.021 | 578 | 13.310 | 47,8 | 58,8 | 115.116.532 | 10,5 | 8,5 |
| 2023 | 67.766 | 56.802 | 12.909 | 19,0% | 10.817 | 19,0% | 1.248 | 608 | 14.800 | 47,1 | 56,2 | 119.227.657 | 10,8 | 9,1 |
| 2024 | 73.202 | 61.419 | 13.968 | 19,1% | 11.776 | 19,2% | 1.223 | 635 | 16.191 | 45,5 | 53,9 | 123.974.520 | 11,3 | 9,5 |
| 2025 | 72.529 | 61.390 | 14.360 | 19,8% | 12.190 | 19,9% | 1.233 | 683 | 16.376 | 47,6 | 56,0 | 129.102.214 | 11,1 | 9,4 |

### Espírito Santo (rodovias federais no ES)

| Ano | Acidentes | Com vítimas | Traseiras | % traseiras | Traseiras c/ vítimas | % traseiras entre c/ vítimas | Engavetamentos | Mortos traseiras | Feridos traseiras | Mortos por 1.000 traseiras | Mortos por 1.000 traseiras c/ vítimas | Frota (dez.) | Traseiras por 100 mil veíc. | Traseiras c/ vítimas por 100 mil veíc. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 6.243 | 2.259 | 2.056 | 32,9% | 333 | 14,7% | não existe | 10 | 468 | 4,9 | 30,0 | 933.849 | 220,2 | 35,7 |
| 2008 | 6.381 | 2.365 | 2.156 | 33,8% | 389 | 16,4% | não existe | 8 | 527 | 3,7 | 20,6 | 1.052.155 | 204,9 | 37,0 |
| 2009 | 6.746 | 2.486 | 2.311 | 34,3% | 398 | 16,0% | não existe | 2 | 548 | 0,9 | 5,0 | 1.163.331 | 198,7 | 34,2 |
| 2010 | 7.830 | 2.744 | 2.672 | 34,1% | 461 | 16,8% | não existe | 23 | 658 | 8,6 | 49,9 | 1.262.848 | 211,6 | 36,5 |
| 2011 | 7.952 | 2.885 | 2.626 | 33,0% | 523 | 18,1% | não existe | 19 | 715 | 7,2 | 36,3 | 1.367.967 | 192,0 | 38,2 |
| 2012 | 7.719 | 2.718 | 2.631 | 34,1% | 462 | 17,0% | não existe | 15 | 650 | 5,7 | 32,5 | 1.481.976 | 177,5 | 31,2 |
| 2013 | 8.217 | 2.829 | 2.845 | 34,6% | 532 | 18,8% | não existe | 15 | 751 | 5,3 | 28,2 | 1.585.076 | 179,5 | 33,6 |
| 2014 | 7.807 | 3.075 | 2.736 | 35,0% | 605 | 19,7% | não existe | 18 | 916 | 6,6 | 29,8 | 1.685.304 | 162,3 | 35,9 |
| 2015 | 4.762 | 2.590 | 1.451 | 30,5% | 500 | 19,3% | não existe | 13 | 677 | 9,0 | 26,0 | 1.757.383 | 82,6 | 28,5 |
| 2016 | 3.230 | 2.545 | 659 | 20,4% | 493 | 19,4% | não existe | 10 | 646 | 15,2 | 20,3 | 1.811.993 | 36,4 | 27,2 |
| 2017 | 3.004 | 2.424 | 565 | 18,8% | 439 | 18,1% | 22 | 16 | 612 | 28,3 | 36,4 | 1.868.851 | 30,2 | 23,5 |
| 2018 | 2.642 | 2.314 | 485 | 18,4% | 414 | 17,9% | 23 | 6 | 566 | 12,4 | 14,5 | 1.936.862 | 25,0 | 21,4 |
| 2019 | 2.846 | 2.484 | 538 | 18,9% | 456 | 18,4% | 38 | 8 | 610 | 14,9 | 17,5 | 2.011.184 | 26,8 | 22,7 |
| 2020 | 2.535 | 2.238 | 408 | 16,1% | 348 | 15,5% | 22 | 8 | 450 | 19,6 | 23,0 | 2.078.459 | 19,6 | 16,7 |
| 2021 | 2.525 | 2.231 | 464 | 18,4% | 391 | 17,5% | 28 | 8 | 521 | 17,2 | 20,5 | 2.160.432 | 21,5 | 18,1 |
| 2022 | 2.280 | 2.059 | 415 | 18,2% | 368 | 17,9% | 30 | 9 | 480 | 21,7 | 24,5 | 2.248.960 | 18,5 | 16,4 |
| 2023 | 2.241 | 2.043 | 416 | 18,6% | 370 | 18,1% | 34 | 11 | 454 | 26,4 | 29,7 | 2.357.061 | 17,6 | 15,7 |
| 2024 | 2.395 | 2.152 | 427 | 17,8% | 391 | 18,2% | 30 | 16 | 522 | 37,5 | 40,9 | 2.494.996 | 17,1 | 15,7 |
| 2025 | 2.642 | 2.418 | 480 | 18,2% | 445 | 18,4% | 35 | 18 | 596 | 37,5 | 40,4 | 2.661.373 | 18,0 | 16,7 |

### BR-101 no Espírito Santo

| Ano | Acidentes | Com vítimas | Traseiras | % traseiras | Traseiras c/ vítimas | % traseiras entre c/ vítimas | Engavetamentos | Mortos traseiras | Feridos traseiras | Mortos por 1.000 traseiras | Mortos por 1.000 traseiras c/ vítimas |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 3.756 | 1.379 | 1.126 | 30,0% | 181 | 13,1% | não existe | 9 | 268 | 8,0 | 49,7 |
| 2008 | 3.851 | 1.434 | 1.257 | 32,6% | 216 | 15,1% | não existe | 6 | 303 | 4,8 | 27,8 |
| 2009 | 4.386 | 1.563 | 1.492 | 34,0% | 233 | 14,9% | não existe | 1 | 311 | 0,7 | 4,3 |
| 2010 | 5.146 | 1.763 | 1.801 | 35,0% | 292 | 16,6% | não existe | 21 | 407 | 11,7 | 71,9 |
| 2011 | 5.355 | 1.847 | 1.818 | 33,9% | 333 | 18,0% | não existe | 11 | 456 | 6,1 | 33,0 |
| 2012 | 5.138 | 1.748 | 1.786 | 34,8% | 292 | 16,7% | não existe | 10 | 412 | 5,6 | 34,2 |
| 2013 | 5.459 | 1.828 | 1.928 | 35,3% | 345 | 18,9% | não existe | 10 | 489 | 5,2 | 29,0 |
| 2014 | 5.523 | 2.164 | 1.972 | 35,7% | 425 | 19,6% | não existe | 13 | 670 | 6,6 | 30,6 |
| 2015 | 3.530 | 1.901 | 1.092 | 30,9% | 392 | 20,6% | não existe | 10 | 548 | 9,2 | 25,5 |
| 2016 | 2.330 | 1.839 | 500 | 21,5% | 384 | 20,9% | não existe | 9 | 490 | 18,0 | 23,4 |
| 2017 | 2.167 | 1.724 | 412 | 19,0% | 327 | 19,0% | 20 | 13 | 470 | 31,6 | 39,8 |
| 2018 | 1.904 | 1.669 | 364 | 19,1% | 308 | 18,5% | 19 | 4 | 425 | 11,0 | 13,0 |
| 2019 | 2.033 | 1.779 | 405 | 19,9% | 341 | 19,2% | 29 | 2 | 454 | 4,9 | 5,9 |
| 2020 | 1.796 | 1.583 | 313 | 17,4% | 273 | 17,2% | 19 | 7 | 347 | 22,4 | 25,6 |
| 2021 | 1.748 | 1.535 | 365 | 20,9% | 306 | 19,9% | 24 | 8 | 397 | 21,9 | 26,1 |
| 2022 | 1.715 | 1.545 | 343 | 20,0% | 301 | 19,5% | 27 | 5 | 386 | 14,6 | 16,6 |
| 2023 | 1.743 | 1.589 | 352 | 20,2% | 314 | 19,8% | 32 | 9 | 380 | 25,6 | 28,7 |
| 2024 | 1.807 | 1.641 | 343 | 19,0% | 321 | 19,6% | 27 | 12 | 413 | 35,0 | 37,4 |
| 2025 | 2.084 | 1.922 | 406 | 19,5% | 377 | 19,6% | 29 | 17 | 508 | 41,9 | 45,1 |

## Causa registrada nas batidas traseiras (RUA REAL)

A PRF anota uma causa principal por ocorrência. A lista de causas mudou: até 2020 vale a lista antiga; em 2021 entra a lista nova, com "reação tardia" e "ausência de reação". Em 2020 as duas listas convivem (a nova aparece pouco, mais em dezembro). Por isso a série de reação começa de fato em 2021, e a de distância tem um degrau em 2021.

### Brasil

| Ano | Traseiras | Distância | % | Reação | % | Falta de atenção (lista antiga) | % |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 33.501 | 6.895 | 20,6% | não existe | - | 14.249 | 42,5% |
| 2008 | 37.710 | 8.268 | 21,9% | não existe | - | 15.794 | 41,9% |
| 2009 | 44.130 | 10.041 | 22,8% | não existe | - | 18.687 | 42,3% |
| 2010 | 52.681 | 13.502 | 25,6% | não existe | - | 21.693 | 41,2% |
| 2011 | 55.927 | 14.902 | 26,6% | não existe | - | 22.737 | 40,7% |
| 2012 | 55.286 | 16.139 | 29,2% | não existe | - | 22.226 | 40,2% |
| 2013 | 56.006 | 18.394 | 32,8% | não existe | - | 22.481 | 40,1% |
| 2014 | 49.396 | 16.670 | 33,7% | não existe | - | 18.951 | 38,4% |
| 2015 | 30.314 | 9.439 | 31,1% | não existe | - | 11.402 | 37,6% |
| 2016 | 19.142 | 4.918 | 25,7% | não existe | - | 7.020 | 36,7% |
| 2017 | 16.149 | 3.733 | 23,1% | não existe | - | 7.915 | 49,0% |
| 2018 | 12.947 | 2.813 | 21,7% | não existe | - | 6.075 | 46,9% |
| 2019 | 13.134 | 2.799 | 21,3% | não existe | - | 6.046 | 46,0% |
| 2020 | 11.462 | 2.394 | 20,9% | 11 | 0,1% | 5.029 | 43,9% |
| 2021 | 12.315 | 3.864 | 31,4% | 3.438 | 27,9% | não existe | - |
| 2022 | 12.090 | 3.321 | 27,5% | 4.364 | 36,1% | não existe | - |
| 2023 | 12.909 | 3.165 | 24,5% | 5.420 | 42,0% | não existe | - |
| 2024 | 13.968 | 3.363 | 24,1% | 6.073 | 43,5% | não existe | - |
| 2025 | 14.360 | 3.367 | 23,4% | 6.574 | 45,8% | não existe | - |

### Espírito Santo

| Ano | Traseiras | Distância | % | Reação | % | Falta de atenção (lista antiga) | % |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 2.056 | 388 | 18,9% | não existe | - | 1.069 | 52,0% |
| 2008 | 2.156 | 487 | 22,6% | não existe | - | 1.019 | 47,3% |
| 2009 | 2.311 | 600 | 26,0% | não existe | - | 946 | 40,9% |
| 2010 | 2.672 | 1.054 | 39,4% | não existe | - | 1.061 | 39,7% |
| 2011 | 2.626 | 861 | 32,8% | não existe | - | 1.154 | 43,9% |
| 2012 | 2.631 | 1.028 | 39,1% | não existe | - | 1.068 | 40,6% |
| 2013 | 2.845 | 1.121 | 39,4% | não existe | - | 1.122 | 39,4% |
| 2014 | 2.736 | 1.267 | 46,3% | não existe | - | 1.020 | 37,3% |
| 2015 | 1.451 | 619 | 42,7% | não existe | - | 546 | 37,6% |
| 2016 | 659 | 217 | 32,9% | não existe | - | 237 | 36,0% |
| 2017 | 565 | 151 | 26,7% | não existe | - | 278 | 49,2% |
| 2018 | 485 | 107 | 22,1% | não existe | - | 264 | 54,4% |
| 2019 | 538 | 123 | 22,9% | não existe | - | 280 | 52,0% |
| 2020 | 408 | 90 | 22,1% | 0 | 0,0% | 187 | 45,8% |
| 2021 | 464 | 199 | 42,9% | 107 | 23,1% | não existe | - |
| 2022 | 415 | 143 | 34,5% | 134 | 32,3% | não existe | - |
| 2023 | 416 | 152 | 36,5% | 148 | 35,6% | não existe | - |
| 2024 | 427 | 135 | 31,6% | 175 | 41,0% | não existe | - |
| 2025 | 480 | 163 | 34,0% | 185 | 38,5% | não existe | - |

### BR-101/ES

| Ano | Traseiras | Distância | % | Reação | % | Falta de atenção (lista antiga) | % |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 1.126 | 214 | 19,0% | não existe | - | 635 | 56,4% |
| 2008 | 1.257 | 322 | 25,6% | não existe | - | 616 | 49,0% |
| 2009 | 1.492 | 451 | 30,2% | não existe | - | 594 | 39,8% |
| 2010 | 1.801 | 751 | 41,7% | não existe | - | 665 | 36,9% |
| 2011 | 1.818 | 644 | 35,4% | não existe | - | 754 | 41,5% |
| 2012 | 1.786 | 781 | 43,7% | não existe | - | 643 | 36,0% |
| 2013 | 1.928 | 811 | 42,1% | não existe | - | 699 | 36,3% |
| 2014 | 1.972 | 1.014 | 51,4% | não existe | - | 612 | 31,0% |
| 2015 | 1.092 | 509 | 46,6% | não existe | - | 350 | 32,1% |
| 2016 | 500 | 171 | 34,2% | não existe | - | 171 | 34,2% |
| 2017 | 412 | 106 | 25,7% | não existe | - | 214 | 51,9% |
| 2018 | 364 | 82 | 22,5% | não existe | - | 205 | 56,3% |
| 2019 | 405 | 111 | 27,4% | não existe | - | 193 | 47,7% |
| 2020 | 313 | 74 | 23,6% | 0 | 0,0% | 139 | 44,4% |
| 2021 | 365 | 165 | 45,2% | 78 | 21,4% | não existe | - |
| 2022 | 343 | 117 | 34,1% | 120 | 35,0% | não existe | - |
| 2023 | 352 | 132 | 37,5% | 123 | 34,9% | não existe | - |
| 2024 | 343 | 118 | 34,4% | 142 | 41,4% | não existe | - |
| 2025 | 406 | 130 | 32,0% | 153 | 37,7% | não existe | - |

## Frota registrada em dezembro (RUA REAL, Renavam)

| Ano | Brasil, total | Brasil, automóveis | ES, total | ES, automóveis |
|---|---:|---:|---:|---:|
| 2007 | 49.644.025 | 29.851.610 | 933.849 | 505.635 |
| 2008 | 54.506.661 | 32.054.684 | 1.052.155 | 554.701 |
| 2009 | 59.361.642 | 34.536.667 | 1.163.331 | 612.038 |
| 2010 | 64.817.974 | 37.188.341 | 1.262.848 | 653.018 |
| 2011 | 70.543.535 | 39.832.919 | 1.367.967 | 694.108 |
| 2012 | 76.137.191 | 42.682.111 | 1.481.976 | 747.856 |
| 2013 | 81.600.729 | 45.444.387 | 1.585.076 | 797.528 |
| 2014 | 86.700.490 | 47.946.665 | 1.685.304 | 844.190 |
| 2015 | 90.686.936 | 49.822.709 | 1.757.383 | 876.424 |
| 2016 | 93.867.016 | 51.296.982 | 1.811.993 | 900.623 |
| 2017 | 97.091.956 | 52.916.160 | 1.868.851 | 927.681 |
| 2018 | 100.746.553 | 54.715.488 | 1.936.862 | 958.812 |
| 2019 | 104.784.375 | 56.652.190 | 2.011.184 | 990.203 |
| 2020 | 107.948.371 | 58.016.405 | 2.078.459 | 1.019.153 |
| 2021 | 111.446.870 | 59.242.869 | 2.160.432 | 1.048.880 |
| 2022 | 115.116.532 | 60.459.290 | 2.248.960 | 1.075.778 |
| 2023 | 119.227.657 | 61.803.369 | 2.357.061 | 1.110.725 |
| 2024 | 123.974.520 | 63.300.406 | 2.494.996 | 1.154.333 |
| 2025 | 129.102.214 | 64.624.465 | 2.661.373 | 1.195.827 |

Anos sem frota: nenhum.

## Idade da frota por ano de fabricação (RUA REAL, Renavam)

A tabela da Senatran por ano de fabricação **não separa o tipo de veículo**: inclui motos, caminhões e ônibus. Não achei tabela pública com automóveis por ano de fabricação. Os números abaixo valem para a frota inteira.

| Recorte | Veículos com ano | Destes, com ano modelo no lugar | Sem ano nenhum (fora da conta) | Idade média (anos) | Idade mediana | Até 5 anos | Até 10 anos | Mais de 20 anos | Renovação anual* |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Brasil, dez/2015 | 90.367.950 | 244.113 | 318.981 | 12,3 | 9 | 33,5% | 56,3% | 19,5% | 5,0% |
| ES, dez/2015 | 1.754.482 | 2.683 | 2.901 | 11,3 | 8 | 35,9% | 60,9% | 15,7% | 5,2% |
| Brasil, dez/2025 | 128.791.007 | 262.711 | 311.264 | 17,0 | 15 | 18,3% | 31,9% | 30,7% | 3,4% |
| ES, dez/2025 | 2.658.607 | 4.299 | 2.769 | 15,4 | 14 | 22,2% | 36,1% | 25,8% | 4,2% |

\* Renovação anual = média dos três anos de fabricação mais novos (ano de referência e os dois anteriores) ÷ frota com ano. Idade = ano de referência − ano de fabricação; fabricação no ano seguinte (carro "ano que vem" já emplacado) conta como idade 0.

Brasil = soma das 27 UFs. O arquivo tem também veículos com UF "Sem Informação" (2.384.516 em dez/2015), (2.943.454 em dez/2025); ficam fora, como na tabela de frota por UF. Quando falta o ano de fabricação mas há ano modelo, uso o ano modelo (pode deixar a idade até um ano mais nova para esses veículos; muitos são emplacamentos recentes).

Veículos por ano de fabricação, dezembro de 2025 (últimos 15 anos):

| Ano de fabricação | Brasil | ES |
|---|---:|---:|
| 2011 | 6.056.200 | 126.308 |
| 2012 | 5.432.925 | 119.855 |
| 2013 | 5.614.413 | 114.529 |
| 2014 | 5.009.150 | 109.312 |
| 2015 | 3.755.007 | 77.266 |
| 2016 | 2.887.718 | 59.883 |
| 2017 | 3.170.146 | 66.446 |
| 2018 | 3.738.318 | 79.363 |
| 2019 | 4.019.789 | 87.350 |
| 2020 | 2.975.991 | 71.094 |
| 2021 | 3.489.123 | 87.388 |
| 2022 | 3.791.732 | 97.165 |
| 2023 | 4.174.401 | 104.461 |
| 2024 | 4.816.078 | 118.155 |
| 2025 | 4.295.138 | 109.379 |
| 2026 | 20.242 | 1.317 |

## Quando a frota terá AEB? (ESTIMATIVA)

Ponto de partida: AEB (frenagem automática de emergência) exigido em carro novo a partir de 2029 (RELATO, não conferido aqui). Pergunta: em que ano 25% e 50% da frota terão sido fabricados depois de 2029, isto é, em 2030 ou depois?

Conta: supõe que a frota mantém o mesmo perfil de idade de dezembro de 2025 (mesma renovação). Então, em dezembro do ano Y, a parte fabricada de 2030 em diante é a parte com idade até Y − 2030. Procuro o primeiro Y em que essa parte passa de 25% e de 50%. Como teste, refaço com o perfil de 2015.

| Perfil usado | 25% da frota | parte nesse ano | 50% da frota | parte nesse ano |
|---|---:|---:|---:|---:|
| Brasil, perfil dez/2025 | 2038 | 26,8% | 2045 | 53,3% |
| ES, perfil dez/2025 | 2036 | 25,4% | 2044 | 53,8% |
| Brasil, perfil dez/2015 | 2034 | 27,5% | 2039 | 53,2% |
| ES, perfil dez/2015 | 2034 | 29,6% | 2038 | 53,8% |

Leitura: com a renovação de hoje, um quarto da frota brasileira teria AEB de fábrica por volta de 2038 e metade por volta de 2045. Contar os carros de 2029 junto adianta tudo em um ano.

Cuidados desta estimativa:

- A distribuição inclui motos, caminhões e ônibus. A regra do AEB vale para carros; motos nunca terão AEB. A conta é um retrato da frota inteira, não só de automóveis.
- O Renavam guarda veículos que já saíram de circulação e não foram baixados. Isso infla a parte velha e atrasa a estimativa. A frota que circula de fato é mais nova; o ano real tende a ser mais cedo.
- Supõe vendas e sucateamento iguais aos de hoje. Crise ou incentivo à troca mudam o ano.
- AEB não é ACC. Ter AEB não quer dizer ter controle de cruzeiro adaptativo, que é o que mais atua na onda de freada.

## Limites

- **Mudança de registro da PRF (2015 a 2019).** Desde junho de 2015, batida sem feridos nem mortos pode ser declarada pela internet (DAT, hoje CST), e essas declarações não entram no arquivo de ocorrências. A parte sem vítimas cai de cerca de 60% em 2007 a cerca de 17% em 2019. Por isso o total de acidentes e o de traseiras caem para menos da metade entre 2014 e 2019, enquanto os acidentes com vítimas caem cerca de 20%. A queda do total é, em boa parte, mudança de registro, não de segurança. Pelo mesmo motivo, "mortos por 1.000 traseiras" sobe depois de 2015; use "mortos por 1.000 traseiras c/ vítimas". Para comparar anos, use acidentes com vítimas, traseiras com vítimas e mortos.
- **2016 é um ano de transição** (arquivo menor, data em dd/mm/aa); 2017 traz coordenadas e novos tipos (como Engavetamento).
- **Engavetamento** só existe como tipo a partir de 2017. Os arquivos não dizem em que tipo essas batidas caíam antes (HIPÓTESE: "Colisão traseira"). Se for isso, a série de traseiras tem um degrau para baixo de cerca de 1.000 casos por ano em 2017; some traseiras e engavetamentos para comparar com os anos anteriores.
- **Causas**: lista antiga até 2020, lista nova a partir de 2021. Não compare a causa "distância" de 2020 com a de 2021 sem esse aviso. "Reação" só existe de 2021 em diante (poucos casos em 2020).
- **Frota**: 2009 a 2012 vêm de cópia do Internet Archive do site antigo do Denatran. A frota do Renavam cresce também porque veículos fora de uso não são baixados.
- **Por 100 mil veículos**: mistura acidentes só de rodovias federais com a frota de todo o estado. Serve para tendência, não para risco.
- Mortos e feridos são os anotados no boletim, no local. Mortes que ocorrem depois no hospital podem ficar de fora.

