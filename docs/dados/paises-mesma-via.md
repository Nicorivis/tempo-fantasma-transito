# Batida traseira no mesmo tipo de via: Brasil e outros países

Gerado por `analises/paises_mesma_via.py`. Dados baixados e páginas consultadas em 11/12/2026.
Os números do JSON `docs/dados/paises-mesma-via.json` saem do mesmo script.

## Resposta curta

Sim, a diferença se mantém. Na autoestrada, o Brasil tem 59,6 (PRF) e 62,1 (ARTESP) mortes por 1.000 batidas traseiras com ferido. O Reino Unido tem 12,6, a França 30,6, a Alemanha 13,2 e os EUA 12,5.
Comparar só autoestrada com autoestrada não apaga a distância: o Brasil fica de 1,9 a 5,0 vezes acima.
Na rodovia rural de pista simples, a distância diminui contra a França: PRF 113,6, ARTESP 88,2, França 85,0, EUA 36,4 (aproximação), Reino Unido 15,3 e Alemanha 5,2.
Um alerta: na autoestrada, a traseira é só 24,0% (PRF) e 28,6% (ARTESP) dos acidentes com ferido. Lá fora é perto de 50%. Parte da letalidade alta pode vir de traseira leve com ferido que não entra no registro brasileiro. Veja os limites no fim.

## Autoestrada (pista dupla, alta velocidade)

| Base | Recorte | Acidentes com ferido ou morto | Traseira ou em cadeia | Só em cadeia | Traseira, entre os com morte | Mortes por 1.000 traseiras com ferido | Acidentes com morte por 1.000 traseiras com ferido | Traseiras no pico (6h-10h e 16h-20h) | Traseiras com ferido por bilhão de veículo-km | Marcação |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Brasil, PRF (rodovias federais) | 2024-2025; pista dupla, fora de área urbana | 25.908 | 24,0% | 1,8% | 19,4% | 59,6 | 51,9 | 46,4% | - | RUA REAL |
| Brasil, ARTESP (concessões de SP) | 2025; pista dupla, entorno rural | 9.055 | 28,6% | 3,0% | 26,8% | 62,1 | 59,1 | 49,8% | - | RUA REAL |
| Reino Unido, STATS19 | 2025; Motorway e A(M) | 3.252 | 53,5% | 20,0% | 26,5% | 12,6 | 12,6 | 49,8% | 15 | RUA REAL |
| EUA, CRSS + FARS | 2024; Interstate | 163.179 | 47,8% | 14,8% | 19,8% | 12,5 | 11,2 | 52,3% | 57 | ESTIMATIVA (CRSS com peso) + RUA REAL (FARS) |
| França, BAAC | 2024; autoroute | 5.092 | 46,8% | 12,6% | 28,3% | 30,6 | 26,8 | 49,8% | - | RUA REAL |
| Alemanha, Destatis 46241 | 2025; Autobahn; tabela agregada | 19.262 | 47,9% | - | 41,8% | 13,2 | 11,8 | - | - | RUA REAL (tabela agregada) |

## Rodovia rural de pista simples

| Base | Recorte | Acidentes com ferido ou morto | Traseira ou em cadeia | Só em cadeia | Traseira, entre os com morte | Mortes por 1.000 traseiras com ferido | Acidentes com morte por 1.000 traseiras com ferido | Traseiras no pico (6h-10h e 16h-20h) | Traseiras com ferido por bilhão de veículo-km | Marcação |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Brasil, PRF (rodovias federais) | 2024-2025; pista simples, fora de área urbana | 40.168 | 13,5% | 1,0% | 9,3% | 113,6 | 98,5 | 47,0% | - | RUA REAL |
| Brasil, ARTESP (concessões de SP) | 2025; pista simples, entorno rural | 1.628 | 14,6% | 2,0% | 13,8% | 88,2 | 84,0 | 55,5% | - | RUA REAL |
| Reino Unido, STATS19 | 2025; estrada A rural, single carriageway | 9.952 | 24,9% | 8,4% | 9,3% | 15,3 | 14,9 | 47,2% | - | RUA REAL |
| EUA, CRSS + FARS | 2024; rural, mão dupla, 2 faixas, 45 mph ou mais (aproximação) | 91.516 | 12,3% | 1,9% | 4,4% | 36,4 | 33,0 | 51,5% | - | ESTIMATIVA (definição aproximada) |
| França, BAAC | 2024; nacional ou departamental, fora de aglomeração, mão dupla | 10.315 | 9,9% | 2,1% | 5,5% | 85,0 | 82,1 | 50,0% | - | RUA REAL |
| Alemanha, Destatis 46241 | 2025; fora da cidade sem Autobahn (inclui pista dupla) | 69.510 | 16,9% | - | 4,0% | 5,2 | 4,9 | - | - | RUA REAL (tabela agregada) |

