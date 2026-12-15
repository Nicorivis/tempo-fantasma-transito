# Avenida do dia a dia: resultados da simulação

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

Gerado por `node simulador/experimentos-avenida.js`. Não edite à mão.

Cada número é a média de 20 dias simulados, cada um com 5 min para a avenida encher e 1 hora medida. As comparações usam os mesmos carros, motoristas e horários. Entre parênteses, o intervalo de 95%: se ele inclui o zero, a tabela diz "sem diferença clara".

## O dia comum

800 m, duas faixas por sentido, três semáforos, 600 carros por hora por faixa, 55 ônibus por hora em cada sentido, todos os problemas ligados e sem ajuda.

| Medida | Média |
|---|---|
| Viagem (s) | 138,89 |
| Paradas por carro | 1,66 |
| Freadas fortes por 100 carros | 0,60 |
| Veículos por hora | 2517 |
| Passagens no vermelho, por mil | 4,44 |
| Viagem no sentido da onda verde (s) | 109,2 |
| Viagem no outro sentido (s) | 168,4 |
| Viagem dos ônibus (s) | 172,1 |

A viagem média muda de 132,8 a 151,7 s conforme o dia sorteado. Encostões em todos os cenários: 0.

## Quanto cada problema custa

Dia comum menos o mesmo dia sem o problema. Os problemas se misturam: a soma das linhas não dá o total.

| Problema | Custo por viagem | |
|---|---|---|
| Ônibus parando na faixa | +10,3 s (de 8,5 a 12,1) |  |
| Cada um decide de um jeito no amarelo | −0,6 s (de −1,8 a 0,6) | sem diferença clara |
| Troca de faixa | sem isso, a rua não dá conta em 9 de 20 dias | |
| Carros entrando e saindo pelas ruas laterais | −2,1 s (de −3,2 a −0,9) |  |
| Motoristas distraídos | +3,1 s (de 2,7 a 3,6) |  |

"A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora medida, ou que algum carro não conseguiu sair no prazo. O limite de 1 min é escolha do projeto. Trocar de faixa não é um custo: é o que deixa o carro contornar o ônibus parado.

No amarelo, a comparação é com todos usando o mesmo limite, de 3,75 s até a linha. Assim ela mede só a diferença entre as pessoas. Com outro comparador (todos param se dá para frear com até 3,0 m/s²), o resultado muda: veja a seção "Se as escolhas sem fonte fossem outras".

## O que cada problema muda na segurança

| Problema | Freadas fortes por 100 carros | Passagens no vermelho, por mil |
|---|---|---|
| Ônibus parando na faixa | sem diferença clara | sem diferença clara |
| Cada um decide de um jeito no amarelo | de 0,18 para 0,60 | de 0,86 para 4,44 |
| Carros entrando e saindo pelas ruas laterais | sem diferença clara | de 3,75 para 4,44 |
| Motoristas distraídos | sem diferença clara | sem diferença clara |

## Quanto a ajuda muda

Mesmo dia com ajuda menos o dia comum. Número negativo é viagem mais curta. É o caso ideal: o aviso chega na hora, e o carro conectado também anda mais perto do da frente sozinho (automação). A seção seguinte mostra o aviso com 2 s de atraso e o conectado só com a informação.

| Ajuda | Mudança na viagem | |
|---|---|---|
| Aviso do verde em metade dos carros | −1,8 s (de −3,0 a −0,7) |  |
| Metade dos carros conectada | −9,4 s (de −10,3 a −8,6) |  |

**Aviso do verde em metade dos carros**

| Medida | Mudança (95%) | |
|---|---|---|
| Viagem (s) | −1,83 (de −2,96 a −0,69) |  |
| Paradas por carro | −0,03 (de −0,05 a 0,00) |  |
| Freadas fortes por 100 carros | 0,00 (de −0,07 a 0,07) | sem diferença clara |
| Veículos por hora | +2,35 (de −2,60 a 7,30) | sem diferença clara |
| Passagens no vermelho, por mil | −0,09 (de −0,36 a 0,18) | sem diferença clara |

**Metade dos carros conectada**

