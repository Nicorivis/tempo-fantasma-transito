# Reações no arranque em Fortaleza (para a opção `reacoes: 'fortaleza'` do semáforo)

Escrito à mão em 15/12/2026, a partir do texto da dissertação. Não é arquivo gerado.

## Fonte

- Pedrosa, W. H. V., "Análise do tempo de resposta dos motoristas na fluidez do tráfego de interseções semaforizadas microssimuladas". Dissertação de mestrado, UFC (Petran). Aprovada em 29/11/2025. [Repositório UFC](https://repositorio.ufc.br/bitstream/riufc/83247/3/2025_dis_whvpedrosa.pdf). O PDF foi lido em 15/12/2026, com o texto tirado por `pdftotext`. A cópia fica fora do Git, em `dados-brutos/fontes/pedrosa/`.
- TR1 é a reação do 1º da fila ao verde. TR é a reação das outras posições ao carro da frente.

## O que o texto diz

| O que | Valor | Onde | Marcação |
|---|---|---|---|
| TR1 de Fontes et al. (2022), Fortaleza | média 1,9 s; desvio padrão 0,9 s; log-normal | Tabela 2, p. 21 ("Resumo dos estudos de tempo de resposta nos últimos 20 anos") | CONFIRMADO (texto) em Pedrosa; o original de Fontes et al. não foi lido |
| TR das outras posições, Fontes et al. (2022) | média 1,5 s; desvio padrão 0,9 s; log-normal | Tabela 2, p. 21 | CONFIRMADO (texto) em Pedrosa; o original não foi lido |
| Origem dos dados de Fontes et al. | vídeos de monitoramento cedidos pela prefeitura de Fortaleza; headway e TR tirados à mão; 996 veículos por hora, 144 pesados | p. 20 | CONFIRMADO (texto) em Pedrosa. RUA REAL |
| Médias usadas nos cenários do próprio Pedrosa | TR1 com média 1,9 s; TR com média 1,5 s (mais 2,0 s e 2,5 s, aumentados de propósito) | Tabelas 3 (p. 27) e 4 (p. 29) | CONFIRMADO (texto). SIMULAÇÃO |
| Ajuste da amostra do próprio Pedrosa | a log-normal foi a única não rejeitada para o TR1 | Tabelas 6 e 7 (p. 33) e texto das p. 33 e 34 | CONFIRMADO (texto) |
| Amostra do próprio Pedrosa | Av. Humberto Monte x Av. Jovita Feitosa, drone em 31/05/2023, 60 min, cruzamento escolhido com poucas motos; TR1: 73 veículos (69 carros); TR: 222 (213 carros); TR anotado quando o operador vê o veículo começar a andar, vídeo revisto a 5 quadros por segundo | p. 23 e 25 | CONFIRMADO (texto). RUA REAL |
| Média, desvio, mediana ou parâmetros da log-normal da amostra do próprio Pedrosa | não estão no texto; só aparecem nos gráficos (Figuras 10 a 13, p. 34 e 35) | — | NÃO ENCONTRADO no texto |

## O que entra no modelo

O modelo usa a log-normal definida pela mediana e pelo sigma (desvio do logaritmo). Esses dois saem da média `m` e do desvio `d` da tabela pelas contas da log-normal:

- sigma = raiz(ln(1 + (d/m)²));
- mediana = m / raiz(1 + (d/m)²).

| Parâmetro (`PARAMETROS_PADRAO.reacaoFortaleza`) | Valor | Conta | Marcação |
|---|---|---|---|
| `mediana` (1º da fila) | 1,72 s | 1,9 / raiz(1 + (0,9/1,9)²) = 1,717 | INFERÊNCIA (conversão) sobre CONFIRMADO (texto) |
| `sigma` (1º da fila) | 0,45 | raiz(ln(1 + (0,9/1,9)²)) = 0,450 | INFERÊNCIA (conversão) |
| `medianaSeguidor` | 1,29 s | 1,5 / raiz(1 + (0,9/1,5)²) = 1,286 | INFERÊNCIA (conversão) |
| `sigmaSeguidor` | 0,55 | raiz(ln(1 + (0,9/1,5)²)) = 0,555 | INFERÊNCIA (conversão) |

A conta supõe que 1,9 s e 0,9 s são a média e o desvio da própria variável, não do logaritmo. A Tabela 2 põe esses números ao lado dos outros estudos, que também dão média e desvio em segundos.

> Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.

## Cuidados antes de usar em tela ou em número

- **Dois números de Fortaleza, um medido de segunda mão.** Os valores vêm de Fontes et al. (2022), lidos na tabela de Pedrosa. A amostra do próprio Pedrosa (73 + 222) não tem os números no texto.
- **Distração contada duas vezes.** A reação medida na rua já inclui quem estava distraído. A opção troca só a reação do humano, e o modelo continua sorteando 17% de distraídos por cima.
  - Medido na rua (Fontes et al. 2022, em Pedrosa, Tabela 2): reação do 1º da fila de 1,9 s. CONFIRMADO (texto) em Pedrosa.
  - Simulação (sementes 1 a 200, fila de 60, verde de 30 s; rodada de 15/12/2026, conferida de novo por `simulador/reacoes-fortaleza-doc.test.js`): largada média do 1º da fila em 2,42 s com distraídos e em 1,86 s sem eles.
  - **INFERÊNCIA**: para comparar com a rua, rodar Fortaleza com `fracaoDistraidos: 0`.
- **Limiar de percepção por cima da reação dos seguintes.** O modelo só começa a contar a reação depois que o carro da frente anda 0,5 m ou passa de 0,3 m/s.
  - Medido na rua (Fontes et al. 2022, em Pedrosa, Tabela 2): reação das outras posições de 1,5 s. CONFIRMADO (texto) em Pedrosa.
  - Simulação (mesma rodada): intervalo médio entre as partidas do 2º ao 10º em 1,81 s.
- Como no resto do simulador, o número que sai com esta opção é simulação, não medição.