Traseiras com ferido por bilhão de veículo-km:
- Reino Unido: tráfego em Motorway e A(M) de 2025 = 115,8 bilhões de veículo-km (DfT). ESTIMATIVA oficial do DfT.
- EUA: tráfego na Interstate de 2024 = 1.375,0 bilhões de veículo-km (FHWA VM-2). ESTIMATIVA oficial da FHWA. O numerador também é estimado (CRSS).
- Brasil: NÃO ENCONTRADO. Não achei veículo-km aberto por tipo de pista nas rodovias federais nem nas concessões de SP.
- França e Alemanha: não calculado nesta rodada (não busquei o tráfego por tipo de via).
- Rodovia rural de pista simples: NÃO ENCONTRADO em todos. O DfT só separa estrada A rural, sem separar pista simples.

Reino Unido, teste de sensibilidade: entre as traseiras com ferido, a parte em que o carro atingido estava parado na fila ou freando (manobra 3 ou 4) é 41,6% na autoestrada e 46,5% na estrada A rural de pista simples.

## Como cada base marca a batida traseira

Em todas as linhas, "traseira" quer dizer traseira OU em cadeia. As bases separam essas duas de jeitos diferentes. Somar as duas deixa o conceito igual.

- PRF: `tipo_acidente` "Colisão traseira" ou "Engavetamento". Em cadeia = "Engavetamento". Autoestrada = `tipo_pista` Dupla e `uso_solo` Não (Não = fora de área urbana). Rural simples = `tipo_pista` Simples e `uso_solo` Não.
- ARTESP: `SUBCLASSE` "COLISÃO-TRASEIRA" ou `CLASSE` "ENGAVETAMENTO". Acidente = CONCESSIONARIA + NUMERO_OCORRENCIA + DATA. Feridos e mortos = maior valor entre as linhas do acidente. Autoestrada = `TIPO_PISTA` DUPLA e `CARACTERISTICA_LINDEIRA` RURAL.
- Reino Unido (STATS19): o acidente tem um veículo atingido atrás (`first_point_of_impact` = 2, Back) e outro que bateu de frente (`first_point_of_impact` = 1, Front). Em cadeia = essa regra com 3 ou mais veículos. Autoestrada = `first_road_class` 1 (Motorway) ou 2 (A(M)). Rural simples = `first_road_class` 3 (A), `road_type` 6 (single carriageway), `urban_or_rural_area` 2.
- EUA (CRSS): `MANCOL_IM` = 1 (Front-to-Rear, valor imputado pela NHTSA). Em cadeia = traseira com `VE_TOTAL` 3 ou mais. Com ferido = `MAXSEV_IM` de 1 a 5. Cada acidente pesa `WEIGHT`. Autoestrada = `INT_HWY` 1 (Interstate). O CRSS não tem a classe funcional da via; só diz se é Interstate.
- EUA (FARS): `MAN_COLL` = 1. Autoestrada = `FUNC_SYS` 1 (Interstate). Dá as mortes (`FATALS`) e os acidentes com morte. As mortes por 1.000 dos EUA = mortes da FARS / traseiras com ferido do CRSS, mesmo ano.
- EUA, rural simples (aproximação): veículo 1 em via de mão dupla sem canteiro (`VTRAFWAY` 1), 2 faixas (`VNUM_LAN` 2), limite de 45 mph ou mais, fora da Interstate. Rural = área da amostra no CRSS (`URBANICITY` 2) e `RUR_URB` 1 com `FUNC_SYS` 3 a 7 na FARS. As duas regras de "rural" não são iguais.
- França (BAAC): `col` 2 (dois veículos, por trás) ou `col` 4 (três ou mais, em cadeia). Autoestrada = `catr` 1. Rural simples = `catr` 2 ou 3, `agg` 1, `circ` 2, sem trecho de autoroute.
- Alemanha (Destatis 46241): Unfallart 2, "Zusammenstoß mit anderem Fahrzeug, das vorausfährt oder wartet" (batida no veículo da frente ou parado esperando). Não separa a batida em cadeia. Autoestrada = Autobahn. "Rural" = fora da cidade sem Autobahn, com pista simples e dupla juntas.

## Fontes

Todas acessadas em 11/12/2026.

