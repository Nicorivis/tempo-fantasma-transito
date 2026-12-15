# Tempo fantasma no trânsito

Quando o sinal abre, cada motorista espera o da frente andar para então reagir. Na estrada, uma freada
vira onda e para a fila sem motivo aparente. Este projeto mede esse atraso em dados públicos e simula
o que muda quando a informação chega antes: o aviso de que o sinal abriu e carros conectados.

**Ver online, sem instalar nada:** https://nicorivis.github.io/tempo-fantasma-transito/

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

Na estrada (40 carros, o primeiro freia forte), hoje 37 de 39 carros chegam a parar; com aviso para
todos e 1 em cada 4 conectado, nenhum para. Números do simulador, não medição.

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
de sinal reais de Peachtree o modelo dá 61%: acerta qual sentido para mais, mas exagera.

**Na avenida do dia a dia** (`avenida.html`): 800 m com duas faixas por sentido, três semáforos, ônibus no
ponto, ruas laterais, trocas de faixa, distraídos e a escolha de cada um no amarelo; 600 carros por faixa,
20 dias (`docs/RESULTADOS-AVENIDA.md`). O ônibus parando na faixa custa +10,3 s por viagem. Sem trocar de
faixa, a rua não dá conta em 9 de 20 dias. Aviso em metade dos carros: −1,8 s, e só −1,1 s se o aviso chegar
2 s depois do verde. Metade conectada: −9,4 s, mas só −3,8 s sem a automação de andar mais perto do da frente.
Ou seja: boa parte do ganho dos conectados vem da automação, não da informação.

**Os números de cada situação** (`numeros.html`, `docs/RESULTADOS-NUMEROS.md`): semáforo, cruzamento,
corredor, estrada e avenida, de 0% a 100% de carros com aviso ou conectados, com intervalo de 95% e um texto
sobre quando a ajuda não adianta. No cruzamento, sair mais rápido aumenta o risco com quem avança o vermelho.

**Onde isso não vale:** num engarrafamento de cidade, quem segura a fila é a falta de espaço depois do
cruzamento, não a reação. Com a rua da frente cheia (`Rua da frente: Cheia` na página do semáforo), passam
8 carros por verde em todos os cenários: o aviso e os conectados não ajudam a vazão, e os últimos a entrar
param em cima do cruzamento e travam a outra via. Aí o que ajuda é a rede de semáforos (coordenação,
semáforo adaptativo, não entrar no cruzamento sem saída).

Contra dados reais:

- **Rodovia I-80 (NGSIM):** a onda de freada anda para trás a 22 km/h (mediana medida); o modelo dá
  17 km/h sem ter sido ajustado para isso.
- **Semáforos de Atlanta e Los Angeles (NGSIM):** a tela `camera.html` redesenha filas reais de cima, ao
  lado da mesma fila no simulador, com motoristas ajustados a cada fila.
- **Acidentes (PRF, Infosiga SP, França, Alemanha, Reino Unido, EUA):** painel em `docs/painel/`.

O sistema estudado nunca manda avançar: ele só avisa o que já aconteceu, e o motorista decide.

## O que tem aqui

- `simulador/`: páginas que abrem no navegador, sem instalar nada. Comece por `simulador/tudo.html`:
  simulação e cronômetro numa página só, no celular e no computador.
  - `nucleo.js`: o modelo (IDM com tempos de reação medidos em estudos de rua).
  - `camera.html`: filas reais do NGSIM, redesenhadas de cima, ao lado do simulado.
  - `duas-vias.html`: cruzamento com a outra via e quem avança o vermelho.
  - `pico.html`: quanto tempo se perde em semáforo no horário de pico, hoje e com ajuda.
  - `corredor.html` e `corredor.js`: 3 semáforos seguidos, com e sem coordenação.
  - `avenida.html` e `avenida.js`: avenida de duas faixas com ônibus, ruas laterais e trocas de faixa.
  - `numeros.html`: as estatísticas de cada situação, com gráfico e tabelas.
- `analises/`: scripts que leem bases públicas e geram `docs/dados/`.
- `docs/painel/index.html`: painel com os dados reais.

## Rodar

Abra as páginas por um servidor local (algumas carregam arquivos `.js` da mesma pasta):

```
python -m http.server 8000
```

e abra `http://localhost:8000/`.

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

## Licenças

Código: MIT (`LICENSE`). Dados de terceiros: veja `DADOS.md`; alguns arquivos derivados seguem licença própria.
