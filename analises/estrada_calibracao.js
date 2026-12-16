// Calibração e conferência do modelo da estrada (simulador/estrada.js, HDM em anel) contra a I-80.
// Os alvos vêm de docs/dados/ngsim-alvos-estrada.json (gerado por analises/ngsim_alvos_estrada.py).
//
// Usos (da raiz do projeto):
//   node analises/estrada_calibracao.js grade <saida.jsonl> <sementes> <grade.json>
//        roda cada ponto da grade só no cenário "hoje" (lista de objetos como em parametrosDe), em paralelo
//   node analises/estrada_calibracao.js nota <saida.jsonl> [mais.jsonl ...]
//        dá nota contra os alvos (os dois períodos juntos) e mostra os melhores modelos sem batida
//   node analises/estrada_calibracao.js gerar [sementes]
//   (gera também a segurança fora da grade, com as sementes FORA_INICIO a FORA_INICIO + FORA_N - 1)
//        roda a calibração final (PADRAO) em todos os cenários de E.CENARIOS (opDoSorteio), nos dois períodos, com
//        dt 0,1 e 0,05 s, e escreve docs/dados/estrada-calibracao.md (não edite o .md à mão)
'use strict';
const { fork } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const E = require('../simulador/estrada.js');

const RAIZ = path.join(__dirname, '..');
const ALVOS = path.join(RAIZ, 'docs', 'dados', 'ngsim-alvos-estrada.json');
const SAIDA = path.join(RAIZ, 'docs', 'dados', 'estrada-calibracao.md');
const TRABALHADORES = Math.max(1, Math.min(11, os.cpus().length - 1));
// Sementes que a grade da calibração (1 a S) nunca viu: conferem a segurança fora da amostra.
const FORA_INICIO = 7000, FORA_N = 300;

// Ponto da grade -> parametros de estrada.js. k multiplica o erro de estimativa do artigo (5% e 0,01/s).
function parametrosDe(c) {
  const p = {
    idm: { a: c.a ?? E.PADRAO.idm.a, b: c.b ?? E.PADRAO.idm.b, sigmaD: c.sD ?? E.PADRAO.idm.sigmaD, s0: c.s0 ?? E.PADRAO.idm.s0, T: c.T ?? E.PADRAO.idm.T },
    na: c.na ?? E.PADRAO.na,
    reacao: { mediana: c.tau ?? E.PADRAO.reacao.mediana, sigma: c.tauS ?? E.PADRAO.reacao.sigma },
    corteZ: c.corte ?? E.PADRAO.corteZ
  };
  if (c.k !== undefined) p.ruido = { Vs: 0.05 * c.k, rc: 0.01 * c.k };
  if (c.dt !== undefined) p.dt = c.dt;
  return p;
}

function lerAlvos() {
  const a = JSON.parse(fs.readFileSync(ALVOS, 'utf8'));
  return {
    // período A (17 min) e B (32 min) da I-80; quase param: suavizado em 1 s, só os que cruzam o trecho (o
    // modelo conta passagens completas por trechos de PADRAO.trecho, 480 m)
    periodos: a.periodos.map((p) => ({ vCelulas: p.vCelulas, quase: p.quase.suave_cruzam, onda: p.onda, densidade: p.densidade })),
    quartis: a.distancia_segundos.map((d) => [d.p25, d.p50, d.p75]),
    bruto: a
  };
}

// Distância ao alvo de um período (velocidade nas células, quase param, onda) e das distâncias em segundos.
function dPeriodo(r, alvo) {
  if (r.vCelulas == null || r.quase == null || r.onda == null) return 1e9;
  return ((r.vCelulas - alvo.vCelulas) / 3) ** 2 + ((r.quase - alvo.quase) / 0.08) ** 2 + ((r.onda - alvo.onda) / 3) ** 2;
}
function dQuartis(r, alvos) {
  let d = 0, n = 0;
  r.quartis.forEach((q, b) => { if (!q) return; q.forEach((x, i) => { d += ((x - alvos[b][i]) / 0.15) ** 2; n++; }); });
  return n ? (d / n) * 3 : 1e9;
}

