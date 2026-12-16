# Tempo fantasma no trânsito

Quando o sinal abre, cada motorista espera o da frente andar para então reagir. Na estrada cheia, pequenas
freadas viram uma onda que para a fila sem motivo aparente. Este projeto mede esse atraso em dados públicos e simula
o que muda quando a informação chega antes: o aviso de que o sinal abriu e carros conectados.

**Ver online, sem instalar nada:** https://nicorivis.github.io/tempo-fantasma-transito/ (abre o artigo)

- O artigo, com as cenas e os números: https://nicorivis.github.io/tempo-fantasma-transito/simulador/artigo.html
- As fontes de cada dado, com a marcação de evidência: https://nicorivis.github.io/tempo-fantasma-transito/simulador/fontes.html
- Simulação e cronômetro numa página só: https://nicorivis.github.io/tempo-fantasma-transito/simulador/tudo.html

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

## O que o modelo mostra

Fila de 20 carros, 30 s de verde, 17% dos motoristas distraídos (`docs/dados/cenarios.md`):

| Cenário | Carros que passam por verde (média) | O 10º da fila sai aos |
|---|---:|---:|
| Hoje | 14,5 | 12,5 s |
| Aviso para todos e 1 em cada 4 carros conectado | 15,6 | 10,1 s |
| Todos conectados | 20,0 (a fila inteira; 24,0 com fila de 40) | 0,5 s |

O aviso aqui é o caso ideal: chega na hora. No dado aberto dos semáforos de Hamburgo, a mensagem chegou uns
2 s depois da troca do sinal (`docs/dados/hamburgo.md`). Com esse atraso, o ganho do aviso para todos cai de
+0,5 para +0,2 carro por verde (`docs/dados/cenarios.md`).

**Na estrada** (`estrada.html`): trânsito denso que trava sozinho. São 100 carros numa pista circular de uma
faixa, e nada cruza a pista: as freadas nascem dos erros de estimativa e da demora de cada motorista
(modelo HDM, 200 sorteios, `docs/dados/cenarios.md`). "Quase parar" é ir de mais de 30 km/h a menos de
5 km/h num trecho de 480 m (o que se vê na I-80 de quem cruza o trecho filmado). Hoje, quase param 7,0%
no trânsito pesado (52 carros/km) e 26,4% no muito pesado (62 carros/km); com metade dos carros
conectados, 0,0% nos dois. Esse anel é otimista com os conectados, porque o conectado não erra a
estimativa: nos modelos que o projeto rodou, o ganho variou de 6 a 63 pontos, e com o modelo de Gipps e
perturbações tiradas da I-80 foi de só 6,9 pontos.
O aviso no celular dispara pela queda de velocidade à frente, como os alertas de fim de fila de
verdade, e só 21% dos alertados reagem (estimativa de um estudo com caminhões nos EUA). Com metade
dos carros com o app, as quase paradas caem 0,9 ponto no pesado e 2,0 no muito pesado. O aviso
antigo, que esperava a freada forte de um carro, quase nunca disparava no trânsito denso.
Números do simulador, não medição.

**No horário de pico** (`pico.html`): você chega no vermelho com 20 a 40 carros à frente (média), em 8
semáforos assim na ida, ida e volta, 250 dias por ano, ciclo de 90 s (valores escolhidos para dar escala):

| Cenário | Carros por hora na faixa | Parado em semáforo por dia | Por ano |
|---|---:|---:|---:|
| Hoje | 577 | 59 min | 244 h |
| Aviso para todos e 1 em cada 4 conectado | 625 (+8%) | 55 min | 229 h (15 h a menos; de 4 a 45 h conforme a fila) |
| Todos conectados | 960 (+66%) | 39 min | 163 h (82 h a menos; de 29 a 113 h) |
| Rua da frente cheia, qualquer cenário | 320 | 97 a 98 min | 406 a 409 h |

