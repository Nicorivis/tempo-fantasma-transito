# Dados de terceiros e licenças

O código é MIT. Os arquivos abaixo derivam de bases de terceiros e seguem a licença de cada uma.

| Arquivos | Base | Licença | Situação |
|---|---|---|---|
| `simulador/filas-reais.js`, `simulador/filas-calibradas.js`, `docs/dados/ngsim*.md`, `docs/dados/ngsim*.json`, `docs/dados/corredor.md` e `docs/dados/corredor-peachtree.*` (parte de Peachtree) | NGSIM, USDOT (data.transportation.gov) | CC BY-SA 3.0. Estes arquivos são distribuídos sob CC BY-SA 3.0, não sob MIT. Mudanças: recorte de filas paradas no semáforo, coordenadas convertidas para distância até a linha, contagem de paradas entre semáforos seguidos, tempos de sinal resumidos, ajuste do modelo; no corredor (`corredor-peachtree.*` e `ngsim-corredor-detalhe.*`): separação por período e por faixa, filas por faixa e ciclo, entradas e saídas entre linhas, folga entre o verde do arquivo de sinal e a partida do 1º da fila, comparação passo a passo com o modelo. | conferida em 16/12/2026 (metadados do conjunto 8ect-6jqj em data.transportation.gov) |
| `docs/dados/rodovias-traseiras.*` (parte ARTESP) | ARTESP, acidentes nas concessões de SP | CC BY | conferida |
| `docs/dados/paises-mesma-via.*`, `comparacao-paises.*` (França) | ONISR, BAAC | Licence Ouverte 2.0 | conferida |
| `docs/dados/paises-mesma-via.*` (Alemanha) | Unfallatlas | dl-de/by-2-0: © Statistische Ämter des Bundes und der Länder | conferida |
| `docs/dados/hamburgo.md` | Semáforos de Hamburgo, API SensorThings e MQTT (tld.iot.hamburg.de) | dl-de/by-2-0 (https://www.govdata.de/dl-de/by-2-0): © Freie und Hansestadt Hamburg. Dados alterados: só tempos agregados de 10 minutos. | conferida |
| `docs/dados/paises-mesma-via.*`, `cruzamento.*` (Reino Unido) | STATS19, Department for Transport | Open Government Licence v3.0: "Contains public sector information licensed under the Open Government Licence v3.0." | conferida |
| `docs/dados/cruzamento.*` (EUA) | FARS e CRSS, NHTSA | domínio público (governo dos EUA) | conferida |
| `docs/dados/prf.md`, `brasil-series.*`, `rodovias-traseiras.*` (parte PRF) | PRF, dados abertos (datatran) | Sem licença nomeada no conjunto; a PRF declara uso, reuso e redistribuição livres, e o Decreto 8.777/2016 pede só o crédito da fonte. Fonte: Polícia Rodoviária Federal, Dados Abertos. Usamos os CSV, não os anuários (estes são não comerciais). | só trecho |
| `docs/dados/cruzamento.*` (SP) | Infosiga SP, Detran-SP (dadosabertos.sp.gov.br) | CC BY 4.0. Fonte: Infosiga SP / Detran-SP; dados alterados (agregados). | conferida |
| `docs/dados/moto-ciclo.*`, `brasil-series.*` | SIM/DataSUS (Ministério da Saúde); Renavam/Senatran (Ministério dos Transportes) | SIM: campo de licença vazio no OpenDataSUS; vale a política de dados abertos (Decreto 8.777/2016, crédito da fonte). Fonte: Ministério da Saúde/SVSA, SIM, via OpenDataSUS. Renavam: domínio público (other-pd). | SIM só trecho; Renavam conferida |

Conferido em 11/12/2026. Os casos "só trecho" não têm licença nomeada no próprio conjunto; se o órgão publicar outra licença, ela vale.

Nenhum arquivo traz placa, rosto ou dado de pessoa. As trajetórias do NGSIM são anônimas na origem.
