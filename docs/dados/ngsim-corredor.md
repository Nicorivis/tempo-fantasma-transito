# Corredor de semáforos medido em trajetórias reais (NGSIM: Lankershim e Peachtree)

**RUA REAL.** Gerado por `analises/ngsim_corredor.py`. Não edite à mão. Fonte, licença e regras de parada: as mesmas de `docs/dados/ngsim-semaforo.md` (NGSIM, USDOT, CC BY-SA 3.0, acesso em 11/12/2026).

Pergunta: quem parou num semáforo para de novo no seguinte? Pares de semáforos seguidos na rua principal, sem placa de PARE no meio. Só carros que passam pelas duas linhas na faixa comum (não na baia de conversão).

- **Parou no 1º**: parada (abaixo de 0,5 m/s por 1 s ou mais) nos 150 m antes da linha do 1º.
- **Parou no 2º**: parada entre passar a linha do 1º e passar a do 2º.
- A linha de parada é a borda da zona do cruzamento no NGSIM (aproximação).

## Lankershim Blvd (Los Angeles, 2005)

| Sentido | Par | Distância entre linhas | Carros | Pararam no 1º | Desses, param de novo no 2º | Sem parar no 1º, param no 2º | Tempo entre as linhas (mediana) |
|---|---|---:|---:|---:|---:|---:|---:|
| norte | 1 para 2 | 94 m | 362 | 41 | 66% (27) | 70% (224) | 34,0 s |
| norte | 2 para 3 | 208 m | 584 | 491 | 14% (71) | 35% (33) | 16,0 s |
| norte | 3 para 4 | 139 m | 494 | 66 | 24% (16) | 30% (129) | 11,2 s |
| sul | 2 para 1 | 118 m | 730 | 223 | 4% (9) | 32% (163) | 10,7 s |
| sul | 3 para 2 | 193 m | 1107 | 110 | 48% (53) | 46% (459) | 22,9 s |
| sul | 4 para 3 | 144 m | 1085 | 110 | 4% (4) | 6% (60) | 11,8 s |

**Todos os pares:** 4362 passagens. Quem parou no 1º para de novo no 2º em **17%** das vezes; quem não parou no 1º para no 2º em 32%.

## Peachtree St (Atlanta, 2006)

| Sentido | Par | Distância entre linhas | Carros | Pararam no 1º | Desses, param de novo no 2º | Sem parar no 1º, param no 2º | Tempo entre as linhas (mediana) |
|---|---|---:|---:|---:|---:|---:|---:|
| norte | 10th para 11th | 155 m | 212 | 74 | 1% (1) | 26% (36) | 16,5 s |
| norte | 11th para 12th | 163 m | 278 | 72 | 11% (8) | 63% (130) | 24,6 s |
| sul | 11th para 10th | 166 m | 252 | 136 | 64% (87) | 62% (72) | 65,1 s |
| sul | 12th para 11th | 141 m | 291 | 52 | 73% (38) | 47% (112) | 27,4 s |

**Todos os pares:** 1033 passagens. Quem parou no 1º para de novo no 2º em **40%** das vezes; quem não parou no 1º para no 2º em 50%.

## Peachtree: ciclo e defasagem entre os verdes (arquivos de sinal)

Defasagem = quantos segundos depois do verde da rua de origem abre o verde da rua seguinte, no mesmo sentido (mediana). Quadros de 0,1 s, como nos arquivos de sinal.

| Sentido | Período do arquivo | De | Para | Ciclo | Verde em frente (rua de destino) | Amarelo | Defasagem | Ciclos |
|---|---|---|---|---:|---:|---:|---:|---:|
| NB | 0400-0415 | 10th | 11th | 100,4 s | 41,4 s | 3,2 s | 18,2 s | 15 |
| NB | 0400-0415 | 11th | 12th | 100,1 s | 60,9 s | 3,2 s | 58,6 s | 14 |
| NB | 1245-0100 | 10th | 11th | 95,1 s | 36,4 s | 3,2 s | 92,8 s | 14 |
| NB | 1245-0100 | 11th | 12th | 95,0 s | 56,8 s | 3,2 s | 73,7 s | 14 |
| SB | 0400-0415 | 11th | 10th | 100,1 s | 34,7 s | 3,6 s | 82,3 s | 16 |
| SB | 0400-0415 | 12th | 11th | 100,2 s | 41,4 s | 3,2 s | 41,1 s | 14 |
| SB | 1245-0100 | 11th | 10th | 95,0 s | 26,0 s | 3,6 s | 2,3 s | 16 |
| SB | 1245-0100 | 12th | 11th | 95,4 s | 36,4 s | 3,2 s | 23,0 s | 15 |

## Limites

- Só a rua principal; carros que entram ou saem pelas transversais no meio do par ficam de fora do par.
- A parada no 2º pode ser por fila de outro carro que vira, pedestre ou ônibus, não só pelo vermelho.
- Os arquivos de sinal de Peachtree são lidos como estão; o alinhamento com as trajetórias está em `docs/dados/ngsim-semaforo.md`.
