// Gera docs/dados/corredor.md: o corredor de 3 semáforos em todos os cenários e defasagens, e o modelo
// contra o corredor real de Peachtree (NGSIM), com o tempo dos sinais medido (docs/dados/ngsim-corredor.json).
// Uso (da raiz do projeto): node analises/corredor.js > docs/dados/corredor.md
'use strict';
const CO = require('../simulador/corredor.js');
const J = require('../docs/dados/ngsim-corredor.json');

const R = 100;
const CENARIOS = [
  ['Hoje (ninguém com ajuda)', {}],
  ['Aviso no celular para todos', { fracaoAviso: 1 }],
  ['Proposto: aviso para todos e 1 em cada 4 conectado', { fracaoAviso: 1, fracaoConectados: 0.25 }],
  ['Metade conectados, metade sem ajuda', { fracaoConectados: 0.5 }],
  ['Todos conectados', { fracaoConectados: 1 }],
];
const DEFASAGENS = [
  ['Onda verde (cada verde abre quando a fila chega, a 40 km/h)', 'ondaVerde'],
  ['Todos abrem juntos', 'simultaneo'],
  ['Contra a onda (meio ciclo de diferença)', 'contraOnda'],
];
const br = (x, c) => x.toFixed(c).replace('.', ',');
const pct = (x) => br(100 * x, 0) + '%';

function media(op) {
  let atraso = 0, paradas = 0, deNovo = 0;
  for (let s = 1; s <= R; s++) {
    const r = CO.simularCorredor(Object.assign({ semente: 1000 + s }, op));
    atraso += r.atrasoMedio; paradas += r.paradasPorCarro; deNovo += r.paramDeNovo;
  }
  return { atraso: atraso / R, paradas: paradas / R, deNovo: deNovo / R };
}

const P = CO.PADRAO;
const out = [];
out.push('## Corredor de 3 semáforos');
out.push('');
out.push(`Gerado por \`node analises/corredor.js\` em ${new Date().toISOString().slice(0, 10)}. ${CO.AVISO}`);
out.push('');
out.push(`Fila de ${P.N} carros parada no 1º semáforo; semáforos a ${P.sinais[1].x - P.sinais[0].x} m um do outro; ciclo de ${P.sinais[0].ciclo} s, verde de ${P.sinais[0].verde} s e amarelo de ${P.sinais[0].amarelo} s em todos. ${R} filas sorteadas por linha. Atraso = tempo para passar o 3º semáforo menos o tempo andando a 50 km/h, média dos ${P.N} carros. Geometria e tempos: ESCOLHA DO PROJETO.`);
out.push('');
out.push('| Defasagem | Cenário | Atraso médio por carro | Paradas depois do 1º semáforo, por carro | Quem parou num semáforo para de novo no seguinte |');
out.push('|---|---|---:|---:|---:|');
const hojePorDef = {};
DEFASAGENS.forEach(([nomeD, d]) => {
  CENARIOS.forEach(([nomeC, op], i) => {
    const m = media(Object.assign({ defasagem: d }, op));
    if (i === 0) hojePorDef[d] = m;
    const menos = hojePorDef[d].atraso - m.atraso;
    out.push(`| ${i === 0 ? nomeD : ''} | ${nomeC} | ${br(m.atraso, 0)} s${i === 0 ? '' : ' (−' + br(menos, 0) + ' s)'} | ${br(m.paradas, 2)} | ${pct(m.deNovo)} |`);
  });
});
out.push('');
out.push(`A coordenação dos verdes pesa mais que a ajuda no carro: hoje, com onda verde, o atraso médio é ${br(hojePorDef.ondaVerde.atraso, 0)} s; com todos abrindo juntos, ${br(hojePorDef.simultaneo.atraso, 0)} s. A ajuda soma por cima: com onda verde ela encurta a fila em movimento e menos carros pegam o vermelho do semáforo seguinte. Simulação, não medição.`);
out.push('');

