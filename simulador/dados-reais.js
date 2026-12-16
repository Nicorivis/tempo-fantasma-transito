// Gerado por python -I -X utf8 analises/dados_reais.py. Não edite à mão.
// Medido na rua: nada aqui é simulado. Cada item traz marcação, fonte (texto e link), data e o arquivo de origem.
(function (raiz, D) {
  if (typeof module === 'object' && module.exports) module.exports = D;
  else raiz.DadosReais = D;
})(this, {
 "reacaoNgsim": {
  "titulo": "Reação à freada do carro da frente, rodovia I-80 (EUA, 2005)",
  "descricao": "Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear. Metade dos casos fica entre o primeiro e o terceiro quartil.",
  "unidade": "s",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "ESTIMATIVA",
  "conta": "Conta do projeto sobre as trajetórias (analises/ngsim_ondas.py); só freadas claras, por causa do ruído da aceleração",
  "fonte": {
   "texto": "U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), 13/04/2005; licença CC BY-SA 3.0",
   "link": "https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj"
  },
  "data": "10/12/2026",
  "arquivo": "docs/dados/ngsim.md",
  "resumo": {
   "mediana": 1.0,
   "q1": 0.3,
   "q3": 2.0,
   "casos": 12914
  },
  "limites": "um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. A aceleração do NGSIM tem ruído conhecido; por isso o tempo de reação usa só freadas claras e é uma aproximação. Não é o Brasil."
 },
 "reacaoHamburgo": {
  "titulo": "Demora do dado aberto do semáforo, Hamburgo (Alemanha, 2026)",
  "descricao": "Tempo entre a troca do sinal e a chegada da mensagem do dado aberto da cidade. Isto não é a reação do motorista: é quanto um aviso pela internet chegaria atrasado. Conta só as mensagens que chegaram em até 10 s.",
  "unidade": "s",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "ESTIMATIVA",
  "conta": "Teste próprio do projeto, uma janela de 10 min (analises/atraso_hamburgo.js); o arquivo registra CONFIRMADO (teste próprio)",
  "fonte": {
   "texto": "Freie und Hansestadt Hamburg, dado aberto dos semáforos (API OGC SensorThings e MQTT). Licença: Datenlizenz Deutschland Namensnennung 2.0 (dl-de/by-2-0)",
   "link": "https://tld.iot.hamburg.de/v1.1"
  },
  "data": "11/12/2026",
  "arquivo": "docs/dados/hamburgo.md",
  "resumo": {
   "mediana": 2.03,
   "p10": 0.95,
   "p90": 6.2,
   "mensagens": 2333,
   "atrasadasMaisDe10s": 1447,
   "mensagensTotal": 3780,
   "medianaTrocasParaVerde": 2.01,
   "trocasParaVerde": 730
  },
  "limites": "Foram 10 minutos à noite (22:43 a 22:53 local), num só dia. De dia, com mais tráfego, pode ser diferente."
 },
 "reacaoFortaleza": {
  "titulo": "Reação no arranque do semáforo, Fortaleza (Brasil)",
  "descricao": "Tempo de resposta no arranque: do 1º da fila ao verde e das demais posições ao carro da frente. Média e desvio padrão.",
  "unidade": "s",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "CONFIRMADO (texto)",
  "conta": "Números de Fontes et al. (2022), lidos na Tabela 2 da dissertação de Pedrosa",
  "fonte": {
   "texto": "Pedrosa, W. H. V., \"Análise do tempo de resposta dos motoristas na fluidez do tráfego de interseções semaforizadas microssimuladas\". Dissertação de mestrado, UFC (Petran). Aprovada em 29/11/2025. Citando Fontes et al. (2022): vídeos de monitoramento cedidos pela prefeitura de Fortaleza; headway e TR tirados à mão; 996 veículos por hora, 144 pesados.",
   "link": "https://repositorio.ufc.br/bitstream/riufc/83247/3/2025_dis_whvpedrosa.pdf"
  },
  "data": "15/12/2026",
  "arquivo": "docs/dados/reacoes-fortaleza.md",
  "valores": [
   {
    "quem": "1º da fila, ao verde",
    "media": 1.9,
    "desvio": 0.9,
    "distribuicao": "log-normal",
    "onde": "Tabela 2, p. 21 (\"Resumo dos estudos de tempo de resposta nos últimos 20 anos\")"
   },
   {
    "quem": "Demais posições, ao carro da frente",
    "media": 1.5,
    "desvio": 0.9,
    "distribuicao": "log-normal",
    "onde": "Tabela 2, p. 21"
   }
  ],
  "ressalva": "Medida de segunda mão: o original de Fontes et al. (2022) não foi lido. A reação medida na rua já inclui os motoristas distraídos."
 },
 "ondaI80": {
  "titulo": "Velocidade da onda de freada, rodovia I-80 (EUA, 2005)",
  "descricao": "Velocidade com que a onda de freada anda para trás, contra o sentido dos carros. A mediana e a faixa (do menor ao maior valor) vêm dos pares de trechos medidos; por período, a mediana de cada um.",
  "unidade": "km/h",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "ESTIMATIVA",
  "conta": "Conta do projeto sobre as trajetórias (analises/ngsim_ondas.py e analises/ngsim_alvos_estrada.py); os valores altos vêm de pares de trechos com pouca variação",
  "fonte": {
   "texto": "U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), 13/04/2005; licença CC BY-SA 3.0",
   "link": "https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj"
  },
  "data": "10/12/2026",
  "arquivo": "docs/dados/ngsim.md",
  "resumo": {
   "mediana": 22,
   "menor": 15,
   "maior": 54,
   "pares": 45,
   "porPeriodo": [
    {
     "minutos": 17,
     "kmh": 21.6,
     "ondas": 22
    },
    {
     "minutos": 32,
     "kmh": 21.6,
     "ondas": 23
    }
   ]
  },
  "limites": "um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. A aceleração do NGSIM tem ruído conhecido; por isso o tempo de reação usa só freadas claras e é uma aproximação. Não é o Brasil."
 },
 "ondaI24": {
  "titulo": "Velocidade da frente de onda, rodovia I-24 (EUA, 2022)",
  "descricao": "Velocidade das frentes de onda que andam mais de 0,5 milha, para trás, contra o sentido dos carros.",
  "unidade": "km/h",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "SÓ TRECHO",
  "conta": "Faixa publicada pelos autores, convertida de mph para km/h na nota de pesquisa",
  "fonte": {
   "texto": "Ji et al., \"Scalable analysis of stop-and-go waves: Representation, measurements and insights\", TR Part C (DOI 10.1016/j.trc.2025.105385; arXiv 2409.00326 v3). Dados: 6 manhãs do I-24 MOTION (22/11 e de 28/11 a 02/12/2022, depois do MegaVanderTest).",
   "link": "https://arxiv.org/html/2409.00326v3"
  },
  "data": "15/12/2026",
  "arquivo": "research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md",
  "resumo": {
   "de": 16.6,
   "ate": 22.0
  },
  "ressalva": "A nota registra CONFIRMADO (resumo), lido por resumo automático, e pede conferir no PDF antes de citar. Até lá, fica como SÓ TRECHO."
 },
 "quaseParamI80": {
  "titulo": "Carros que quase param, rodovia I-80 (EUA, 2005)",
  "descricao": "Fração dos carros que cruzam o trecho inteiro (cerca de 480 m) e, depois de passar de 30 km/h, caem abaixo de 5 km/h. Velocidade suavizada em 1 s. Densidade em carros por km; velocidade média em km/h.",
  "unidade": "fração",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "ESTIMATIVA",
  "conta": "Conta do projeto sobre as trajetórias (analises/ngsim_alvos_estrada.py); é o alvo da calibração da estrada",
  "fonte": {
   "texto": "NGSIM I-80, Emeryville (EUA), 13/04/2005, faixa 3; U.S. DOT, CC BY-SA 3.0. RUA REAL.",
   "link": "https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj"
  },
  "data": "15/12/2026",
  "arquivo": "docs/dados/ngsim-alvos-estrada.json",
  "valores": [
   {
    "minutos": 17,
    "fracao": 0.241,
    "carros": 212,
    "densidade": 43.4,
    "velocidadeMedia": 27.1
   },
   {
    "minutos": 32,
    "fracao": 0.325,
    "carros": 357,
    "densidade": 56.7,
    "velocidadeMedia": 17.6
   }
  ],
  "limites": "um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. A aceleração do NGSIM tem ruído conhecido; por isso o tempo de reação usa só freadas claras e é uma aproximação. Não é o Brasil."
 },
 "batidasPrf": {
  "titulo": "Batidas traseiras nas rodovias federais (Brasil e Espírito Santo, 2024 e 2025)",
  "descricao": "Acidentes registrados pela PRF cujo tipo é colisão traseira; parte do total de acidentes, mortos e feridos nessas batidas.",
  "unidade": "acidentes",
  "tipo": "medido",
  "evidencia": "RUA REAL",
  "marcacao": "ESTIMATIVA",
  "conta": "Contagem do projeto sobre os arquivos da PRF (analises/prf_acidentes.py)",
  "fonte": {
   "texto": "PRF, dados abertos da PRF, acidentes agrupados por ocorrência, anos 2024, 2025; registros de 2024-01-01 a 2025-12-31.",
   "link": "https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf"
  },
  "data": "10/12/2026",
  "arquivo": "docs/dados/prf.md",
  "resumo": {
   "brasil": {
    "acidentes": 145731,
    "mortosTodos": 12206,
    "traseiras": 28328,
    "parte": 0.194,
    "mortos": 1318,
    "feridos": 32567
   },
   "es": {
    "acidentes": 5037,
    "mortosTodos": 337,
    "traseiras": 907,
    "parte": 0.18,
    "mortos": 34,
    "feridos": 1118
   }
  },
  "ressalva": "A causa é a que o policial registrou no local. Um acidente tem uma causa principal no arquivo, e as categorias mudam de nome entre anos. Isto mostra o tamanho do problema, não prova que um aviso evitaria cada caso. É registro policial, não medição de trânsito."
 }
});
