/*
 * Gera os números da página "Semáforo que se ajusta": tempo fixo, atuado coordenado e atuado isolado, cada um sem
 * aviso, com o aviso do verde em todos os carros e com o proposto (aviso em todos e 25% conectados), com pouca e muita
 * demanda na rua que cruza. Desenho: desenho interno do projeto, fora deste repositório: 2026-12-16-corredor-transversais-design.md, decisões 8, 14
 * e 15.
 * Rodar na raiz do projeto:  node simulador/experimentos-sinal-ajusta.js [processos]
 *                            node simulador/experimentos-sinal-ajusta.js [processos] --curto   (3 sorteios, para conferir)
 * Saída: simulador/sinal-ajusta-resultados.js e docs/RESULTADOS-SINAL-AJUSTA.md (com --curto, em
 * dados-brutos/corredor-curto/). Não edite as saídas à mão.
 *
 * Cada cenário roda 200 sorteios (sementes 9000 a 9199). A mesma semente em todos os cenários faz a comparação pareada
 * contra a base da mesma demanda ("tempo fixo, sem aviso"), na conta de experimentos-numeros.js.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const TF = require('./nucleo.js');
const AV = require('./avenida.js');

const PRIMEIRA = 9000; // ESCOLHA DO PROJETO (desenho, decisão 14): sementes que nenhum gerador usa
const SORTEIOS = 200;
// t de Student (95%, bilateral) pelos graus de liberdade: 1 para a rodada de teste de 2 sorteios, 2 para a de 3
// (--curto), 49 para a sensibilidade de 50 e 199 para a rodada de 200.
const T95 = { 1: 12.706, 2: 4.303, 49: 2.010, 199: 1.972 };
const MARCA = 'ESTIMATIVA (SIMULAÇÃO deste modelo, não medição)';
const CURTA = { aquecimento: 120, medido: 600, limiteExtra: 600 }; // s, ESCOLHA DO PROJETO (só teste)
const PASTA_CURTO = 'dados-brutos/corredor-curto';

// Demanda da rua que cruza, em veíc/h por cruzamento somando os dois lados (ESCOLHA DO PROJETO, desenho, decisão 8):
// pouca, fora do pico; muita, a da cena E (AV.CENA_E.travessia.porHora).
const TRANSVERSAL = { pouca: 150, muita: AV.CENA_E.travessia.porHora };
const DEMANDAS = [['pouca', 'Pouca demanda na rua que cruza'], ['muita', 'Muita demanda na rua que cruza']];
const CONTROLES = [
  ['fixo', 'Tempo fixo', { controle: 'fixo' }],
  ['coordenado', 'Semáforo que se ajusta (atuado), coordenado', { controle: 'coordenado' }],
  ['atuado', 'Semáforo que se ajusta (atuado), isolado', { controle: 'atuado' }]
];
const AJUDAS = [
  ['hoje', 'sem aviso (hoje)', {}],
  ['aviso', 'aviso do verde em todos os carros', { fracaoAviso: 1 }],
  ['proposto', 'aviso em todos e 25% dos carros conectados', { fracaoAviso: 1, fracaoConectados: 0.25 }]
];
const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);
const CENARIOS = CONTROLES.flatMap(([c, cn, co]) => AJUDAS.map(([a, an, ao]) => [c + maiuscula(a), `${cn}, ${an}`, Object.assign({}, co, ao)]));
const BASE = 'fixoHoje';
const ATUADOS = (k) => !k.startsWith('fixo');
// Sensibilidade curta da passagem do atuado (desenho, risco 6): sai no .md e no .js, fora da página.
const SENSIBILIDADE = { condicao: 'pouca', cenario: 'atuadoHoje', passagens: [2, 3, 4], sorteios: 50 };

const MEDIDAS = [
  { chave: 'atrasoAvenida', nome: 'Atraso na avenida (viagem menos a mesma viagem com a rua vazia e tudo verde)', unidade: 's por viagem', melhor: 'menos', casas: 1 },
  { chave: 'esperaTransversal', nome: 'Espera de quem atravessa pela rua que cruza', unidade: 's por carro', melhor: 'menos', casas: 1 },
  { chave: 'atrasoTotal', nome: 'Atraso das duas ruas juntas', unidade: 'veíc·h por hora', melhor: 'menos', casas: 1 },
  { chave: 'paradas', nome: 'Paradas por viagem na avenida', unidade: 'paradas por viagem', melhor: 'menos', casas: 2 },
  // compara: false: o tempo fixo, que é a base, não tem ciclo nem fração medidos (o plano é de 90 s e 45 s de verde).
  { chave: 'cicloMedio', nome: 'Ciclo médio do semáforo', unidade: 's', melhor: null, casas: 1, compara: false, soAtuados: true },
  { chave: 'fracaoVerdeAvenida', nome: 'Fração do tempo com verde na avenida', unidade: 'fração do tempo', melhor: null, casas: 2, compara: false, soAtuados: true }
];

function opcoes(condicao, cenario) {
  const c = CENARIOS.find((x) => x[0] === cenario);
  if (!c || !(condicao in TRANSVERSAL)) throw new Error(`cenário desconhecido: ${condicao}.${cenario}`);
  return Object.assign({ travessia: true, travessiaPorHora: TRANSVERSAL[condicao] }, c[2]);
}

// As medidas de um resultado() de avenida.js. `medido`: duração da medida (s).
// atrasoTotal: atraso de todos os carros das duas ruas que chegaram na medida e saíram até o fim da rodada (na avenida,
// viagem menos viagem livre; na rua que cruza, a espera), em veíc·h por hora medida.
function ler(r, medido) {
  const carros = r.porSentido[0].carros + r.porSentido[1].carros, tr = r.cenaE.travessia;
  const atrasoAvenida = r.viagem - r.tempoLivre;
  const soma = atrasoAvenida * carros + (tr.passaram ? tr.esperaMedia * tr.passaram : 0);
  const m = {
    atrasoAvenida, esperaTransversal: tr.esperaMedia, atrasoTotal: soma / medido, paradas: r.paradas,
    saturou: r.saturou ? 1 : 0, naoSairam: r.naoSairam, naFila: tr.naFila, vermelhoPorMil: r.vermelhoPorMil
  };
  if (r.controle) { m.cicloMedio = r.controle.cicloMedio; m.fracaoVerdeAvenida = r.controle.fracaoVerdeAvenida; }
  return m;
}

// Um sorteio: roda a avenida até o fim (medida e prazo extra para os medidos saírem) e lê as medidas.
function medir({ condicao, cenario, semente, curta, passagem }) {
  const op = Object.assign({ semente }, opcoes(condicao, cenario), curta ? CURTA : {}, passagem === undefined ? {} : { passagem });
  const sim = AV.criarAvenida(op);
  while (!sim.terminou()) sim.passo();
  const r = ler(sim.resultado(), curta ? CURTA.medido : AV.PADRAO.medido);
  MEDIDAS.forEach((x) => {
    if (x.soAtuados && !ATUADOS(cenario)) return;
    if (!Number.isFinite(r[x.chave])) throw new Error(`${condicao}.${cenario}.${x.chave}: sem número na semente ${semente}`);
  });
  return r;
}

function tarefas(sorteios, curta) {
  const l = [];
  DEMANDAS.forEach(([condicao]) => CENARIOS.forEach(([cenario]) => {
    for (let i = 0; i < sorteios; i++) l.push({ chave: `${condicao}|${cenario}`, condicao, cenario, semente: PRIMEIRA + i, i, curta: !!curta });
  }));
  const S = SENSIBILIDADE, n = Math.min(S.sorteios, sorteios);
  S.passagens.forEach((p) => {
    for (let i = 0; i < n; i++) l.push({ chave: `passagem|${p}`, condicao: S.condicao, cenario: S.cenario, passagem: p, semente: PRIMEIRA + i, i, curta: !!curta });
  });
  return l;
}

// Sem processos, roda tudo aqui mesmo (rodada de teste).
function rodarAqui(sorteios, curta) {
  const saida = {};
  tarefas(sorteios, curta).forEach((t) => { (saida[t.chave] = saida[t.chave] || [])[t.i] = medir(t); });
  return saida;
}

function rodarEmProcessos(sorteios, processos, curta) {
  const lista = tarefas(sorteios, curta);
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { sinalAjusta: true } });
      const dar = () => { if (prox < lista.length) w.postMessage(lista[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        (saida[t.chave] = saida[t.chave] || [])[t.i] = r;
        if (++feitas % 200 === 0) process.stderr.write(`${feitas}/${lista.length}\n`);
        dar();
        if (feitas === lista.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);
const quantil = (v, p) => { const s = v.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };

// a - b, sorteio a sorteio: média, intervalo de 95% e em quantos sorteios de cada 100 ficou melhor (a conta de
// experimentos-numeros.js e experimentos-cruzamentos.js).
function comparar(a, b, melhor) {
  const d = a.map((x, i) => x - b[i]), n = d.length, m = media(d), t = T95[n - 1];
  if (!t) throw new Error(`sem valor t para ${n} sorteios`);
  const ep = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n);
  const bom = d.filter((x) => (melhor === 'mais' ? x > 1e-9 : x < -1e-9)).length;
  return { dif: m, de: m - t * ep, ate: m + t * ep, claro: m - t * ep > 0 || m + t * ep < 0, melhorou: Math.round(100 * bom / n) };
}

// ---- hipóteses (desenho, decisão 15). O texto das hipóteses está no desenho, escrito antes de rodar. A regra do veredito
// (pares, medida e lado) foi escrita aqui antes da rodada completa, depois de uma rodada --curto, e entrou no Git no
// mesmo commit dos números. O teste experimentos-sinal-ajusta.test.js prende a regra.
// Cada parte é a diferença pareada a − b de uma medida, numa demanda, com o lado que a hipótese pede:
//   'menor': intervalo de 95% todo abaixo de zero (a favor); todo acima, contra; passando pelo zero, sem diferença clara;
//   'maior': o espelho de 'menor';
//   'naoMaior': a favor se o intervalo não fica todo acima de zero; contra se fica.
// A hipótese é "confirmada" com todas as partes a favor, "não confirmada" com alguma contra e "sem diferença clara" no
// resto (ESCOLHA DO PROJETO).
function resultadoDaParte(lado, { de, ate }) {
  if (lado === 'menor') return ate < 0 ? 'a favor' : de > 0 ? 'contra' : 'sem diferença clara';
  if (lado === 'maior') return de > 0 ? 'a favor' : ate < 0 ? 'contra' : 'sem diferença clara';
  if (lado === 'naoMaior') return de > 0 ? 'contra' : 'a favor';
  throw new Error(`lado desconhecido: ${lado}`);
}
function juntar(partes) {
  const r = partes.map(([lado, x]) => resultadoDaParte(lado, x));
  if (r.includes('contra')) return 'não confirmada';
  return r.every((x) => x === 'a favor') ? 'confirmada' : 'sem diferença clara';
}

const nomeCenario = (k) => CENARIOS.find((c) => c[0] === k)[1];
const HIPOTESES = [
  {
    chave: 'H1',
    texto: 'com pouca demanda na transversal, os dois atuados tiram mais atraso das duas ruas que o aviso para todos.',
    regra: 'na pouca demanda, o atraso das duas ruas do coordenado sem aviso e do isolado sem aviso, cada um menos o do tempo fixo com aviso para todos, com o intervalo todo abaixo de zero.',
    partes: [['pouca', 'coordenadoHoje', 'fixoAviso', 'atrasoTotal', 'menor'], ['pouca', 'atuadoHoje', 'fixoAviso', 'atrasoTotal', 'menor']]
  },
  {
    chave: 'H2',
    texto: 'com muita demanda na transversal, o atuado isolado perde a onda verde e pode ficar pior que o fixo na avenida; o coordenado não.',
    regra: 'na muita demanda, o atraso na avenida do isolado sem aviso menos o do tempo fixo sem aviso com o intervalo todo acima de zero, e o do coordenado sem aviso menos o do tempo fixo sem aviso sem ficar todo acima de zero.',
    partes: [['muita', 'atuadoHoje', 'fixoHoje', 'atrasoAvenida', 'maior'], ['muita', 'coordenadoHoje', 'fixoHoje', 'atrasoAvenida', 'naoMaior']]
  },
  {
    chave: 'H3',
    texto: 'o aviso soma por cima de qualquer controle. No atuado, ele encurta o ciclo médio (fila mais junta acha a brecha antes).',
    regra: 'nas duas demandas e nos três controles, o atraso das duas ruas com aviso para todos menos o sem aviso, com o intervalo todo abaixo de zero; e, no isolado, o ciclo médio com aviso menos o sem aviso, com o intervalo todo abaixo de zero. O coordenado fica fora da parte do ciclo porque mantém o ciclo de 90 s do plano (ESCOLHA DO PROJETO, desenho, decisão 6).',
    partes: ['pouca', 'muita'].flatMap((d) => ['fixo', 'coordenado', 'atuado'].map((c) => [d, c + 'Aviso', c + 'Hoje', 'atrasoTotal', 'menor']))
      .concat(['pouca', 'muita'].map((d) => [d, 'atuadoAviso', 'atuadoHoje', 'cicloMedio', 'menor']))
  }
];

// O porquê de uma hipótese que não se confirmou, com os números da rodada. Só H2 tem: o motivo é do modelo.
const MOTIVOS = {
  H2: (R) => {
    const m = R.cenas.sinalAjusta.condicoes.muita, c = m.cenarios, P = AV.PADRAO.semaforo;
    const iso = c.atuadoHoje, coo = c.coordenadoHoje;
    const pior = iso.atrasoAvenida.media > coo.atrasoAvenida.media && iso.paradas.media > coo.paradas.media;
    return `Por que não se confirmou (INFERÊNCIA): neste modelo, o tempo fixo de base dá à avenida ${P.verde} s de verde em ${P.ciclo} s qualquer que seja a demanda da rua que cruza, sem reajuste (ESCOLHA DO PROJETO). ` +
      `Com ${m.porHora} veíc/h, a rua que cruza não satura: no tempo fixo, quem atravessa por ela espera em média ${br(c.fixoHoje.esperaTransversal.media, 1)} s, contra ${br(R.cenas.sinalAjusta.condicoes.pouca.cenarios.fixoHoje.esperaTransversal.media, 1)} s com ${R.cenas.sinalAjusta.condicoes.pouca.porHora} veíc/h (${S_SIM}). ` +
      'Contra um plano fixo reajustado para essa demanda, o isolado poderia perder (INFERÊNCIA). ' +
      `Na avenida, o isolado sem aviso fica com ${br(iso.atrasoAvenida.media, 1)} s de atraso por viagem e ${br(iso.paradas.media, 2)} paradas, contra ${br(coo.atrasoAvenida.media, 1)} s e ${br(coo.paradas.media, 2)} paradas do coordenado sem aviso (médias; ${S_SIM}). ` +
      (pior ? 'A parte "perde a onda verde" aparece só contra o coordenado, não contra o tempo fixo (INFERÊNCIA).' : 'Nem contra o coordenado o isolado perde a onda verde aqui (INFERÊNCIA).');
  }
};

// As pontas de uma diferença com 6 casas, para o texto arredondar uma vez só.
const fino = (x) => ({ dif: arred(x.dif, 6), de: arred(x.de, 6), ate: arred(x.ate, 6) });

function hipoteses(saida) {
  const nomeDemanda = Object.fromEntries(DEMANDAS);
  return HIPOTESES.map((h) => {
    const partes = h.partes.map(([cond, a, b, medida, lado]) => {
      const m = MEDIDAS.find((x) => x.chave === medida), q = m.casas + 2;
      const v = (k) => saida[`${cond}|${k}`].map((d) => d[medida]);
      const x = comparar(v(a), v(b), 'menos');
      return {
        condicao: cond, a, b, medida, lado, resultado: resultadoDaParte(lado, x),
        texto: `${nomeDemanda[cond]}: ${m.nome.toLowerCase()} de "${nomeCenario(a)}" menos o de "${nomeCenario(b)}"`,
        unidade: m.unidade, casas: m.casas, dif: arred(x.dif, q), de: arred(x.de, q), ate: arred(x.ate, q), fino: fino(x),
        _bruto: x
      };
    });
    const veredito = juntar(partes.map((p) => [p.lado, p._bruto]));
    partes.forEach((p) => delete p._bruto);
    return { chave: h.chave, texto: h.texto, regra: h.regra, veredito, partes };
  });
}

function resumoMedida(v, m) {
  const q = m.casas + 1;
  return { media: arred(media(v), q), faixa95: [arred(quantil(v, 0.025), q), arred(quantil(v, 0.975), q)], casas: m.casas };
}

function sensibilidade(saida) {
  const S = SENSIBILIDADE, ref = saida[`passagem|${AV.CONTROLE.passagem}`];
  const passagens = {};
  S.passagens.forEach((p) => {
    const dias = saida[`passagem|${p}`], cel = {};
    MEDIDAS.forEach((m) => {
      const v = dias.map((d) => d[m.chave]);
      cel[m.chave] = resumoMedida(v, m);
      if (m.compara !== false && p !== AV.CONTROLE.passagem) {
        const x = comparar(v, ref.map((d) => d[m.chave]), m.melhor), q = m.casas + 2;
        cel[m.chave].contraPadrao = { dif: arred(x.dif, q), de: arred(x.de, q), ate: arred(x.ate, q), fino: fino(x), claro: x.claro };
      }
    });
    passagens[String(p)] = cel;
  });
  return { condicao: S.condicao, cenario: S.cenario, padrao: AV.CONTROLE.passagem, sorteios: ref.length, primeiraSemente: PRIMEIRA, marcacao: MARCA, passagens };
}

// Junta os sorteios numa tabela pequena, já arredondada.
function tabela(saida, sorteios, curta) {
  const dur = curta ? CURTA : { aquecimento: AV.PADRAO.aquecimento, medido: AV.PADRAO.medido, limiteExtra: AV.PADRAO.limiteExtra };
  const R = {
    aviso: TF.AVISO, sorteios, primeiraSemente: PRIMEIRA, marcacao: MARCA,
    aquece: dur.aquecimento, mede: dur.medido, limiteExtra: dur.limiteExtra, cenas: {}
  };
  const cena = {
    nome: 'Semáforo que se ajusta', modelo: 'simulador/avenida.js', base: BASE,
    medidas: MEDIDAS.map((m) => ({ chave: m.chave, nome: m.nome, unidade: m.unidade, melhor: m.melhor, casas: m.casas, compara: m.compara !== false, soAtuados: !!m.soAtuados })),
    condicoes: {}
  };
  DEMANDAS.forEach(([cond, nomeCond]) => {
    const base = saida[`${cond}|${BASE}`];
    const cenarios = {};
    CENARIOS.forEach(([k, nome, op]) => {
      const dias = saida[`${cond}|${k}`];
      const cel = { nome, opcoes: op, marcacao: MARCA };
      MEDIDAS.forEach((m) => {
        if (m.soAtuados && !ATUADOS(k)) return;
        const v = dias.map((d) => d[m.chave]), q = m.casas + 1;
        cel[m.chave] = resumoMedida(v, m);
        cel[m.chave].contraBase = null;
        if (m.compara !== false) {
          const x = comparar(v, base.map((d) => d[m.chave]), m.melhor);
          cel[m.chave].contraBase = { dif: arred(x.dif, q + 1), de: arred(x.de, q + 1), ate: arred(x.ate, q + 1), fino: fino(x), claro: x.claro, melhorou: x.melhorou };
        }
      });
      cel.info = {
        saturados: dias.reduce((s, d) => s + d.saturou, 0),
        naoSairam: arred(media(dias.map((d) => d.naoSairam)), 1),
        naFilaTransversal: arred(media(dias.map((d) => d.naFila)), 1),
        vermelhoPorMil: arred(media(dias.map((d) => d.vermelhoPorMil)), 2)
      };
      cenarios[k] = cel;
    });
    cena.condicoes[cond] = { nome: nomeCond, porHora: TRANSVERSAL[cond], cenarios };
  });
  R.cenas.sinalAjusta = cena;
  R.hipoteses = hipoteses(saida);
  R.sensibilidade = sensibilidade(saida);
  return R;
}

const br = (x, c) => x.toFixed(c).replace('.', ',').replace('-', '−');
const sinal = (x, c) => (Number(x.toFixed(c)) > 0 ? '+' : '') + br(Number(x.toFixed(c)) === 0 ? 0 : x, c);
// "dif (de a ate)" com c casas; se uma ponta não nula vira 0 depois de arredondada, ganha casas, até max (o que foi
// gravado), para o leitor não ler "sem diferença clara" numa diferença clara.
// Arredonda do valor fino (6 casas), não do já arredondado: arredondar duas vezes erra o último algarismo.
function pontas(b, c, max) {
  const f = b.fino || b;
  let k = c;
  while (k < max && [f.de, f.ate].some((v) => v !== 0 && Number(v.toFixed(k)) === 0)) k++;
  return [sinal(f.dif, k), sinal(f.de, k), sinal(f.ate, k)];
}
function intervalo(b, c, max) { const [d, de, ate] = pontas(b, c, max); return `${d} (${de} a ${ate})`; }
const minutos = (s) => (s % 60 ? br(s / 60, 1) : String(s / 60));
const S_SIM = 'ESTIMATIVA (SIMULAÇÃO)';

function markdown(R) {
  const c = R.cenas.sinalAjusta, K = AV.CONTROLE;
  const o = ['# Os números do semáforo que se ajusta', '',
    `Gerado por \`node simulador/experimentos-sinal-ajusta.js\`. Não edite à mão. ${R.aviso}`, '',
    `Todo número das tabelas é ${R.marcacao}. Cada cenário roda ${R.sorteios} sorteios, com as sementes de ${R.primeiraSemente} a ${R.primeiraSemente + R.sorteios - 1} (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para "${c.condicoes.pouca.cenarios[c.base].nome}" da mesma demanda, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de \`experimentos-numeros.js\`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.`, '',
    `A avenida é a de "Na avenida" (\`${c.modelo}\`): duas faixas por sentido, três semáforos e ${AV.PADRAO.porFaixa} carros por hora em cada faixa (ESCOLHA DO PROJETO; ORIGEM em \`simulador/avenida.js\`). Em cada cruzamento há a rua que cruza da cena E, uma fila sem quadra que não devolve fila para a avenida, por isso o atraso das duas ruas subestima o pior caso (ESCOLHA DO PROJETO; ORIGEM_CENA_E em \`simulador/avenida.js\`). Cada sorteio aquece ${minutos(R.aquece)} min, mede ${minutos(R.mede)} min e dá até ${minutos(R.limiteExtra)} min para os carros medidos saírem (ESCOLHA DO PROJETO).`, '',
    `O semáforo que se ajusta (atuado) usa um laço virtual a ${K.laco} m da linha, passagem de ${br(K.passagem, 1)} s, verde de ${K.avenida.minimo} a ${K.avenida.maximo} s na avenida e de ${K.transversal.minimo} a ${K.transversal.maximo} s na rua que cruza (ESCOLHA DO PROJETO; ORIGEM_CONTROLE em \`simulador/avenida.js\`, faixa da FHWA não conferida). O coordenado mantém o ciclo de ${AV.PADRAO.semaforo.ciclo} s e a onda verde; o isolado ignora os dois (ESCOLHA DO PROJETO, desenho, decisão 6). O "ciclo médio" das tabelas é o tempo médio entre dois começos do verde da avenida (ESCOLHA DO PROJETO). No coordenado, quando ninguém chama na rua que cruza, a avenida segue no verde e esse intervalo junta dois ciclos do plano; por isso a média do coordenado fica perto de ${AV.PADRAO.semaforo.ciclo} s, mas não igual (INFERÊNCIA). Os detectores do modelo nunca falham, e na rua o adaptativo sem boa detecção pode piorar o trânsito (INFERÊNCIA sobre a nota 02 dos agentes). Os detectores contam carros num trecho fixo: nada de placa, rosto ou rota.`, '',
    `O aviso só conta o que já aconteceu: o sinal abriu. Com o semáforo que se ajusta, ele usa a hora em que o verde abriu de fato, sem prever o verde (desenho, decisão 7; ESCOLHA DO PROJETO). O "proposto" junta o aviso em todos os carros com 25% dos carros conectados (ESCOLHA DO PROJETO).`, '',
    '## Hipóteses registradas antes de rodar', '',
    'As três hipóteses vêm do desenho e foram escritas antes de qualquer rodada (HIPÓTESE, desenho, decisão 15). A regra de cada veredito foi escrita no gerador antes da rodada completa, depois de uma rodada curta de teste, e entrou no Git no mesmo commit dos números, por isso o Git não prova a ordem (ESCOLHA DO PROJETO). Desde então ela não mudou, e um teste a prende: cada parte é uma diferença pareada, sorteio a sorteio, com o intervalo de 95% da média; a hipótese é "confirmada" com todas as partes a favor, "não confirmada" com alguma parte contra e "sem diferença clara" no resto (ESCOLHA DO PROJETO).', ''];
  R.hipoteses.forEach((h) => {
    o.push(`- **${h.chave}** (HIPÓTESE): ${maiuscula(h.texto)} Veredito: **${h.veredito}**, pelo intervalo de 95% (${S_SIM}).`);
    o.push(`  - Regra (ESCOLHA DO PROJETO, escrita antes da rodada completa): ${h.regra}`);
    h.partes.forEach((p) => { const [d, de, ate] = pontas(p, p.casas + 1, p.casas + 2); o.push(`  - ${p.texto}: ${d} ${p.unidade} (${de} a ${ate}); ${p.resultado} (${S_SIM}).`); });
    if (h.veredito !== 'confirmada' && MOTIVOS[h.chave]) o.push(`  - ${MOTIVOS[h.chave](R)}`);
  });
  o.push('');
  Object.values(c.condicoes).forEach((d) => {
    o.push(`## ${d.nome}`, '', `A rua que cruza recebe ${d.porHora} veíc/h por cruzamento, somando os dois lados (ESCOLHA DO PROJETO, desenho, decisão 8).`, '');
    c.medidas.forEach((m) => {
      o.push(m.compara === false ? `### ${m.nome} (${m.unidade}; só no semáforo que se ajusta, não se compara com o tempo fixo)` : `### ${m.nome} (${m.unidade}; melhor: ${m.melhor})`, '',
        '| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |', '|---|---:|---:|---:|---|');
      Object.entries(d.cenarios).forEach(([k, cen]) => {
        const x = cen[m.chave];
        if (!x) return;
        const b = x.contraBase;
        const contra = m.compara === false ? 'não se compara' : k === c.base ? 'é a base' : b.claro ? intervalo(b, m.casas, m.casas + 2) : 'sem diferença clara';
        o.push(`| ${cen.nome} | ${br(x.media, m.casas)} | ${br(x.faixa95[0], m.casas)} a ${br(x.faixa95[1], m.casas)} | ${contra} | ${S_SIM} |`);
      });
      o.push('');
    });
    const cs = Object.values(d.cenarios);
    const sat = cs.reduce((s, x) => s + x.info.saturados, 0), fila = Math.max(...cs.map((x) => x.info.naFilaTransversal));
    o.push(`Saturação no modelo: somando os ${cs.length} cenários desta demanda, ${sat} sorteios saturaram; no pior cenário, ficaram em média ${br(fila, 1)} carros na fila da rua que cruza ao fim da rodada, fora do atraso (${S_SIM}).`, '');
  });
  const S = R.sensibilidade, P = S.passagens;
  const cenS = c.condicoes[S.condicao].cenarios[S.cenario].nome;
  o.push('## Sensibilidade da passagem', '',
    `"${cenS}", com ${c.condicoes[S.condicao].nome.toLowerCase()}, rodado com outras passagens e ${S.sorteios} sorteios, sementes de ${S.primeiraSemente} a ${S.primeiraSemente + S.sorteios - 1} (ESCOLHA DO PROJETO, desenho, risco 6). Fica fora da página: mostra quanto o resultado do atuado depende de um valor escolhido sem faixa conferida (${S_SIM}). Usa só as ${S.sorteios} primeiras sementes da grade, por isso a linha da passagem do padrão (${br(S.padrao, 1)} s) difere um pouco do número da grade, que usa ${R.sorteios} sorteios (ESCOLHA DO PROJETO). O parêntese depois do atraso é a faixa dos sorteios; o da coluna "Contra a passagem do padrão" é o intervalo de 95% da diferença (ESCOLHA DO PROJETO).`, '',
    '| Passagem | Atraso das duas ruas (veíc·h por hora; média e faixa dos sorteios) | Contra a passagem do padrão | Ciclo médio (s) | Fração de verde na avenida | Espera na rua que cruza (s) | Marcação |',
    '|---:|---:|---:|---:|---:|---:|---|');
  Object.entries(P).forEach(([p, x]) => {
    const t = x.atrasoTotal, b = t.contraPadrao;
    const contra = Number(p) === S.padrao ? 'é o padrão' : b.claro ? intervalo(b, 1, 3) : 'sem diferença clara';
    o.push(`| ${br(Number(p), 1)} s | ${br(t.media, 1)} (${br(t.faixa95[0], 1)} a ${br(t.faixa95[1], 1)}) | ${contra} | ${br(x.cicloMedio.media, 1)} | ${br(x.fracaoVerdeAvenida.media, 2)} | ${br(x.esperaTransversal.media, 1)} | ${S_SIM} |`);
  });
  o.push('', 'Nada aqui manda ninguém avançar ou entrar: é um modelo de como o trânsito anda, não um conselho. O custo de ligar um controlador atuado e de mandar a hora do verde para os carros fica a preencher.', '', R.aviso, '');
  return o.join('\n');
}

function gerar({ sorteios = SORTEIOS, curta = false } = {}) {
  return tabela(rodarAqui(sorteios, curta), sorteios, curta);
}

function conteudoJs(R) {
  return `// Gerado por node simulador/experimentos-sinal-ajusta.js. Não edite à mão.\n(function (raiz, R) {\n  if (typeof module === 'object' && module.exports) module.exports = R;\n  else raiz.SinalAjustaResultados = R;\n})(this, ${JSON.stringify(R)});\n`;
}

async function principal() {
  const args = process.argv.slice(2), curto = args.includes('--curto');
  const processos = Number(args.find((a) => /^\d+$/.test(a))) || 4;
  const sorteios = curto ? 3 : SORTEIOS;
  const inicio = Date.now();
  const R = tabela(await rodarEmProcessos(sorteios, processos, false), sorteios, false);
  const js = curto ? path.join(PASTA_CURTO, 'sinal-ajusta-resultados.js') : path.join(__dirname, 'sinal-ajusta-resultados.js');
  const md = curto ? path.join(PASTA_CURTO, 'RESULTADOS-SINAL-AJUSTA.md') : path.join(__dirname, '..', 'docs', 'RESULTADOS-SINAL-AJUSTA.md');
  if (curto) fs.mkdirSync(PASTA_CURTO, { recursive: true });
  fs.writeFileSync(js, conteudoJs(R));
  fs.writeFileSync(md, markdown(R));
  process.stderr.write(`pronto em ${Math.round((Date.now() - inicio) / 1000)} s com ${processos} processos (${js})\n`);
  R.hipoteses.forEach((h) => process.stderr.write(`${h.chave}: ${h.veredito}\n`));
}

if (!isMainThread && workerData && workerData.sinalAjusta) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = {
  PRIMEIRA, SORTEIOS, TRANSVERSAL, DEMANDAS, CONTROLES, AJUDAS, CENARIOS, BASE, MEDIDAS, SENSIBILIDADE, HIPOTESES, CURTA,
  opcoes, ler, medir, comparar, juntar, intervalo, gerar, tabela, markdown, conteudoJs
};
