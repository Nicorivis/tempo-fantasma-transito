// Gera docs/dados/cenarios.md: todos os cenários nas duas cenas, com 200 sorteios, e a comparação
// do modelo da estrada com o que foi medido na I-80 (docs/dados/ngsim.md).
// Uso (da raiz do projeto): node analises/cenarios.js > docs/dados/cenarios.md
'use strict';
const TF = require('../simulador/nucleo.js');
const E = require('../simulador/estrada.js');

const CENARIOS = [
  ['Hoje (ninguém com ajuda)', {}],
  ['Aviso no celular para todos', { fracaoAviso: 1 }],
  ['Proposto: aviso para todos e 1 em cada 4 conectado', { fracaoAviso: 1, fracaoConectados: 0.25 }],
  ['Metade conectados, metade sem ajuda', { fracaoConectados: 0.5 }],
  ['Todos conectados', { fracaoConectados: 1 }],
];
const R = 200;

function br(x, casas) { return x.toFixed(casas).replace('.', ','); }
function quantil(v, p) { const s = v.slice().sort((a, b) => a - b); return s[Math.floor(p * (s.length - 1))]; }

function semaforo(op) {
  const cruz = [], dec = [];
  for (let s = 1; s <= R; s++) {
    const r = TF.simularSemaforo(Object.assign({ semente: 1000 + s, N: 20, amostrarCada: 0 }, op));
    cruz.push(r.cruzaram);
    if (r.atrasoLargada10 !== null) dec.push(r.atrasoLargada10);
  }
  return { cruz, dec };
}

function estrada(op) {
  const par = [], atr = [], vmin = [];
  for (let s = 1; s <= R; s++) {
    const r = E.compararComSemEvento(Object.assign({ semente: s }, op));
    par.push(r.paradas); atr.push(r.atrasoTotal / r.carrosMedidos); vmin.push(r.menorVelocidade * 3.6);
  }
  return { par, atr, vmin };
}

// Velocidade da onda no modelo: para cada carro, onde e quando ele chega à menor velocidade.
function ondaDoModelo(semente) {
  const s = E.criarEstrada({ semente });
  const N = s.carros.length;
  const menor = s.carros.map(() => ({ v: Infinity, t: 0, x: 0 }));
  while (!s.terminou()) {
    s.passo();
    s.carros.forEach((c, i) => { if (c.v < menor[i].v) menor[i] = { v: c.v, t: s.t, x: c.x }; });
  }
  // inclinação entre o 5º e o 25º carro: (x2 - x1) / (t2 - t1)
  const a = menor[5], b = menor[25];
  return -((b.x - a.x) / (b.t - a.t)) * 3.6;
}

