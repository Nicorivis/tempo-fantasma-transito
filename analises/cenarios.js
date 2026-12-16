// Gera docs/dados/cenarios.md: todos os cenários nas duas cenas, com 200 sorteios, e a comparação
// do modelo da estrada (HDM em anel, trânsito denso que trava sozinho) com o que foi medido na I-80
// (docs/dados/ngsim.md e docs/dados/ngsim-alvos-estrada.json).
// Uso (da raiz do projeto): node analises/cenarios.js [processos] > docs/dados/cenarios.md
// A estrada roda em paralelo (cerca de 0,3 s por sorteio); o resto, num processo só.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Worker, isMainThread, parentPort } = require('node:worker_threads');
const TF = require('../simulador/nucleo.js');
const E = require('../simulador/estrada.js');
// Decisão de 15/12/2026: um só conjunto de sorteios da estrada para todas as telas e textos. A estrada roda nas mesmas
// sementes de "Os números" (simulador/experimentos-numeros.js) e os textos citam o arquivo gerado por ele.
const NUM = require('../simulador/experimentos-numeros.js');
const R_ESTRADA = NUM.CENAS.find((c) => c.chave === 'estrada').dias;

const CENARIOS = [
  ['Hoje (ninguém com ajuda)', {}],
  ['Aviso no celular para todos', { fracaoAviso: 1 }],
  ['Proposto: aviso para todos e 1 em cada 4 conectado', { fracaoAviso: 1, fracaoConectados: 0.25 }],
  ['Metade conectados, metade sem ajuda', { fracaoConectados: 0.5 }],
  ['Todos conectados', { fracaoConectados: 1 }],
];
const R = 200;
// Artigo vivo (15/12/2026, Tarefa 4): no semáforo, contra o mesmo "hoje", as reações de Fortaleza, motos e autônomos
// sem conexão, com as opções de "Os números" (simulador/experimentos-numeros.js).
const opNum = (k) => NUM.AJUDAS.find((a) => a[0] === k)[2];
const SEMAFORO_PROPRIOS = [
  ['Reações medidas em Fortaleza', opNum('fortaleza')],
  ['Reações medidas em Fortaleza, sem sortear distraídos (a reação medida já os inclui)', Object.assign({ fracaoDistraidos: 0 }, opNum('fortaleza'))],
  ['30% de motos na fila', opNum('motos30')],
  ['Metade autônomos sem conexão', opNum('autonomos50')]
];

// negativos com o sinal de menos (U+2212), como em docs/RESULTADOS-NUMEROS.md
function br(x, casas) { return x.toFixed(casas).replace('.', ',').replace('-', '−'); }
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

// Estrada: um sorteio do anel, só com o que o relatório usa.
function estradaUm({ periodo, op, semente }) {
  const r = E.simular(Object.assign({ semente, periodo, semHistorico: true }, op));
  return { quase: r.quase, vEspaco: r.vEspaco, vazao: r.vazao, onda: r.onda, vCelulas: r.vCelulas, quartis: r.quartisDistancia, batidas: r.batidas, menorEspaco: r.menorEspaco, noLimite: r.vezesNoLimite };
}