// Um ponto da grade: S sorteios de "hoje".
function avaliar(c, S) {
  const rs = [];
  for (let s = 1; s <= S; s++) rs.push(E.simular({ semente: s, densidade: c.densidade, parametros: parametrosDe(c) }));
  const m = (f) => { const a = rs.map(f).filter((x) => x !== null && x !== undefined); return a.length ? a.reduce((p, q) => p + q, 0) / a.length : null; };
  // junta os quartis pela média (aproximação suficiente para a nota)
  const quartis = [0, 1, 2].map((b) => { const qs = rs.map((r) => r.quartisDistancia[b]).filter(Boolean); return qs.length ? [0, 1, 2].map((i) => qs.reduce((p, q) => p + q[i], 0) / qs.length) : null; });
  return { ...c, S, comBatida: rs.filter((r) => r.batidas > 0).length, menorEspaco: Math.min(...rs.map((r) => r.menorEspaco)), maxFreio: Math.max(...rs.map((r) => r.maxFreio)),
    vCelulas: m((r) => r.vCelulas), vEspaco: m((r) => r.vEspaco), onda: m((r) => r.onda), quase: m((r) => r.quase), quartis };
}

// Fila de tarefas em processos filhos. tarefas: lista de mensagens; cada filho devolve um objeto.
function emParalelo(tarefas, aoTerminar, aoCada) {
  const res = new Array(tarefas.length);
  let prox = 0, feitos = 0, ativos = 0;
  const nF = Math.min(TRABALHADORES, tarefas.length);
  for (let f = 0; f < nF; f++) {
    const w = fork(__filename, ['--filho']);
    ativos++;
    let atual = -1;
    const manda = () => {
      if (prox < tarefas.length) { atual = prox++; w.send(tarefas[atual]); }
      else { w.send('fim'); if (--ativos === 0) aoTerminar(res); }
    };
    w.on('message', (r) => { res[atual] = r; feitos++; if (aoCada) aoCada(r, feitos); manda(); });
    manda();
  }
}

function filho() {
  process.on('message', (m) => {
    if (m === 'fim') process.exit(0);
    if (m.tipo === 'ponto') process.send(avaliar(m.c, m.S));
    else if (m.tipo === 'sorteio') process.send(E.simular(m.op));
  });
}

function grade(saida, S, arqGrade) {
  const g = JSON.parse(fs.readFileSync(arqGrade, 'utf8'));
  const out = fs.createWriteStream(saida);
  emParalelo(g.map((c) => ({ tipo: 'ponto', c, S })), () => out.end(), (r, n) => { out.write(JSON.stringify(r) + '\n'); if (n % 50 === 0) console.log(n, '/', g.length); });
}

// Agrupa os pontos por modelo (tudo menos a densidade) e escolhe a melhor densidade para cada período.
function notas(linhas, alvos) {
  const modelos = new Map();
  for (const r of linhas) {
    const chave = JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !['densidade', 'S', 'comBatida', 'menorEspaco', 'maxFreio', 'vCelulas', 'vEspaco', 'onda', 'quase', 'quartis'].includes(k))));
    if (!modelos.has(chave)) modelos.set(chave, []);
    modelos.get(chave).push(r);
  }
  const res = [];
  for (const [chave, rs] of modelos) {
    const ok = rs.filter((r) => r.comBatida === 0 && r.menorEspaco > 0.5);
    if (!ok.length) continue;
    const melhor = (alvo) => ok.reduce((m, r) => (dPeriodo(r, alvo) + dQuartis(r, alvos.quartis) < dPeriodo(m, alvo) + dQuartis(m, alvos.quartis) ? r : m));
    const A = melhor(alvos.periodos[0]), B = melhor(alvos.periodos[1]);
    const nota = dPeriodo(A, alvos.periodos[0]) + dPeriodo(B, alvos.periodos[1]) + dQuartis(A, alvos.quartis) + dQuartis(B, alvos.quartis);
    res.push({ nota, chave, A, B, inseguros: rs.length - ok.length });
  }
  return res.sort((p, q) => p.nota - q.nota);
}

// ------------------------------------------------------------ gerar o .md
const br = (x, c = 1) => (x === null || x === undefined || Number.isNaN(x) ? '-' : x.toFixed(c).replace('.', ','));
const pp = (x) => br(100 * x, 1);
const ic = (o, f = (x) => br(x, 1)) => `${f(o.media)} [${f(o.ic[0])}; ${f(o.ic[1])}]`;
const icpp = (o) => `${br(100 * o.media, 1)} [${br(100 * o.ic[0], 1)}; ${br(100 * o.ic[1], 1)}]`;

