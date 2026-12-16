// Gerado por python -I -X utf8 analises/dados_causas.py a partir de docs/dados/causas-do-transito.json. Não edite à mão.
// Números de estudos publicados e contas do projeto, nenhum do simulador. Cada número traz (ou herda do bloco) fonte, link ou arquivo, ano, lugar, marcação e tipo.
(function (raiz, D) {
  if (typeof module === 'object' && module.exports) module.exports = D;
  else raiz.CausasDados = D;
})(this, {
 "titulo": "O que trava o trânsito: números do estudo amplo para os gráficos",
 "descricao": "Curado à mão a partir de docs/ESTUDO-CAUSAS-DO-TRANSITO.md (seção \"Dados para gráficos\") e das notas citadas em cada bloco. Nenhum número aqui vem do simulador. Cada número traz (ou herda do bloco) fonte, link ou arquivo, ano, lugar, marcação e tipo. Gere simulador/causas-dados.js com: python -I -X utf8 analises/dados_causas.py",
 "data": "15/12/2026",
 "arquivo": "docs/ESTUDO-CAUSAS-DO-TRANSITO.md",
 "pizzas": [
  {
   "id": "fhwa-eua",
   "titulo": "Fontes do congestionamento nos EUA (FHWA)",
   "base": "100% do congestionamento nas vias dos EUA, retrato nacional aproximado",
   "fonte": "FHWA-HOP-08-031, figura 2 (dados de c. 2004, relatório de 2005)",
   "link": "https://ops.fhwa.dot.gov/publications/fhwahop08031/figure2_longdesc.htm",
   "ano": "c. 2004 (relatório de 2005)",
   "lugar": "EUA",
   "tipo": "estimativa do órgão",
   "ressalva": "Estimativa composta: \"aproximação grosseira; não vale para um corredor nem para o Brasil\". Leitura da causas, nota 01: a página não abriu. Leitura das causas, notas 02 e 04: CONFIRMADO (resumo). Vale a mais baixa.",
   "fatias": [
    {
     "nome": "Gargalos",
     "valor": 40,
     "marcacao": "SÓ TRECHO"
    },
    {
     "nome": "Incidentes",
     "valor": 25,
     "marcacao": "SÓ TRECHO"
    },
    {
     "nome": "Mau tempo",
     "valor": 15,
     "marcacao": "SÓ TRECHO"
    },
    {
     "nome": "Obras",
     "valor": 10,
     "marcacao": "SÓ TRECHO"
    },
    {
     "nome": "Semáforo mal programado",
     "valor": 5,
     "marcacao": "SÓ TRECHO"
    },
    {
     "nome": "Eventos especiais e outros",
     "valor": 5,
     "marcacao": "SÓ TRECHO"
    }
   ]
  },
  {
   "id": "i880",
   "titulo": "Componentes do atraso na I-880 (Califórnia)",
   "base": "100% do atraso diário nos dois picos e nos dois sentidos, em 45 milhas, 110 dias úteis de jan-jun/2004",
   "fonte": "Kwon, Mauch e Varaiya 2006",
   "link": "https://escholarship.org/content/qt31c9k717/qt31c9k717_noSplash_cfda54989d2c4c4ca96f8cd76d9adfcc.pdf",
   "ano": "jan-jun/2004 (artigo de 2006)",
   "lugar": "I-880, Califórnia (EUA)",
   "tipo": "modelo estatístico",
   "ressalva": "Modelo estatístico sobre medição de rua: \"excesso de demanda\" é o resto da regressão. Não é a mesma divisão da pizza da FHWA: as bases e os métodos diferem.",
   "fatias": [
    {
     "nome": "Excesso de demanda",
     "valor": 47.4,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Gargalo recorrente (ganho possível com ramp metering ideal)",
     "valor": 33.2,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Incidentes",
     "valor": 13.3,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Eventos especiais",
     "valor": 4.5,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Chuva",
     "valor": 1.6,
     "marcacao": "CONFIRMADO (texto)"
    }
   ]
  },
  {
   "id": "inglaterra",
   "titulo": "Atraso na rede federal de rodovias da Inglaterra",
   "base": "100% do atraso na Strategic Road Network, mapa de 03/2019 a 02/2020, plano de 2021",
   "fonte": "National Highways, Managing delay on the Strategic Road Network",
   "link": "https://nationalhighways.co.uk/media/nixpb1ed/managing-delay-on-the-strategic-road-network.pdf",
   "ano": "03/2019 a 02/2020 (plano de 2021)",
   "lugar": "Inglaterra, Strategic Road Network",
   "tipo": "estimativa do órgão",
   "ressalva": "Estimativa do órgão, método não lido. A fatia \"recorrente\" é conta por subtração do projeto (100 − 15 − 10), não número do órgão.",
   "fatias": [
    {
     "nome": "Obras",
     "valor": 15,
     "texto": "~15",
     "aproximado": true,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Incidentes",
     "valor": 10,
     "texto": "~10",
     "aproximado": true,
     "marcacao": "CONFIRMADO (texto)"
    },
    {
     "nome": "Recorrente (resto)",
     "valor": 75,
     "texto": "~75",
     "aproximado": true,
     "marcacao": "INFERÊNCIA",
     "conta": "100 − 15 − 10, por subtração"
    }
   ]
  },
  {
   "id": "cet-panes",
   "titulo": "Causa da pane nos veículos removidos pela CET (São Paulo)",
   "base": "100% das remoções por pane num mês de 2011 (não é o todo da lentidão)",
   "fonte": "Portal do Trânsito, matéria de 2011 citando a CET",
   "link": "https://www.portaldotransito.com.br/noticias/200-veiculos-quebram-por-dia-em-sao-paulo-devido-a-problemas-mecanicos-e-eletricos/",
   "ano": "2011",
   "lugar": "São Paulo (SP)",
   "tipo": "registro",
   "ressalva": "A soma é 99,91% por arredondamento. Não é o todo da lentidão. A manchete (\"200 por dia\") conflita com o texto (371 por dia): use só com esta ressalva.",
   "fatias": [
    {
     "nome": "Problema mecânico",
     "valor": 39.2,
     "marcacao": "RELATO"
    },
    {
     "nome": "Defeito não identificado",
     "valor": 38.43,
     "marcacao": "RELATO"
    },
    {
     "nome": "Pane elétrica",
     "valor": 16.77,
     "marcacao": "RELATO"
    },
    {
     "nome": "Pneu furado",
     "valor": 4.3,
     "marcacao": "RELATO"
    },
    {
     "nome": "Falta de combustível",
     "valor": 1.05,
     "marcacao": "RELATO"
    },
    {
     "nome": "Veículo bloqueado",
     "valor": 0.16,
     "marcacao": "RELATO"
    }
   ]
  },
  {
   "id": "frota-brasil",
   "titulo": "Frota registrada do Brasil por tipo, out/2026",
   "base": "133.826.988 veículos registrados em out/2026 (frota registrada, não a frota que circula)",
   "total": 133826988,
   "marcacao": "CONFIRMADO (texto)",
   "fonte": "Senatran, frota de veículos 2026",
   "link": "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/frota-de-veiculos-2026",
   "ano": "out/2026",
   "lugar": "Brasil",
   "tipo": "registro",
   "ressalva": "Frota registrada, não a frota que circula. A contagem é CONFIRMADO (texto); a fatia em % é ESTIMATIVA (contagem ÷ total); \"Outros\" sai por subtração.",
   "fatias": [
    {
     "nome": "Automóveis",
     "valor": 49.3,
     "marcacao": "ESTIMATIVA",
     "contagem": 66032625,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Motocicletas",
     "valor": 23.5,
     "marcacao": "ESTIMATIVA",
     "contagem": 31455364,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Motonetas",
     "valor": 5.3,
     "marcacao": "ESTIMATIVA",
     "contagem": 7059209,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Caminhonetes",
     "valor": 7.9,
     "marcacao": "ESTIMATIVA",
     "contagem": 10569493,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Ônibus",
     "valor": 0.6,
     "marcacao": "ESTIMATIVA",
     "contagem": 775950,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Outros (por subtração)",
     "valor": 13.4,
     "marcacao": "ESTIMATIVA",
     "contagem": 17934347,
     "marcacaoContagem": "ESTIMATIVA"
    }
   ]
  },
  {
   "id": "frota-es",
   "titulo": "Frota registrada do ES por tipo, dez/2025",
   "base": "2.661.373 veículos registrados no ES em dez/2025 (frota registrada, não a frota que circula)",
   "total": 2661373,
   "marcacao": "CONFIRMADO (texto)",
   "fonte": "Senatran, frota de veículos 2025 (planilhas de dez/2025), via nota 06",
   "link": "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/frota-de-veiculos-2025",
   "arquivo": "research_notes/Tempo fantasma no trânsito/06-brasil-es-frota-cidades-e-dados.md",
   "ano": "dez/2025",
   "lugar": "Espírito Santo",
   "tipo": "registro",
   "ressalva": "Frota registrada, não a frota que circula. A contagem é CONFIRMADO (texto); a fatia em % é ESTIMATIVA (contagem ÷ total); \"Outros\" sai por subtração.",
   "fatias": [
    {
     "nome": "Automóveis",
     "valor": 44.9,
     "marcacao": "ESTIMATIVA",
     "contagem": 1195827,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Motocicletas",
     "valor": 23.4,
     "marcacao": "ESTIMATIVA",
     "contagem": 621707,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Motonetas",
     "valor": 6.7,
     "marcacao": "ESTIMATIVA",
     "contagem": 178918,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Caminhonetes",
     "valor": 9.7,
     "marcacao": "ESTIMATIVA",
     "contagem": 258400,
     "marcacaoContagem": "CONFIRMADO (texto)"
    },
    {
     "nome": "Outros (por subtração)",
     "valor": 15.3,
     "marcacao": "ESTIMATIVA",
     "contagem": 406521,
     "marcacaoContagem": "ESTIMATIVA"
    }
   ]
  }
 ],
 "barras": [
  {
   "id": "tempo-de-viagem",
   "titulo": "Efeito no tempo de viagem por medida",
   "metrica": "variação do tempo de viagem",
   "unidade": "%",
   "tipo": "rua",
   "ressalva": "O ponto de cada barra é o valor escolhido pela causas, nota 02, não o meio da faixa (ESTIMATIVA): na reprogramação, -10% fica dentro da faixa honesta de -7% a -12% da mesma nota, que pede não usar -25% como promessa (ESTIMATIVA). Use a faixa como barra de erro. As afirmações de fornecedor (Surtrac, Green Light) ficam fora deste gráfico. Custo em reais de todas as medidas: a preencher.",
   "itens": [
    {
     "nome": "Reprogramar e coordenar semáforos",
     "valor": -10,
     "de": -7,
     "ate": -25,
     "texto": "-7% a -25%",
     "marcacao": "SÓ TRECHO",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "ITS JPO Knowledge Resources 2007-b00393 (síntese de projetos de reprogramação)",
     "link": "https://www.itskrs.its.dot.gov/2007-b00393",
     "ano": "anos 1980-2000",
     "lugar": "EUA e Canadá"
    },
    {
     "nome": "Adaptativo SCOOT",
     "valor": -15,
     "de": -5,
     "ate": -29,
     "texto": "-5% a -29%",
     "marcacao": "SÓ TRECHO",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "ITS JPO Knowledge Resources 2014-b00921 (revisão de campo)",
     "link": "https://itskrs.its.dot.gov/2014-b00921",
     "ano": "revisão de 2014",
     "lugar": "EUA e exterior"
    },
    {
     "nome": "Adaptativo SCATS",
     "valor": -10,
     "de": 0,
     "ate": -20,
     "texto": "0% a -20%",
     "marcacao": "SÓ TRECHO",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "ITS JPO Knowledge Resources 2014-b00921 (revisão de campo)",
     "link": "https://itskrs.its.dot.gov/2014-b00921",
     "ano": "revisão de 2014",
     "lugar": "EUA e exterior"
    },
    {
     "nome": "Prioridade ao ônibus (tempo do ônibus)",
     "valor": -10,
     "de": -2,
     "ate": -18,
     "texto": "-2% a -18%",
     "marcacao": "SÓ TRECHO",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "FTA Research Report 0002",
     "link": "https://www.transit.dot.gov/sites/fta.dot.gov/files/FTA_Research_Report_No_0002.pdf",
     "ano": "não informado no estudo",
     "lugar": "América do Norte"
    },
    {
     "nome": "Medição de rampa (Minnesota, 2000)",
     "valor": -18,
     "texto": "sem ela +22%",
     "conta": "com ela ≈ -18% (1 − 1/1,22), como no estudo",
     "marcacao": "SÓ TRECHO",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "MnDOT, resumo executivo do teste de desligamento",
     "link": "https://www.dot.mn.gov/rampmeter/pdf/finalreport/execsumm.pdf",
     "ano": "2000",
     "lugar": "Minnesota (EUA)"
    },
    {
     "nome": "Ampliar via (longo prazo)",
     "valor": 0,
     "aproximado": true,
     "texto": "tráfego cresce ≈1:1",
     "marcacao": "CONFIRMADO (resumo)",
     "marcacaoValor": "ESTIMATIVA",
     "fonte": "Duranton e Turner (NBER w15376; AER 2011)",
     "link": "https://www.nber.org/papers/w15376.pdf",
     "ano": "dados de 1983-2003",
     "lugar": "metrópoles dos EUA"
    },
    {
     "nome": "Aviso \"o sinal abriu\" / \"o da frente andou\"",
     "texto": "não medido",
     "marcacao": "NÃO ENCONTRADO",
     "fonte": "nenhum teste de rua achado (causas, nota 04, lacunas)",
     "arquivo": "research_notes/Causas da lentidão no trânsito/04-peso-do-tempo-fantasma.md"
    }
   ]
  },
  {
   "id": "batidas",
   "titulo": "Efeito em batidas por medida",
   "metrica": "variação das batidas",
   "unidade": "%",
   "tipo": "rua",
   "ressalva": "Cada linha mede batidas de um jeito (graves e fatais, com morte ou ferido, todas), em lugares e anos diferentes. Não some nem ranqueie as barras. O limite variável vem separado por lugar porque o estudo juntava quatro bases numa faixa só (-10% a -30%).",
   "itens": [
    {
     "nome": "Corredor de ônibus (batidas graves e fatais)",
     "valor": -50,
     "texto": "mais de -50%",
     "marcacao": "SÓ TRECHO",
     "fonte": "WRI (Duduta, Lindau e Adriazola-Steil, 2013)",
     "link": "https://www.wri.org/research/traffic-safety-bus-priority-systems",
     "ano": "2013",
     "lugar": "vias com prioridade ao ônibus (revisão do WRI)"
    },
    {
     "nome": "Rotatória no lugar de semáforo (com morte ou ferido)",
     "valor": -78,
     "texto": "-78%",
     "marcacao": "SÓ TRECHO",
     "fonte": "FHWA, Proven Safety Countermeasures: Roundabouts (números do Highway Safety Manual)",
     "link": "https://townofcrestedbutte.colorado.gov/sites/townofcrestedbutte/files/documents/FHWA_Proven_Safety_Measure_-_Roundabouts_%28Brochure%29.pdf",
     "ano": "2010 (Highway Safety Manual)",
     "lugar": "EUA"
    },
    {
     "nome": "Aviso de fila em painel, I-94 (2 anos)",
     "valor": -56,
     "texto": "-56%",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "ITS JPO, benefícios de queue warning",
     "link": "https://itskrs.its.dot.gov/benefits/essential-its/queue-warning",
     "ano": "não informado no estudo",
     "lugar": "I-94, Minneapolis (EUA)"
    },
    {
     "nome": "Aviso de fila em painel, I-35 (obras)",
     "valor": -44,
     "texto": "-44%",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "ITS JPO, benefícios de queue warning",
     "link": "https://itskrs.its.dot.gov/benefits/essential-its/queue-warning",
     "ano": "não informado no estudo",
     "lugar": "I-35, Texas (EUA)"
    },
    {
     "nome": "Aviso de fila em painel, I-78 (obras)",
     "valor": -12,
     "texto": "-12%",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "ITS JPO, benefícios de queue warning",
     "link": "https://itskrs.its.dot.gov/benefits/essential-its/queue-warning",
     "ano": "não informado no estudo",
     "lugar": "I-78, Pensilvânia (EUA)"
    },
    {
     "nome": "Medição de rampa (com ela)",
     "valor": -21,
     "texto": "sem ela +26%",
     "conta": "com ela ≈ -21% (1 − 1/1,26), como no tempo de viagem",
     "marcacaoValor": "ESTIMATIVA",
     "marcacao": "SÓ TRECHO",
     "fonte": "MnDOT, resumo executivo do teste de desligamento",
     "link": "https://www.dot.mn.gov/rampmeter/pdf/finalreport/execsumm.pdf",
     "ano": "2000",
     "lugar": "Minnesota (EUA)"
    },
    {
     "nome": "Limite variável, M25 (Reino Unido)",
     "de": -10,
     "ate": -15,
     "texto": "-10% a -15% nas batidas",
     "marcacao": "SÓ TRECHO",
     "fonte": "FHWA-HOP-17-003, cap. 1",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop17003/ch1.htm",
     "arquivo": "research_notes/Causas da lentidão no trânsito/02-o-que-muda-e-quanto.md",
     "ano": "não informado no estudo",
     "lugar": "M25 (Reino Unido)"
    },
    {
     "nome": "Limite variável, Holanda",
     "valor": -16,
     "texto": "-16% nas batidas",
     "marcacao": "SÓ TRECHO",
     "fonte": "FHWA-HOP-17-003, cap. 1",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop17003/ch1.htm",
     "arquivo": "research_notes/Causas da lentidão no trânsito/02-o-que-muda-e-quanto.md",
     "ano": "não informado no estudo",
     "lugar": "Holanda"
    },
    {
     "nome": "Limite variável, A5 (Alemanha)",
     "valor": -30,
     "texto": "-30% nas batidas com ferido",
     "marcacao": "SÓ TRECHO",
     "fonte": "FHWA-HOP-17-003, cap. 1",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop17003/ch1.htm",
     "arquivo": "research_notes/Causas da lentidão no trânsito/02-o-que-muda-e-quanto.md",
     "ano": "não informado no estudo",
     "lugar": "A5 (Alemanha)"
    },
    {
     "nome": "Limite variável, Flandres (Bélgica)",
     "valor": -18,
     "texto": "-18% nas batidas com ferido",
     "marcacao": "SÓ TRECHO",
     "fonte": "UHasselt RA-2015-005 (antes e depois)",
     "link": "https://documentserver.uhasselt.be/bitstream/1942/31298/1/RA-2015-005.pdf",
     "arquivo": "research_notes/Causas da lentidão no trânsito/02-o-que-muda-e-quanto.md",
     "ano": "não informado no estudo",
     "lugar": "Flandres (Bélgica)"
    },
    {
     "nome": "Pedágio Singapura (1975)",
     "valor": -25,
     "texto": "-25%",
     "marcacao": "SÓ TRECHO",
     "fonte": "EDF, factsheet de Singapura",
     "link": "https://www.edf.org/sites/default/files/6116_SingaporeTraffic_Factsheet.pdf",
     "ano": "1975",
     "lugar": "Singapura"
    }
   ]
  },
  {
   "id": "cobranca",
   "titulo": "Pedágio urbano: queda do tráfego na zona",
   "metrica": "variação do tráfego na zona cobrada",
   "unidade": "%",
   "tipo": "rua",
   "ressalva": "As bases e os anos diferem entre as cidades (tráfego na zona, no cordão ou de entrada; primeiro ano ou teste). Não é uma série nem um ranking.",
   "itens": [
    {
     "nome": "Singapura, ALS (1975)",
     "valor": -45,
     "texto": "-45%",
     "marcacao": "SÓ TRECHO",
     "fonte": "EDF, factsheet de Singapura",
     "link": "https://www.edf.org/sites/default/files/6116_SingaporeTraffic_Factsheet.pdf",
     "ano": "1975",
     "lugar": "Singapura"
    },
    {
     "nome": "Milão, Area C (2012)",
     "valor": -34.3,
     "texto": "-34,3%",
     "marcacao": "SÓ TRECHO",
     "fonte": "Revue IRPP 5353",
     "link": "https://journals.openedition.org/irpp/5353",
     "ano": "2012",
     "lugar": "Milão (Itália)"
    },
    {
     "nome": "Estocolmo (2006)",
     "valor": -22,
     "texto": "-22%",
     "marcacao": "SÓ TRECHO",
     "fonte": "ITF/OECD, Swedish congestion charges",
     "link": "https://www.itf-oecd.org/sites/default/files/docs/swedish-congestion-charges.pdf",
     "ano": "2006",
     "lugar": "Estocolmo (Suécia)"
    },
    {
     "nome": "Londres (2003)",
     "de": -10,
     "ate": -15,
     "texto": "-10% a -15%",
     "marcacao": "SÓ TRECHO",
     "fonte": "London Assembly (resposta citando a TfL)",
     "link": "https://www.london.gov.uk/media/56732/download",
     "ano": "2003",
     "lugar": "Londres (Reino Unido)"
    },
    {
     "nome": "Nova York (2025)",
     "valor": -11,
     "texto": "-11%",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "Governo do estado de Nova York, balanço do primeiro ano",
     "link": "https://www.governor.ny.gov/news/less-traffic-better-transit-its-first-anniversary-governor-hochul-celebrates-transformational",
     "ano": "2025",
     "lugar": "Nova York (EUA)"
    }
   ]
  },
  {
   "id": "pontos-de-conflito",
   "titulo": "Pontos de conflito por número de ramos",
   "metrica": "pontos de conflito",
   "unidade": "pontos",
   "ressalva": "Os cruzamentos são conta do projeto (todos os movimentos permitidos, mão dupla); as rotatórias vêm de uma revisão publicada. Ponto de conflito não é medida de atraso nem de batida.",
   "itens": [
    {
     "nome": "Cruzamento de 3 ramos",
     "ramos": 3,
     "valor": 9,
     "marcacao": "ESTIMATIVA",
     "tipo": "conta do projeto",
     "fonte": "conta do estudo (causas, nota 05): cruzamento = n²(n−1)(n−2)/6; convergência = divergência = n(n−2)",
     "link": null,
     "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
     "ano": "2026 (conta)",
     "lugar": "cruzamento genérico"
    },
    {
     "nome": "Cruzamento de 4 ramos",
     "ramos": 4,
     "valor": 32,
     "marcacao": "ESTIMATIVA",
     "tipo": "conta do projeto",
     "fonte": "conta do estudo (causas, nota 05): cruzamento = n²(n−1)(n−2)/6; convergência = divergência = n(n−2)",
     "link": null,
     "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
     "ano": "2026 (conta)",
     "lugar": "cruzamento genérico"
    },
    {
     "nome": "Cruzamento de 5 ramos",
     "ramos": 5,
     "valor": 80,
     "marcacao": "ESTIMATIVA",
     "tipo": "conta do projeto",
     "fonte": "conta do estudo (causas, nota 05): cruzamento = n²(n−1)(n−2)/6; convergência = divergência = n(n−2)",
     "link": null,
     "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
     "ano": "2026 (conta)",
     "lugar": "cruzamento genérico"
    },
    {
     "nome": "Cruzamento de 6 ramos",
     "ramos": 6,
     "valor": 168,
     "marcacao": "ESTIMATIVA",
     "tipo": "conta do projeto",
     "fonte": "conta do estudo (causas, nota 05): cruzamento = n²(n−1)(n−2)/6; convergência = divergência = n(n−2)",
     "link": null,
     "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
     "ano": "2026 (conta)",
     "lugar": "cruzamento genérico"
    },
    {
     "nome": "Rotatória de 1 faixa",
     "valor": 8,
     "marcacao": "SÓ TRECHO",
     "tipo": "conta publicada",
     "fonte": "revisão portuguesa (repositório IPV)",
     "link": "https://repositorio.ipv.pt/bitstream/10400.19/1244/1/tran1200003_offprint.pdf",
     "ano": "não informado no estudo",
     "lugar": "rotatória genérica"
    },
    {
     "nome": "Turbo-rotatória",
     "valor": 14,
     "marcacao": "SÓ TRECHO",
     "tipo": "conta publicada",
     "fonte": "revisão portuguesa (repositório IPV)",
     "link": "https://repositorio.ipv.pt/bitstream/10400.19/1244/1/tran1200003_offprint.pdf",
     "ano": "não informado no estudo",
     "lugar": "rotatória genérica"
    },
    {
     "nome": "Rotatória de 2 faixas",
     "valor": 24,
     "marcacao": "SÓ TRECHO",
     "tipo": "conta publicada",
     "fonte": "revisão portuguesa (repositório IPV)",
     "link": "https://repositorio.ipv.pt/bitstream/10400.19/1244/1/tran1200003_offprint.pdf",
     "ano": "não informado no estudo",
     "lugar": "rotatória genérica"
    }
   ]
  },
  {
   "id": "verde-util",
   "titulo": "Verde útil por número de estágios",
   "metrica": "verde útil num ciclo de 90 s",
   "unidade": "%",
   "tipo": "conta do projeto",
   "fonte": "conta do estudo (causas, nota 05): Webster, ciclo de 90 s, 5,55 s perdidos por estágio (MBST Vol. V, Contran 2022), Y = 0,6",
   "link": null,
   "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
   "ano": "2026 (conta)",
   "lugar": "cruzamento genérico com semáforo",
   "ressalva": "Modelo de fórmula (Webster), não medição. Na prática Y também sobe com mais ramos, e a piora real é maior (INFERÊNCIA).",
   "itens": [
    {
     "nome": "2 estágios",
     "estagios": 2,
     "tempoPerdido": 11.1,
     "cicloOtimo": 54,
     "valor": 87.7,
     "texto": "L = 11,1 s; C0 ≈ 54 s",
     "marcacao": "ESTIMATIVA"
    },
    {
     "nome": "3 estágios",
     "estagios": 3,
     "tempoPerdido": 16.6,
     "cicloOtimo": 75,
     "valor": 81.5,
     "texto": "L = 16,6 s; C0 ≈ 75 s",
     "marcacao": "ESTIMATIVA"
    },
    {
     "nome": "4 estágios",
     "estagios": 4,
     "tempoPerdido": 22.2,
     "cicloOtimo": 96,
     "valor": 75.3,
     "texto": "L = 22,2 s; C0 ≈ 96 s",
     "marcacao": "ESTIMATIVA"
    },
    {
     "nome": "5 estágios",
     "estagios": 5,
     "tempoPerdido": 27.8,
     "cicloOtimo": 117,
     "valor": 69.2,
     "texto": "L = 27,8 s; C0 ≈ 117 s",
     "marcacao": "ESTIMATIVA"
    }
   ]
  },
  {
   "id": "rotatoria-capacidade",
   "titulo": "Capacidade de uma entrada de rotatória de 1 faixa conforme o fluxo no anel",
   "metrica": "capacidade da entrada",
   "unidade": "ucp/h",
   "tipo": "conta do projeto",
   "arquivo": "research_notes/Causas da lentidão no trânsito/05-cruzamentos-rotatorias-e-seta.md",
   "ano": "2026 (conta)",
   "lugar": "entrada de rotatória de 1 faixa genérica",
   "ressalva": "Modelo, não medição. HCM 6 com tc = 5,0 s e tf = 2,6 s; os coeficientes 1.380 e 1,02×10⁻³ são INFERÊNCIA (não vimos o número escrito). Kimber num exemplo de geometria (e = 4,5 m, v = 3,5 m, l' = 10 m, φ = 30°, r = 15 m, D = 30 m); a correspondência dos símbolos é INFERÊNCIA.",
   "itens": [
    {
     "nome": "HCM 6, anel com 0 ucp/h",
     "serie": "HCM 6",
     "fluxoNoAnel": 0,
     "valor": 1380,
     "marcacao": "ESTIMATIVA",
     "fonte": "forma do HCM 6 com tc e tf do WisDOT (2020)",
     "link": "https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/roundabout-analysis.pdf"
    },
    {
     "nome": "HCM 6, anel com 300 ucp/h",
     "serie": "HCM 6",
     "fluxoNoAnel": 300,
     "valor": 1016,
     "marcacao": "ESTIMATIVA",
     "fonte": "forma do HCM 6 com tc e tf do WisDOT (2020)",
     "link": "https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/roundabout-analysis.pdf"
    },
    {
     "nome": "HCM 6, anel com 600 ucp/h",
     "serie": "HCM 6",
     "fluxoNoAnel": 600,
     "valor": 748,
     "marcacao": "ESTIMATIVA",
     "fonte": "forma do HCM 6 com tc e tf do WisDOT (2020)",
     "link": "https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/roundabout-analysis.pdf"
    },
    {
     "nome": "HCM 6, anel com 900 ucp/h",
     "serie": "HCM 6",
     "fluxoNoAnel": 900,
     "valor": 551,
     "marcacao": "ESTIMATIVA",
     "fonte": "forma do HCM 6 com tc e tf do WisDOT (2020)",
     "link": "https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/roundabout-analysis.pdf"
    },
    {
     "nome": "HCM 6, anel com 1.200 ucp/h",
     "serie": "HCM 6",
     "fluxoNoAnel": 1200,
     "valor": 406,
     "marcacao": "ESTIMATIVA",
     "fonte": "forma do HCM 6 com tc e tf do WisDOT (2020)",
     "link": "https://wisconsindot.gov/dtsdManuals/traffic-ops/programs/analysis/roundabout-analysis.pdf"
    },
    {
     "nome": "Kimber (exemplo), anel com 0 ucp/h",
     "serie": "Kimber (exemplo)",
     "fluxoNoAnel": 0,
     "valor": 1269,
     "marcacao": "ESTIMATIVA",
     "fonte": "fórmula de Kimber (TRRL LR942), como no DMRB",
     "link": "https://www.lincolnshire.gov.uk/downloads/file/1049/cd100-dmrb-extracts-vol-6-sec-2"
    },
    {
     "nome": "Kimber (exemplo), anel com 300 ucp/h",
     "serie": "Kimber (exemplo)",
     "fluxoNoAnel": 300,
     "valor": 1100,
     "marcacao": "ESTIMATIVA",
     "fonte": "fórmula de Kimber (TRRL LR942), como no DMRB",
     "link": "https://www.lincolnshire.gov.uk/downloads/file/1049/cd100-dmrb-extracts-vol-6-sec-2"
    },
    {
     "nome": "Kimber (exemplo), anel com 600 ucp/h",
     "serie": "Kimber (exemplo)",
     "fluxoNoAnel": 600,
     "valor": 930,
     "marcacao": "ESTIMATIVA",
     "fonte": "fórmula de Kimber (TRRL LR942), como no DMRB",
     "link": "https://www.lincolnshire.gov.uk/downloads/file/1049/cd100-dmrb-extracts-vol-6-sec-2"
    },
    {
     "nome": "Kimber (exemplo), anel com 900 ucp/h",
     "serie": "Kimber (exemplo)",
     "fluxoNoAnel": 900,
     "valor": 761,
     "marcacao": "ESTIMATIVA",
     "fonte": "fórmula de Kimber (TRRL LR942), como no DMRB",
     "link": "https://www.lincolnshire.gov.uk/downloads/file/1049/cd100-dmrb-extracts-vol-6-sec-2"
    },
    {
     "nome": "Kimber (exemplo), anel com 1.200 ucp/h",
     "serie": "Kimber (exemplo)",
     "fluxoNoAnel": 1200,
     "valor": 591,
     "marcacao": "ESTIMATIVA",
     "fonte": "fórmula de Kimber (TRRL LR942), como no DMRB",
     "link": "https://www.lincolnshire.gov.uk/downloads/file/1049/cd100-dmrb-extracts-vol-6-sec-2"
    }
   ]
  },
  {
   "id": "semaforo-em-rede",
   "titulo": "Semáforo ligado a uma central (% dos cruzamentos com semáforo)",
   "metrica": "cruzamentos com semáforo ligados a uma central",
   "unidade": "%",
   "tipo": "registro",
   "ressalva": "Ligado a central não quer dizer adaptativo: o semáforo pode estar na central e rodar plano fixo. Adaptativo é outra medida, com anos diferentes; onde há número: Singapura 100% (sem data clara, CONFIRMADO (resumo)); Londres ~40% (2012, SÓ TRECHO); São Paulo ~25% (conta nossa, 2022 e jul/2026, ESTIMATIVA); Vitória 3% (conta nossa, mai/2025, ESTIMATIVA); EUA ~2 a 3% (2014-2015, SÓ TRECHO). As barras (ligado a central) são de 2024 a 2026, menos Singapura, sem data clara; a base é o parque de cada cidade. Tabela A (causas, nota 03).",
   "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md",
   "itens": [
    {
     "nome": "Singapura",
     "valor": 100,
     "texto": "100% (~2.700 cruzamentos)",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "LTA, CONNECT, GLIDE",
     "link": "https://www.lta.gov.sg/content/ltagov/en/who_we_are/statistics_and_publications/Connect/GLIDE.html",
     "ano": "sem data clara (página da LTA)",
     "lugar": "Singapura"
    },
    {
     "nome": "Bogotá",
     "valor": 100,
     "texto": "100% (1.742 cruzamentos)",
     "marcacao": "SÓ TRECHO",
     "fonte": "Prefeitura de Bogotá, laboratório público de semaforização",
     "link": "https://bogota.gov.co/mi-ciudad/movilidad/primer-laboratorio-publico-de-semaforizacion-del-pais-esta-en-bogota",
     "ano": "jun/2026",
     "lugar": "Bogotá (Colômbia)"
    },
    {
     "nome": "Londres",
     "valor": 62,
     "aproximado": true,
     "texto": "~62% (quase 4.000 de 6.400 locais)",
     "marcacao": "SÓ TRECHO",
     "fonte": "TfL, 06/2024: troca para o Real Time Optimiser",
     "link": "https://tfl.gov.uk/info-for/media/press-releases/2024/june/tfl-and-yunex-successfully-complete-world-leading-upgrade-to-london-s-traffic-signal-system",
     "ano": "2024",
     "lugar": "Londres (Reino Unido)"
    },
    {
     "nome": "Cidade do México",
     "valor": 43,
     "aproximado": true,
     "texto": "~43% (1.550 de 3.580)",
     "marcacao": "SÓ TRECHO",
     "fonte": "La Jornada, 13/10/2024",
     "link": "https://www.jornada.com.mx/2024/10/13/capital/024n1cap",
     "ano": "2024",
     "lugar": "Cidade do México (México)"
    },
    {
     "nome": "Vitória (ES)",
     "valor": 19,
     "texto": "19% (48 de 251 em tempo real)",
     "conta": "48 ÷ 251, sobre o inventário da prefeitura (CONFIRMADO (texto) na nota 14)",
     "marcacao": "ESTIMATIVA",
     "tipo": "conta do projeto",
     "fonte": "conta do estudo (causas, nota 03) sobre o inventário da nota 14",
     "link": null,
     "arquivo": "research_notes/Tempo fantasma no trânsito/14-semaforos-grande-vitoria.md",
     "ano": "mai/2025",
     "lugar": "Vitória (ES)"
    },
    {
     "nome": "São Paulo",
     "texto": "número oficial não encontrado",
     "marcacao": "NÃO ENCONTRADO",
     "lugar": "São Paulo (SP)",
     "arquivo": "research_notes/Tempo fantasma no trânsito/17-sao-paulo.md"
    },
    {
     "nome": "EUA",
     "texto": "não encontrado para o país",
     "marcacao": "NÃO ENCONTRADO",
     "lugar": "EUA"
    }
   ]
  },
  {
   "id": "revisao-de-tempos",
   "titulo": "Revisão dos tempos do semáforo (% do parque por ano)",
   "metrica": "parte dos semáforos com o tempo revisto a cada ano",
   "unidade": "% do parque por ano",
   "tipo": "registro",
   "ressalva": "Londres é prática medida; a FHWA é recomendação, não prática (uma pesquisa achou que poucas agências revisam nesse ritmo). No Brasil não achamos regra nem prática publicada. Tabela B (causas, nota 03).",
   "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md",
   "itens": [
    {
     "nome": "Londres (prática)",
     "valor": 19,
     "aproximado": true,
     "texto": "~19% (1.200 de 6.300 por ano)",
     "marcacao": "SÓ TRECHO",
     "fonte": "TfL/JCT, simpósio de 2018: revisão de cerca de 1.200 dos 6.300 semáforos por ano",
     "link": "https://www.jctconsultancy.co.uk/Symposium/Symposium2018/PapersForDownload/Saving%20Time%20for%20Bus%20Passengers,%20Pedestrians%20and%20Cyclists%20in%20London%20-%20Heidi%20Smart%20and%20Wissem%20Lakache%20-%20TfL.pdf",
     "ano": "2018",
     "lugar": "Londres (Reino Unido)"
    },
    {
     "nome": "EUA (recomendação da FHWA)",
     "de": 20,
     "ate": 33,
     "texto": "20% a 33% (revisar a cada 3 a 5 anos)",
     "conta": "1 ÷ 5 a 1 ÷ 3 do parque por ano",
     "marcacao": "CONFIRMADO (resumo)",
     "tipo": "estimativa do órgão",
     "fonte": "FHWA, Signal Timing Manual, capítulo 7",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter7.htm",
     "ano": "não informado no estudo",
     "lugar": "EUA"
    },
    {
     "nome": "Brasil",
     "texto": "não achamos regra nem prática publicada",
     "marcacao": "NÃO ENCONTRADO",
     "lugar": "Brasil"
    }
   ]
  }
 ],
 "fatiaDoFoco": {
  "titulo": "Quanto do atraso total o aviso toca: cadeia de conta",
  "aviso": "Não é pizza: cada elo vem de uma base diferente, e a fatia do arranque é o que some ao zerá-lo, com o resto fixo. Nenhuma pizza isola o tempo fantasma.",
  "fonte": "causas, nota 04, seções 1, 4 e 5 (cadeia de conta com a fórmula de atraso do HCM)",
  "link": null,
  "arquivo": "research_notes/Causas da lentidão no trânsito/04-peso-do-tempo-fantasma.md",
  "tipo": "conta do projeto",
  "ano": "2026 (conta)",
  "lugar": "cruzamento modelado (ciclos de 90 e 120 s, ESCOLHA DO PROJETO)",
  "unidade": "%",
  "elos": [
   {
    "id": "semaforo-no-total-metropole",
    "texto": "O semáforo é de 5% a 10% de todo o atraso (número antigo e dos EUA).",
    "de": 5,
    "ate": 10,
    "unidade": "% do atraso total",
    "marcacao": "SÓ TRECHO",
    "tipo": "estimativa do órgão",
    "fonte": "NTOC, 2012 National Traffic Signal Report Card, sumário executivo",
    "link": "https://transops.s3.amazonaws.com/uploaded_files/NTOC-2012-Traffic-Signal-Report-Card-Executive-Summary.pdf",
    "ano": "2012",
    "lugar": "EUA, vias principais"
   },
   {
    "id": "arranque-no-semaforo",
    "texto": "O arranque é de cerca de 7% a 22% do atraso no semáforo.",
    "de": 7,
    "ate": 22,
    "unidade": "% do atraso no semáforo",
    "marcacao": "ESTIMATIVA"
   },
   {
    "id": "aviso-no-semaforo",
    "texto": "O aviso a humanos (arranque de 2,0 para 0,8 s), com 100% de adesão, recupera de 4% a 14% do atraso no semáforo.",
    "de": 4,
    "ate": 14,
    "unidade": "% do atraso no semáforo",
    "marcacao": "ESTIMATIVA"
   },
   {
    "id": "semaforo-no-total-cidade-media",
    "texto": "Numa cidade média sem vias expressas, o semáforo seria de 30% a 60% do atraso total. Não achamos medição.",
    "de": 30,
    "ate": 60,
    "unidade": "% do atraso total",
    "marcacao": "HIPÓTESE",
    "fonte": "suposição do estudo (causas, nota 04, seção 5); sem medição",
    "lugar": "cidade média brasileira sem vias expressas"
   }
  ],
  "perfis": [
   {
    "id": "metropole",
    "nome": "Região com vias expressas (EUA)",
    "lugar": "região grande com vias expressas (perfil dos EUA)",
    "unidade": "% do atraso total",
    "arranqueNoTotal": {
     "de": 0.35,
     "ate": 2.2,
     "centro": 1,
     "texto": "0,35% a 2,2% (~1%)",
     "marcacao": "INFERÊNCIA"
    },
    "porAdesao": [
     {
      "adesao": 1,
      "de": 0.002,
      "ate": 0.014,
      "marcacao": "INFERÊNCIA",
      "conta": "regra linear do estudo (causas, nota 04, seção 4): 1% × o valor com 100% de adesão (não está no estudo)"
     },
     {
      "adesao": 10,
      "de": 0.02,
      "ate": 0.14,
      "marcacao": "INFERÊNCIA"
     },
     {
      "adesao": 50,
      "de": 0.1,
      "ate": 0.7,
      "marcacao": "INFERÊNCIA",
      "conta": "regra linear do estudo (causas, nota 04, seção 4): 50% × o valor com 100% de adesão (não está no estudo)"
     },
     {
      "adesao": 100,
      "de": 0.2,
      "ate": 1.4,
      "marcacao": "INFERÊNCIA"
     }
    ]
   },
   {
    "id": "cidade-media",
    "nome": "Cidade média sem vias expressas",
    "lugar": "cidade média brasileira sem vias expressas",
    "unidade": "% do atraso total",
    "hipotese": "o semáforo é de 30% a 60% do atraso total (HIPÓTESE, sem medição)",
    "arranqueNoTotal": {
     "de": 2,
     "ate": 13,
     "texto": "2% a 13%",
     "marcacao": "INFERÊNCIA",
     "sobre": "HIPÓTESE"
    },
    "porAdesao": [
     {
      "adesao": 1,
      "de": 0.01,
      "ate": 0.08,
      "marcacao": "INFERÊNCIA",
      "sobre": "HIPÓTESE",
      "conta": "regra linear do estudo (causas, nota 04, seção 4): 1% × o valor com 100% de adesão (não está no estudo)"
     },
     {
      "adesao": 10,
      "de": 0.1,
      "ate": 0.8,
      "marcacao": "INFERÊNCIA",
      "sobre": "HIPÓTESE"
     },
     {
      "adesao": 50,
      "de": 0.5,
      "ate": 4,
      "marcacao": "INFERÊNCIA",
      "sobre": "HIPÓTESE",
      "conta": "regra linear do estudo (causas, nota 04, seção 4): 50% × o valor com 100% de adesão (não está no estudo)"
     },
     {
      "adesao": 100,
      "de": 1,
      "ate": 8,
      "marcacao": "INFERÊNCIA",
      "sobre": "HIPÓTESE"
     }
    ]
   }
  ],
  "noCruzamento": [
   {
    "adesao": 1,
    "de": 0.04,
    "ate": 0.14,
    "unidade": "% do atraso do cruzamento",
    "marcacao": "ESTIMATIVA"
   },
   {
    "adesao": 5,
    "de": 0.2,
    "ate": 0.7,
    "unidade": "% do atraso do cruzamento",
    "marcacao": "ESTIMATIVA"
   },
   {
    "adesao": 10,
    "de": 0.4,
    "ate": 1.4,
    "unidade": "% do atraso do cruzamento",
    "marcacao": "ESTIMATIVA"
   },
   {
    "adesao": 50,
    "de": 2,
    "ate": 7,
    "unidade": "% do atraso do cruzamento",
    "marcacao": "ESTIMATIVA"
   },
   {
    "adesao": 100,
    "de": 4,
    "ate": 14,
    "unidade": "% do atraso do cruzamento",
    "marcacao": "ESTIMATIVA"
   }
  ]
 },
 "faltaNoBrasil": [
  {
   "titulo": "Uma divisão da lentidão por causa",
   "texto": "em qualquer cidade brasileira, ao menos como a da I-880. Hoje não existe (NÃO ENCONTRADO). A série de lentidão da CET acabou em 2023.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "A série de lentidão da CET acabou em 2023",
     "marcacao": "CONFIRMADO (texto)",
     "fonte": "Prefeitura de SP, base \"Lentidão por trechos\" da CET (Monitrans): última versão de 31/12/2023",
     "link": "https://dados.prefeitura.sp.gov.br/dataset/base-de-dados-sobre-lentidao-por-trechos-cet",
     "ano": "2023",
     "lugar": "São Paulo",
     "arquivo": "research_notes/Causas da lentidão no trânsito/01-causas-em-numeros.md"
    }
   ]
  },
  {
   "titulo": "A fatia do semáforo no atraso de uma cidade média",
   "texto": "É a HIPÓTESE que mais muda a conta do projeto (30% a 60%). O cronômetro do projeto poderia dar a primeira estimativa local.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "(30% a 60%)",
     "marcacao": "HIPÓTESE",
     "fonte": "suposição do estudo (causas, nota 04, inferências): o semáforo seria de 30% a 60% do atraso total; não achou medição",
     "lugar": "cidade média brasileira",
     "arquivo": "research_notes/Causas da lentidão no trânsito/04-peso-do-tempo-fantasma.md"
    }
   ]
  },
  {
   "titulo": "Revisão periódica do tempo dos semáforos",
   "texto": "com prazo e meta. Londres revisa cerca de 19% ao ano; os EUA recomendam a cada 3 a 5 anos. No Brasil não achamos regra nem prática publicada.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "Londres revisa cerca de 19% ao ano",
     "marcacao": "SÓ TRECHO",
     "fonte": "TfL/JCT, simpósio de 2018: revisão de cerca de 1.200 dos 6.300 semáforos por ano",
     "link": "https://www.jctconsultancy.co.uk/Symposium/Symposium2018/PapersForDownload/Saving%20Time%20for%20Bus%20Passengers,%20Pedestrians%20and%20Cyclists%20in%20London%20-%20Heidi%20Smart%20and%20Wissem%20Lakache%20-%20TfL.pdf",
     "ano": "2018",
     "lugar": "Londres",
     "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md"
    },
    {
     "trecho": "os EUA recomendam a cada 3 a 5 anos",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "FHWA, Traffic Signal Timing Manual, cap. 7: o tempo \"deve ser revisado a cada três a cinco anos\" (recomendação, não prática)",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter7.htm",
     "lugar": "EUA",
     "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md"
    }
   ]
  },
  {
   "titulo": "Um indicador público de semáforo apagado e do tempo de reparo",
   "texto": "",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "Pessoal técnico próprio por semáforo",
   "texto": "Nos EUA, a referência é 1 técnico para 40 a 50 semáforos. No Brasil não achamos regra.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "1 técnico para 40 a 50 semáforos",
     "marcacao": "SÓ TRECHO",
     "fonte": "regra de pessoal do ITE citada pela FHWA, Arterial Management Program, cap. 2",
     "link": "https://ops.fhwa.dot.gov/publications/fhwahop09006/chap_2.htm",
     "lugar": "EUA",
     "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md"
    }
   ]
  },
  {
   "titulo": "Um portal nacional de dados de tráfego e a fase do semáforo em formato aberto",
   "texto": "como o NDW da Holanda, a Coreia e Hamburgo.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "Uma meta nacional e pública de tempo de resposta a incidentes em rodovia",
   "texto": "Hoje ela fica espalhada nos contratos de concessão. Para rodovias não concedidas, não achamos meta.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "A regra do zíper no CTB e formação prática",
   "texto": "A aula prática mínima caiu para 2 horas.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "A aula prática mínima caiu para 2 horas",
     "marcacao": "CONFIRMADO (resumo)",
     "fonte": "Agência Brasil, 01/12/2025: o Contran aprovou o fim da autoescola obrigatória, com 2 horas práticas mínimas no lugar de 20 horas-aula (vigência a conferir no DOU)",
     "link": "https://agenciabrasil.ebc.com.br/geral/noticia/2025-12/contran-aprova-resolucao-que-retira-exigencia-de-autoescola-para-cnh",
     "ano": "2025",
     "lugar": "Brasil",
     "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md"
    }
   ]
  },
  {
   "titulo": "Integração dos municípios ao SNT",
   "texto": "Cerca de 65% não estão integrados.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "Cerca de 65% não estão integrados",
     "marcacao": "ESTIMATIVA",
     "sobre": "SÓ TRECHO",
     "fonte": "conta do estudo sobre 1.941 de 5.580 municípios integrados ao SNT em mar/2025 (Portal do Trânsito; balanço Pnatrans 2024 da Senatran)",
     "link": "https://www.portaldotransito.com.br/noticias/mobilidade-e-tecnologia/mato-grosso-do-sul-lidera-ranking-de-cidades-integradas-ao-sistema-nacional-de-transito/",
     "ano": "2025",
     "lugar": "Brasil",
     "arquivo": "research_notes/Causas da lentidão no trânsito/03-outros-paises-e-o-que-falta.md"
    }
   ]
  },
  {
   "titulo": "Avaliação independente",
   "texto": "do SCATS de SP, dos semáforos \"inteligentes\" de BH, Curitiba, Fortaleza e Vila Velha e de toda reprogramação feita no país.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "Medições brasileiras de brecha e de seguimento",
   "texto": "em rotatórias e em cruzamentos com PARE, e uma distância mínima normativa entre a saída da rotatória e o próximo cruzamento.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "A taxa de falta de seta em conversões, com método publicado,",
   "texto": "e o efeito medido dessa falta na capacidade.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "Medições do efeito das motos",
   "texto": "no fluxo de saturação e no arranque, e das ocorrências com moto que fecham faixa.",
   "marcacao": "NÃO ENCONTRADO"
  },
  {
   "titulo": "Um estudo nacional do custo do congestionamento",
   "texto": "feito depois de 2015.",
   "marcacao": "NÃO ENCONTRADO",
   "achados": [
    {
     "trecho": "depois de 2015",
     "marcacao": "NÃO ENCONTRADO",
     "fonte": "causas, nota 01, lacunas: estudo do IPEA ou da ANTP (SIMOB) de custo do congestionamento depois de 2015 não encontrado; os achados são de 2012 a 2015",
     "lugar": "Brasil",
     "arquivo": "research_notes/Causas da lentidão no trânsito/01-causas-em-numeros.md"
    }
   ]
  },
  {
   "titulo": "Dados de Cachoeiro",
   "texto": "número de semáforos, contrato de manutenção, secretaria responsável hoje, integração ao SNT e contagens do trevo do IBC.",
   "marcacao": "NÃO ENCONTRADO"
  }
 ]
});