// Roda todos os sorteios da estrada em paralelo. Devolve { 'periodo|cenario': [resultado por semente] }.
function rodarEstrada(processos) {
  const tarefas = [];
  Object.keys(E.PERIODOS).forEach((periodo) => CENARIOS_ESTRADA.forEach(([nome, op]) => {
    for (let i = 0; i < R_ESTRADA; i++) tarefas.push({ periodo, nome, op, semente: NUM.PRIMEIRA + i, i });
  }));
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename);
      const dar = () => { if (prox < tarefas.length) w.postMessage(tarefas[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        (saida[`${t.periodo}|${t.nome}`] = saida[`${t.periodo}|${t.nome}`] || [])[t.i] = r;
        if (++feitas % 400 === 0) process.stderr.write(`estrada ${feitas}/${tarefas.length}\n`);
        dar();
        if (feitas === tarefas.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

// Na estrada rodam todos os cenários (o aviso dispara pela queda de velocidade à frente desde 15/12/2026) e, depois,
// os próprios dela, com tudo o que simulador/estrada.js define (gatilho do aviso, ACC).
const daEstrada = (k) => { const c = Object.assign({}, E.CENARIOS[k]); delete c.nome; return c; };
const CENARIOS_ESTRADA = CENARIOS.concat([
  ['Aviso no celular para metade (queda de velocidade à frente)', daEstrada('aviso50')],
  ['Aviso antigo para metade (freada forte de um carro)', daEstrada('avisoFreada50')],
  ...[1, 2, 5, 10].map((p) => [`${p}% conectados`, daEstrada(`conectados${p}`)]),
  ['Metade com ACC de fábrica', daEstrada('acc50')]
]);

const media = v => v.reduce((a, b) => a + b, 0) / v.length;
const out = [];
async function principal() {
const est = await rodarEstrada(Number(process.argv[2]) || Math.max(1, os.cpus().length - 1));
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
SEMAFORO_PROPRIOS.forEach(([nome, op]) => {
  const r = semaforo(op);
  const ganho = media(r.cruz) - media(base.cruz);
  out.push(`| ${nome} | ${br(media(r.cruz), 1)}${Math.abs(ganho) > 0.05 ? ' (' + (ganho > 0 ? '+' : '') + br(ganho, 1) + ')' : ''} | ${quantil(r.cruz, 0.1)} a ${quantil(r.cruz, 0.9)} | ${br(media(r.dec), 1)} s |`);
});
out.push('');
out.push(`As últimas linhas não são ajudas: mudam quem está na fila, contra o mesmo "Hoje". Fortaleza troca só a reação do motorista pela medida em Fortaleza (Fontes et al. 2022, na Tabela 2 de Pedrosa, UFC, 2025; CONFIRMADO (texto) em Pedrosa; docs/dados/reacoes-fortaleza.md). A reação medida já inclui quem estava distraído; sem sortear distraídos a mais, a conta não pesa a distração duas vezes. 30% de motos: fração ESCOLHA DO PROJETO; cada moto à frente soma de 0,3 a 0,7 s à partida de quem vem atrás (Torquato et al., ANPET, 2020; CONFIRMADO (texto)) e ocupa ${String(TF.PARAMETROS_PADRAO.moto.comprimento).replace('.', ',')} m (ESCOLHA DO PROJETO). Autônomos sem conexão (a fração de 50% é ESCOLHA DO PROJETO): só sensor, com as reações medidas dos robotáxis Waymo (Wang et al., TRR 2023; CONFIRMADO (texto) as reações e os 5,2 m parado; o resto é ESCOLHA DO PROJETO). Com motos, a coluna conta motos e carros.`);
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
estradaMd(est);
console.log(out.join('\n'));
}

const ALVOS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'ngsim-alvos-estrada.json'), 'utf8'));
const MIN = (v) => v.reduce((a, b) => Math.min(a, b), Infinity);

// Estrada: os cenários e a comparação do anel com a I-80.
// O arquivo gerado por simulador/experimentos-numeros.js, com as mesmas sementes (os textos citam a faixa dele).
function numerosGerados() {
  const RES = require('../simulador/numeros-resultados.js');
  if (RES.primeiraSemente !== NUM.PRIMEIRA || RES.cenas.estrada.dias !== R_ESTRADA) throw new Error('rode antes: node simulador/experimentos-numeros.js');
  return RES.cenas.estrada;
}

function estradaMd(est) {
  const P = E.PADRAO, per = Object.keys(E.PERIODOS), NE = numerosGerados(), f = NE.faixaEntreModelos;
  out.push(`### Estrada: trânsito denso que trava sozinho (${P.N} carros numa pista circular de uma faixa, ${P.mede / 60} min medidos depois de ${P.aquece / 60} min)`);
  out.push('');
  out.push('Nada cruza a pista: as freadas nascem dos erros de estimativa e da demora de cada motorista (modelo HDM de Treiber, Kesting e Helbing, 2006; `simulador/estrada.js`). "Quase para" é passar de mais de 30 km/h a menos de 5 km/h num trecho de ' + P.trecho + ' m (o que se vê, na I-80, de quem cruza o trecho filmado), contado por passagem completa. A velocidade é a média de todos os carros no espaço; a vazão é a densidade vezes essa velocidade.');
  out.push('');
  out.push('| Densidade | Cenário | Quase param (média) | 8 de cada 10 sorteios | Velocidade no espaço | Vazão | Onda de freada, para trás |');
  out.push('|---|---|---:|---:|---:|---:|---:|');
  per.forEach((p) => {
    const PE = E.PERIODOS[p];
    CENARIOS_ESTRADA.forEach(([nome, op]) => {
      const rot = `| ${PE.nome} (${PE.densidade} carros/km) | ${nome} |`;
      // arredonda como "Os números" (duas casas antes de mostrar uma), para dar o mesmo texto
      const r2 = (x) => Math.round(x * 100) / 100;
      const rs = est[`${p}|${nome}`], q = NUM.resumo(rs.map((r) => 100 * r.quase)), ondas = rs.map((r) => r.onda).filter((o) => o !== null);
      out.push(`${rot} ${br(r2(q.media), 1)}% | ${br(r2(q.p10), 1)}% a ${br(r2(q.p90), 1)}% | ${br(r2(media(rs.map((r) => r.vEspaco))), 1)} km/h | ${br(media(rs.map((r) => r.vazao)), 0)} carros/h | ${op.fracaoConectados ? 'não se aplica' : br(media(ondas), 1) + ' km/h'} |`);
    });
  });
  out.push('');
  out.push(`${R_ESTRADA} sorteios por linha (sementes ${NUM.PRIMEIRA} a ${NUM.PRIMEIRA + R_ESTRADA - 1}, as mesmas da tela "Os números"), os mesmos em todos os cenários. O aviso no celular dispara pela queda de velocidade à frente, como os alertas de fim de fila de verdade, e só ${br(100 * P.aviso.adesao, 0)}% dos alertados reagem (ESTIMATIVA, Purdue/Drivewyze 2025; ORIGEM em simulador/estrada.js). O aviso antigo disparava com a freada forte de um carro (${br(-P.aviso.limiar, 0)} m/s² ou mais) e quase não dispara no trânsito denso: é o resultado nulo. O ACC de fábrica segue o controle publicado de Gunter et al.; a regra de o motorista frear por cima dele é ESCOLHA DO PROJETO, sem fonte, e pesa nos números. Sem onda nos cenários com conectados: o método da onda não serve para eles.`);
  out.push('');
  out.push(`O tamanho do ganho depende do modelo: em modelos diferentes ele variou de ${f.conectados[0]} a ${f.conectados[1]} pontos (conectados) e de ${f.aviso[0]} a ${f.aviso[1]} pontos (aviso) (${f.modelos.length} modelos rodados, 15/12/2026, \`docs/dados/estrada-modelos.md\`; ESTIMATIVA, faixa entre modelos).${f.ressalvaAviso ? ' ' + f.ressalvaAviso : ''}${f.avisosDiferentes ? ' ' + f.avisosDiferentes : ''} Este anel é otimista com os conectados: o carro conectado não erra a estimativa. Com o modelo de Gipps e perturbações tiradas da I-80, os conectados tiraram só 6,9 pontos.`);
  out.push('');
  const ruins = [];
  per.forEach((p) => CENARIOS_ESTRADA.forEach(([nome]) => {
    const rs = est[`${p}|${nome}`], b = rs.filter((r) => r.batidas > 0).length, l = rs.filter((r) => r.noLimite > 0).length;
    if (b || l) ruins.push(`${E.PERIODOS[p].nome}, ${nome}: ${b} com batida e ${l} com freio no limite de ${br(P.freioMaximo, 0)} m/s²`);
  }));
  out.push(`Segurança no modelo (nada segura os carros: batida e freio no limite só são contados). Sorteios com problema, de ${R_ESTRADA}: ${ruins.length ? ruins.join('; ') + '; nos outros, nenhum' : 'nenhum'}. Menor espaço livre entre carros, hoje: ${per.map((p) => E.PERIODOS[p].nome + ' ' + br(MIN(est[p + '|' + CENARIOS[0][0]].map((r) => r.menorEspaco)), 2) + ' m').join(', ')}.`);
  out.push('');
  out.push('### O modelo da estrada contra a rodovia real (I-80)');
  out.push('');
  out.push('Cada densidade do modelo imita um período da I-80 (faixa 3, Emeryville, Califórnia, 13/04/2005; NGSIM, U.S. DOT, CC BY-SA 3.0). Medido na I-80: RUA REAL, nos EUA, não é o Brasil. Modelo: "Hoje", média de ' + R_ESTRADA + ' sorteios. Alvos gerados por `analises/ngsim_alvos_estrada.py` (`docs/dados/ngsim-alvos-estrada.json`).');
  out.push('');
  const A = ALVOS.periodos, hoje = (p) => est[`${p}|${CENARIOS[0][0]}`];
  const col = (f) => per.map((p, i) => `${f(A[i], 'rua', p)} | ${f(hoje(p), 'mod', p)}`).join(' | ');
  out.push(`| O que | I-80, período A (${A[0].minutos} min) | Modelo, ${E.PERIODOS[per[0]].nome} | I-80, período B (${A[1].minutos} min) | Modelo, ${E.PERIODOS[per[1]].nome} |`);
  out.push('|---|---:|---:|---:|---:|');
  out.push(`| Densidade | ${col((x, k, p) => k === 'rua' ? br(x.densidade, 1) + ' carros/km' : br(E.PERIODOS[p].densidade, 0) + ' carros/km (CALIBRADO)')} |`);
  out.push(`| Velocidade da onda de freada, para trás | ${col((x, k) => k === 'rua' ? br(x.onda, 1) + ' km/h' : br(media(x.map((r) => r.onda).filter((o) => o !== null)), 1) + ' km/h')} |`);
  out.push(`| Quase param: velocidade suavizada em 1 s, só quem cruza o trecho (o alvo comparável) | ${col((x, k) => k === 'rua' ? br(100 * x.quase.suave_cruzam, 1) + '%' : br(100 * media(x.map((r) => r.quase)), 1) + '%')} |`);
  out.push(`| Quase param: velocidade bruta, todos os carros (inflado pelo ruído do NGSIM) | ${col((x, k) => k === 'rua' ? br(100 * x.quase.bruto_todos, 1) + '%' : 'não se aplica')} |`);
  out.push(`| Velocidade média nas células de 20 m x 2 s (só para calibrar; na tela, a velocidade no espaço) | ${col((x, k) => k === 'rua' ? br(x.vCelulas, 1) + ' km/h' : br(media(x.map((r) => r.vCelulas)), 1) + ' km/h')} |`);
  out.push(`| Velocidade no espaço | ${col((x, k) => k === 'rua' ? 'não medida' : br(media(x.map((r) => r.vEspaco)), 1) + ' km/h')} |`);
  out.push('');
  out.push('Distância até o carro da frente, em segundos (quartis: 1º, mediana, 3º), sem freada nem arrancada forte, como em `analises/ngsim_distancias.py`. Na I-80, todos os períodos juntos; no modelo, a média dos quartis dos sorteios.');
  out.push('');
  out.push(`| Faixa de velocidade | I-80 | Modelo, ${E.PERIODOS[per[0]].nome} | Modelo, ${E.PERIODOS[per[1]].nome} |`);
  out.push('|---|---:|---:|---:|');
  ALVOS.distancia_segundos.forEach((d, i) => {
    const mod = (p) => {
      const qs = hoje(p).map((r) => r.quartis[i]).filter(Boolean);
      return qs.length ? [0, 1, 2].map((j) => br(media(qs.map((q) => q[j])), 2)).join(' / ') + ` s (${qs.length} sorteios)` : 'sem pontos';
    };
    out.push(`| ${d.faixa_kmh[0]} a ${d.faixa_kmh[1]} km/h | ${br(d.p25, 2)} / ${br(d.p50, 2)} / ${br(d.p75, 2)} s | ${mod(per[0])} | ${mod(per[1])} |`);
  });
  out.push('');
  out.push(`| Parâmetro | Medido na I-80 | No modelo | Origem no modelo |`);
  out.push('|---|---:|---:|---|');
  out.push(`| Tempo até o de trás começar a frear | mediana 1,0 s | mediana ${br(P.reacao.mediana, 1)} s | ${E.ORIGEM['reacao.mediana']} |`);
  out.push(`| Espaço parado (s0) e distância em segundos (T) | ${br(ALVOS.s0_T.s0, 2)} m e ${br(ALVOS.s0_T.T, 2)} s | ${br(P.idm.s0, 1)} m e ${br(P.idm.T, 2)} s | ${E.ORIGEM['idm.s0']} |`);
  out.push(`| Comprimento do carro | média ${br(ALVOS.comprimento.media, 2)} m | ${br(P.comprimento, 1)} m | ${E.ORIGEM.comprimento} |`);
  out.push('');
  // o mesmo texto de "Os números" (simulador/experimentos-numeros.js), já com a faixa calculada
  out.push(NE.notas[0]);
  out.push('');
  out.push('A onda sai do modelo com o mesmo método da I-80 (`analises/ngsim_ondas.py`: trechos de 20 m e 2 s, pares a 60 m); o método só dá degraus (18, 21,6 e 27 km/h), por isso a onda bate "por um degrau". A densidade do modelo é maior que a medida: foi ajustada para dar a velocidade das células de cada período. ' + TF.AVISO);
}

if (isMainThread) principal().catch((e) => { console.error(e); process.exit(1); });
else parentPort.on('message', (t) => parentPort.postMessage({ t, r: estradaUm(t) }));