// Opções de um sorteio do cenário c: tudo o que o cenário define (frações de aviso, conectados e ACC, gatilho do
// aviso), não só algumas chaves. O nome do cenário vai junto e simular o ignora.
function opDoSorteio(c, p, s, dt) {
  return Object.assign({ semente: s, periodo: p, parametros: { dt } }, E.CENARIOS[c]);
}

function gerar(S) {
  const alvos = lerAlvos();
  const cen = Object.keys(E.CENARIOS), per = Object.keys(E.PERIODOS);
  const tarefas = [];
  for (const dt of [0.1, 0.05]) for (const p of per) for (const c of cen) for (let s = 1; s <= S; s++)
    tarefas.push({ tipo: 'sorteio', chave: [dt, p, c, s], op: opDoSorteio(c, p, s, dt) });
  // sensibilidade da segurança: sem o corte das lognormais, só "hoje", dt 0,05 s
  for (const p of per) for (let s = 1; s <= S; s++)
    tarefas.push({ tipo: 'sorteio', chave: ['semCorte', p, 'hoje', s], op: { semente: s, periodo: p, parametros: { dt: 0.05, corteZ: 99 } } });
  // sensibilidade ao T: só "hoje", dt 0,1 s, nas sementes de "Os números" (as que as telas citam)
  const sens = variantesDeT(lerAlvos().bruto);
  sens.forEach((v, k) => { for (const p of per) for (const s of sementesDosNumeros())
    tarefas.push({ tipo: 'sorteio', chave: ['sensT', p, String(k), s], op: { semente: s, periodo: p, parametros: { idm: { T: v.T }, trecho: v.trecho } } }); });
  // segurança fora da grade: só "hoje", nos dois dt
  for (const dt of [0.1, 0.05]) for (const p of per) for (let s = FORA_INICIO; s < FORA_INICIO + FORA_N; s++)
    tarefas.push({ tipo: 'sorteio', chave: ['fora' + dt, p, 'hoje', s], op: { semente: s, periodo: p, parametros: { dt } } });
  const t0 = Date.now();
  emParalelo(tarefas, (res) => {
    const por = {};
    tarefas.forEach((t, i) => { const [dt, p, c] = t.chave; ((por[dt] ??= {})[p] ??= {})[c] ??= []; por[dt][p][c].push(res[i]); });
    por.sens = sens;
    const comp = {};
    for (const dt of [0.1, 0.05]) for (const p of per) (comp[dt] ??= {})[p] = E.resumirComparacao(por[dt][p], { periodo: p });
    fs.writeFileSync(SAIDA, montarMd(S, alvos, comp, por).replace(/\n/g, '\r\n'));
    console.log('escrito', path.relative(RAIZ, SAIDA), 'em', ((Date.now() - t0) / 1000).toFixed(0), 's');
    // tempo de 1 s simulado com 100 carros (no navegador a ordem de grandeza é a mesma). Varia com a máquina: fica
    // fora do .md para que gerar de novo dê o mesmo arquivo.
    console.log(`desempenho: 1 s simulado com ${E.PADRAO.N} carros leva cerca de ${br(desempenho(), 2)} ms (dt ${br(E.PADRAO.dt, 1)} s)`);
  });
}

// Sementes dos sorteios de "Os números" (simulador/experimentos-numeros.js), as que as telas e os textos citam.
function sementesDosNumeros() {
  const NUM = require('../simulador/experimentos-numeros.js'), n = NUM.CENAS.find((c) => c.chave === 'estrada').dias;
  return Array.from({ length: n }, (_, i) => NUM.PRIMEIRA + i);
}

// Variantes de T (e do trecho de antes, 500 m) para a sensibilidade: o "hoje" depende muito de T.
function variantesDeT(A) {
  const P = E.PADRAO, T = P.idm.T, r = (x) => Math.round(x * 1000) / 1000;
  const v = [
    { T: r(T - 0.02), trecho: P.trecho, rotulo: '' }, { T: r(T - 0.01), trecho: P.trecho, rotulo: '' }, { T: r(T - 0.01), trecho: 500, rotulo: '' }
  ];
  if (A.s0_T && A.s0_T.T_sem_arredondar !== undefined && A.s0_T.T_sem_arredondar !== T) v.push({ T: A.s0_T.T_sem_arredondar, trecho: P.trecho, rotulo: ' (medido na I-80, sem arredondar)' });
  v.push({ T, trecho: P.trecho, rotulo: ' (em uso)' }, { T, trecho: 500, rotulo: '' }, { T: r(T + 0.01), trecho: P.trecho, rotulo: '' });
  return v;
}

