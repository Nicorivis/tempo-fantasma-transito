/*
 * Gera a tabela da avenida: quanto cada problema do dia a dia custa, em segundos por viagem, e quanto a ajuda muda.
 * Rodar na raiz do projeto:  node simulador/experimentos-avenida.js [processos]
 * Saída: docs/RESULTADOS-AVENIDA.md e simulador/avenida-resultados.js. Não edite as saídas à mão.
 *
 * Cada linha compara os mesmos 20 dias simulados (mesmos carros, motoristas e horários) com e sem a mudança.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const AV = require('./avenida.js');

const N = 20;
const PRIMEIRA = 1000; // sementes que não foram usadas para ajustar a troca de faixa
const T95 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 9: 2.262, 19: 2.093 };

const PROBLEMAS = [
  ['onibus', 'Ônibus parando na faixa', { problemas: { onibus: false } }],
  ['amarelo', 'Cada um decide de um jeito no amarelo', { problemas: { amarelo: false } }],
  ['trocas', 'Troca de faixa', { problemas: { trocas: false } }],
  ['laterais', 'Carros entrando e saindo pelas ruas laterais', { problemas: { laterais: false } }],
  ['distraidos', 'Motoristas distraídos', { problemas: { distraidos: false } }]
];
const AJUDAS = [
  ['aviso', 'Aviso do verde em metade dos carros', { fracaoAviso: 0.5 }],
  ['conectados', 'Metade dos carros conectada', { fracaoConectados: 0.5 }]
];
const OUTROS = [
  ['baia', 'Ônibus parando em baia', { problemas: { onibus: 'baia' } }],
  ['avisoTodos', 'Aviso do verde em todos os carros', { fracaoAviso: 1 }],
  ['conectadosTodos', 'Todos os carros conectados', { fracaoConectados: 1 }],
  ['para25', 'Um quarto dos ônibus para no ponto', { fracaoPara: 0.25 }],
  ['para100', 'Todos os ônibus param no ponto', { fracaoPara: 1 }],
  ['tempo10', 'Parada média de 10 s no ponto', { tempoNoPonto: 10 }],
  ['tempo30', 'Parada média de 30 s no ponto', { tempoNoPonto: 30 }],
  ['para100tempo30', 'Todos param, por 30 s em média', { fracaoPara: 1, tempoNoPonto: 30 }],
  ['avisoAtraso2', 'Aviso do verde em metade dos carros, chegando 2 s depois do verde (mediana de Hamburgo)', { fracaoAviso: 0.5, atrasoAviso: 2 }],
  ['conectadosSoInfo', 'Metade dos carros conectada, mas mantendo a distância de um motorista (só a informação, sem automação)', { fracaoConectados: 0.5, soInformacao: true }],
  ['amareloFreio', 'No amarelo, todos param se dá para frear com até 3,0 m/s², em vez de todos com o limite de 3,75 s', { amareloFreio: true, problemas: { amarelo: false } }],
  ['passoMenor', 'Conferência: passo de cálculo de 0,05 s no lugar de 0,1 s', { dt: 0.05 }]
];
const MEDIDAS = [
  ['viagem', 'Viagem (s)'], ['paradas', 'Paradas por carro'], ['freadasPor100', 'Freadas fortes por 100 carros'],
  ['passaramPorHora', 'Veículos por hora'], ['vermelhoPorMil', 'Passagens no vermelho, por mil']
];

const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const arred = (x, c) => (x === null || x === undefined ? null : Math.round(x * 10 ** c) / 10 ** c);

// Diferença a - b, dia a dia, com intervalo de 95%.
function pareada(a, b) {
  const d = a.map((x, i) => x - b[i]), n = d.length, m = media(d);
  const ep = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n);
  const t = T95[n - 1];
  if (!t) throw new Error(`sem valor t para ${n} dias`);
  return { dif: m, de: m - t * ep, ate: m + t * ep, claro: m - t * ep > 0 || m + t * ep < 0 };
}
// a - b na viagem, ou o aviso de que a fila não para de crescer em algum dia.
function linha(a, b) {
  const saturou = a.filter((r, i) => r.saturou || b[i].saturou).length;
  if (saturou) return { saturou, dif: null, de: null, ate: null, claro: false };
  return Object.assign({ saturou: 0 }, pareada(a.map((r) => r.viagem), b.map((r) => r.viagem)));
}

function rodarTudo(processos) {
  const cenarios = [['base', 'Dia comum', {}], ...PROBLEMAS, ...AJUDAS, ...OUTROS];
  const tarefas = cenarios.flatMap(([chave, , op]) => Array.from({ length: N }, (_, i) => ({ chave, i, op: Object.assign({ semente: PRIMEIRA + i }, op) })));
  const saida = {};
  cenarios.forEach(([c]) => { saida[c] = new Array(N); });
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < processos; p++) {
      const w = new Worker(__filename, { workerData: { avenida: true } });
      const dar = () => { if (prox < tarefas.length) w.postMessage(tarefas[prox++]); else w.terminate(); };
      w.on('message', (r) => {
        saida[r.chave][r.i] = r.resultado;
        if (++feitas % 40 === 0) console.log(`${feitas} de ${tarefas.length}`);
        if (feitas === tarefas.length) ok(saida);
        dar();
      });
      w.on('error', erro);
      dar();
    }
  });
}

function montar(s) {
  const base = s.base;
  const resumo = (l) => Object.fromEntries(MEDIDAS.map(([k]) => [k, arred(media(l.map((r) => r[k])), 3)]));
  const limpa = (l) => ({ saturou: l.saturou, dif: arred(l.dif, 2), de: arred(l.de, 2), ate: arred(l.ate, 2), claro: l.claro });
  const entre = (a, b) => Object.fromEntries(MEDIDAS.map(([k]) => [k, limpa(pareada(a.map((r) => r[k]), b.map((r) => r[k])))]));
  const m = (k) => arred(media(base.map((r) => r[k])), 3);
  const conferencia = [
    { nome: 'Trocas de faixa por km rodado', valor: m('trocasPorKm'), min: 0.5, max: 0.9, fonte: 'NGSIM, Peachtree (Atlanta, 2006), medida nossa' },
    { nome: 'Parte dos carros que troca de faixa em 450 m', valor: m('fracaoTroca450m'), min: 0.17, max: 0.28, fonte: 'NGSIM, Peachtree (Atlanta, 2006), medida nossa' },
    { nome: 'Parte das trocas que vai para a fila menor', valor: m('filaMenor'), min: 0.7, max: 0.9, fonte: 'NGSIM, Peachtree (Atlanta, 2006), medida nossa: 51 de 65. Fila contada 4 s antes da troca, nas duas contas' },
    { nome: 'Velocidade média na avenida, km/h', valor: m('velocidadeMedia'), min: 15, max: 35, fonte: 'Avenida de Fortaleza com duas faixas por sentido, no pico' },
    { nome: 'Passagens no vermelho, por mil em cada semáforo', valor: m('vermelhoPorMil'), min: 0, max: 6, fonte: 'Um cruzamento do Rio, uma hora: 4,8 por mil. Só ordem de grandeza' }
  ].map((c) => Object.assign(c, { dentro: c.valor >= c.min && c.valor <= c.max }));
  return {
    aviso: AV.AVISO, sementes: N, primeiraSemente: PRIMEIRA, parametros: JSON.parse(JSON.stringify(AV.PADRAO)),
    primeiroDia: { viagem: base[0].viagem, saturou: base[0].saturou },
    base: Object.assign(resumo(base), {
      saturou: base.filter((r) => r.saturou).length, encostou: base.reduce((a, r) => a + r.encostou, 0),
      menorViagem: arred(Math.min(...base.map((r) => r.viagem)), 1), maiorViagem: arred(Math.max(...base.map((r) => r.viagem)), 1),
      sentidos: [0, 1].map((k) => arred(media(base.map((r) => r.porSentido[k].viagem)), 1)), onibus: arred(media(base.map((r) => r.onibus.viagem)), 1)
    }),
    // custo do problema = dia comum menos o mesmo dia sem ele
    problemas: PROBLEMAS.map(([c, nome]) => Object.assign({ chave: c, nome }, limpa(linha(base, s[c])), { medidas: entre(base, s[c]), valores: resumo(s[c]) })),
    ajudas: AJUDAS.map(([c, nome]) => Object.assign({ chave: c, nome }, limpa(linha(s[c], base)), { medidas: entre(s[c], base), valores: resumo(s[c]) })),
    outros: OUTROS.map(([c, nome]) => Object.assign({ chave: c, nome }, limpa(linha(s[c], base)))),
    encostou: Object.values(s).flat().reduce((a, r) => a + r.encostou, 0),
    conferencia
  };
}

const num = (x, c) => (x === null ? 'a rua não dá conta' : x.toFixed(c === undefined ? 1 : c).replace('.', ',').replace('-', '−'));
function textoLinha(l, semIsso) {
  if (l.saturou) return `| ${l.nome} | ${semIsso ? 'sem isso' : 'com isso'}, a rua não dá conta em ${l.saturou} de ${N} dias | |`;
  return `| ${l.nome} | ${l.dif > 0 ? '+' : ''}${num(l.dif)} s (de ${num(l.de)} a ${num(l.ate)}) | ${l.claro ? '' : 'sem diferença clara'} |`;
}
const muda = (l, k, b) => (l.medidas[k].claro ? `de ${num(l.valores[k], 2)} para ${num(b[k], 2)}` : 'sem diferença clara');
function markdown(R) {
  const b = R.base, l = [];
  l.push('# Avenida do dia a dia: resultados da simulação', '', `> ${R.aviso}`, '',
    'Gerado por `node simulador/experimentos-avenida.js`. Não edite à mão.', '',
    `Cada número é a média de ${N} dias simulados, cada um com 5 min para a avenida encher e 1 hora medida. As comparações usam os mesmos carros, motoristas e horários. Entre parênteses, o intervalo de 95%: se ele inclui o zero, a tabela diz "sem diferença clara".`, '',
    '## O dia comum', '', '800 m, duas faixas por sentido, três semáforos, 600 carros por hora por faixa, 55 ônibus por hora em cada sentido, todos os problemas ligados e sem ajuda.', '',
    '| Medida | Média |', '|---|---|', ...MEDIDAS.map(([k, n]) => `| ${n} | ${num(b[k], k === 'passaramPorHora' ? 0 : 2)} |`),
    `| Viagem no sentido da onda verde (s) | ${num(b.sentidos[0])} |`, `| Viagem no outro sentido (s) | ${num(b.sentidos[1])} |`, `| Viagem dos ônibus (s) | ${num(b.onibus)} |`, '',
    `A viagem média muda de ${num(b.menorViagem)} a ${num(b.maiorViagem)} s conforme o dia sorteado. Encostões em todos os cenários: ${R.encostou}.`, '',
    '## Quanto cada problema custa', '', 'Dia comum menos o mesmo dia sem o problema. Os problemas se misturam: a soma das linhas não dá o total.', '', '| Problema | Custo por viagem | |', '|---|---|---|', ...R.problemas.map((l) => textoLinha(l, true)), '',
    '"A rua não dá conta" quer dizer que a espera para entrar na avenida cresceu mais de 1 min entre o começo e o fim da hora medida, ou que algum carro não conseguiu sair no prazo. O limite de 1 min é escolha do projeto. Trocar de faixa não é um custo: é o que deixa o carro contornar o ônibus parado.', '',
    'No amarelo, a comparação é com todos usando o mesmo limite, de 3,75 s até a linha. Assim ela mede só a diferença entre as pessoas. Com outro comparador (todos param se dá para frear com até 3,0 m/s²), o resultado muda: veja a seção "Se as escolhas sem fonte fossem outras".', '',
    '## O que cada problema muda na segurança', '', '| Problema | Freadas fortes por 100 carros | Passagens no vermelho, por mil |', '|---|---|---|',
    ...R.problemas.filter((l) => !l.saturou).map((l) => `| ${l.nome} | ${muda(l, 'freadasPor100', b)} | ${muda(l, 'vermelhoPorMil', b)} |`), '',
    '## Quanto a ajuda muda', '', 'Mesmo dia com ajuda menos o dia comum. Número negativo é viagem mais curta. É o caso ideal: o aviso chega na hora, e o carro conectado também anda mais perto do da frente sozinho (automação). A seção seguinte mostra o aviso com 2 s de atraso e o conectado só com a informação.', '', '| Ajuda | Mudança na viagem | |', '|---|---|---|', ...R.ajudas.map((l) => textoLinha(l)), '',
    ...R.ajudas.flatMap((a) => [`**${a.nome}**`, '', '| Medida | Mudança (95%) | |', '|---|---|---|', ...MEDIDAS.map(([k, n]) => { const x = a.medidas[k]; return `| ${n} | ${x.dif > 0 ? '+' : ''}${num(x.dif, 2)} (de ${num(x.de, 2)} a ${num(x.ate, 2)}) | ${x.claro ? '' : 'sem diferença clara'} |`; }), '']),
    '## Se as escolhas sem fonte fossem outras', '', 'Cada linha é o cenário menos o dia comum. A tabela de cima vale para 600 carros por hora em cada faixa; de 300 a 700, veja docs/RESULTADOS-NUMEROS.md. A ajuda da tabela de cima é o caso ideal: o aviso chega na hora, e o carro conectado também anda mais perto do da frente sozinho (automação). As duas primeiras linhas abaixo mostram o que sobra sem isso. A terceira mostra que, no amarelo, o resultado depende do comparador.', '', '| Mudança | Na viagem | |', '|---|---|---|', ...R.outros.map((l) => textoLinha(l)), '',
    '## Parece com a rua?', '', 'Medidas do dia comum contra o que foi medido em rua. As de troca de faixa foram usadas para ajustar dois parâmetros, em outros sorteios; as outras duas não foram ajustadas.', '', '| Medida | Simulado | Na rua | Dentro? | Fonte |', '|---|---|---|---|---|',
    ...R.conferencia.map((c) => `| ${c.nome} | ${num(c.valor, 2)} | ${num(c.min, 2)} a ${num(c.max, 2)} | ${c.dentro ? 'sim' : '**não**'} | ${c.fonte} |`), '',
    '## Limites', '', 'Sem motos, pedestres, conversão à esquerda, carro em fila dupla, batidas ou quem fecha o cruzamento. A faixa de entrada é sorteada: na rua, quem conhece o caminho foge antes da faixa do ônibus. Quem sai de trás do ônibus parado troca de faixa quase sem andar para a frente; na rua, precisa de mais espaço. A escolha da fila não bate com a medida de rua (tabela acima). Metade dos ônibus parar no ponto é escolha do projeto, sem fonte. A rede de comunicação não falha e todo motorista avisado presta atenção. Nada aqui é medição de trânsito real.', '');
  return l.join('\n');
}

async function principal() {
  const s = await rodarTudo(Math.max(1, Number(process.argv[2]) || 4));
  const R = montar(s);
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-AVENIDA.md'), markdown(R));
  fs.writeFileSync(path.join(__dirname, 'avenida-resultados.js'),
    `// Gerado por node simulador/experimentos-avenida.js. Não edite à mão.\n// ${R.aviso}\n(function (raiz, dados) {\n  if (typeof module === 'object' && module.exports) module.exports = dados;\n  else raiz.AvenidaResultados = dados;\n})(typeof self !== 'undefined' ? self : this, ${JSON.stringify(R, null, 1)});\n`);
  console.log('pronto');
}

if (!isMainThread && workerData && workerData.avenida) {
  parentPort.on('message', (t) => parentPort.postMessage({ chave: t.chave, i: t.i, resultado: AV.simularAvenida(t.op) }));
} else if (require.main === module) principal().catch((e) => { console.error(e); process.exit(1); });

module.exports = { pareada, linha, montar, markdown };