| Medida | Mudança (95%) | |
|---|---|---|
| Viagem (s) | −9,45 (de −10,30 a −8,60) |  |
| Paradas por carro | −0,13 (de −0,15 a −0,11) |  |
| Freadas fortes por 100 carros | +0,20 (de 0,11 a 0,30) |  |
| Veículos por hora | +3,00 (de −1,39 a 7,39) | sem diferença clara |
| Passagens no vermelho, por mil | −0,06 (de −0,42 a 0,29) | sem diferença clara |

## Se as escolhas sem fonte fossem outras

Cada linha é o cenário menos o dia comum. A tabela de cima vale para 600 carros por hora em cada faixa; de 300 a 700, veja docs/RESULTADOS-NUMEROS.md. A ajuda da tabela de cima é o caso ideal: o aviso chega na hora, e o carro conectado também anda mais perto do da frente sozinho (automação). As duas primeiras linhas abaixo mostram o que sobra sem isso. A terceira mostra que, no amarelo, o resultado depende do comparador.

| Mudança | Na viagem | |
|---|---|---|
| Ônibus parando em baia | −9,2 s (de −10,9 a −7,6) |  |
| Aviso do verde em todos os carros | −3,9 s (de −4,8 a −2,9) |  |
| Todos os carros conectados | −21,7 s (de −23,0 a −20,3) |  |
| Um quarto dos ônibus para no ponto | −5,8 s (de −7,2 a −4,5) |  |
| Todos os ônibus param no ponto | +32,0 s (de 24,8 a 39,2) |  |
| Parada média de 10 s no ponto | −2,7 s (de −3,7 a −1,7) |  |
| Parada média de 30 s no ponto | +8,0 s (de 5,0 a 11,0) |  |
| Todos param, por 30 s em média | com isso, a rua não dá conta em 11 de 20 dias | |
| Aviso do verde em metade dos carros, chegando 2 s depois do verde (mediana de Hamburgo) | −1,1 s (de −1,9 a −0,4) |  |
| Metade dos carros conectada, mas mantendo a distância de um motorista (só a informação, sem automação) | −3,8 s (de −5,0 a −2,5) |  |
| No amarelo, todos param se dá para frear com até 3,0 m/s², em vez de todos com o limite de 3,75 s | +5,1 s (de 3,9 a 6,4) |  |
| Conferência: passo de cálculo de 0,05 s no lugar de 0,1 s | +0,3 s (de −0,8 a 1,3) | sem diferença clara |

## Parece com a rua?

Medidas do dia comum contra o que foi medido em rua. As de troca de faixa foram usadas para ajustar dois parâmetros, em outros sorteios; as outras duas não foram ajustadas.

| Medida | Simulado | Na rua | Dentro? | Fonte |
|---|---|---|---|---|
| Trocas de faixa por km rodado | 0,75 | 0,50 a 0,90 | sim | NGSIM, Peachtree (Atlanta, 2006), medida nossa |
| Parte dos carros que troca de faixa em 450 m | 0,22 | 0,17 a 0,28 | sim | NGSIM, Peachtree (Atlanta, 2006), medida nossa |
| Parte das trocas que vai para a fila menor | 0,45 | 0,70 a 0,90 | **não** | NGSIM, Peachtree (Atlanta, 2006), medida nossa: 51 de 65. Fila contada 4 s antes da troca, nas duas contas |
| Velocidade média na avenida, km/h | 20,76 | 15,00 a 35,00 | sim | Avenida de Fortaleza com duas faixas por sentido, no pico |
| Passagens no vermelho, por mil em cada semáforo | 4,44 | 0,00 a 6,00 | sim | Um cruzamento do Rio, uma hora: 4,8 por mil. Só ordem de grandeza |

## Limites

Sem motos, pedestres, conversão à esquerda, carro em fila dupla, batidas ou quem fecha o cruzamento. A faixa de entrada é sorteada: na rua, quem conhece o caminho foge antes da faixa do ônibus. Quem sai de trás do ônibus parado troca de faixa quase sem andar para a frente; na rua, precisa de mais espaço. A escolha da fila não bate com a medida de rua (tabela acima). Metade dos ônibus parar no ponto é escolha do projeto, sem fonte. A rede de comunicação não falha e todo motorista avisado presta atenção. Nada aqui é medição de trânsito real.