function desempenho() {
  const a = E.criarAnel({ semente: 1, periodo: 'muitoPesado' });
  a.avancar(60);
  const t0 = process.hrtime.bigint();
  a.avancar(300);
  return Number(process.hrtime.bigint() - t0) / 1e6 / 300;
}

// Sensibilidade ao T, nas sementes de "Os números": a linha do T em uso dá os números que as telas citam.
function secaoSensibilidade(por, A) {
  const P = E.PADRAO, sem = sementesDosNumeros(), L = [];
  const T = (x) => String(+x.toFixed(3)).replace('.', ',');
  const q = (p, k) => { const rs = por.sensT[p][String(k)]; return rs.reduce((a, r) => a + r.quase, 0) / rs.length; };
  const idx = (t, tr) => por.sens.findIndex((v) => v.T === t && v.trecho === tr);
  L.push('### Sensibilidade ao T (o "hoje" depende muito dele)');
  L.push('');
  L.push(`Só "hoje", dt 0,1 s, nas sementes de "Os números" (sementes ${sem[0]} a ${sem[sem.length - 1]}, ${sem.length} sorteios): a linha do T em uso é a que as telas citam. T é o intervalo de tempo desejado até o carro da frente, MEDIDO NA I-80 pela reta do espaço livre: ${A.s0_T && A.s0_T.T_sem_arredondar !== undefined ? T(A.s0_T.T_sem_arredondar) + ' s sem arredondar, ' : ''}${T(P.idm.T)} s no modelo.`);
  L.push('');
  L.push('| T | Trecho das quase paradas | Pesado: quase param | Muito pesado: quase param |');
  L.push('|---|---|---|---|');
  por.sens.forEach((v, k) => L.push(`| ${T(v.T)} s${v.rotulo} | ${v.trecho} m | ${pp(q('pesado', k))}% | ${pp(q('muitoPesado', k))}% |`));
  L.push('');
  const iUso = idx(P.idm.T, P.trecho), iMenos = idx(Math.round((P.idm.T - 0.01) * 1000) / 1000, P.trecho), iTrecho = idx(P.idm.T, 500);
  const dT = 100 * (q('muitoPesado', iMenos) - q('muitoPesado', iUso)), dTr = 100 * (q('muitoPesado', iTrecho) - q('muitoPesado', iUso));
  L.push(`No muito pesado, 0,01 s a menos em T aumenta as quase paradas em ${br(dT, 1)} pontos; contar em trechos de 500 m em vez de ${P.trecho} m aumenta ${br(dTr, 1)} pontos. Por isso a queda de "hoje" de 15/12/2026 (de 34,9% para 26,4% no muito pesado) veio sobretudo do T medido de novo (1,34 para 1,35 s), não do trecho. O resultado de "hoje" é tão sensível a T quanto ao sorteio dos motoristas: leia-o como ordem de grandeza.`);
  L.push('');
  return L;
}

