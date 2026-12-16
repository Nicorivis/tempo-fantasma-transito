/*
 * Gera os números das cenas "Fila dupla" (simulador/avenida.js, cena E) e "No gargalo" (simulador/gargalo.js, cena F).
 * Rodar na raiz do projeto:  node simulador/experimentos-gargalos.js [processos]
 * Saída: simulador/gargalos-resultados.js e docs/RESULTADOS-GARGALOS.md. Não edite as saídas à mão.
 *
 * Cada cenário roda 200 sorteios (sementes 8000 a 8199). A mesma semente nos dois cenários faz a comparação pareada
 * contra a base da cena (sem fila dupla e ninguém bloqueando; a queda toda), com a conta de experimentos-cruzamentos.js.
 * Mesmo formato de experimentos-cruzamentos.js (ESCOLHA DO PROJETO).
 * Na fila dupla, roda também a avenida saturada (SATURADA), para comparar a vazão com e sem a van.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const TF = require('./nucleo.js');
const AV = require('./avenida.js');
const GA = require('./gargalo.js');
const { comparar } = require('./experimentos-cruzamentos.js');

const PRIMEIRA = 8000; // ESCOLHA DO PROJETO: sementes que nenhuma cena usou
const SORTEIOS = 200;
const MARCA = 'ESTIMATIVA (simulação deste modelo, não medição)';
// Rodada curta dos testes (curta: true): só a fila dupla encurta, para o arquivo de teste rodar em menos de 30 s.
// Os números gravados vêm sempre da rodada inteira.
const CURTA = { aquecimento: 60, medido: 120, limiteExtra: 60 }; // s, ESCOLHA DO PROJETO (só teste)
// Avenida saturada: chegam mais carros do que o semáforo do meio dá conta, e o que passa por ele é a vazão máxima da
// aproximação, não a demanda. Mesmas opções de fila-dupla-vazao.test.js (ESCOLHA DO PROJETO). limiteExtra 0 porque
// passaramNoMeio só conta durante a medida. Na rodada curta dos testes, usa a duração de CURTA.
const SATURADA = { porFaixa: 1000, aquecimento: 300, medido: 1200, limiteExtra: 0 };
const SAT_POSICOES = [['nao', 'nao'], ['perto', 'perto'], ['meio', 'meioDaQuadra']];

const FD = AV.CENA_E.filaDupla, TR = AV.CENA_E.travessia;
const POSICOES = [['nao', 'nao', 'Sem fila dupla'], ['perto', 'perto', `Van a ${FD.perto} m do semáforo`], ['meio', 'meioDaQuadra', `Van no meio da quadra, a ${FD.meioDaQuadra} m do semáforo`]];
const BLOQUEIAM = [0, 0.1, 0.2, 0.4];
const QUEDAS = [['toda', 'Queda toda (10%, hoje)', 0.10], ['metade', 'Metade da queda (5%, e se)', 0.05], ['nenhuma', 'Sem queda (0%)', 0],
  ['queda8', 'Queda de 8%', 0.08], ['queda15', 'Queda de 15%', 0.15]];

const CENAS = [
  {
    chave: 'filaDupla', nome: 'Fila dupla', modelo: 'simulador/avenida.js', base: 'nao0',
    aquece: AV.PADRAO.aquecimento, mede: AV.PADRAO.medido,
    detalhe: `Avenida de duas faixas por sentido e três semáforos (simulador/avenida.js, com a demanda e os motoristas de "Na avenida"; ORIGEM em simulador/avenida.js). Na fila dupla, uma van de ${FD.comprimento} m fica parada a hora toda na faixa da direita do primeiro sentido, a ${FD.perto} m ou a ${FD.meioDaQuadra} m da linha do semáforo do meio (ESCOLHA DO PROJETO; ORIGEM_CENA_E em simulador/avenida.js). Em todos os cenários, cada cruzamento tem uma rua que cruza com ${TR.porHora} veíc/h somando os dois lados (ESCOLHA DO PROJETO), e uma fração de 0% a 40% dos motoristas da avenida não espera espaço do outro lado para entrar no cruzamento no verde: se a fila de baixo estiver cheia, para no meio dele (ESCOLHA DO PROJETO, a faixa das cenas sugeridas no estudo das causas).`,
    cenarios: POSICOES.flatMap(([k, filaDupla, nome]) => BLOQUEIAM.map((b) => [k + Math.round(100 * b),
      `${nome}, ${b ? Math.round(100 * b) + '% param no meio do cruzamento se faltar espaço' : 'ninguém para no meio do cruzamento'}`, { filaDupla, travessia: true, bloqueiam: b }])),
    medidas: [
      { chave: 'viagem', nome: 'Tempo médio de viagem na avenida', unidade: 's', melhor: 'menos', casas: 1 },
      { chave: 'passaramNoMeio', nome: 'Carros que passam pelo semáforo do meio, no sentido da van', unidade: 'veíc/h', melhor: 'mais', casas: 0 },
      { chave: 'esperaTravessia', nome: 'Espera média de quem atravessa pela rua que cruza', unidade: 's', melhor: 'menos', casas: 1 },
      { chave: 'caixaBloqueada', nome: 'Tempo de cruzamento bloqueado no verde da rua que cruza, somando os três', unidade: 'min', melhor: 'menos', casas: 2 },
      // 100 × (1 − naoSairam / medidos), com naoSairam de resultado() em avenida.js: quem chegou na medida e ainda
      // não tinha saído quando a rodada acabou (o prazo extra é PADRAO.limiteExtra).
      { chave: 'concluidos', nome: 'Concluídos', unidade: '% dos carros medidos que saíram', melhor: 'mais', casas: 0 }
    ],
    // Roda até o fim da avenida (medida e prazo extra para os medidos saírem). Devolve as medidas lidas.
    rodar: (op, curta) => {
      const sim = AV.criarAvenida(Object.assign({}, op, curta ? CURTA : {}));
      // antes do primeiro passo, "faltam" é o total de carros medidos (ninguém medido chegou ainda)
      const medidos = sim.sentidos[0].faltam() + sim.sentidos[1].faltam();
      while (!sim.terminou()) sim.passo();
      return CENAS[0].ler(sim.resultado(), medidos);
    },
    ler: (r, medidos) => ({
      viagem: r.viagem, passaramNoMeio: r.cenaE.passaramNoMeio, esperaTravessia: r.cenaE.travessia.esperaMedia,
      caixaBloqueada: r.cenaE.travessia.caixaBloqueada, concluidos: medidos > 0 ? 100 * (1 - r.naoSairam / medidos) : null,
      encostou: r.encostou
    })
  },
  {
    chave: 'gargalo', nome: 'No gargalo', modelo: 'simulador/gargalo.js', base: 'toda',
    // Começa com a rodovia vazia, mede a hora de pico e segue até a fila sumir (limite de 4 h).
    aquece: 0, mede: GA.PADRAO.pico,
    detalhe: `Uma faixa de rodovia com um gargalo de ${GA.PADRAO.capacidade.toLocaleString('pt-BR')} veíc/h sem queda; a demanda fica ${Math.round(100 * GA.PADRAO.excesso)}% acima da capacidade por ${GA.PADRAO.pico / 60} min e cai para ${Math.round(100 * GA.PADRAO.depois)}% dela depois, até a fila sumir, com limite de ${GA.PADRAO.limite / 3600} h (ESCOLHA DO PROJETO; ORIGEM em simulador/gargalo.js). A queda de capacidade liga quando a fila chega a ${GA.PADRAO.liga} carros e desliga só quando ela zera (ESCOLHA DO PROJETO e INFERÊNCIA; ORIGEM em simulador/gargalo.js).`,
    cenarios: QUEDAS.map(([k, nome, queda]) => [k, nome, { queda }]),
    medidas: [
      { chave: 'filaNoPico', nome: 'Fila acumulada na hora de pico', unidade: 'veíc·h', melhor: 'menos', casas: 1 },
      { chave: 'atrasoNoPico', nome: 'Atraso médio de quem chega na hora de pico', unidade: 's', melhor: 'menos', casas: 0 },
      { chave: 'filaMaxima', nome: 'Maior fila', unidade: 'carros', melhor: 'menos', casas: 0 },
      { chave: 'minutosAteSumir', nome: 'Minutos até a fila sumir, contados do fim do pico', unidade: 'min', melhor: 'menos', casas: 1 },
      // compara: false: com fila, a vazão é a capacidade que o cenário aplica (capacidade × (1 − queda)); a diferença
      // contra a base só repetiria a queda escolhida.
      { chave: 'vazaoNaFila', nome: 'Vazão no gargalo com fila', unidade: 'veíc/h', melhor: 'mais', casas: 0, compara: false,
        porQueNaoCompara: 'é a capacidade que cada cenário aplica, e a diferença só repetiria a queda escolhida' }
    ],
    // Chegadas e saídas são agendadas em tempo exato; o passo só decide quando se olha (ORIGEM de gargalo.js, dt).
    rodar: (op) => {
      const m = GA.criar(op);
      while (!m.terminou()) m.passo(GA.PADRAO.dt);
      return CENAS[1].ler(m.medir());
    },
    ler: (r) => ({ filaNoPico: r.filaNoPico, atrasoNoPico: r.atrasoNoPico, filaMaxima: r.filaMaxima, minutosAteSumir: r.minutosAteSumir, vazaoNaFila: r.vazaoNaFila })
  }
];

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);
const quantil = (v, p) => { const s = v.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };

// Um sorteio da avenida saturada: carros por hora que passam pelo semáforo do meio, no sentido da van.
function medirSaturada({ cenario, semente, curta }) {
  const filaDupla = SAT_POSICOES.find((x) => x[0] === cenario)[1];
  const op = Object.assign({ semente, filaDupla, medirCenaE: true }, SATURADA, curta ? { aquecimento: CURTA.aquecimento, medido: CURTA.medido } : {});
  const r = AV.simularAvenida(op).cenaE.passaramNoMeio;
  if (!Number.isFinite(r)) throw new Error(`saturada.${cenario}: sem número na semente ${semente}`);
  return { passaramNoMeio: r };
}

// Um sorteio de um cenário: roda e lê as medidas.
function medir({ cena, cenario, semente, curta }) {
  if (cena === 'saturada') return medirSaturada({ cenario, semente, curta });
  const c = CENAS.find((x) => x.chave === cena);
  const op = c.cenarios.find((x) => x[0] === cenario)[2];
  const r = c.rodar(Object.assign({ semente }, op), curta);
  c.medidas.forEach((x) => { if (!Number.isFinite(r[x.chave])) throw new Error(`${cena}.${cenario}.${x.chave}: sem número na semente ${semente}`); });
  return r;
}

function tarefas(sorteios, curta) {
  const de = (cena, cenario) => Array.from({ length: sorteios }, (_, i) => ({ cena, cenario, semente: PRIMEIRA + i, i, curta: !!curta }));
  return CENAS.flatMap((c) => c.cenarios.flatMap(([cenario]) => de(c.chave, cenario)))
    .concat(SAT_POSICOES.flatMap(([cenario]) => de('saturada', cenario)));
}

// Sem processos, roda tudo aqui mesmo (rodada de teste).
function rodarAqui(sorteios, curta) {
  const saida = {};
  tarefas(sorteios, curta).forEach((t) => { (saida[`${t.cena}|${t.cenario}`] = saida[`${t.cena}|${t.cenario}`] || [])[t.i] = medir(t); });
  return saida;
}

function rodarEmProcessos(sorteios, processos) {
  // a avenida é a parte lenta: vai primeiro
  const lista = tarefas(sorteios, false).sort((a, b) => (a.cena === 'gargalo' ? 1 : 0) - (b.cena === 'gargalo' ? 1 : 0));
  const saida = {};
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { gargalos: true } });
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

const resumo = (v, q) => ({ media: arred(media(v), q), de: arred(quantil(v, 0.025), q), ate: arred(quantil(v, 0.975), q) });

// A avenida saturada: média e faixa do que passa pelo semáforo do meio em cada posição da van, e o corte da vazão
// contra "sem a van", sorteio a sorteio com a mesma semente (100 × (1 − com a van / sem a van)).
function saturada(saida, sorteios, curta) {
  const v = (k) => saida[`saturada|${k}`].map((d) => d.passaramNoMeio);
  const sem = v('nao');
  const corte = (k) => resumo(v(k).map((x, i) => {
    if (!(sem[i] > 0)) throw new Error(`saturada: nada passou sem a van no sorteio ${i}`);
    return 100 * (1 - x / sem[i]);
  }), 1);
  return {
    porFaixa: SATURADA.porFaixa, aquece: curta ? CURTA.aquecimento : SATURADA.aquecimento, mede: curta ? CURTA.medido : SATURADA.medido,
    sorteios, marcacao: MARCA,
    nao: resumo(sem, 1), perto: resumo(v('perto'), 1), meio: resumo(v('meio'), 1), cortePerto: corte('perto'), corteMeio: corte('meio')
  };
}

// Junta os sorteios numa tabela pequena, já arredondada.
function tabela(saida, sorteios, curta) {
  const R = { aviso: TF.AVISO, primeiraSemente: PRIMEIRA, sorteios, marcacao: MARCA, cenas: {} };
  CENAS.forEach((c) => {
    const base = saida[`${c.chave}|${c.base}`];
    const curto = curta && c.chave === 'filaDupla';
    const g = { nome: c.nome, modelo: c.modelo, detalhe: c.detalhe, base: c.base,
      aquece: curto ? CURTA.aquecimento : c.aquece, mede: curto ? CURTA.medido : c.mede,
      medidas: c.medidas.map((m) => Object.assign({ chave: m.chave, nome: m.nome, unidade: m.unidade, melhor: m.melhor, casas: m.casas, compara: m.compara !== false },
        m.compara === false ? { porQueNaoCompara: m.porQueNaoCompara } : {})), cenarios: {} };
    if (c.chave === 'gargalo') {
      g.excesso = GA.PADRAO.excesso;
      g.marcacoes = {
        teto: 'ESTIMATIVA (conta da nota 04 das causas: queda / (excesso + queda), teto teórico)',
        semQuedaMenos: 'ESTIMATIVA (simulação deste modelo, sorteio a sorteio com a mesma semente)',
        semQuedaMenosAteSumir: 'ESTIMATIVA (simulação deste modelo, sorteio a sorteio com a mesma semente)'
      };
    }
    c.cenarios.forEach(([k, nome, opcoes]) => {
      const dias = saida[`${c.chave}|${k}`];
      const cel = { nome, opcoes, marcacao: MARCA };
      c.medidas.forEach((m) => {
        const v = dias.map((d) => d[m.chave]), q = m.casas + 1;
        cel[m.chave] = resumo(v, q);
        if (k !== c.base && m.compara !== false) {
          const x = comparar(v, base.map((d) => d[m.chave]), m.melhor);
          cel[m.chave].contraBase = { dif: arred(x.dif, q + 1), de: arred(x.de, q + 1), ate: arred(x.ate, q + 1), claro: x.claro, melhorou: x.melhorou };
        }
      });
      if (c.chave === 'filaDupla') {
        cel.info = { encostou: dias.reduce((s, d) => s + d.encostou, 0) };
      } else {
        // teto teórico (conta) e quanto a fila no pico e os minutos até sumir caem sem a queda neste modelo, sorteio a sorteio
        cel.teto = arred(100 * GA.tetoTeorico({ excesso: GA.PADRAO.excesso, queda: opcoes.queda }), 1);
        const sem = saida[`${c.chave}|nenhuma`];
        const semQueda = (q) => resumo(dias.map((d, i) => {
          if (k === 'nenhuma') return 0;
          if (!(d[q] > 0)) throw new Error(`gargalo.${k}: ${q} zero no sorteio ${i}`);
          return 100 * (1 - sem[i][q] / d[q]);
        }), 2);
        cel.semQuedaMenos = semQueda('filaNoPico');
        cel.semQuedaMenosAteSumir = semQueda('minutosAteSumir');
      }
      g.cenarios[k] = cel;
    });
    if (c.chave === 'filaDupla') g.saturada = saturada(saida, sorteios, curta);
    R.cenas[c.chave] = g;
  });
  return R;
}

const br = (x, c) => x.toFixed(c).replace('.', ',').replace('-', '−');
const sinal = (x, c) => (Number(x.toFixed(c)) > 0 ? '+' : '') + br(Number(x.toFixed(c)) === 0 ? 0 : x, c);
const minutos = (s) => (s % 60 ? br(s / 60, 1) : String(s / 60));

function tabelasDasMedidas(o, c) {
  c.medidas.forEach((m) => {
    o.push(m.compara === false ? `### ${m.nome} (${m.unidade}; não se compara entre cenários: ${m.porQueNaoCompara})` : `### ${m.nome} (${m.unidade}; melhor: ${m.melhor})`, '', '| Cenário | Média | Faixa dos sorteios | Contra a base | Marcação |', '|---|---:|---:|---:|---|');
    Object.entries(c.cenarios).forEach(([k, cen]) => {
      const x = cen[m.chave], d = x.contraBase;
      const contra = m.compara === false ? 'não se compara' : k === c.base ? 'é a base' : d.claro ? `${sinal(d.dif, m.casas)} (${sinal(d.de, m.casas)} a ${sinal(d.ate, m.casas)})` : 'sem diferença clara';
      o.push(`| ${cen.nome} | ${br(x.media, m.casas)} | ${br(x.de, m.casas)} a ${br(x.ate, m.casas)} | ${contra} | ESTIMATIVA (simulação) |`);
    });
    o.push('');
  });
}

function textoFilaDupla(c) {
  const s = c.saturada, cp = s.cortePerto;
  const metade = cp.media >= 40 && cp.media <= 60;
  return [
    `A van fica parada a hora toda, do começo ao fim da rodada (ESCOLHA DO PROJETO, o "enquanto durar" do estudo das causas): uma entrega curta atrasa menos, e quanto fica "a medir" (NÃO ENCONTRADO).`, '',
    `A rua que cruza é uma fila sem quadra em cada cruzamento (ESCOLHA DO PROJETO): só passa no verde dela e com a caixa do cruzamento livre, não ocupa a avenida e não devolve fila para ela. Sem rede de quadras não há travamento em grade, e a cena subestima o pior caso (INFERÊNCIA). Parar no meio do cruzamento só pesa quando a fila de baixo chega até ele.`, '',
    `Numa simulação da Universidade da Flórida, o atraso fica estável até cerca de 20% de veículos bloqueando o cruzamento e dispara depois disso (SÓ TRECHO; SIMULAÇÃO, não rua). Este modelo não reproduz esse número: sem rede de quadras, ele não tem o travamento em grade daquela simulação (INFERÊNCIA).`, '',
    `Em Washington, zonas de carga em 9 locais levaram a −64% de fila dupla e de retornos ilegais (SÓ TRECHO; RUA). Isso mede infrações, não tempo: a cena não transforma esse número em minutos (ESCOLHA DO PROJETO).`, '',
    `Com a demanda de "Na avenida", o semáforo do meio dá conta de quem chega quando não há van: o que passa por ele sem a van é a demanda, não a vazão máxima da aproximação (INFERÊNCIA). Para ver a vazão, o gerador roda também a avenida saturada, com ${s.porFaixa} veíc/h chegando por faixa, ${minutos(s.aquece)} min de aquecimento e ${minutos(s.mede)} min de medida, em ${s.sorteios} sorteios (ESCOLHA DO PROJETO). Saturada, passam pelo semáforo do meio ${br(s.nao.media, 0)} veíc/h sem a van, ${br(s.perto.media, 0)} com a van perto e ${br(s.meio.media, 0)} com a van no meio da quadra (${MARCA}). Com a van perto, a vazão cai ${br(cp.media, 0)}% contra sem a van, sorteio a sorteio (faixa dos sorteios de ${br(cp.de, 0)}% a ${br(cp.ate, 0)}%; ${MARCA}), ${metade ? 'perto da metade' : 'longe da metade'} que a conta simples da nota 02 das causas previa (HIPÓTESE).`, '',
    `O tempo médio de viagem conta só quem saiu da avenida até o fim da rodada. Quem ficou preso entra em "Concluídos", e quando muitos ficam presos o tempo de viagem fica menor do que seria (INFERÊNCIA, da conta de resultado() em simulador/avenida.js).`, ''
  ];
}

// Antes das tabelas: o que o modelo é e qual medida vem primeiro. A redução nos minutos até sumir também é teto
// (desenho das cenas E e F, decisão 12), e "maior" ou "não maior" sai dos números de R.
function textoGargalo(c) {
  const t = c.cenarios.toda, pico = t.semQuedaMenos.media, sumir = t.semQuedaMenosAteSumir.media;
  return [
    'Este é um modelo de fila: aplica a queda medida, não a faz nascer (ESCOLHA DO PROJETO). A queda de 8% a 15% quando a fila se forma é CONFIRMADO (resumo), RUA (Yuan, Knoop e Hoogendoorn, 2015). Anderson e Davis não acharam queda de capacidade no início da fila em três gargalos da Califórnia (CONFIRMADO (resumo)): a queda não aparece em todo gargalo.', '',
    'A fila acumulada no pico é a medida principal (ESCOLHA DO PROJETO). Com queda, a fila também demora mais a sumir.',
    `Em %, se a queda de 10% sumisse, os minutos até sumir encolheriam ${br(sumir, 1)}% neste modelo, ${sumir > pico ? 'maior que' : 'não maior que'} os ${br(pico, 1)}% da fila no pico (${c.marcacoes.semQuedaMenosAteSumir}). Isso também é um teto teórico, e não um resultado esperado: nenhum teste de rua chegou a esse teto com informação ao motorista.`, ''
  ];
}

// Depois das tabelas: o teto (sempre com "nenhum teste de rua") e a metade (sempre "e se").
function textoTeto(c) {
  const t = c.cenarios, m = t.metade.filaNoPico.contraBase;
  const parte = (100 * -m.dif) / t.toda.filaNoPico.media; // quanto da fila no pico da queda toda some com a metade
  return [
    '### Parte da fila no pico que some sem a queda (%, teto teórico)', '',
    `Se a queda de 10% sumisse, a fila acumulada no pico encolheria ${br(t.toda.teto, 1)}%, pela conta da nota 04 das causas (${c.marcacoes.teto}); com 8% seriam ${br(t.queda8.teto, 1)}% e com 15%, ${br(t.queda15.teto, 1)}% (ESTIMATIVA). Neste modelo, com os sorteios, a fila no pico fica ${br(t.toda.semQuedaMenos.media, 1)}% menor sem a queda de 10% (${c.marcacoes.semQuedaMenos}). Isso é um teto teórico, o que se teria se a queda sumisse inteira: nenhum teste de rua chegou a esse teto com informação ao motorista.`, '',
    `O cenário "metade da queda" (5%) é um "e se": quanto um aviso ao motorista reduz a queda de capacidade é NÃO ENCONTRADO. Com a queda pela metade, a fila acumulada no pico muda ${sinal(m.dif, 1)} veíc·h em média contra a queda toda (intervalo de 95% de ${sinal(m.de, 1)} a ${sinal(m.ate, 1)}; ESTIMATIVA, simulação deste modelo), e isso não é previsão. Isso é ${br(parte, 0)}% da fila no pico com a queda toda (ESTIMATIVA, simulação deste modelo). A tabela abaixo é outra conta: em cada linha, quanto some se a queda daquele cenário sumisse inteira (ESTIMATIVA).`, '',
    '| Cenário | Se a queda do cenário sumisse inteira: pela conta | Neste modelo, média | Faixa dos sorteios | Marcação |', '|---|---:|---:|---:|---|',
    ...Object.values(t).map((cen) => {
      const x = cen.semQuedaMenos;
      return `| ${cen.nome} | ${br(cen.teto, 1)} | ${br(x.media, 1)} | ${br(x.de, 1)} a ${br(x.ate, 1)} | ESTIMATIVA (conta; simulação) |`;
    }),
    ''
  ];
}

function markdown(R) {
  const o = ['# Os números das cenas Fila dupla e No gargalo', '',
    `Gerado por \`node simulador/experimentos-gargalos.js\`. Não edite à mão. ${R.aviso}`, '',
    `Todo número das tabelas é ${MARCA}. Cada cenário roda ${R.sorteios} sorteios, com as sementes de ${R.primeiraSemente} a ${R.primeiraSemente + R.sorteios - 1} (ESCOLHA DO PROJETO). A faixa dos sorteios vai do percentil 2,5 ao 97,5: 95% dos sorteios ficam dentro dela (ESCOLHA DO PROJETO). "Contra a base" é a diferença média para a base da cena, sorteio a sorteio com a mesma semente, e entre parênteses o intervalo de 95% dessa média (ESCOLHA DO PROJETO, a conta de \`experimentos-cruzamentos.js\`). "Sem diferença clara" quer dizer que o intervalo passa pelo zero.`, ''];
  Object.values(R.cenas).forEach((c) => {
    const base = c.cenarios[c.base].nome;
    const duracao = c === R.cenas.gargalo
      ? `Cada sorteio começa com a rodovia vazia, mede a hora de pico de ${minutos(c.mede)} min e segue até a fila sumir (ESCOLHA DO PROJETO).`
      : `Cada sorteio aquece ${minutos(c.aquece)} min e mede ${minutos(c.mede)} min (ESCOLHA DO PROJETO).`;
    o.push(`## ${c.nome}`, '', `${c.detalhe} ${duracao} A base da cena é "${base}" (ESCOLHA DO PROJETO). Modelo: \`${c.modelo}\`.`, '');
    if (c === R.cenas.filaDupla) o.push(...textoFilaDupla(c));
    if (c === R.cenas.gargalo) o.push(...textoGargalo(c));
    tabelasDasMedidas(o, c);
    if (c === R.cenas.gargalo) o.push(...textoTeto(c));
    if (c === R.cenas.filaDupla) {
      const soma = (q) => Object.values(c.cenarios).reduce((s, k) => s + k.info[q], 0);
      o.push(`Segurança no modelo: somando os sorteios de todos os cenários, ${soma('encostou')} vezes em que um carro encostou no da frente (ESTIMATIVA, simulação deste modelo). Por construção, a rua que cruza só sai com a caixa do cruzamento vazia e no verde dela, e o modelo não conta conflito entre ela e a avenida (ESCOLHA DO PROJETO). O modelo não mede risco.`, '');
    }
  });
  o.push('Nada aqui manda ninguém avançar, entrar ou acelerar: é um modelo de como o trânsito anda, não um conselho.', '', R.aviso, '');
  return o.join('\n');
}

function gerar({ sorteios = SORTEIOS, curta = false } = {}) {
  return tabela(rodarAqui(sorteios, curta), sorteios, curta);
}

function conteudoJs(R) {
  return `// Gerado por node simulador/experimentos-gargalos.js. Não edite à mão.\n(function (raiz, R) {\n  if (typeof module === 'object' && module.exports) module.exports = R;\n  else raiz.GargalosResultados = R;\n})(this, ${JSON.stringify(R)});\n`;
}

async function principal() {
  const processos = Number(process.argv[2]) || 4;
  const inicio = Date.now();
  const R = tabela(await rodarEmProcessos(SORTEIOS, processos), SORTEIOS, false);
  fs.writeFileSync(path.join(__dirname, 'gargalos-resultados.js'), conteudoJs(R));
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-GARGALOS.md'), markdown(R));
  process.stderr.write(`pronto em ${Math.round((Date.now() - inicio) / 1000)} s com ${processos} processos\n`);
}

if (!isMainThread && workerData && workerData.gargalos) parentPort.on('message', (t) => parentPort.postMessage({ t, r: medir(t) }));
else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = { CENAS, PRIMEIRA, SORTEIOS, SATURADA, comparar, medir, gerar, tabela, markdown, conteudoJs };
