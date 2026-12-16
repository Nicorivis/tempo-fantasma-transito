/*
 * Gera as estatísticas de todas as circunstâncias: quanto a ajuda muda cada cena, conforme o movimento da rua
 * e a parte dos carros que recebe ajuda.
 * Rodar na raiz do projeto:  node simulador/experimentos-numeros.js [processos] [cena ...]
 * Saída: simulador/numeros-resultados.js e docs/RESULTADOS-NUMEROS.md. Não edite as saídas à mão.
 *
 * Cada comparação usa os mesmos sorteios com e sem a ajuda. "Dia" é um sorteio de motoristas e horários.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const TF = require('./nucleo.js');
const E = require('./estrada.js');
const CO = require('./corredor.js');
const AV = require('./avenida.js');

const PRIMEIRA = 5000; // sementes que nenhum outro experimento usou
const T95 = { 19: 2.093, 99: 1.984, 199: 1.972 };
// As ajudas comuns: as de toda cena que não escolhe as suas.
const COMUNS = [['hoje', 'Hoje', {}]]
  .concat([25, 50, 75, 100].map((p) => [`aviso${p}`, `Aviso em ${p}% dos carros`, { fracaoAviso: p / 100 }]))
  .concat([25, 50, 75, 100].map((p) => [`conectados${p}`, `${p}% dos carros conectados`, { fracaoConectados: p / 100 }]));
// Cenários próprios de uma cena (artigo vivo, 15/12/2026). Na estrada, o mesmo cenário de simulador/estrada.js, com
// tudo o que ele define (gatilho do aviso, ACC). No semáforo, as opções da Tarefa 3 em simulador/nucleo.js.
const daEstrada = (k) => { const c = Object.assign({}, E.CENARIOS[k]); delete c.nome; return c; };
const PROPRIOS = [
  ['avisoFreada50', 'Aviso antigo (freada forte de um carro) em 50% dos carros', daEstrada('avisoFreada50')],
  ...[1, 2, 5, 10].map((p) => [`conectados${p}`, `${p}% dos carros conectados`, daEstrada(`conectados${p}`)]),
  ['acc50', '50% com ACC de fábrica', daEstrada('acc50')],
  ['fortaleza', 'Reações medidas em Fortaleza', { reacoes: 'fortaleza' }],
  ['motos30', '30% de motos na fila', { fracaoMotos: 0.3 }],
  ['autonomos50', '50% autônomos sem conexão', { fracaoAutonomos: 0.5 }]
];
const AJUDAS = COMUNS.concat(PROPRIOS);

// problemas da avenida, desligados um a um
const SEM = [['semOnibus', 'onibus'], ['semAmarelo', 'amarelo'], ['semTrocas', 'trocas'], ['semLaterais', 'laterais'], ['semDistraidos', 'distraidos']];

const CENAS = [
  {
    chave: 'semaforo', nome: 'Um semáforo', dias: 200,
    detalhe: 'Fila de 60 carros, para nunca faltar carro no verde. Distraído é o motorista que olhava o celular quando o sinal abriu.',
    medidas: [{ chave: 'carros', nome: 'Carros que passam por verde', unidade: 'carros', melhor: 'mais', casas: 1 }],
    condicoes: [
      ['v15', 'Verde de 15 s', { verde: 15 }], ['v30', 'Verde de 30 s', {}], ['v45', 'Verde de 45 s', { verde: 45 }], ['v60', 'Verde de 60 s', { verde: 60 }],
      ['d0', 'Verde de 30 s, ninguém distraído', { fracaoDistraidos: 0 }], ['d30', 'Verde de 30 s, 30% distraídos', { fracaoDistraidos: 0.3 }],
      ['cheia', 'Verde de 30 s, rua cheia depois do sinal', { ruaCheia: true }],
      ['atraso2', 'Verde de 30 s, aviso chegando 2 s depois do verde (como em Hamburgo)', { atrasoAviso: 2 }]
    ],
    // as ajudas comuns e, contra o mesmo "hoje", as reações de Fortaleza, motos e autônomos sem conexão (Tarefa 3)
    ajudas: COMUNS.map((a) => a[0]).concat(['fortaleza', 'motos30', 'autonomos50']),
    observacoes: [
      'Reações medidas em Fortaleza: troca só a reação do motorista pela medida em Fortaleza (Fontes et al. 2022, lida na Tabela 2 da dissertação de Pedrosa, UFC, 2025; CONFIRMADO (texto) em Pedrosa; conversão para a lognormal: INFERÊNCIA; docs/dados/reacoes-fortaleza.md). A reação medida na rua já inclui quem estava distraído, e o modelo sorteia distraídos por cima: nas linhas com distraídos, a conta pesa contra Fortaleza. Para não contar a distração duas vezes, olhe a linha "Verde de 30 s, ninguém distraído". O modelo só conta a reação dos seguintes depois que o da frente anda: o intervalo entre as partidas sai acima do medido.',
      `30% de motos na fila: a fração é ESCOLHA DO PROJETO, para mostrar o efeito; cada moto à frente soma de ${TF.PARAMETROS_PADRAO.moto.atrasoExtra.map((x) => String(x).replace('.', ',')).join(' a ')} s à partida de quem vem atrás (Torquato et al., Transportes, ANPET, 2020, medido em Fortaleza; CONFIRMADO (texto)) e ocupa ${String(TF.PARAMETROS_PADRAO.moto.comprimento).replace('.', ',')} m (ESCOLHA DO PROJETO). A tabela conta motos e carros que passam.`,
      'Metade autônomos sem conexão (a fração de 50% é ESCOLHA DO PROJETO): só sensor, sem rede, com as reações medidas dos robotáxis Waymo atrás de um motorista (Wang et al., TRR 2023; CONFIRMADO (texto) as reações e os 5,2 m parado; o resto é ESCOLHA DO PROJETO): reagem com folga e param mais longe. Não é o carro conectado.'
    ],
    amostra: 1,
    rodar: (op) => ({ carros: TF.simularSemaforo(Object.assign({ N: 60, amostrarCada: 0 }, op)).cruzaram })
  },
  {
    chave: 'cruzamento', nome: 'Alguém avança o vermelho', dias: 200,
    detalhe: 'A chance de conflito grave com o primeiro carro da fila, a cada 100 motoristas que avançam o vermelho da outra rua. O tempo é o intervalo em que todos os sinais ficam vermelhos.',
    medidas: [{ chave: 'conflito', nome: 'Conflitos graves a cada 100 avanços', unidade: 'em 100', melhor: 'menos', casas: 1 }],
    condicoes: [1, 2, 3].map((s) => [`vg${s}`, `${s} s de vermelho para todos`, { parametros: { cruzamento: { vermelhoGeral: s } } }]),
    amostra: 1,
    rodar: (op) => ({ conflito: 100 * TF.simularCruzamento(op).probConflito })
  },
  {
    chave: 'corredor', nome: 'Três semáforos seguidos', dias: 100,
    detalhe: 'Fila de 30 carros e semáforos a 200 m um do outro, com 30 s de verde a cada 90 s.',
    medidas: [
      { chave: 'atraso', nome: 'Atraso por carro', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'paradas', nome: 'Paradas depois do 1º semáforo, por carro', unidade: 'paradas', melhor: 'menos', casas: 2 }
    ],
    condicoes: [['ondaVerde', 'Onda verde'], ['simultaneo', 'Todos abrem juntos'], ['contraOnda', 'Sinais desencontrados']].map(([c, n]) => [c, n, { defasagem: c }]),
    rodar: (op) => { const r = CO.simularCorredor(op); return { atraso: r.atrasoMedio, paradas: r.paradasPorCarro }; }
  },
  {
    // Decisão de 15/12/2026: a estrada é o trânsito denso que trava sozinho (HDM em anel, simulador/estrada.js).
    chave: 'estrada', nome: 'Trânsito denso que trava sozinho', dias: 200,
    detalhe: `Cem carros numa pista circular de uma faixa, ${E.PADRAO.mede / 60} min medidos depois de ${E.PADRAO.aquece / 60} min de aquecimento. Nada cruza a pista: as freadas nascem dos erros de estimativa e da demora de cada motorista. "Quase para" é passar de mais de 30 km/h a menos de 5 km/h num trecho de ${E.PADRAO.trecho} m (o que se vê, na I-80, de quem cruza o trecho filmado). A velocidade é a média de todos os carros no espaço, não a média por célula.`,
    // Artigo vivo (15/12/2026): o aviso50 dispara pela queda de velocidade à frente (Tarefa 1) e tem número; o aviso
    // antigo (freada forte de um carro) fica ao lado como o resultado nulo; poucos conectados e o ACC de fábrica (Tarefa 2).
    ajudas: ['hoje', 'aviso50', 'avisoFreada50', 'conectados1', 'conectados2', 'conectados5', 'conectados10', 'conectados50', 'conectados100', 'acc50'],
    // Faixa entre modelos (decisão de 15/12/2026): só modelos rodados de verdade. O HDM em uso entra com os números
    // desta rodada (faixaDaEstrada); os outros, como rodaram, cada um com a origem em docs/dados/estrada-modelos.md.
    // Pontos de quase paradas a menos com 50% de ajuda; diferença sem intervalo claro conta 0.
    faixaEntreModelos: {
      medida: 'quase',
      outros: [
        { modelo: 'Gipps (1981) com carro-guia e entradas medidas na I-80, 40 sorteios', conectados: [6.9], aviso: [0] },
        // nas duas densidades o aviso também aumentou as freadas no limite de 9 m/s² (episódios: +2,6 e +2,1 por sorteio)
        { modelo: 'anel IDM com o erro de estimativa do HDM, 43 e 57 carros por km, 30 sorteios', conectados: [26.0, 62.2], aviso: [3.5, 11.6], avisoAumentouFreadasNoLimite: true }
      ],
      // Os três modelos não rodaram o mesmo aviso: parte da diferença do aviso vem dele (revisão da Tarefa 4).
      avisos: `Os modelos não usam o mesmo aviso: no HDM desta tela, ele dispara pela queda de velocidade à frente e só ${Math.round(100 * E.PADRAO.aviso.adesao)}% dos alertados reagem; o Gipps e o anel IDM rodaram com o aviso da própria abordagem. Parte da diferença vem do aviso, não só do modelo.`,
      origem: 'Modelos rodados pelo projeto em 15/12/2026: o HDM em anel desta tela e os outros dois que respeitam as restrições e se comparam à I-80, com a origem de cada número em docs/dados/estrada-modelos.md. ESTIMATIVA: faixa entre modelos, não intervalo de confiança.'
    },
    notas: [
      // Decisão 6 de 15/12/2026: dito com os números da rodada; textoDaEstrada preenche os {…} (média de "hoje",
      // alvo e densidade da I-80 de cada período, faixa entre modelos). experimentos-numeros.test.js confere que a frase ainda vale.
      'O modelo reproduz a velocidade da onda de freada (cerca de 22 km/h) e as distâncias entre carros medidas na I-80 (EUA, 2005). A fração de carros que quase param chega perto da medida num período e não no outro: no trânsito muito pesado, {quase:muitoPesado}% no modelo e {rua:muitoPesado}% na I-80; no pesado, {quase:pesado}% e {rua:pesado}%. A densidade não bate: o modelo usa {densidade:pesado} e {densidade:muitoPesado} carros por km, e a I-80 tinha {densidadeRua:pesado} e {densidadeRua:muitoPesado}. O tamanho do ganho do aviso e dos carros conectados depende do modelo: em modelos diferentes ele variou de {conectados} pontos (conectados) e de {aviso} pontos (aviso).{ressalvaAviso}',
      'Este anel é otimista com os conectados: o carro conectado não erra a estimativa. Com o modelo de Gipps e perturbações tiradas da I-80, os conectados tiraram só 6,9 pontos das quase paradas.'
    ],
    medidas: [
      { chave: 'quase', nome: `Carros que quase param em ${E.PADRAO.trecho} m`, unidade: '%', melhor: 'menos', casas: 1 },
      { chave: 'vEspaco', nome: 'Velocidade média dos carros', unidade: 'km/h', melhor: 'mais', casas: 1 }
    ],
    condicoes: [
      ['pesado', `Trânsito pesado (${E.PERIODOS.pesado.densidade} carros por km)`, { periodo: 'pesado' }],
      ['muitoPesado', `Trânsito muito pesado (${E.PERIODOS.muitoPesado.densidade} carros por km)`, { periodo: 'muitoPesado' }]
    ],
    // período da I-80 que cada densidade imita (docs/dados/ngsim-alvos-estrada.json)
    rua: { pesado: [0, 'período A'], muitoPesado: [1, 'período B'] },
    amostra: 1,
    rodar: (op) => {
      const r = E.simular(Object.assign({ semHistorico: true }, op));
      return { quase: r.quase === null ? null : 100 * r.quase, vEspaco: r.vEspaco, onda: r.onda, avisoLigado: 100 * r.fracaoAvisoLigado, batidas: r.batidas, menorEspaco: r.menorEspaco, noLimite: r.vezesNoLimite };
    },
    // o que não entra na comparação: onda (só sem conectados), aviso ligado e segurança
    info: (dias) => {
      const ondas = dias.map((d) => d.onda).filter((o) => o !== null);
      return {
        onda: ondas.length ? arred(media(ondas), 1) : null, diasComOnda: ondas.length,
        avisoLigado: arred(media(dias.map((d) => d.avisoLigado)), 3),
        diasAbaixoDe5: dias.filter((d) => d.quase !== null && d.quase < 5).length,
        diasAcimaDe50: dias.filter((d) => d.quase !== null && d.quase > 50).length,
        diasComBatida: dias.filter((d) => d.batidas > 0).length,
        diasNoLimite: dias.filter((d) => d.noLimite > 0).length,
        menorEspaco: arred(Math.min(...dias.map((d) => d.menorEspaco)), 2)
      };
    }
  },
  {
    chave: 'avenida', nome: 'A avenida do dia a dia', dias: 20,
    detalhe: 'Avenida de 800 m com duas faixas por sentido, três semáforos, ônibus, trocas de faixa, ruas laterais, distraídos e decisão no amarelo. Cada dia mede uma hora.',
    medidas: [
      { chave: 'viagem', nome: 'Viagem de 800 m', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'paradas', nome: 'Paradas por carro', unidade: 'paradas', melhor: 'menos', casas: 2 },
      { chave: 'freadas', nome: 'Freadas fortes a cada 100 carros', unidade: 'em 100', melhor: 'menos', casas: 2 },
      { chave: 'vermelho', nome: 'Passagens no vermelho a cada mil', unidade: 'por mil', melhor: 'menos', casas: 1 }
    ],
    condicoes: [300, 400, 500, 600, 700].map((q) => [`q${q}`, `${q} carros por hora em cada faixa`, { porFaixa: q }]).concat([
      ['atraso2', '600 carros por faixa, aviso chegando 2 s depois do verde (como em Hamburgo)', { porFaixa: 600, atrasoAviso: 2 }],
      ['soInfo', '600 carros por faixa, conectado só com a informação (mesma distância de um motorista)', { porFaixa: 600, soInformacao: true }]
    ]),
    extras: SEM.map(([c, p]) => [c, p, { problemas: { [p]: false } }]),
    amostra: 3,
    rodar: (op) => {
      const r = AV.simularAvenida(op);
      return { viagem: r.viagem, paradas: r.paradas, freadas: r.freadasPor100, vermelho: r.vermelhoPorMil, parado: r.tempoParado, livre: r.tempoLivre, saturou: r.saturou };
    }
  }
];

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// As ajudas que a cena roda (todas, se ela não disser), mais os extras (problemas desligados da avenida).
const ajudasDe = (c) => (c.ajudas ? c.ajudas.map((k) => AJUDAS.find((a) => a[0] === k)) : COMUNS);
const ajudasEExtras = (c) => ajudasDe(c).concat(c.extras || []);
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);
const quantil = (v, p) => { const s = v.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };
const resumo = (v) => ({ media: media(v), p10: quantil(v, 0.1), p90: quantil(v, 0.9) });

// a - b, dia a dia: média, intervalo de 95% e em quantos dias de cada 100 ficou melhor.
function comparar(a, b, melhor) {
  const d = a.map((x, i) => x - b[i]), n = d.length, m = media(d), t = T95[n - 1];
  if (!t) throw new Error(`sem valor t para ${n} dias`);
  const ep = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n);
  const bom = d.filter((x) => (melhor === 'mais' ? x > 1e-9 : x < -1e-9)).length;
  return { dif: m, de: m - t * ep, ate: m + t * ep, claro: m - t * ep > 0 || m + t * ep < 0, melhorou: Math.round(100 * bom / n) };
}

function medir({ cena, cond, ajuda, semente }) {
  const c = CENAS.find((x) => x.chave === cena);
  const a = ajudasEExtras(c).find((x) => x[0] === ajuda);
  return c.rodar(Object.assign({ semente }, c.condicoes.find((x) => x[0] === cond)[2], a[2]));
}

function rodarTudo(processos, cenas) {
  const tarefas = cenas.flatMap((c) => c.condicoes.flatMap(([cond]) => ajudasEExtras(c).flatMap(([ajuda]) =>
    Array.from({ length: c.dias }, (_, i) => ({ cena: c.chave, cond, ajuda, semente: PRIMEIRA + i, i })))));
  tarefas.sort((a, b) => (b.cena === 'avenida') - (a.cena === 'avenida'));
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { numeros: true } });
      const dar = () => { if (prox < tarefas.length) w.postMessage(tarefas[prox++]); else w.terminate(); };
      w.on('message', ({ t, r }) => {
        const k = `${t.cena}|${t.cond}|${t.ajuda}`;
        (saida[k] = saida[k] || [])[t.i] = r;
        if (++feitas % 500 === 0) process.stderr.write(`${feitas}/${tarefas.length}\n`);
        dar();
        if (feitas === tarefas.length) ok(saida);
      });
      w.on('error', erro);
      dar();
    }
  });
}

// O que foi medido na I-80 no período que a densidade imita (docs/dados/ngsim-alvos-estrada.json, gerado por
// analises/ngsim_alvos_estrada.py). Quase param: velocidade suavizada em 1 s e só os carros que cruzam o trecho,
// porque o anel conta passagens completas pelo trecho e o ruído do NGSIM infla a conta bruta (juiz, 15/12/2026).
function ruaDaEstrada([i, nome]) {
  const A = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'dados', 'ngsim-alvos-estrada.json'), 'utf8'));
  const p = A.periodos[i];
  return { nome: `${nome} (${p.minutos} min)`, quase: arred(100 * p.quase.suave_cruzam, 1), quaseBrutoTodos: arred(100 * p.quase.bruto_todos, 1), onda: p.onda, densidade: p.densidade };
}

// Junta os sorteios de uma cena numa tabela pequena, já arredondada.
function tabela(c, saida) {
  const g = { nome: c.nome, detalhe: c.detalhe, dias: c.dias, medidas: c.medidas, condicoes: {}, digital: {} };
  if (c.ajudas) g.ajudas = c.ajudas;
  const am = saida[`${c.chave}|${c.condicoes[c.amostra || 0][0]}|hoje`][0];
  c.medidas.forEach((m) => { g.digital[m.chave] = am[m.chave]; });
  c.condicoes.forEach(([cond, nome]) => {
    const hoje = saida[`${c.chave}|${cond}|hoje`], casas = {};
    ajudasEExtras(c).forEach(([ajuda]) => {
      const dias = saida[`${c.chave}|${cond}|${ajuda}`], cel = {};
      const saturou = dias.filter((d, i) => d.saturou || hoje[i].saturou).length;
      if (saturou) cel.saturou = dias.filter((d) => d.saturou).length;
      c.medidas.forEach((m) => {
        if (saturou) { cel[m.chave] = null; return; }
        const v = dias.map((d) => d[m.chave]), r = resumo(v), q = m.casas + 1;
        cel[m.chave] = { media: arred(r.media, q), p10: arred(r.p10, q), p90: arred(r.p90, q) };
        if (ajuda !== 'hoje') {
          const k = comparar(v, hoje.map((d) => d[m.chave]), m.melhor);
          Object.assign(cel[m.chave], { dif: arred(k.dif, q + 1), de: arred(k.de, q + 1), ate: arred(k.ate, q + 1), claro: k.claro, melhorou: k.melhorou });
        }
      });
      if (c.chave === 'avenida' && !saturou) { cel.parado = arred(media(dias.map((d) => d.parado)), 1); cel.livre = arred(media(dias.map((d) => d.livre)), 1); }
      if (c.info) cel.info = c.info(dias);
      casas[ajuda] = cel;
    });
    g.condicoes[cond] = { nome, casas };
    if (c.rua) g.condicoes[cond].rua = ruaDaEstrada(c.rua[cond]);
  });
  if (c.faixaEntreModelos) g.faixaEntreModelos = faixaDaEstrada(c.faixaEntreModelos, g.condicoes);
  if (c.notas) g.notas = c.notas.map((n) => (c.chave === 'estrada' ? textoDaEstrada(n, g) : n));
  if (c.observacoes) g.observacoes = c.observacoes;
  return g;
}

// Faixa entre modelos da estrada: o HDM em uso (pontos de quase paradas a menos com 50% conectados e com 50% de aviso,
// em cada densidade desta rodada) junto com os outros modelos rodados. Sem diferença clara, conta 0. A faixa sai em
// pontos inteiros, arredondada para fora (piso do menor, teto do maior): todo número de modelo citado no texto cabe
// dentro dela (o 6,9 do Gipps não fica abaixo de um "7"). Cada modelo fica guardado com os números dele.
function faixaDaEstrada(f, condicoes) {
  const ganho = (casa) => (casa && casa.quase && casa.quase.claro ? Math.max(0, -casa.quase.dif) : 0);
  const conds = Object.values(condicoes);
  const hdm = { modelo: `HDM em anel (o modelo desta tela), ${CENAS.find((c) => c.chave === 'estrada').dias} sorteios`,
    conectados: conds.map((k) => arred(ganho(k.casas.conectados50), 1)), aviso: conds.map((k) => arred(ganho(k.casas.aviso50), 1)) };
  const modelos = [hdm].concat(f.outros);
  const faixa = (q) => { const v = modelos.flatMap((m) => m[q]); return [Math.floor(Math.min(...v)), Math.ceil(Math.max(...v))]; };
  // Segurança viária primeiro: se o maior ganho do aviso vem de um modelo em que ele também aumentou as freadas no
  // limite de 9 m/s², a ressalva vai junto da faixa, em todo texto que a cita.
  const maxAviso = Math.max(...modelos.flatMap((m) => m.aviso));
  const ressalvaAviso = modelos.some((m) => m.avisoAumentouFreadasNoLimite && m.aviso.includes(maxAviso))
    ? 'No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s².' : null;
  return { medida: f.medida, conectados: faixa('conectados'), aviso: faixa('aviso'), ressalvaAviso, avisosDiferentes: f.avisos, modelos, origem: f.origem };
}
const textoComFaixa = (n, f) => n.replace('{conectados}', `${f.conectados[0]} a ${f.conectados[1]}`).replace('{aviso}', `${f.aviso[0]} a ${f.aviso[1]}`)
  .replace('{ressalvaAviso}', f.ressalvaAviso ? ' ' + f.ressalvaAviso : '');
// Texto da estrada com os números da rodada: a faixa entre modelos e, por período, {quase:…} (média de "hoje"),
// {rua:…} (quase param na I-80), {densidade:…} (do modelo) e {densidadeRua:…} (medida na I-80).
function textoDaEstrada(n, g) {
  const t = g.faixaEntreModelos ? textoComFaixa(n, g.faixaEntreModelos) : n;
  return t.replace(/\{(quase|rua|densidade|densidadeRua):(\w+)\}/g, (_, q, k) => {
    const c = g.condicoes[k];
    if (!c || !E.PERIODOS[k]) throw new Error(`textoDaEstrada: período desconhecido: ${k}`);
    if (q === 'quase') return br(c.casas.hoje.quase.media, 1);
    if (q === 'rua') return br(c.rua.quase, 1);
    if (q === 'densidade') return String(E.PERIODOS[k].densidade);
    return br(c.rua.densidade, 1);
  });
}

const br = (x, c) => (x === null || x === undefined ? '' : x.toFixed(c).replace('.', ',').replace('-', '−'));
const sinal = (x, c) => (Number(x.toFixed(c)) > 0 ? '+' : '') + br(Number(x.toFixed(c)) === 0 ? 0 : x, c);

// Estrada: o modelo contra a I-80, o aviso que quase não dispara, a segurança e a faixa de ganho entre modelos.
function estradaMd(c, aviso) {
  const conds = Object.values(c.condicoes), mq = c.medidas.find((m) => m.chave === 'quase');
  const curto = (k) => k.nome.replace(/ \(.*\)$/, '').toLowerCase();
  const o = ['### O modelo (hoje) contra a rodovia real (I-80)', '',
    '| Circunstância | Período da I-80 | Quase param: modelo | Quase param: I-80 | Onda de freada: modelo | Onda: I-80 | Densidade da I-80 |',
    '|---|---|---:|---:|---:|---:|---:|'];
  conds.forEach((k) => {
    const h = k.casas.hoje;
    o.push(`| ${k.nome} | ${k.rua.nome} | ${br(h.quase.media, 1)}% | ${br(k.rua.quase, 1)}% | ${h.info.onda === null ? 'sem onda' : br(h.info.onda, 1) + ' km/h'} | ${br(k.rua.onda, 1)} km/h | ${br(k.rua.densidade, 0)} carros/km |`);
  });
  o.push('', `Na I-80, "quase param" usa a velocidade suavizada em 1 s e só os carros que cruzam o trecho inteiro, como o anel conta passagens completas por trechos de ${E.PADRAO.trecho} m. Sem suavizar e contando todos os carros, dá ${conds.map((k) => br(k.rua.quaseBrutoTodos, 1) + '%').join(' e ')}: o ruído da transcrição do vídeo infla a conta (medida de 15/12/2026, docs/dados/ngsim.md). A onda do modelo é a média dos sorteios em que ela foi medida, com o mesmo método da I-80; o método só dá degraus (18, 21,6 e 27 km/h). Sem onda nos cenários com carros conectados: o método não serve para eles. MEDIDO NA I-80 (RUA REAL, EUA, 2005) e SIMULAÇÃO lado a lado: não é o Brasil.`, '');
  const PA = E.PADRAO.aviso, ligado = (a) => conds.map((k) => br(k.casas[a].info.avisoLigado, 2) + '% do tempo no ' + curto(k)).join(' e ');
  if (c.ajudas.includes('aviso50')) o.push(`**Os dois avisos.** O aviso no celular dispara pela queda de velocidade à frente: a média dos carros entre ${PA.quedaDe} e ${PA.alcance} m à frente cai abaixo de ${br(PA.quedaVelocidade * 3.6, 0)} km/h e fica ao menos ${br(PA.quedaDiferenca * 3.6, 0)} km/h abaixo da do próprio carro, como os alertas de fim de fila de verdade. Só ${br(100 * PA.adesao, 0)}% dos alertados reagem, ${br(100 * PA.falsoAlarme, 0)}% dos alertas são falsos e ${br(100 * PA.tardio.fracao, 0)}% chegam ${PA.tardio.atraso} s atrasados (ESTIMATIVA, Purdue/Drivewyze 2025; a origem de cada parâmetro fica em ORIGEM, simulador/estrada.js). O aviso só informa: o motorista decide. Ele ficou em efeito ${ligado('aviso50')} nos carros com aviso.`, '');
  if (c.ajudas.includes('avisoFreada50')) o.push(`**O aviso antigo (freada forte de um carro): o resultado nulo.** Com o gatilho antigo (freada de ${br(-PA.limiar, 0)} m/s² ou mais forte de um carro a mais de 5 km/h, até ${PA.alcance} m à frente), o aviso ficou em efeito ${ligado('avisoFreada50')} nos carros com aviso: no trânsito denso quase ninguém freia assim de repente. Por isso o número dele quase não muda nada. Fica na tabela para comparar.`, '');
  if (c.ajudas.includes('acc50')) o.push(`**ACC de fábrica.** O piloto automático adaptativo comum, com o controle de Gunter et al. (ganhos e atraso publicados; ORIGEM em simulador/estrada.js), sem o erro de estimativa do motorista e sem rede. Ele é instável em fila, como os testes de Gunter et al. mostraram. O motorista freia por cima dele quando o espaço fica curto: essa regra é ESCOLHA DO PROJETO, sem fonte, e pesa nos números. ${batidasDoAcc(conds, c.dias, curto)} Simulação, sem medição na rua.`, '');
  // Nada segura os carros no modelo: batida e freio no limite (9 m/s²) só são contados. Os sorteios são os mesmos em todas as casas.
  const ruins = conds.flatMap((k) => Object.keys(k.casas).filter((a) => k.casas[a].info.diasComBatida || k.casas[a].info.diasNoLimite)
    .map((a) => `${curto(k)}, ${R_NOME[a] || a}: ${k.casas[a].info.diasComBatida} com batida e ${k.casas[a].info.diasNoLimite} com freio no limite de 9 m/s²`));
  o.push(`Segurança no modelo (nada segura os carros: batida e freio no limite só são contados; os sorteios são os mesmos em todas as casas). Sorteios com problema, de ${c.dias}: ${ruins.length ? ruins.join('; ') + '; nas outras casas, nenhum' : 'nenhum, em nenhuma casa'}. Menor espaço livre entre carros: ${conds.map((k) => curto(k) + ', ' + Object.keys(k.casas).map((a) => br(k.casas[a].info.menorEspaco, 2) + ' m (' + (R_NOME[a] || a) + ')').join(', ')).join('; ')}.`, '');
  const f = c.faixaEntreModelos;
  if (f && mq) o.push(`**Faixa entre modelos (${mq.nome.toLowerCase()}).** Os conectados tiram de ${f.conectados[0]} a ${f.conectados[1]} pontos, e o aviso de ${f.aviso[0]} a ${f.aviso[1]} pontos, conforme o modelo.${f.ressalvaAviso ? ' ' + f.ressalvaAviso : ''}${f.avisosDiferentes ? ' ' + f.avisosDiferentes : ''} ${f.origem} Use a faixa, nunca um número só.`, '');
  c.notas.forEach((n) => o.push(n, ''));
  o.push(aviso, '');
  return o;
}
const R_NOME = Object.fromEntries(AJUDAS.map((a) => [a[0], a[1]]));

// Segurança primeiro: as batidas do ACC vão junto do texto dele, só nos períodos em que houve (sem "em 0 dos 200").
function batidasDoAcc(conds, dias, curto) {
  const com = conds.filter((k) => k.casas.acc50.info.diasComBatida > 0), sem = conds.filter((k) => !com.includes(k));
  if (!com.length) return `Nos ${dias} sorteios de cada período, o modelo não contou batida com o ACC (veja a segurança abaixo).`;
  return `Mesmo assim, houve batida no modelo em ${com.map((k) => k.casas.acc50.info.diasComBatida + ' dos ' + dias + ' sorteios no ' + curto(k)).join(' e ')}${sem.length ? '; no ' + sem.map(curto).join(' e no ') + ', nenhuma' : ''} (veja a segurança abaixo).`;
}

function markdown(R) {
  const o = ['# Os números de cada circunstância', '',
    `Gerado por \`node simulador/experimentos-numeros.js\`. Não edite à mão. Todo número daqui é **SIMULAÇÃO**. ${R.aviso}`, '',
    'Cada casa mostra a mudança média contra hoje, com o intervalo de 95% entre parênteses. Os sorteios são os mesmos com e sem a ajuda. "Sem diferença clara" quer dizer que o intervalo passa pelo zero. "A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora, ou que algum carro não saiu no prazo; aí a média perde o sentido e a tabela conta os dias.', ''];
  Object.values(R.cenas).forEach((c) => {
    o.push(`## ${c.nome}`, '', `${c.detalhe} ${c.dias} sorteios por casa.`, '');
    const lista = (c.ajudas || COMUNS.map((a) => a[0])).map((k) => R.ajudas.find((a) => a[0] === k)).slice(1);
    c.medidas.forEach((m) => {
      const cols = lista.map((a) => a[0]);
      o.push(`### ${m.nome} (melhor: ${m.melhor})`, '', `| Circunstância | Hoje (8 em cada 10 dias) | ${lista.map((a) => a[1]).join(' | ')} |`, `|---|---:|${cols.map(() => '---:').join('|')}|`);
      Object.values(c.condicoes).forEach((k) => {
        const h = k.casas.hoje[m.chave];
        o.push(`| ${k.nome} | ${h ? `${br(h.media, m.casas)} (${br(h.p10, m.casas)} a ${br(h.p90, m.casas)})` : `a rua não dá conta em ${k.casas.hoje.saturou} de ${c.dias} dias`} | ${cols.map((a) => {
          const x = k.casas[a][m.chave];
          if (!x) return `a rua não dá conta em ${k.casas[a].saturou} de ${c.dias} dias`;
          return x.claro ? `${sinal(x.dif, m.casas)} (${sinal(x.de, m.casas)} a ${sinal(x.ate, m.casas)})` : 'sem diferença clara';
        }).join(' | ')} |`);
      });
      o.push('');
    });
    if (c.observacoes) c.observacoes.forEach((n) => o.push(n, ''));
    if (c.notas) o.push(...estradaMd(c, R.aviso));
  });
  const A = R.cenas.avenida;
  if (A) {
    const nomes = { semOnibus: 'Ônibus parando na faixa', semAmarelo: 'Cada um decide de um jeito no amarelo', semTrocas: 'Troca de faixa', semLaterais: 'Ruas laterais', semDistraidos: 'Motoristas distraídos' };
    o.push('### Quanto cada coisa custa na viagem, por movimento (s)', '', `| O que | ${Object.values(A.condicoes).map((k) => k.nome).join(' | ')} |`, `|---|${Object.keys(A.condicoes).map(() => '---:').join('|')}|`);
    Object.entries(nomes).forEach(([s, n]) => o.push(`| ${n} | ${Object.values(A.condicoes).map((k) => {
      const x = k.casas[s].viagem;
      if (!x) return `a rua não dá conta em ${k.casas.hoje.saturou || 0} de ${A.dias} dias com isso, e em ${k.casas[s].saturou} sem isso`;
      return x.claro ? sinal(-x.dif, 0) : 'sem diferença clara';
    }).join(' | ')} |`));
    o.push('');
  }
  return o.join('\n');
}

async function principal() {
  const args = process.argv.slice(2), processos = Number(args[0]) || 4, quais = args.slice(1);
  const arq = path.join(__dirname, 'numeros-resultados.js');
  const cenas = quais.length ? CENAS.filter((c) => quais.includes(c.chave)) : CENAS;
  const antes = quais.length && fs.existsSync(arq) ? require(arq).cenas : {};
  const saida = await rodarTudo(processos, cenas);
  const R = { aviso: TF.AVISO, primeiraSemente: PRIMEIRA, ajudas: AJUDAS.map((a) => [a[0], a[1]]), cenas: {} };
  CENAS.forEach((c) => { if (cenas.includes(c)) R.cenas[c.chave] = tabela(c, saida); else if (antes[c.chave]) R.cenas[c.chave] = antes[c.chave]; });
  fs.writeFileSync(arq, `// Gerado por node simulador/experimentos-numeros.js. Não edite à mão.\n(function (raiz, R) {\n  if (typeof module === 'object' && module.exports) module.exports = R;\n  else raiz.NumerosTempoFantasma = R;\n})(this, ${JSON.stringify(R)});\n`);
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-NUMEROS.md'), markdown(R));
}

if (!isMainThread && workerData && workerData.numeros) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = { AJUDAS, COMUNS, CENAS, br, PRIMEIRA, ajudasDe, comparar, resumo, medir, markdown, faixaDaEstrada, textoComFaixa, textoDaEstrada, batidasDoAcc };
