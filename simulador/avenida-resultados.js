// Gerado por node simulador/experimentos-avenida.js. Não edite à mão.
// Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.
(function (raiz, dados) {
  if (typeof module === 'object' && module.exports) module.exports = dados;
  else raiz.AvenidaResultados = dados;
})(typeof self !== 'undefined' ? self : this, {
 "aviso": "Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.",
 "sementes": 20,
 "primeiraSemente": 1000,
 "parametros": {
  "comprimentoVia": 800,
  "centros": [
   200,
   400,
   600
  ],
  "larguraCruzamento": 14,
  "semaforo": {
   "verde": 45,
   "amarelo": 4,
   "vermelhoGeral": 1.5,
   "ciclo": 90
  },
  "porFaixa": 600,
  "intervaloMinimo": 2,
  "velocidade": {
   "media": 13.055555555555555,
   "desvio": 1.9444444444444446,
   "minimo": 8.333333333333334,
   "maximo": 18.055555555555557
  },
  "velocidadeOnibus": {
   "media": 11.666666666666668,
   "desvio": 1.3888888888888888
  },
  "amarelo": {
   "media": 3.75,
   "escala": 0.592,
   "minimo": 2,
   "maximo": 5.5,
   "freioMaximo": 4.4,
   "freioTranquilo": 3
  },
  "reacaoAmarelo": {
   "carro": 1.1,
   "onibus": 1.3,
   "desvio": 0.25,
   "minimo": 0.6,
   "maximo": 2
  },
  "freioAmarelo": {
   "carro": 2.8,
   "onibus": 2.5,
   "desvio": 0.52,
   "minimo": 1.5,
   "maximo": 4.4
  },
  "troca": {
   "cortesia": 0.5,
   "ganhoMinimo": 1.4,
   "freioSeguro": 4,
   "fatorT": 0.6,
   "voltaDoT": 10,
   "folgaFrente": 2.5,
   "folgaAtras": 4.5,
   "zonaProibida": 30,
   "espera": 5,
   "duracao": 3,
   "velocidadeMinima": 1.3888888888888888,
   "bonusFila": 1,
   "olharFila": 100
  },
  "saida": {
   "fracao": 0.08,
   "avisoAntes": 150,
   "velocidade": 5.555555555555555,
   "alivio": 1,
   "alivioAte": 3
  },
  "onibus": {
   "porHora": 55,
   "comprimento": 12,
   "a": 1,
   "b": 1.5,
   "fracaoPara": 0.5,
   "tempoMedio": 15,
   "cv": 0.6,
   "minimo": 5,
   "maximo": 60
  },
  "ponto": {
   "cruzamento": 1,
   "recuo": 30,
   "brechaBaia": 7,
   "esperaBaia": 30
  },
  "cruzamentoLivre": {
   "velocidade": 3,
   "sobra": 1.5,
   "olhar": 60
  },
  "paradaAbaixoDe": 0.5,
  "paradaMinima": 1,
  "freadaForte": {
   "limite": 3.2,
   "duracao": 0.6
  },
  "aquecimento": 300,
  "medido": 3600,
  "limiteExtra": 1800,
  "dt": 0.1
 },
 "primeiroDia": {
  "viagem": 133.822,
  "saturou": false
 },
 "base": {
  "viagem": 138.89,
  "paradas": 1.656,
  "freadasPor100": 0.603,
  "passaramPorHora": 2516.7,
  "vermelhoPorMil": 4.438,
  "saturou": 0,
  "encostou": 0,
  "menorViagem": 132.8,
  "maiorViagem": 151.7,
  "sentidos": [
   109.2,
   168.4
  ],
  "onibus": 172.1
 },
 "problemas": [
  {
   "chave": "onibus",
   "nome": "Ônibus parando na faixa",
   "saturou": 0,
   "dif": 10.31,
   "de": 8.54,
   "ate": 12.08,
   "claro": true,
   "medidas": {
    "viagem": {
     "dif": 10.31,
     "de": 8.54,
     "ate": 12.08,
     "claro": true
    },
    "paradas": {
     "dif": 0.26,
     "de": 0.22,
     "ate": 0.31,
     "claro": true
    },
    "freadasPor100": {
     "dif": 0.03,
     "de": -0.05,
     "ate": 0.11,
     "claro": false
    },
    "passaramPorHora": {
     "dif": -5.1,
     "de": -11.39,
     "ate": 1.19,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": -0.17,
     "de": -0.46,
     "ate": 0.11,
     "claro": false
    }
   },
   "valores": {
    "viagem": 128.582,
    "paradas": 1.394,
    "freadasPor100": 0.577,
    "passaramPorHora": 2521.8,
    "vermelhoPorMil": 4.611
   }
  },
  {
   "chave": "amarelo",
   "nome": "Cada um decide de um jeito no amarelo",
   "saturou": 0,
   "dif": -0.63,
   "de": -1.83,
   "ate": 0.58,
   "claro": false,
   "medidas": {
    "viagem": {
     "dif": -0.63,
     "de": -1.83,
     "ate": 0.58,
     "claro": false
    },
    "paradas": {
     "dif": -0.02,
     "de": -0.05,
     "ate": 0.01,
     "claro": false
    },
    "freadasPor100": {
     "dif": 0.43,
     "de": 0.32,
     "ate": 0.53,
     "claro": true
    },
    "passaramPorHora": {
     "dif": -1.05,
     "de": -2.8,
     "ate": 0.7,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": 3.58,
     "de": 3.2,
     "ate": 3.96,
     "claro": true
    }
   },
   "valores": {
    "viagem": 139.518,
    "paradas": 1.672,
    "freadasPor100": 0.177,
    "passaramPorHora": 2517.75,
    "vermelhoPorMil": 0.856
   }
  },
  {
   "chave": "trocas",
   "nome": "Troca de faixa",
   "saturou": 9,
   "dif": null,
   "de": null,
   "ate": null,
   "claro": false,
   "medidas": {
    "viagem": {
     "dif": -75.72,
     "de": -88.67,
     "ate": -62.76,
     "claro": true
    },
    "paradas": {
     "dif": -0.96,
     "de": -1.05,
     "ate": -0.87,
     "claro": true
    },
    "freadasPor100": {
     "dif": 0.06,
     "de": -0.06,
     "ate": 0.19,
     "claro": false
    },
    "passaramPorHora": {
     "dif": 46.1,
     "de": 35.43,
     "ate": 56.77,
     "claro": true
    },
    "vermelhoPorMil": {
     "dif": 0.18,
     "de": -0.19,
     "ate": 0.55,
     "claro": false
    }
   },
   "valores": {
    "viagem": 214.608,
    "paradas": 2.615,
    "freadasPor100": 0.541,
    "passaramPorHora": 2470.6,
    "vermelhoPorMil": 4.256
   }
  },
  {
   "chave": "laterais",
   "nome": "Carros entrando e saindo pelas ruas laterais",
   "saturou": 0,
   "dif": -2.07,
   "de": -3.24,
   "ate": -0.9,
   "claro": true,
   "medidas": {
    "viagem": {
     "dif": -2.07,
     "de": -3.24,
     "ate": -0.9,
     "claro": true
    },
    "paradas": {
     "dif": -0.03,
     "de": -0.06,
     "ate": 0,
     "claro": true
    },
    "freadasPor100": {
     "dif": -0.01,
     "de": -0.14,
     "ate": 0.12,
     "claro": false
    },
    "passaramPorHora": {
     "dif": 12.65,
     "de": -1.74,
     "ate": 27.04,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": 0.69,
     "de": 0.35,
     "ate": 1.03,
     "claro": true
    }
   },
   "valores": {
    "viagem": 140.961,
    "paradas": 1.686,
    "freadasPor100": 0.614,
    "passaramPorHora": 2504.05,
    "vermelhoPorMil": 3.745
   }
  },
  {
   "chave": "distraidos",
   "nome": "Motoristas distraídos",
   "saturou": 0,
   "dif": 3.14,
   "de": 2.67,
   "ate": 3.61,
   "claro": true,
   "medidas": {
    "viagem": {
     "dif": 3.14,
     "de": 2.67,
     "ate": 3.61,
     "claro": true
    },
    "paradas": {
     "dif": 0.05,
     "de": 0.05,
     "ate": 0.06,
     "claro": true
    },
    "freadasPor100": {
     "dif": -0.01,
     "de": -0.09,
     "ate": 0.07,
     "claro": false
    },
    "passaramPorHora": {
     "dif": -1.8,
     "de": -4.87,
     "ate": 1.27,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": -0.23,
     "de": -0.56,
     "ate": 0.11,
     "claro": false
    }
   },
   "valores": {
    "viagem": 135.752,
    "paradas": 1.602,
    "freadasPor100": 0.611,
    "passaramPorHora": 2518.5,
    "vermelhoPorMil": 4.664
   }
  }
 ],
 "ajudas": [
  {
   "chave": "aviso",
   "nome": "Aviso do verde em metade dos carros",
   "saturou": 0,
   "dif": -1.83,
   "de": -2.96,
   "ate": -0.69,
   "claro": true,
   "medidas": {
    "viagem": {
     "dif": -1.83,
     "de": -2.96,
     "ate": -0.69,
     "claro": true
    },
    "paradas": {
     "dif": -0.03,
     "de": -0.05,
     "ate": 0,
     "claro": true
    },
    "freadasPor100": {
     "dif": 0,
     "de": -0.07,
     "ate": 0.07,
     "claro": false
    },
    "passaramPorHora": {
     "dif": 2.35,
     "de": -2.6,
     "ate": 7.3,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": -0.09,
     "de": -0.36,
     "ate": 0.18,
     "claro": false
    }
   },
   "valores": {
    "viagem": 137.063,
    "paradas": 1.629,
    "freadasPor100": 0.605,
    "passaramPorHora": 2519.05,
    "vermelhoPorMil": 4.351
   }
  },
  {
   "chave": "conectados",
   "nome": "Metade dos carros conectada",
   "saturou": 0,
   "dif": -9.45,
   "de": -10.3,
   "ate": -8.6,
   "claro": true,
   "medidas": {
    "viagem": {
     "dif": -9.45,
     "de": -10.3,
     "ate": -8.6,
     "claro": true
    },
    "paradas": {
     "dif": -0.13,
     "de": -0.15,
     "ate": -0.11,
     "claro": true
    },
    "freadasPor100": {
     "dif": 0.2,
     "de": 0.11,
     "ate": 0.3,
     "claro": true
    },
    "passaramPorHora": {
     "dif": 3,
     "de": -1.39,
     "ate": 7.39,
     "claro": false
    },
    "vermelhoPorMil": {
     "dif": -0.06,
     "de": -0.42,
     "ate": 0.29,
     "claro": false
    }
   },
   "valores": {
    "viagem": 129.442,
    "paradas": 1.526,
    "freadasPor100": 0.806,
    "passaramPorHora": 2519.7,
    "vermelhoPorMil": 4.373
   }
  }
 ],
 "outros": [
  {
   "chave": "baia",
   "nome": "Ônibus parando em baia",
   "saturou": 0,
   "dif": -9.21,
   "de": -10.86,
   "ate": -7.56,
   "claro": true
  },
  {
   "chave": "avisoTodos",
   "nome": "Aviso do verde em todos os carros",
   "saturou": 0,
   "dif": -3.88,
   "de": -4.82,
   "ate": -2.93,
   "claro": true
  },
  {
   "chave": "conectadosTodos",
   "nome": "Todos os carros conectados",
   "saturou": 0,
   "dif": -21.67,
   "de": -23.03,
   "ate": -20.31,
   "claro": true
  },
  {
   "chave": "para25",
   "nome": "Um quarto dos ônibus para no ponto",
   "saturou": 0,
   "dif": -5.83,
   "de": -7.2,
   "ate": -4.46,
   "claro": true
  },
  {
   "chave": "para100",
   "nome": "Todos os ônibus param no ponto",
   "saturou": 0,
   "dif": 32,
   "de": 24.8,
   "ate": 39.2,
   "claro": true
  },
  {
   "chave": "tempo10",
   "nome": "Parada média de 10 s no ponto",
   "saturou": 0,
   "dif": -2.68,
   "de": -3.66,
   "ate": -1.7,
   "claro": true
  },
  {
   "chave": "tempo30",
   "nome": "Parada média de 30 s no ponto",
   "saturou": 0,
   "dif": 8,
   "de": 5.03,
   "ate": 10.97,
   "claro": true
  },
  {
   "chave": "para100tempo30",
   "nome": "Todos param, por 30 s em média",
   "saturou": 11,
   "dif": null,
   "de": null,
   "ate": null,
   "claro": false
  },
  {
   "chave": "avisoAtraso2",
   "nome": "Aviso do verde em metade dos carros, chegando 2 s depois do verde (mediana de Hamburgo)",
   "saturou": 0,
   "dif": -1.15,
   "de": -1.9,
   "ate": -0.4,
   "claro": true
  },
  {
   "chave": "conectadosSoInfo",
   "nome": "Metade dos carros conectada, mas mantendo a distância de um motorista (só a informação, sem automação)",
   "saturou": 0,
   "dif": -3.75,
   "de": -4.96,
   "ate": -2.53,
   "claro": true
  },
  {
   "chave": "amareloFreio",
   "nome": "No amarelo, todos param se dá para frear com até 3,0 m/s², em vez de todos com o limite de 3,75 s",
   "saturou": 0,
   "dif": 5.14,
   "de": 3.85,
   "ate": 6.44,
   "claro": true
  },
  {
   "chave": "passoMenor",
   "nome": "Conferência: passo de cálculo de 0,05 s no lugar de 0,1 s",
   "saturou": 0,
   "dif": 0.27,
   "de": -0.8,
   "ate": 1.34,
   "claro": false
  }
 ],
 "encostou": 0,
 "conferencia": [
  {
   "nome": "Trocas de faixa por km rodado",
   "valor": 0.753,
   "min": 0.5,
   "max": 0.9,
   "fonte": "NGSIM, Peachtree (Atlanta, 2006), medida nossa",
   "dentro": true
  },
  {
   "nome": "Parte dos carros que troca de faixa em 450 m",
   "valor": 0.22,
   "min": 0.17,
   "max": 0.28,
   "fonte": "NGSIM, Peachtree (Atlanta, 2006), medida nossa",
   "dentro": true
  },
  {
   "nome": "Parte das trocas que vai para a fila menor",
   "valor": 0.45,
   "min": 0.7,
   "max": 0.9,
   "fonte": "NGSIM, Peachtree (Atlanta, 2006), medida nossa: 51 de 65. Fila contada 4 s antes da troca, nas duas contas",
   "dentro": false
  },
  {
   "nome": "Velocidade média na avenida, km/h",
   "valor": 20.763,
   "min": 15,
   "max": 35,
   "fonte": "Avenida de Fortaleza com duas faixas por sentido, no pico",
   "dentro": true
  },
  {
   "nome": "Passagens no vermelho, por mil em cada semáforo",
   "valor": 4.438,
   "min": 0,
   "max": 6,
   "fonte": "Um cruzamento do Rio, uma hora: 4,8 por mil. Só ordem de grandeza",
   "dentro": true
  }
 ]
});