**Num corredor** (`corredor.html`): 3 semáforos a 200 m, fila de 30 carros, ciclo de 90 s, verde de 30 s.
Atraso médio por carro para passar os três (100 filas, `docs/dados/corredor.md`):

| Semáforos | Hoje | Aviso para todos e 1 em cada 4 conectado | Todos conectados |
|---|---:|---:|---:|
| Coordenados (onda verde) | 78 s | 68 s | 47 s |
| Sem coordenação (abrem juntos) | 153 s | 138 s | 112 s |

Coordenar os semáforos pesa mais que a ajuda no carro; a ajuda soma por cima. Na rua (NGSIM), quem parou
num semáforo parou de novo no seguinte em 17% das vezes em Lankershim e 40% em Peachtree; com os tempos
de sinal reais de Peachtree o modelo dá 61%: acerta qual sentido para mais, mas exagera. O número continua
certo para o modelo de uma faixa. O exagero vem sobretudo da fila: o modelo põe 20 carros parados numa faixa,
e na rua as filas por faixa em Peachtree são curtas. Com a fila medida por faixa, o real separado por período
e a avenida de duas faixas com as entradas e saídas pelas transversais, o modelo chega perto da rua sem mexer
em nenhum parâmetro de motorista, e dois pares do sul ainda ficam longe (passo a passo em `docs/dados/corredor-peachtree.md`;
INFERÊNCIA, simulação contra rua; a parte de cada passo depende da ordem dos passos).

**Na avenida do dia a dia** (`avenida.html`): 800 m com duas faixas por sentido, três semáforos, ônibus no
ponto, ruas laterais, trocas de faixa, distraídos e a escolha de cada um no amarelo; 600 carros por faixa,
20 dias (`docs/RESULTADOS-AVENIDA.md`). O ônibus parando na faixa custa +10,3 s por viagem. Sem trocar de
faixa, a rua não dá conta em 9 de 20 dias. Aviso em metade dos carros: −1,8 s, e só −1,1 s se o aviso chegar
2 s depois do verde. Metade conectada: −9,4 s, mas só −3,8 s sem a automação de andar mais perto do da frente.
Em Os números e no artigo, com outros sorteios: −10,0 s e −4,4 s. Nas duas rodadas, mais da metade do ganho
dos conectados vem da automação de andar mais perto, não da informação.

**Os números de cada situação** (`numeros.html`, `docs/RESULTADOS-NUMEROS.md`): semáforo, cruzamento,
corredor, estrada e avenida, de 0% a 100% de carros com aviso ou conectados, com intervalo de 95% e um texto
sobre quando a ajuda não adianta. No cruzamento, sair mais rápido aumenta o risco com quem avança o vermelho.

**O que trava o trânsito** (`causas.html`): números de estudos publicados, nenhum do simulador, em pizzas
(só partes de um mesmo todo) e barras, cada um com fonte e marcação. Na rodovia I-880, na Califórnia, um
modelo estatístico sobre medição de rua pôs 47,4% do atraso na demanda acima da capacidade (CONFIRMADO
(texto)). O tempo fantasma é uma fatia pequena desse todo.

**Muitos ramos** (`ramos.html`) e **Na rotatória** (`rotatoria.html`): por que a geometria multiplica a
espera (200 sorteios por cenário, `docs/RESULTADOS-CRUZAMENTOS.md`; ESTIMATIVA, simulação deste modelo).
Com semáforo, o atraso médio por carro vai de 109,4 s com 4 ramos a 224,9 s com 6, com mais carros chegando
no total. Com esse fluxo o cruzamento satura no modelo: o atraso cresce com o tempo medido (10 min), e só a
comparação entre cenários com a mesma duração vale. Na rotatória de uma
faixa, a viagem leva 18,1 s sem vizinhos e 32,1 s com semáforos e PARE colados nas saídas; com eles a 100 m,
30,5 s. Só os colados param o anel: 0,93 min parado em 15 min medidos. A rotatória é inspirada num trevo de
Cachoeiro de Itapemirim (ES), sem copiar o desenho. Quando metade dos que saem não dá seta, quem espera
desperdiça 63 brechas em 15 min: esse efeito é HIPÓTESE do modelo, sem medição de campo.