- Reino Unido, STATS19 2025 (dado final, publicado em 30/07/2026): https://www.gov.uk/government/statistics/road-safety-data . Arquivos `dft-road-casualty-statistics-{collision,vehicle,casualty}-2025.csv` em https://data.dft.gov.uk/road-accidents-safety-data/ . Guia de códigos 2025 (xlsx) na mesma página. Licença: Open Government Licence v3.0.
- Reino Unido, tráfego por tipo de via: `region_traffic_by_road_type.csv`, https://storage.googleapis.com/dft-statistics/road-traffic/downloads/data-gov-uk/region_traffic_by_road_type.csv (página https://roadtraffic.dft.gov.uk/downloads). Unidade: veículo-milha. Cobre a Grã-Bretanha, como o STATS19. Licença: Open Government Licence v3.0 (padrão do DfT; não conferi o texto na página do arquivo).
- EUA, CRSS 2024: https://static.nhtsa.gov/nhtsa/downloads/CRSS/2024/CRSS2024CSV.zip . Domínio público (governo federal dos EUA).
- EUA, FARS 2024: https://static.nhtsa.gov/nhtsa/downloads/FARS/2024/National/FARS2024NationalCSV.zip . Domínio público. Usei 2024, não a FARS 2023 já baixada, para casar com o ano do CRSS.
- EUA, veículo-milha 2024: FHWA, Highway Statistics 2024, tabela VM-2, https://www.fhwa.dot.gov/policyinformation/statistics/2024/vm2.cfm (publicada em 17/10/2025). Interstate rural 271.834 + urbana 582.579 milhões de veículo-milha. Domínio público.
- França, BAAC 2024: data.gouv.fr, "Bases de données annuelles des accidents corporels de la circulation routière". Licence Ouverte (Etalab).
- Alemanha: Statistisches Bundesamt (Destatis), estatística 46241 (Straßenverkehrsunfälle), ano 2025. A API do GENESIS-Online pediu login (resposta de erro código 15 sem conta). Usei o espelho aberto DBnomics, série DESTATIS/46241BJ004 (https://db.nomics.world/DESTATIS/46241BJ004, atualizado em 07/07/2026). Conferência: a soma da Autobahn bate com a série 46241BJ001 (19.262 acidentes com ferido em 2025). Licença da origem: Datenlizenz Deutschland, Namensnennung 2.0 (dl-de/by-2-0). É só tabela agregada: não tem hora nem linha por acidente.
- Brasil, PRF datatran 2024 e 2025: dados abertos da PRF (gov.br/prf). ARTESP 2025: dados abertos da ARTESP (Creative Commons Attribution). Mesmas bases de `comparacao-paises.md`.

## Limites

- Mortes não são contadas igual. Reino Unido, França, Alemanha e EUA contam quem morre em até 30 dias. PRF e ARTESP anotam a morte no registro da ocorrência; mortes depois, no hospital, podem ficar de fora. Se for assim, o Brasil está SUBCONTADO e a distância real seria maior. HIPÓTESE: não conferi a regra de prazo no dicionário da PRF.
- "Com ferido" também varia. Um país que registra menos feridos leves tem denominador menor e letalidade maior. Isso pode pesar a favor de números altos no Brasil. Indício: na autoestrada, a traseira pesa cerca de metade dos acidentes com ferido lá fora e só um quarto no Brasil; entre os acidentes com morte, a diferença é menor. Não medi esse efeito.
- Pista dupla rural no Brasil não é igual a autoestrada. Tem trecho com retorno em nível, acesso direto e travessia de pedestre. É o recorte mais perto que as bases permitem.
- EUA: o CRSS é amostra. Os números com peso são ESTIMATIVA e não calculei o erro-padrão (precisa do desenho PSU/PSUSTRAT). Interstate não inclui as outras freeways.
- EUA, rural simples: CRSS e FARS usam regras diferentes de "rural". Trate só como ordem de grandeza.
- Alemanha: a categoria rural junta pista simples e dupla fora da cidade (sem Autobahn). Não há hora, então o pico fica vazio.
- Reino Unido: a regra de traseira depende de os dois pontos de impacto estarem preenchidos. Acidentes com impacto "desconhecido" ficam fora da traseira.
- Os códigos de "traseira" não são idênticos entre países. Compare a ordem de grandeza, não a casa decimal.
- Anos diferentes: Brasil 2024-2025, Reino Unido e Alemanha 2025, EUA e França 2024.
- O pico de 6h a 10h e de 16h a 20h cobre 33% do dia. Acima de 33% quer dizer batida concentrada no horário de fila.
