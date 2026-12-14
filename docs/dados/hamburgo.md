## Atraso do dado aberto de semáforo de Hamburgo (medido em 11/12/2026)

Fonte: Freie und Hansestadt Hamburg, API OGC SensorThings `https://tld.iot.hamburg.de/v1.1` e MQTT em `tld.iot.hamburg.de:1883`. Licença: Datenlizenz Deutschland Namensnennung 2.0 (`dl-de/by-2-0`), conferida no registro GDI-DE em 11/12/2026. Script: `analises/atraso_hamburgo.js` (testes em `simulador/atraso-hamburgo.test.js`). Dados brutos em `D:\Temp\tempo-fantasma\hamburgo`, fora do Git.

**Pergunta (tarefa 6):** quanto tempo passa entre a troca do sinal e a mensagem chegar a um celular? Se passar de cerca de 1 s, o aviso "o sinal abriu" pela nuvem come o ganho de 1,1 a 1,3 s por carro (nota 18).

**Como medi.** Assinei por MQTT 200 grupos de sinal (`primary_signal`, os 200 de menor id) por 10 minutos, das 22:43 às 22:53 de Hamburgo (21:43 a 21:53 UTC). Para cada mensagem: atraso no servidor = `resultTime` − `phenomenonTime`; atraso na chegada = instante em que a mensagem chegou aqui (relógio corrigido por SNTP e contado pelo contador monotônico do processo) − `phenomenonTime`. A correção do relógio no início e no fim diferiu em 0,001 s. Também li as últimas 40 observações de cada sinal pela API (histórico).

### Resultado (CONFIRMADO, teste próprio; uma janela de 10 min)

| Medida | Valor |
|---|---|
| Sinais que mandaram alguma troca em 10 min | 112 de 200 |
| Mensagens que chegaram com mais de 10 s de atraso | 38% (1.447 de 3.780) |
| Atraso dessas mensagens atrasadas | mediana 2.088 s (cerca de 35 min) |
| Sinais com mais da metade das trocas atrasadas assim | 36 de 112 |
| Atraso na chegada das demais (até 10 s): mediana | 2,03 s |
| Idem: 10% mais rápidas / 90% | 0,95 s / 6,2 s |
| Idem: chegaram em até 1 s / 1,5 s / 2 s / 3 s | 18% / 25% / 47% / 82% |
| Trocas para verde (até 10 s): mediana | 2,01 s (730 trocas) |
| Sinais "na hora" com mediana própria até 1 s / 1,5 s / 2 s | 5 / 15 / 38 de 76 |
| Parte da rede (servidor até aqui, no Brasil) | mediana 0,11 s |
| Histórico pela API (5.914 observações): atrasadas | 31,5%, mesmo padrão de cerca de 34 min |

**Onde está o atraso.** Quase todo entre o controlador e o servidor da cidade (mediana 1,9 s). A internet até o Brasil soma só 0,11 s. **CONFIRMADO (teste próprio)**.

**Resolução de 1 s.** `phenomenonTime` vem em segundos inteiros. Se a cidade trunca o horário, a troca real aconteceu até 1 s depois do carimbo, e o atraso real é até 1 s menor. No melhor caso, a mediana das mensagens na hora cai para cerca de 1,0 s e 47% chegam em até 1 s. **INFERÊNCIA** (não achei a regra de arredondamento).

**Vermelho-amarelo.** Na Alemanha, o verde vem depois de uma fase vermelho-amarelo. Em 1.386 das 2.746 trocas para verde vistas, havia vermelho-amarelo logo antes, e ele durou 1 s em 97% delas (2 s nas outras). Disparar o aviso no vermelho-amarelo ganha cerca de 1 s. Assim, a mensagem chegaria, na mediana, cerca de 1 s depois do verde (entre 0 e 1 s, pela resolução acima). **CONFIRMADO (teste próprio)** para a duração; o uso no aviso é **INFERÊNCIA**. O Brasil não tem fase vermelho-amarelo (CTB: verde, amarelo, vermelho), então isso não se aplica aqui.

### Veredito para a tarefa 6

**Passa de 1 s.** Na mediana, o dado de Hamburgo chega cerca de 2 s depois da troca, e 38% das mensagens chegam cerca de 35 min depois. Como regra geral, o aviso "o sinal abriu" pela nuvem **não serve** com este dado. **INFERÊNCIA**, apoiada na medição.

Pode servir só num caso restrito, que **ainda não foi testado**: sinais escolhidos um a um, com atraso medido baixo (15 de 76 tinham mediana de até 1,5 s), aviso disparado no vermelho-amarelo e sinal fora da lista quando atrasar (nota 21, redundância 1). **HIPÓTESE**.

Para a Serra e o Brasil: o atraso nasce no controlador e no servidor, não na rede. O edital precisa exigir um atraso máximo do estado publicado (por exemplo, menos de 0,5 s do controlador até a saída) e um carimbo de tempo com décimos de segundo. **INFERÊNCIA**.

### Limites

- Foram 10 minutos à noite (22:43 a 22:53 local), num só dia. De dia, com mais tráfego, pode ser diferente.
- A amostra são os 200 menores ids, não um sorteio. 88 deles não mandaram nada (à noite, alguns sinais ficam apagados ou piscando).
- O cálculo supõe o relógio do controlador certo. Um relógio adiantado faria o atraso parecer menor.
- O broker MQTT fecha a conexão com muitas assinaturas. Usei uma conexão para cada 10 sinais, e 4 das 20 caíram antes do fim (os dados até a queda foram usados).
- O endereço MQTT certo é `tld.iot.hamburg.de`. `iot.hamburg.de`, citado na nota 18, recusa a assinatura (SUBACK 0x80).

### Para repetir

```
node analises/atraso_hamburgo.js --segundos 600 --sinais 200
```

Próximo passo sugerido: repetir de dia (8h e 17h de Hamburgo, 4h e 13h de Brasília) e listar os sinais com atraso baixo e estável.