**Fila dupla** (`fila-dupla.html`) e **No gargalo** (`gargalo.html`): dois gargalos que o tempo fantasma
não cria, mas pode piorar. Na fila dupla, uma van de entrega fica parada a hora toda na faixa da direita, perto
do semáforo ou no meio da quadra, e uma parte dos motoristas entra no cruzamento sem esperar espaço do outro
lado; quando a fila volta até a caixa, eles param no meio dela, e quem cruza espera. A rua que cruza é uma fila sem quadra: a cena não tem o travamento em grade de uma
rede de ruas e subestima o pior caso. No gargalo de rodovia, quando a fila se forma, passam menos carros por
hora (queda de capacidade medida em rodovias de fora, CONFIRMADO (resumo)); o modelo (`gargalo.js`) aplica essa
queda, não a faz nascer. A tela mostra o teto teórico: quanto a fila no pico encolheria se a queda sumisse
inteira, e nenhum teste de rua chegou a esse teto com informação ao motorista; a "metade da queda" é só um "e se" (NÃO ENCONTRADO). Os
números das duas cenas são do modelo, não medição, e ficam em `docs/RESULTADOS-GARGALOS.md` (ESTIMATIVA,
simulação deste modelo).

**Semáforo que se ajusta** (`sinal-ajusta.html`): a avenida de duas faixas, com a rua que cruza em cada
cruzamento, compara o tempo fixo de hoje com o semáforo que se ajusta (atuado), coordenado com a onda verde ou
isolado, cada um sem ajuda, com o aviso do verde e com o aviso mais um em cada quatro carros conectado.
O aviso encurta a largada de quem já está parado; o atuado corta o verde que fica aberto para uma rua vazia enquanto a outra espera: um não exclui o
outro. O aviso só conta o que já aconteceu (o verde abriu), sem prever o verde. O atuado do modelo é a forma
mais simples, com um laço virtual que conta carros num trecho fixo, sem placa, rosto nem rota; os sistemas de
rede (SCATS, SCOOT) fazem mais, e na rua as avaliações independentes do adaptativo dão ganhos bem menores que os
de quem vende, com casos de piora (INFERÊNCIA sobre as fontes). No modelo, o ganho do atuado sai grande porque o
tempo fixo de base não foi reajustado para a demanda da rua que cruza (INFERÊNCIA). Os números são do modelo,
não medição, e ficam em `docs/RESULTADOS-SINAL-AJUSTA.md` (ESTIMATIVA, simulação deste modelo), gerados por
`experimentos-sinal-ajusta.js` em `sinal-ajusta-resultados.js`.

**Onde isso não vale:** num engarrafamento de cidade, quem segura a fila é a falta de espaço depois do
cruzamento, não a reação. Com a rua da frente cheia (`Rua da frente: Cheia` na página do semáforo), passam
8 carros por verde em todos os cenários: o aviso e os conectados não ajudam a vazão, e os últimos a entrar
param em cima do cruzamento e travam a outra via. Aí o que ajuda é a rede de semáforos (coordenação,
semáforo adaptativo, não entrar no cruzamento sem saída).

Contra dados reais:

- **Rodovia I-80 (NGSIM):** medida com o mesmo método nos dois, a onda de freada anda para trás a 21,6 km/h
  na I-80 e no modelo da estrada, e as distâncias entre carros batem. A fração que quase para chega perto
  da medida no trânsito muito pesado (26,4% no modelo contra 32,5% na I-80), mas não no pesado (7,0%
  contra 24,1%), com a velocidade da I-80 suavizada em 1 s. A densidade não bate: o modelo usa 52 e 62
  carros por km, e a I-80 tinha 43,4 e 56,7 (`docs/dados/cenarios.md`).
