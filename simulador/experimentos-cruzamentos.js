/*
 * Gera os números das cenas "Muitos ramos" (simulador/ramos.js) e "Na rotatória" (simulador/rotatoria.js).
 * Rodar na raiz do projeto:  node simulador/experimentos-cruzamentos.js [processos]
 * Saída: simulador/cruzamentos-resultados.js e docs/RESULTADOS-CRUZAMENTOS.md. Não edite as saídas à mão.
 *
 * Cada cenário roda 200 sorteios (sementes 7000 a 7199). A mesma semente nos dois cenários faz a comparação pareada
 * contra a base da cena (4 ramos com semáforo; rotatória sem vizinhos), na conta de experimentos-numeros.js.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const TF = require('./nucleo.js');
const RA = require('./ramos.js');
const RO = require('./rotatoria.js');

const PRIMEIRA = 7000; // ESCOLHA DO PROJETO (controlador da Tarefa 6): sementes que ramos.js e rotatoria.js não usaram
const SORTEIOS = 200;
// t de Student (95%, bilateral) pelos graus de liberdade: 4 para a rodada de teste de 5 sorteios, 199 para a de 200.
const T95 = { 4: 2.776, 19: 2.093, 99: 1.984, 199: 1.972 };
const MARCA = 'ESTIMATIVA (simulação deste modelo, não medição)';

const V = RO.PADRAO.vizinhos;
const decimal = (x) => String(x).replace('.', ',');
const CENAS = [
  {
    chave: 'ramos', nome: 'Muitos ramos', modelo: 'simulador/ramos.js', base: 'semaforo4',
    // ORIGEM de ramos.js (regra.capacidadeDaEsquerda): a demanda padrão satura e o atraso cresce com a duração medida;
    // as comparações usam duração fixa de 5 min de aquecimento e 10 min medidos.
    aquece: RA.PADRAO.aquece, mede: 600,
    detalhe: `Cruzamento de 4 ou 6 ramos, uma faixa por sentido, com ${RA.PADRAO.fluxos.principal} veíc/h em cada aproximação da via principal e ${RA.PADRAO.fluxos.secundaria} nas outras (ESCOLHA DO PROJETO; ORIGEM em simulador/ramos.js).`,
    cenarios: [
      ['pare4', '4 ramos com PARE', { ramos: 4, controle: 'pare', fechado: null }],
      ['semaforo4', '4 ramos com semáforo', { ramos: 4, controle: 'semaforo', fechado: null }],
      ['semaforo6', '6 ramos com semáforo', { ramos: 6, controle: 'semaforo', fechado: null }],
      ['semaforo6Fechado', '6 ramos com semáforo e um ramo fechado', { ramos: 6, controle: 'semaforo', fechado: 5 }]
    ],
    medidas: [
      { chave: 'atraso', nome: 'Atraso por carro', unidade: 's', melhor: 'menos', casas: 1 },
      // ORIGEM de ramos.js (regra.esperandoBrecha): só quem cede e já passou da linha; quem está preso na fila não entra.
      // compara: false: com semáforo só cede quem vira à esquerda e com PARE cede toda a rua menor; os grupos são
      // diferentes, então a medida não tem diferença contra a base.
      { chave: 'esperaBrecha', nome: 'Tempo parado na linha esperando brecha, por carro que cede e passou da linha', unidade: 's', melhor: 'menos', casas: 1, compara: false },
      // ORIGEM de ramos.js (regra.atraso): quem não saiu entra no atraso com o valor até o fim da rodada.
      { chave: 'concluidos', nome: 'Carros medidos que já saíram', unidade: '%', melhor: 'mais', casas: 0 }
    ],
    criar: (op) => RA.criar(op), dt: RA.PADRAO.dt,
    ler: (r) => ({ atraso: r.atrasoMedio, esperaBrecha: r.tempoEsperandoBrecha, concluidos: 100 * r.fracaoConcluidos,
      colisoes: r.colisoes, vermelho: r.atravessouNoVermelho })
  },
  {
    chave: 'rotatoria', nome: 'Na rotatória', modelo: 'simulador/rotatoria.js', base: 'nenhum',
    aquece: RO.PADRAO.aquece, mede: 900,
    detalhe: `Rotatória de 1 faixa e 4 ramos com ${RO.PADRAO.demanda.total.toLocaleString('pt-BR')} veíc/h somando as entradas (ESCOLHA DO PROJETO; ORIGEM em simulador/rotatoria.js). Colados: semáforo a ${V.colados.leste} m da saída leste, PARE a ${V.colados.norte} m da norte e semáforo a ${V.colados.oeste} m da oeste; longe: os mesmos três a ${V.longe} m (ESCOLHA DO PROJETO, dentro da faixa de 40 a 120 m testada por Klobučar 2025 em simulação).`,
    cenarios: [
      ['nenhum', 'Sem vizinhos', { vizinhos: 'nenhum' }],
      ['colados', 'Vizinhos colados', { vizinhos: 'colados' }],
      ['longe', 'Vizinhos longe', { vizinhos: 'longe' }],
      ['coladosDosador', 'Vizinhos colados, com dosador na entrada forte', { vizinhos: 'colados', dosador: true }],
      ['coladosSoDireita', 'Vizinhos colados, só à direita com retorno adiante', { vizinhos: 'colados', soDireita: true }],
      ['coladosSemSeta25', 'Vizinhos colados, 25% saem sem seta', { vizinhos: 'colados', semSeta: 0.25 }],
      ['coladosSemSeta50', 'Vizinhos colados, 50% saem sem seta', { vizinhos: 'colados', semSeta: 0.5 }],
      ['coladosSemSeta575', 'Vizinhos colados, 57,5% saem sem seta', { vizinhos: 'colados', semSeta: 0.575 }],
      ['coladosLocal', `Vizinhos colados, seguimento local de ${decimal(RO.PADRAO.entrada.tfLocal)} s`, { vizinhos: 'colados', local: true }]
    ],
    medidas: [
      { chave: 'viagem', nome: 'Tempo médio de viagem', unidade: 's', melhor: 'menos', casas: 1 },
      { chave: 'anelParado', nome: 'Anel parado', unidade: 'min', melhor: 'menos', casas: 2 },
      { chave: 'perdidoSemSeta', nome: 'Segundos perdidos por falta de seta', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'brechasDesperdicadas', nome: 'Brechas desperdiçadas', unidade: 'brechas', melhor: 'menos', casas: 0 }
    ],
    criar: (op) => RO.criar(op), dt: RO.PADRAO.dt,
    ler: (r) => ({ viagem: r.tempoMedioViagem, anelParado: r.tempoAnelParado / 60, perdidoSemSeta: r.segundosPerdidosSemSeta,
      brechasDesperdicadas: r.brechasDesperdicadas, esperaPorEntrada: r.atrasoPorEntrada, colisoes: r.colisoes, vermelho: r.atravessouNoVermelho })
  }
];

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);
const quantil = (v, p) => { const s = v.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };

// a - b, sorteio a sorteio: média, intervalo de 95% e em quantos sorteios de cada 100 ficou melhor (a conta de
// experimentos-numeros.js, com o t de 4 graus de liberdade a mais para a rodada de teste).
function comparar(a, b, melhor) {
  const d = a.map((x, i) => x - b[i]), n = d.length, m = media(d), t = T95[n - 1];
  if (!t) throw new Error(`sem valor t para ${n} sorteios`);
  const ep = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n);
  const bom = d.filter((x) => (melhor === 'mais' ? x > 1e-9 : x < -1e-9)).length;
  return { dif: m, de: m - t * ep, ate: m + t * ep, claro: m - t * ep > 0 || m + t * ep < 0, melhorou: Math.round(100 * bom / n) };
}

// Um sorteio de um cenário: aquece, mede e lê as medidas.
function medir({ cena, cenario, semente }) {
  const c = CENAS.find((x) => x.chave === cena);
  const op = c.cenarios.find((x) => x[0] === cenario)[2];
  const m = c.criar(Object.assign({ semente }, op));
  const passos = Math.round((c.aquece + c.mede) / c.dt);
  for (let k = 0; k < passos; k++) m.passo(c.dt);
  const r = c.ler(m.medir());
  c.medidas.forEach((x) => { if (!Number.isFinite(r[x.chave])) throw new Error(`${cena}.${cenario}.${x.chave}: sem número na semente ${semente}`); });
  return r;
}

function tarefas(sorteios) {
  return CENAS.flatMap((c) => c.cenarios.flatMap(([cenario]) =>
    Array.from({ length: sorteios }, (_, i) => ({ cena: c.chave, cenario, semente: PRIMEIRA + i, i }))));
}

// Sem processos, roda tudo aqui mesmo (rodada de teste).
function rodarAqui(sorteios) {
  const saida = {};
  tarefas(sorteios).forEach((t) => { (saida[`${t.cena}|${t.cenario}`] = saida[`${t.cena}|${t.cenario}`] || [])[t.i] = medir(t); });
  return saida;
}

function rodarEmProcessos(sorteios, processos) {
  const lista = tarefas(sorteios).sort((a, b) => (a.cena === 'ramos' ? 0 : 1) - (b.cena === 'ramos' ? 0 : 1));
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { cruzamentos: true } });
      const dar = () => { if (prox < lista.length) w.postMessage(lista[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        (saida[`${t.cena}|${t.cenario}`] = saida[`${t.cena}|${t.cenario}`] || [])[t.i] = r;
        if (++feitas % 200 === 0) process.stderr.write(`${feitas}/${lista.length}\n`);
        dar();
        if (feitas === lista.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

// Junta os sorteios numa tabela pequena, já arredondada.
function tabela(saida, sorteios) {
  const R = { aviso: TF.AVISO, primeiraSemente: PRIMEIRA, sorteios, marcacao: MARCA, cenas: {} };
  CENAS.forEach((c) => {
    const base = saida[`${c.chave}|${c.base}`];
    const g = { nome: c.nome, modelo: c.modelo, detalhe: c.detalhe, base: c.base, aquece: c.aquece, mede: c.mede,
      medidas: c.medidas.map((m) => ({ chave: m.chave, nome: m.nome, unidade: m.unidade, melhor: m.melhor, casas: m.casas, compara: m.compara !== false })), cenarios: {} };
    c.cenarios.forEach(([k, nome, opcoes]) => {
      const dias = saida[`${c.chave}|${k}`];
      const cel = { nome, opcoes, marcacao: MARCA };
      c.medidas.forEach((m) => {
        const v = dias.map((d) => d[m.chave]), q = m.casas + 1;
        cel[m.chave] = { media: arred(media(v), q), de: arred(quantil(v, 0.025), q), ate: arred(quantil(v, 0.975), q) };
        if (k !== c.base && m.compara !== false) {
          const x = comparar(v, base.map((d) => d[m.chave]), m.melhor);
          cel[m.chave].contraBase = { dif: arred(x.dif, q + 1), de: arred(x.de, q + 1), ate: arred(x.ate, q + 1), claro: x.claro, melhorou: x.melhorou };
        }
      });
      cel.info = { colisoes: dias.reduce((s, d) => s + d.colisoes, 0), passagensNoVermelho: dias.reduce((s, d) => s + d.vermelho, 0) };
      // espera média para entrar, por entrada (a que passa fome), sem contar sorteio em que a entrada não recebeu carro
      if (c.chave === 'rotatoria') cel.info.esperaPorEntrada = dias[0].esperaPorEntrada.map((_, e) => {
        const v = dias.map((d) => d.esperaPorEntrada[e]).filter((x) => x !== null);
        return v.length ? arred(media(v), 1) : null;
      });
      g.cenarios[k] = cel;
    });
    R.cenas[c.chave] = g;
  });
  return R;
}

const br = (x, c) => x.toFixed(c).replace('.', ',').replace('-', '−');
const sinal = (x, c) => (Number(x.toFixed(c)) > 0 ? '+' : '') + br(Number(x.toFixed(c)) === 0 ? 0 : x, c);
const minutos = (s) => (s % 60 ? br(s / 60, 1) : String(s / 60));
const milhar = (x) => x.toLocaleString('pt-BR');

// Carros por hora que chegam a um cruzamento de ramos: principal nos ramos 0 e n/2, o resto secundária; ramo fechado
// não recebe carro.
function fluxoTotal(op) {
  const F = RA.PADRAO.fluxos;
  let t = 0;
  for (let r = 0; r < op.ramos; r++) if (r !== op.fechado) t += r === 0 || r === op.ramos / 2 ? F.principal : F.secundaria;
  return t;
}

function textoRamos(c) {
  const total = (k) => milhar(fluxoTotal(c.cenarios[k].opcoes));
  return [
    `Com o mesmo fluxo por aproximação, chegam ${total('pare4')} veíc/h com 4 ramos, ${total('semaforo6')} com 6 e ${total('semaforo6Fechado')} com 6 e um fechado (ESCOLHA DO PROJETO): com seis ramos chegam mais carros no total, e o ciclo passa de ${RA.PADRAO.semaforo.ciclo4} para ${RA.PADRAO.semaforo.ciclo6} s (ESCOLHA DO PROJETO). A diferença entre quatro e seis ramos junta mais estágios, mais conflitos e mais demanda.`,
    '',
    `A demanda padrão satura os quatro cenários: chegam mais carros do que o cruzamento escoa, a fila cresce durante a rodada e parte dos carros medidos ainda não saiu no fim (tabela de concluídos; quem não saiu entra com o atraso até ali). Por isso o atraso cresce com a duração medida, e a ordem entre PARE e semáforo muda com ela: com 4 ramos, o PARE fica abaixo do semáforo com 10 min medidos e acima com 30 e 60 min (ESTIMATIVA, simulação deste modelo, 3 sorteios; ORIGEM em \`${c.modelo}\`, regra.capacidadeDaEsquerda). Os números só se comparam com a mesma duração, e a tabela não diz qual controle é melhor com este fluxo. A espera parada na linha só conta quem cede e já passou da linha: o tempo na fila atrás dele fica no atraso, e por isso ela também não diz qual controle faz esperar menos.`,
    ''
  ];
}

function markdown(R) {
  const o = ['# Os números das cenas de ramos e da rotatória', '',
    `Gerado por \`node simulador/experimentos-cruzamentos.js\`. Não edite à mão. ${R.aviso}`, '',
    `Todo número das tabelas é ${MARCA}. Cada cenário roda ${R.sorteios} sorteios, com as sementes de ${R.primeiraSemente} a ${R.primeiraSemente + R.sorteios - 1} (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para a base da cena, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de \`experimentos-numeros.js\`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.`, ''];
  Object.values(R.cenas).forEach((c) => {
    const base = c.cenarios[c.base].nome;
    o.push(`## ${c.nome}`, '', `${c.detalhe} Cada sorteio aquece ${minutos(c.aquece)} min e mede ${minutos(c.mede)} min (ESCOLHA DO PROJETO). A base da cena é "${base}" (ESCOLHA DO PROJETO). Modelo: \`${c.modelo}\`.`, '');
    if (c === R.cenas.ramos) o.push(...textoRamos(c));
    if (c === R.cenas.rotatoria) o.push('As frações de quem sai sem seta são ESCOLHA DO PROJETO, perto das referências: 25% das conversões nos EUA (RELATO) e 57,5% das trocas de faixa numa rodovia de SP (AFIRMAÇÃO DE FORNECEDOR). O efeito da falta de seta na entrada é HIPÓTESE do modelo, sem medição de campo. ' +
      `No cenário "local", cada motorista leva em média ${decimal(RO.PADRAO.entrada.tfLocal)} s para entrar atrás do da frente, em vez de ${decimal(RO.PADRAO.entrada.tf)} s, entre o seguimento medido em Wisconsin e o da Louisiana, onde o HCM superestimou a capacidade (ESCOLHA DO PROJETO; ORIGEM em \`simulador/rotatoria.js\`).`, '');
    c.medidas.forEach((m) => {
      o.push(m.compara === false ? `### ${m.nome} (${m.unidade}; não se compara entre cenários: em cada um cede um grupo diferente)` : `### ${m.nome} (${m.unidade}; melhor: ${m.melhor})`, '', '| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |', '|---|---:|---:|---:|---|');
      Object.entries(c.cenarios).forEach(([k, cen]) => {
        const x = cen[m.chave], d = x.contraBase;
        const contra = m.compara === false ? 'não se compara' : k === c.base ? 'é a base' : d.claro ? `${sinal(d.dif, m.casas)} (${sinal(d.de, m.casas)} a ${sinal(d.ate, m.casas)})` : 'sem diferença clara';
        o.push(`| ${cen.nome} | ${br(x.media, m.casas)} | ${br(x.de, m.casas)} a ${br(x.ate, m.casas)} | ${contra} | ESTIMATIVA (simulação) |`);
      });
      o.push('');
    });
    const col = Object.values(c.cenarios).reduce((s, k) => s + k.info.colisoes, 0);
    const verm = Object.values(c.cenarios).reduce((s, k) => s + k.info.passagensNoVermelho, 0);
    o.push(`Segurança no modelo: somando os sorteios de todos os cenários, ${col} colisões e ${verm} passagens no vermelho (ESTIMATIVA, simulação deste modelo). O modelo só deixa entrar quem tem brecha ou sinal: ele não mede risco.`, '');
  });
  o.push('Nada aqui manda ninguém avançar ou entrar: é um modelo de como o trânsito anda, não um conselho.', '', R.aviso, '');
  return o.join('\n');
}

function gerar({ sorteios = SORTEIOS } = {}) {
  return tabela(rodarAqui(sorteios), sorteios);
}

function conteudoJs(R) {
  return `// Gerado por node simulador/experimentos-cruzamentos.js. Não edite à mão.\n(function (raiz, R) {\n  if (typeof module === 'object' && module.exports) module.exports = R;\n  else raiz.CruzamentosResultados = R;\n})(this, ${JSON.stringify(R)});\n`;
}

async function principal() {
  const processos = Number(process.argv[2]) || 4;
  const inicio = Date.now();
  const R = tabela(await rodarEmProcessos(SORTEIOS, processos), SORTEIOS);
  fs.writeFileSync(path.join(__dirname, 'cruzamentos-resultados.js'), conteudoJs(R));
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-CRUZAMENTOS.md'), markdown(R));
  process.stderr.write(`pronto em ${Math.round((Date.now() - inicio) / 1000)} s com ${processos} processos\n`);
}

if (!isMainThread && workerData && workerData.cruzamentos) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = { CENAS, PRIMEIRA, SORTEIOS, comparar, medir, gerar, markdown, conteudoJs };