const media = v => v.reduce((a, b) => a + b, 0) / v.length;
const out = [];
out.push('## Todos os cenários, nas duas cenas');
out.push('');
out.push('Gerado por `node analises/cenarios.js` em ' + new Date().toISOString().slice(0, 10) + '. ' + TF.AVISO);
out.push('');
out.push('### Semáforo: fila de 20 carros, 30 s de verde, ' + br(100 * TF.PARAMETROS_PADRAO.distracao.fracao, 0) + '% de motoristas no celular');
out.push('');
out.push('| Cenário | Carros que passam por verde (média) | 8 de cada 10 filas | O 10º da fila sai aos (média) |');
out.push('|---|---:|---:|---:|');
const base = semaforo({});
CENARIOS.forEach(([nome, op]) => {
  const r = semaforo(op);
  const ganho = media(r.cruz) - media(base.cruz);
  out.push(`| ${nome} | ${br(media(r.cruz), 1)}${ganho > 0.05 ? ' (+' + br(ganho, 1) + ')' : ''} | ${quantil(r.cruz, 0.1)} a ${quantil(r.cruz, 0.9)} | ${br(media(r.dec), 1)} s |`);
});
out.push('');
const longa = (op) => media(semaforo(Object.assign({}, op, { N: 40 })).cruz);
const hojeLonga = longa({}), todosLonga = longa({ fracaoConectados: 1 });
out.push(`Com todos conectados a fila de 20 carros passa inteira (teto da fila). Com 40 carros, sem teto, passam ${br(todosLonga, 1)} contra ${br(hojeLonga, 1)} de hoje (+${br(100 * (todosLonga / hojeLonga - 1), 0)}%).`);
out.push('');
const tarde = media(semaforo({ fracaoAviso: 1, atrasoAviso: 2 }).cruz) - media(base.cruz);
out.push(`O aviso desta tabela é o caso ideal: chega na hora. Se ele só avisa o verde e chega 2 s depois, como a mediana medida em Hamburgo (docs/dados/hamburgo.md), o ganho do aviso para todos cai para +${br(tarde, 1)} carro por verde.`);
out.push('');
const RC = TF.PARAMETROS_PADRAO.ruaCheia;
out.push(`### Semáforo com a rua da frente cheia (engarrafamento de cidade): o fim da fila da frente a ${br(RC.espaco, 0)} m da linha, andando a ${br(RC.velocidade * 3.6, 1)} km/h`);
out.push('');
out.push('| Cenário | Carros que passam por verde (média) | 8 de cada 10 filas | Com a rua livre (média) |');
out.push('|---|---:|---:|---:|');
const baseCheia = semaforo({ ruaCheia: true });
CENARIOS.forEach(([nome, op]) => {
  const r = semaforo(Object.assign({ ruaCheia: true }, op));
  const livre = semaforo(op);
  const ganho = media(r.cruz) - media(baseCheia.cruz);
  out.push(`| ${nome} | ${br(media(r.cruz), 1)}${Math.abs(ganho) > 0.05 ? ' (' + (ganho > 0 ? '+' : '') + br(ganho, 1) + ')' : ''} | ${quantil(r.cruz, 0.1)} a ${quantil(r.cruz, 0.9)} | ${br(media(livre.cruz), 1)} |`);
});
out.push('');
out.push('Quando a rua da frente está cheia, quem segura a fila é a falta de espaço, não a reação: o aviso e os conectados não aumentam quantos carros passam. A fila da frente é simplificada (anda sempre na mesma velocidade). ESCOLHA DO PROJETO.');
out.push('');
const PQ = TF.PARAMETROS_PADRAO.pico;
const SV = TF.PARAMETROS_PADRAO.semaforo;
out.push(`### Horário de pico: você chega no começo do vermelho com ${PQ.carrosAFrente - PQ.margem} a ${PQ.carrosAFrente + PQ.margem} carros à frente (média), ${PQ.sinais} semáforos assim na ida, ida e volta, ${PQ.diasPorAno} dias por ano`);
out.push('');
out.push(`Ciclo de ${PQ.ciclo} s (verde ${SV.verde} s, amarelo ${SV.amarelo} s). Fila simulada de ${PQ.N} carros, ${PQ.sorteios} sorteios por cenário. Cada ciclo repete a mesma largada. Os números são a média das filas de ${PQ.carrosAFrente - PQ.margem} a ${PQ.carrosAFrente + PQ.margem} carros, porque com uma fila exata a conta anda aos saltos. Ciclo, fila, semáforos e dias: ESCOLHA DO PROJETO, para dar escala.`);
out.push('');
out.push('| Rua da frente | Cenário | Carros por hora na faixa | Espera por semáforo | Por dia | Por ano | A menos que hoje, por ano | Conforme a fila |');
out.push('|---|---|---:|---:|---:|---:|---:|---:|');
[false, true].forEach((cheia) => {
  let hoje = null;
  CENARIOS.forEach(([nome, op]) => {
    const r = TF.tempoNoPicoMedio({ cenario: op, ruaCheia: cheia });
    if (!hoje) hoje = r;
    const menos = hoje.horasPorAno - r.horasPorAno;
    const dif = r.porFila.map((x, i) => hoje.porFila[i].horasPorAno - x.horasPorAno);
    const cap = 100 * (r.carrosPorHora / hoje.carrosPorHora - 1);
    out.push(`| ${cheia ? 'Cheia' : 'Livre'} | ${nome} | ${br(r.carrosPorHora, 0)}${r === hoje ? '' : ' (' + (cap >= 0 ? '+' : '') + br(cap, 0) + '%)'} | ${br(r.esperaPorSinal / 60, 1)} min | ${br(r.minutosPorDia, 0)} min | ${br(r.horasPorAno, 0)} h | ${r === hoje ? '' : br(menos, 0) + ' h'} | ${r === hoje ? '' : br(Math.min(...dif), 0) + ' a ' + br(Math.max(...dif), 0) + ' h'} |`);
  });
});
out.push('');
out.push('A conta anda aos saltos: um carro a mais na fila pode custar um ciclo inteiro. Por isso o ganho com uma fila exata varia muito (última coluna), e a tabela usa a média. Com a rua da frente cheia, a ajuda quase não devolve tempo. Simulação, não medição.');
out.push('');
out.push('### Estrada: 40 carros a 54 km/h, o primeiro freia forte por um animal (de 54 para 11 km/h)');
out.push('');
out.push('| Cenário | Carros que param (média, de 39) | Atraso médio por carro | Menor velocidade na fila (média) |');
out.push('|---|---:|---:|---:|');
CENARIOS.forEach(([nome, op]) => {
  const r = estrada(op);
  out.push(`| ${nome} | ${br(media(r.par), 1)} | ${br(media(r.atr), 1)} s | ${br(media(r.vmin), 1)} km/h |`);
});
out.push('');
const ondas = [];
for (let s = 1; s <= 20; s++) ondas.push(ondaDoModelo(s));
out.push('### O modelo da estrada contra a rodovia real (I-80)');
out.push('');
out.push('| O que | Medido na I-80 (NGSIM) | No modelo ("Hoje") |');
out.push('|---|---:|---:|');
out.push(`| Velocidade da onda de freada, para trás | mediana 22 km/h | ${br(media(ondas), 0)} km/h (média de 20 sorteios) |`);
out.push(`| Tempo até o de trás começar a frear | mediana 1,0 s | mediana ${br(E.PADRAO.reacao.mediana, 1)} s (parâmetro de entrada) |`);
out.push('');
out.push('O tempo de reação do modelo foi escolhido antes de medir a I-80 e bateu com ela; a velocidade da onda é um resultado do modelo, não um ajuste.');
console.log(out.join('\n'));