- **Semáforos de Atlanta e Los Angeles (NGSIM):** a tela `camera.html` redesenha filas reais de cima, ao
  lado da mesma fila no simulador, com motoristas ajustados a cada fila.
- **Acidentes (PRF, Infosiga SP, França, Alemanha, Reino Unido, EUA):** painel em `docs/painel/`.

O sistema estudado nunca manda avançar: ele só avisa o que já aconteceu, e o motorista decide.

## O que tem aqui

- `simulador/`: páginas que abrem no navegador, sem instalar nada. Comece por `simulador/artigo.html`:
  o artigo, com mini-cenas e os números de cada situação.
  - `fontes.html`: todas as referências, com link, data de acesso e marcação de evidência.
  - `tudo.html`: simulação e cronômetro numa página só, no celular e no computador.
  - `nucleo.js`: o modelo (IDM com tempos de reação medidos em estudos de rua).
  - `camera.html`: filas reais do NGSIM, redesenhadas de cima, ao lado do simulado.
  - `duas-vias.html`: cruzamento com a outra via e quem avança o vermelho.
  - `pico.html`: quanto tempo se perde em semáforo no horário de pico, hoje e com ajuda.
  - `corredor.html` e `corredor.js`: 3 semáforos seguidos, com e sem coordenação.
  - `sinal-ajusta.html`: a avenida de duas faixas com a rua que cruza, tempo fixo contra o semáforo que se
    ajusta (atuado), com e sem o aviso do verde (opções `corredor` e `controle` de `avenida.js`, desligadas por
    padrão; números em `sinal-ajusta-resultados.js`, gerados por `experimentos-sinal-ajusta.js`).
  - `avenida.html` e `avenida.js`: avenida de duas faixas com ônibus, ruas laterais e trocas de faixa.
  - `fila-dupla.html`: a mesma avenida com uma van em fila dupla e quem para no meio do cruzamento (opções de
    `avenida.js`, desligadas por padrão).
  - `estrada.html` e `estrada.js`: trânsito denso que trava sozinho numa pista circular (modelo HDM).
  - `gargalo.html` e `gargalo.js`: gargalo de rodovia com queda de capacidade, num modelo de fila carro a carro.
  - `numeros.html`: as estatísticas de cada situação, com gráfico e tabelas.
  - `causas.html`: o que mais trava o trânsito, segundo estudos publicados (dados em `causas-dados.js`).
  - `ramos.html` e `ramos.js`: cruzamento de 4 ou 6 ramos, com PARE ou semáforo.
  - `rotatoria.html` e `rotatoria.js`: rotatória com vizinhos colados nas saídas e a falta de seta.
- `analises/`: scripts que leem bases públicas e geram `docs/dados/`.
- `docs/painel/index.html`: painel com os dados reais.

## Rodar

Abra as páginas por um servidor local (algumas carregam arquivos `.js` da mesma pasta):

```
python -m http.server 8000
```

e abra `http://localhost:8000/` (leva ao artigo).

Testes do modelo:

```
node --test simulador/*.test.js
```

Os scripts de `analises/` esperam as bases baixadas numa pasta `dados-brutos/` (fora do Git). Cada script diz
de onde baixar.

## Limites

O modelo é calibrado com medições publicadas, mas o ajuste fino é escolha do projeto. Cada número no código
traz a origem e a marcação (medido em rua, só trecho, estimativa, hipótese). Nada aqui é laudo nem medição
oficial.

Quando um comentário ou um arquivo gerado cita "desenho, decisão N" (ou "desenho, risco N"), é o documento de
desenho interno de cada etapa, que não está neste repositório.

## Licenças

Código: MIT (`LICENSE`). Dados de terceiros: veja `DADOS.md`; alguns arquivos derivados seguem licença própria.