// ---------------------------------------------------------------- contra Peachtree
const CZ = { '10th': 1, '11th': 2, '12th': 3 };
const SN = { NB: 'norte', SB: 'sul' };
const pares = {};
J.peachtreeSinais.forEach((s) => {
  const par = J.locais.peachtree.pares.find((p) => p.sentido === SN[s.sentido] && p.de === CZ[s.de] && p.para === CZ[s.para]);
  if (!par) return;
  const orig = J.peachtreeSinais.find((o) => o.sentido === s.sentido && o.periodo === s.periodo && o.para === s.de);
  const sinais = [
    { x: 0, verde: orig ? orig.verde : s.verde, amarelo: orig ? orig.amarelo : s.amarelo, ciclo: s.ciclo },
    { x: par.distancia, verde: s.verde, amarelo: s.amarelo, ciclo: s.ciclo },
  ];
  let dn = 0;
  for (let k = 1; k <= R; k++) dn += CO.simularCorredor({ semente: 2000 + k, sinais, defasagem: [0, s.defasagem], N: 20, duracao: 250 }).paramDeNovo;
  const chave = `${s.sentido} ${s.de} ${s.para}`;
  pares[chave] = pares[chave] || { par, s, modelos: [], origemMedida: !!orig };
  pares[chave].modelos.push({ periodo: s.periodo, defasagem: s.defasagem, ciclo: s.ciclo, deNovo: dn / R });
});
out.push('### O modelo contra o corredor real de Peachtree St (Atlanta, NGSIM)');
out.push('');
out.push('Mesma distância entre as linhas e o mesmo ciclo, verde, amarelo e defasagem dos arquivos de sinal (docs/dados/ngsim-corredor.md), para cada período gravado (12h45 e 16h00). Modelo: fila de 20 carros no 1º semáforo, só humanos, ' + R + ' sorteios. Real: carros na faixa comum que pararam no 1º semáforo do par, os dois períodos juntos.');
out.push('');
out.push('| Sentido | Par | Distância | Defasagem (12h45 / 16h00) | Param de novo: modelo (12h45 / 16h00) | Param de novo: real |');
out.push('|---|---|---:|---:|---:|---:|');
let somaReal = 0, somaMod = 0, somaPeso = 0;
Object.values(pares).forEach(({ par, s, modelos }) => {
  const m = modelos.sort((a, b) => a.periodo < b.periodo ? -1 : 1); // 0400 antes de 1245 no texto; reordena
  const por = {};
  m.forEach((x) => { por[x.periodo] = x; });
  const a = por['1245-0100'], b = por['0400-0415'];
  const mediaMod = m.reduce((t, x) => t + x.deNovo, 0) / m.length;
  const real = par.paramDeNovo / par.pararamNo1;
  somaReal += par.paramDeNovo; somaMod += mediaMod * par.pararamNo1; somaPeso += par.pararamNo1;
  out.push(`| ${SN[s.sentido]} | ${s.de} para ${s.para} | ${br(par.distancia, 0)} m | ${a ? br(a.defasagem, 0) : '—'} s / ${b ? br(b.defasagem, 0) : '—'} s | ${a ? pct(a.deNovo) : '—'} / ${b ? pct(b.deNovo) : '—'} | ${pct(real)} (${par.paramDeNovo} de ${par.pararamNo1}) |`);
});
out.push('');
out.push(`**Todos os pares (pesados pelos carros reais):** modelo ${pct(somaMod / somaPeso)}, real ${pct(somaReal / somaPeso)}. O modelo acerta a direção (no sentido sul quem para num semáforo para de novo no seguinte muito mais que no norte), mas exagera no norte. Na rua há carros que viram, que entram pelas transversais e filas de várias faixas; o modelo tem uma faixa e só a fila que saiu junto. Comparação, não calibração.`);
out.push('');
out.push('Lankershim Blvd não tem os tempos de sinal nos anexos baixáveis: fica só a medição (quem parou num semáforo para de novo no seguinte em ' + pct(J.locais.lankershim.paramDeNovo) + ' das vezes; Peachtree, ' + pct(J.locais.peachtree.paramDeNovo) + ').');
console.log(out.join('\n'));