function montarMd(S, alvos, comp, por) {
  const P = E.PADRAO, L = [];
  const A = alvos.bruto;
  L.push('## Calibração do modelo da estrada (HDM em anel) contra a I-80');
  L.push('');
  L.push(`> ${E.AVISO}`);
  L.push('');
  L.push('Gerado por `node analises/estrada_calibracao.js gerar` a partir de `simulador/estrada.js` e de `docs/dados/ngsim-alvos-estrada.json` (gerado por `analises/ngsim_alvos_estrada.py`). Não edite à mão.');
  L.push('');
  const NUM = require('../simulador/experimentos-numeros.js'), dN = NUM.CENAS.find((c) => c.chave === 'estrada').dias;
  L.push(`Este arquivo é a CALIBRAÇÃO: usa as sementes dela (1 a ${S}, as da grade, e ${FORA_INICIO} a ${FORA_INICIO + FORA_N - 1} para a segurança fora da grade). Os números que as telas e os textos citam são os ${dN} sorteios de "Os números" (sementes ${NUM.PRIMEIRA} a ${NUM.PRIMEIRA + dN - 1}; \`docs/RESULTADOS-NUMEROS.md\`, gerado por \`node simulador/experimentos-numeros.js\`), decisão de 15/12/2026. Por isso a média de hoje daqui difere da citada nas telas: o sorteio dos motoristas pesa muito.`);
  L.push('');
  L.push('Todos os números de modelo abaixo são de SIMULAÇÃO, não medição. Os alvos são RUA REAL: NGSIM I-80, Emeryville (EUA), 13/04/2005, faixa 3, licença CC BY-SA 3.0. Um trecho de cerca de 500 m nos EUA: não é o Brasil.');
  L.push('');
  L.push('### Modelo');
  L.push('');
  L.push('HDM (Treiber, Kesting e Helbing, Physica A 360, 2006, arXiv cond-mat/0404736) sobre o IDM, num anel de uma faixa. A antecipação no espaço segue o artigo: soma das interações com os na carros da frente (eq. 13 a 15), com s0 e T divididos por raiz(soma 1/j²) para não mudar o equilíbrio (eq. 18 a 20); a parcela de aproximação não é dividida. CONFIRMADO (texto) no artigo. Diferença declarada (ESCOLHA DO PROJETO): o motorista sabe a própria posição e velocidade agora; o atraso vale para o que ele vê à frente.');
  L.push('');
  L.push('| Parâmetro | Valor | Origem |');
  L.push('|---|---|---|');
  const folhas = [];
  (function andar(o, pre) { Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === 'object') andar(o[k], pre + k + '.'); else folhas.push(pre + k); }); })(P, '');
  for (const f of folhas) {
    const v = f.split('.').reduce((o, k) => o[k], P);
    L.push(`| ${f} | ${typeof v === 'number' ? String(v).replace('.', ',') : v} | ${E.ORIGEM[f]} |`);
  }
  // Regras com origem em ORIGEM que não são folhas do PADRAO (acc.teto, aviso.histerese): sem valor próprio.
  for (const f of Object.keys(E.ORIGEM)) if (!folhas.includes(f)) L.push(`| ${f} | (sem valor próprio) | ${E.ORIGEM[f]} |`);
  for (const p of Object.keys(E.PERIODOS)) L.push(`| período ${E.PERIODOS[p].nome} | ${E.PERIODOS[p].densidade} carros/km | ${E.PERIODOS[p].origem} |`);
  L.push('');
  L.push('### Alvos da I-80 e o modelo hoje');
  L.push('');
  L.push(`Medido na I-80: comprimento médio ${br(A.comprimento.media, 2)} m (mediana ${br(A.comprimento.mediana, 2)} m); reta do espaço livre parado e em movimento: s0 = ${br(A.s0_T.s0, 2)} m, T = ${br(A.s0_T.T, 2)} s.`);
  L.push('');
  L.push(`"Quase param": de mais de 30 km/h a menos de 5 km/h. Na I-80 o número bruto é inflado pelo ruído de posição do NGSIM; o alvo usado é a velocidade suavizada em 1 s, só dos carros que cruzam o trecho inteiro (o modelo conta passagens completas por trechos de ${P.trecho} m). Média de ${S} sorteios, dt 0,1 s.`);
  L.push('');
  L.push('| | I-80 A (17 min) | Modelo "pesado" | I-80 B (32 min) | Modelo "muito pesado" |');
  L.push('|---|---|---|---|---|');
  const h1 = comp[0.1].pesado.cenarios.hoje, h2 = comp[0.1].muitoPesado.cenarios.hoje;
  const [pa, pb] = A.periodos;
  L.push(`| Densidade (carros/km) | ${br(pa.densidade)} | ${E.PERIODOS.pesado.densidade} | ${br(pb.densidade)} | ${E.PERIODOS.muitoPesado.densidade} |`);
  L.push(`| Velocidade nas células de 20 m × 2 s (km/h) | ${br(pa.vCelulas)} | ${ic(h1.vCelulas)} | ${br(pb.vCelulas)} | ${ic(h2.vCelulas)} |`);
  L.push(`| Onda de freada (km/h, para trás) | ${br(pa.onda)} | ${ic(h1.onda)} | ${br(pb.onda)} | ${ic(h2.onda)} |`);
  L.push(`| Quase param, suavizado, quem cruza (%) | ${pp(pa.quase.suave_cruzam)} | ${icpp(h1.quase)} | ${pp(pb.quase.suave_cruzam)} | ${icpp(h2.quase)} |`);
  L.push(`| Quase param, bruto, todos (%) | ${pp(pa.quase.bruto_todos)} | - | ${pp(pb.quase.bruto_todos)} | - |`);
  L.push(`| Velocidade no espaço (km/h) | - | ${ic(h1.vEspaco)} | - | ${ic(h2.vEspaco)} |`);
  L.push('');
  L.push('A onda só tem degraus (18, 21,6 e 27 km/h): o estimador usa trechos de 60 m e passos de 2 s, como na I-80.');
  L.push('');
  if (A.leitura) {
    L.push(`Leitura dos alvos, com os ids reusados separados (de \`docs/dados/ngsim-alvos-estrada.json\`): ${A.leitura}`);
    L.push('');
  }
  if (A.trecho_visto) {
    L.push(`Trecho das quase paradas: na I-80, quem cruza o trecho filmado é visto em ${br(A.trecho_visto.mediana, 1)} m de pista (mediana; quartis ${br(A.trecho_visto.p25, 1)} e ${br(A.trecho_visto.p75, 1)} m; ${A.trecho_visto.cruzam} carros). O modelo conta as quase paradas em trechos de ${P.trecho} m, para comparar igual com igual (decisão de 15/12/2026; antes, 500 m).`);
    L.push('');
  }
  const fx = (p) => { const q = por[0.1][p].hoje.map((r) => r.quase); return `${q.filter((x) => x < 0.05).length} de ${q.length} sorteios com menos de 5% e ${q.filter((x) => x > 0.5).length} com mais de 50%`; };
  L.push(`O sorteio dos motoristas pesa muito: no período pesado, ${fx('pesado')}; no muito pesado, ${fx('muitoPesado')}. O anel está perto do limite entre andar liso e travar, e poucos motoristas com reação longa e distância curta decidem se a fila trava.`);
  L.push('');
  L.push('Antes desta versão, o rascunho do HDM (abordagem escolhida pelo juiz em 15/12/2026) dividia também a parcela de aproximação por raiz(soma 1/j²); com a soma do artigo o anel fica mais estável, e a calibração de "hoje" foi refeita (a de 1,6 para 1,5 m/s²; T de 1,33 para 1,34 s, medido de novo).');
  L.push('');
  L.push(...secaoSensibilidade(por, A));
  L.push('Recalibração de 15/12/2026 contra os alvos corrigidos (ids reusados separados; período A: 24,1% de quase paradas, B: 32,5%), só em "hoje", com as mesmas restrições (sem trava, freio de no máximo 9 m/s², parâmetros publicados ou medidos, menor espaço livre acima de 0,5 m). Grade de 1.080 pontos com 12 sorteios (a de 1,3 a 1,56; na 3 e 4; erro de estimativa de 1,5 a 3 vezes o do artigo; reação de 1,0 a 1,2 s; 48 a 64 carros/km) e confirmação com 40 sorteios dos melhores. Com as sementes 1 a 40, alguns pontos pareciam melhores (nota 4,9 a 5,5 contra 9,6), mas nas sementes 101 a 200, fora da grade, nenhum ficou claramente melhor: notas de 5,6 a 5,9 contra 5,8 do atual, diferença do tamanho do sorteio. O de nota mais baixa (5,6: a de 1,45 m/s², erro de estimativa 1,25 vez o do artigo, 54 carros/km no período pesado) muda uma densidade que não foi medida (a I-80 tinha 43,4) e deixa o menor espaço livre em 0,51 m, no limite de 0,5 m. Nessas sementes ficaram abaixo de 0,5 m o mesmo ponto com 52 carros/km (0,42 m) e o de 1,4 m/s² com erro 1,5 vez (0,22 m); na grade, também os de erro 3 vezes o do artigo. Por isso os parâmetros ficaram os mesmos; mudaram só os medidos (T de 1,34 para 1,35 s; s0 3,38 m, que continua 3,4) e o trecho das quase paradas (480 m). A grade e a conferência fora da amostra (saída de recalib/fora.js) ficaram fora do Git.');
  L.push('');
  L.push('Distância em segundos (espaço livre ÷ velocidade, sem freada nem arrancada forte): quartis da I-80 e do modelo (todos os sorteios de hoje, dt 0,1 s, os dois períodos juntos pela média dos quartis).');
  L.push('');
  L.push('| Velocidade | I-80: p1 / p5 / p10 | I-80: quartis | Modelo: quartis |');
  L.push('|---|---|---|---|');
  A.distancia_segundos.forEach((d, b) => {
    const qs = [...por[0.1].pesado.hoje, ...por[0.1].muitoPesado.hoje].map((r) => r.quartisDistancia[b]).filter(Boolean);
    const mq = qs.length ? [0, 1, 2].map((i) => br(qs.reduce((p, q) => p + q[i], 0) / qs.length, 2)).join(' / ') : 'sem pontos';
    L.push(`| ${d.faixa_kmh[0]} a ${d.faixa_kmh[1]} km/h | ${br(d.p1, 2)} / ${br(d.p5, 2)} / ${br(d.p10, 2)} | ${br(d.p25, 2)} / ${br(d.p50, 2)} / ${br(d.p75, 2)} | ${mq} |`);
  });
  L.push('');
  L.push('### Segurança (sem trava: espaço livre ≤ 0 conta batida)');
  L.push('');
  L.push(`${S} sorteios por linha: as sementes 1 a ${S}, as mesmas da grade da calibração, que descartou os pontos com batida ou com espaço livre de 0,5 m ou menos. Por isso a segurança fora da grade vem logo abaixo. Freio máximo do carro: ${br(P.freioMaximo, 0)} m/s². O freio é o efetivo (velocidade perdida no passo ÷ dt): um carro parado a quem o modelo manda frear não está freando.`);
  L.push('');
  L.push(`| dt | Período | Cenário | Sorteios com batida | Menor espaço livre (m) | Freio efetivo máximo (m/s²) | Sorteios com freada efetiva de ${br(P.freioMaximo, 0)} m/s² |`);
  L.push('|---|---|---|---|---|---|---|');
  for (const dt of [0.1, 0.05]) for (const p of Object.keys(E.PERIODOS)) for (const c of Object.keys(E.CENARIOS)) {
    const o = comp[dt][p].cenarios[c];
    L.push(`| ${br(dt, 2)} s | ${E.PERIODOS[p].nome} | ${E.CENARIOS[c].nome} | ${o.sorteiosComBatida} | ${br(o.menorEspaco, 2)} | ${br(o.maxFreio, 1)} | ${o.sorteiosNoLimite} |`);
  }
  for (const p of Object.keys(E.PERIODOS)) {
    const rs = por.semCorte[p].hoje;
    L.push(`| 0,05 s, sem o corte das lognormais | ${E.PERIODOS[p].nome} | hoje | ${rs.filter((r) => r.batidas > 0).length} | ${br(Math.min(...rs.map((r) => r.menorEspaco)), 2)} | ${br(Math.max(...rs.map((r) => r.maxFreio)), 1)} | ${rs.filter((r) => r.vezesNoLimite > 0).length} |`);
  }
  L.push('');
  L.push(`#### Fora da grade da calibração (sementes ${FORA_INICIO} a ${FORA_INICIO + FORA_N - 1})`);
  L.push('');
  L.push(`${FORA_N} sorteios por linha, só hoje. Estas sementes não entraram na grade: medem a segurança fora da amostra. A batida, quando há, vem da percepção (atraso e erro de estimativa do motorista), não do limite do freio: veja o freio efetivo máximo.`);
  L.push('');
  L.push('| dt | Período | Sorteios com batida | Sorteios com espaço livre de 0,5 m ou menos | Menor espaço livre (m) | Freio efetivo máximo (m/s²) | Quase param (%) |');
  L.push('|---|---|---|---|---|---|---|');
  for (const dt of [0.1, 0.05]) for (const p of Object.keys(E.PERIODOS)) {
    const rs = por['fora' + dt][p].hoje, bat = rs.filter((r) => r.batidas > 0).length;
    L.push(`| ${br(dt, 2)} s | ${E.PERIODOS[p].nome} | ${bat}${bat ? ' (' + rs.filter((r) => r.batidas > 0).map((r, i) => FORA_INICIO + rs.indexOf(r)).join(', ') + ')' : ''} | ${rs.filter((r) => r.menorEspaco <= 0.5).length} | ${br(Math.min(...rs.map((r) => r.menorEspaco)), 2)} | ${br(Math.max(...rs.map((r) => r.maxFreio)), 1)} | ${pp(rs.reduce((q, r) => q + r.quase, 0) / rs.length)} |`);
  }
  L.push('');
  L.push('### Hoje, aviso e conectados (diferença pareada, IC 95%)');
  L.push('');
  const PA = P.aviso, nomeDe = (c) => `"${E.CENARIOS[c].nome}"`;
  L.push(`${S} sorteios, dt 0,1 s. Cada sorteio roda em todos os cenários com os mesmos motoristas e o mesmo ruído; a diferença é cenário menos hoje, sorteio a sorteio. O aviso de ${nomeDe('aviso50')} usa o gatilho '${E.CENARIOS.aviso50.gatilho}' (o padrão): a velocidade média dos carros entre ${PA.quedaDe} e ${PA.alcance} m à frente cai abaixo de ${br(3.6 * PA.quedaVelocidade, 0)} km/h e fica ao menos ${br(3.6 * PA.quedaDiferenca, 0)} km/h abaixo da do próprio carro; só ${br(100 * PA.adesao, 0)}% dos alertados reagem, ${br(100 * PA.falsoAlarme, 0)}% dos alertas são falsos e ${br(100 * PA.tardio.fracao, 0)}% chegam ${PA.tardio.atraso} s atrasados (ESTIMATIVA, Purdue/Drivewyze 2025). ${nomeDe('avisoFreada50')} usa o gatilho '${E.CENARIOS.avisoFreada50.gatilho}' (freada efetiva mais forte que ${br(-PA.limiar, 0)} m/s², de um carro que andava a mais de ${br(3.6 * PA.vMinima, 0)} km/h), que quase não dispara no trânsito denso. ${nomeDe('acc50')} depende da regra acc.motoristaFreia (o motorista freia por cima do ACC), ESCOLHA DO PROJETO sem fonte, que pesa muito nos números dele: ainda não é número para tela. O conectado é otimista (não erra a estimativa). Com conectados a onda não é dada.`);
  L.push('');
  for (const p of Object.keys(E.PERIODOS)) {
    const c = comp[0.1][p];
    L.push(`Período ${E.PERIODOS[p].nome} (${E.PERIODOS[p].densidade} carros/km):`);
    L.push('');
    L.push('| Cenário | Quase param (%) | Diferença (pontos) | Velocidade no espaço (km/h) | Diferença (km/h) | Onda (km/h) | Aviso ligado (% do tempo) |');
    L.push('|---|---|---|---|---|---|---|');
    for (const k of Object.keys(E.CENARIOS)) {
      const o = c.cenarios[k], d = c.diferencas[k];
      L.push(`| ${o.nome} | ${icpp(o.quase)} | ${d ? icpp(d.quase) : '-'} | ${ic(o.vEspaco)} | ${d ? ic(d.vEspaco, (x) => br(x, 2)) : '-'} | ${o.onda ? ic(o.onda) : '-'} | ${E.CENARIOS[k].fracaoAviso ? br(100 * o.fracaoAvisoLigado.media, 2) : '-'} |`);
    }
    L.push('');
  }
  L.push('Limites: um anel de uma faixa não tem entradas, saídas nem trocas de faixa (na I-80, 30 a 37% dos carros entram no meio do trecho); por isso a densidade do modelo é maior que a medida. O tempo de reação é dado de entrada, não resultado. O ganho dos conectados depende do modelo: com perturbações reais (Gipps, conferência do juiz em 15/12/2026) foi bem menor. Mostrar a faixa entre modelos, nunca um número único.');
  L.push('');
  return L.join('\n');
}

if (require.main === module) {
  const modo = process.argv[2];
  if (modo === '--filho') filho();
  else if (modo === 'grade') grade(process.argv[3], +process.argv[4] || 8, process.argv[5]);
  else if (modo === 'nota') {
    const alvos = lerAlvos();
    const linhas = process.argv.slice(3).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
    const f = (r) => `d${r.densidade} v${br(r.vCelulas)} q${br(r.quase, 2)} onda${br(r.onda)} quartis${JSON.stringify(r.quartis.map((q) => q && q.map((x) => +x.toFixed(2))))} esp${br(r.menorEspaco, 2)} freio${br(r.maxFreio, 1)}`;
    for (const r of notas(linhas, alvos).slice(0, +process.env.TOP || 10)) console.log(r.nota.toFixed(1), r.chave, 'inseguros', r.inseguros, '\n   A:', f(r.A), '\n   B:', f(r.B));
  } else if (modo === 'gerar') gerar(+process.argv[3] || 40);
  else console.log('uso: grade | nota | gerar (veja o começo do arquivo)');
}

module.exports = { parametrosDe, dPeriodo, dQuartis, notas, avaliar, opDoSorteio };
