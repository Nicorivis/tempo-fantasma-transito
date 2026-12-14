#!/usr/bin/env node
/*
 * Experimentos do simulador "tempo fantasma" (demonstração de estudo, não produto).
 *
 * Uso, a partir de a raiz do repositório:
 *   node simulador/experimentos.js
 *
 * Gera docs/RESULTADOS-SIMULACAO.md. Determinístico: sementes fixas, sem data nem tempo de execução no arquivo.
 * Não edite o arquivo gerado à mão.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const TF = require('./nucleo.js');
const CAL = require('./calibracao.js');

const SEMENTES_SEMAFORO = 300;
const SEMENTES_ANEL = 50;
const N_SEM_TETO = 40; // carros na fila da tabela sem teto: mais do que passa num verde em qualquer cenário
const ATRASOS_AVISO = [0, 1, 2, 4]; // s
const SEMENTES_CALIBRACAO_ANEL = 20;
const CONECTADOS = [0, 0.1, 0.25, 0.5, 0.75, 1];
const AVISO_CELULAR = [0, 0.25, 0.5, 1];
const DISTRAIDOS = [0, 0.1, 0.2, 0.4];
const AMORTECEDORES = [0, 1, 2];
const P = TF.PARAMETROS_PADRAO;

// ------------------------------------------------------------------ estatística

function resumo(xs) {
  const n = xs.length;
  if (!n) return { n: 0, media: null, meia: null };
  const media = xs.reduce((s, x) => s + x, 0) / n;
  const variancia = n > 1 ? xs.reduce((s, x) => s + (x - media) ** 2, 0) / (n - 1) : 0;
  // Intervalo de 95% da média, aproximação normal: média ± 1,96 · desvio / raiz(n).
  return { n, media, meia: (1.96 * Math.sqrt(variancia)) / Math.sqrt(n) };
}

function num(x, casas) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  return x.toFixed(casas).replace('.', ',');
}

function comIntervalo(r, casas) {
  if (r.media === null) return '—';
  return `${num(r.media, casas)} (${num(r.media - r.meia, casas)} a ${num(r.media + r.meia, casas)})`;
}

function pct(x) {
  return `${Math.round(x * 100)}%`;
}

function variacao(novo, base) {
  if (base === 0 || base === null || novo === null) return '—';
  const v = ((novo / base) - 1) * 100;
  return `${v >= 0 ? '+' : ''}${num(v, 1)}%`;
}

// ------------------------------------------------------------------ semáforo

function rodarSemaforo(opcoesBase) {
  const cruzaram = [];
  const atraso10 = [];
  const headway = [];
  const parado = [];
  const porSemente = [];
  for (let s = 1; s <= SEMENTES_SEMAFORO; s++) {
    const r = TF.simularSemaforo(Object.assign({ semente: s, amostrarCada: 0 }, opcoesBase));
    cruzaram.push(r.cruzaram);
    if (r.atrasoLargada10 !== null) atraso10.push(r.atrasoLargada10);
    if (r.headwaySaturacao !== null) headway.push(r.headwaySaturacao);
    parado.push(r.tempoParadoTotal);
    porSemente.push(r.cruzaram);
  }
  return {
    cruzaram: resumo(cruzaram),
    atraso10: resumo(atraso10),
    headway: resumo(headway),
    parado: resumo(parado),
    porSemente
  };
}

// Diferença pareada (mesma semente, mesmos motoristas de base) contra a referência.
function diferencaPareada(a, ref) {
  return resumo(a.porSemente.map((x, i) => x - ref.porSemente[i]));
}

// ------------------------------------------------------------------ anel

function rodarAnel(amortecedores) {
  const desvio = [];
  const paradas = [];
  const energia = [];
  const vmedia = [];
  const vmin = [];
  const correcoes = [];
  for (let s = 1; s <= SEMENTES_ANEL; s++) {
    const r = TF.simularAnel({ semente: s, amortecedores, amostrarCada: 0 });
    desvio.push(r.desvioVelocidade);
    paradas.push(r.paradasPorCarroKm);
    energia.push(r.indiceEnergia);
    vmedia.push(r.velocidadeMedia);
    vmin.push(r.velocidadeMinima);
    correcoes.push(r.correcoesAntiColisao);
  }
  return {
    desvio: resumo(desvio),
    paradas: resumo(paradas),
    energia: resumo(energia),
    vmedia: resumo(vmedia),
    vmin: resumo(vmin),
    correcoes: correcoes.reduce((s, x) => s + x, 0)
  };
}

// ------------------------------------------------------------------ texto

function tabela(cabecalho, linhas) {
  const sep = cabecalho.map(() => '---');
  return [cabecalho, sep]
    .concat(linhas)
    .map((l) => `| ${l.join(' | ')} |`)
    .join('\n');
}

function gerar() {
  const partes = [];
  const S = P.semaforo;
  const A = P.anel;

  partes.push(`> **${TF.AVISO}**`);
  partes.push('# Resultados da simulação do tempo fantasma');
  partes.push(
    'Todos os números abaixo saem do modelo. Nenhum foi medido em rua. ' +
      'Em 10/12/2026, o cenário "Hoje" (só humanos) e o anel foram **calibrados** contra medições das notas de pesquisa 01, 03 e 10 ' +
      '(tabela "Calibração" abaixo). Calibrar quer dizer escolher parâmetros para o modelo reproduzir alguns números medidos. ' +
      'Isso não transforma o modelo em medição: os cenários com aviso e com carro conectado não têm nenhuma medição de rua para comparar. ' +
      'Tipo de evidência de tudo neste arquivo: **SIMULAÇÃO**.'
  );

  partes.push('## Como gerar');
  partes.push(
    'A partir da raiz do repositório:\n\n```\nnode simulador/experimentos.js\n```\n\n' +
      'O arquivo é gerado de novo do zero. Sementes fixas: a mesma versão do código dá o mesmo arquivo. ' +
      'Não edite à mão. Testes do modelo: `node --test simulador/*.test.js`.'
  );

  partes.push('## Parâmetros');
  partes.push(
    'Valores usados, com origem e marcação. "Ajustado" = escolhido para o modelo bater com uma medição da tabela de calibração. ' +
      '"Nota 01" etc. são as notas de pesquisa em ' +
      '`research_notes/Tempo fantasma no trânsito/`. Uma marcação dada na nota vale para o dado da nota, ' +
      'não para o uso dele aqui.'
  );
  partes.push(
    tabela(
      ['Parâmetro', 'Valor', 'Origem', 'Marcação'],
      TF.ORIGEM_PARAMETROS.map((l) => l.slice())
    )
  );

  // ---------------- calibração
  const calSem = CAL.medirSemaforo(SEMENTES_SEMAFORO);
  const calAnel = CAL.medirAnel(SEMENTES_CALIBRACAO_ANEL);
  partes.push('## Calibração: medido contra simulado');
  partes.push(
    `Simulado: cenário "Hoje" (0% conectados, 0% aviso, distraídos no padrão) com ${SEMENTES_SEMAFORO} sementes; ` +
      `anel com ${SEMENTES_CALIBRACAO_ANEL} sementes. ` +
      'Os números medidos vêm de outros países, outras décadas e outras definições. A coluna "Faixa" diz o que o modelo precisa respeitar. ' +
      '"Dentro" e "fora" valem só para essa faixa. Linhas com "(sem teste)" mostram o que o modelo **ainda não reproduz**. ' +
      'As outras faixas são conferidas por `simulador/calibracao.test.js`.'
  );
  partes.push(
    tabela(['O que se compara', 'Medido (fonte, marcação, evidência)', 'Simulado', 'Faixa', 'Situação'], CAL.linhasTabela(calSem, calAnel))
  );
  partes.push(
    [
      '- **Headways dos primeiros carros:** no modelo, o 1º headway vai do verde até a frente do carro passar a linha de retenção, ' +
        `e o 1º carro está a ${num(P.geometria.s0, 1)} m dela. Greenshields contou até "entrar no cruzamento", alguns metros adiante. ` +
        'Por isso o 1º número do modelo sai menor que o medido e menor que o 2º. Do 2º ao 6º, a forma é parecida: cai até perto do headway de saturação.',
      '- **Distração:** o distraído não soma um atraso fixo. Ele só volta a olhar a rua num instante sorteado depois do verde. ' +
        'Se o carro da frente ainda não andou, ele não perde nada. Por isso a distração pesa no começo da fila e quase não muda o headway de saturação, ' +
        'como em Dammam 2021 (nota 01).',
      '- **Anel, o que não bate:** fora do aglomerado, o modelo anda mais devagar que os cerca de 40 km/h de Sugiyama. ' +
        'Com 25 carros em 314 m, o modelo já forma onda; em Tadaki 2013 o fluxo seguiu livre. O anel de Stern (21 carros em 260 m, 0,081 carro/m) ' +
        'teve onda em todos os testes, quase na mesma densidade (0,080 carro/m). Os dois testes de pista discordam perto desse limite, e o modelo segue Stern.',
      '- **Amortecedor contra Stern 2018:** o modelo corta o desvio mais do que o teste A (−80,8% no melhor trecho). ' +
        'No modelo, o carro controla desde o início, os motoristas virtuais não mudam de comportamento e não há troca de faixa. ' +
        'Vale a direção do efeito, não o tamanho.'
    ].join('\n')
  );

  // ---------------- semáforo
  partes.push('## Semáforo: uma faixa, fila parada no vermelho');
  partes.push(
    `Montagem: ${S.N} carros parados atrás da linha, a ${num(P.geometria.s0, 1)} m um do outro ` +
      `(${num(P.geometria.comprimento + P.geometria.s0, 1)} m entre as frentes). ` +
      `Verde de ${S.verde} s, depois amarelo de ${S.amarelo} s. Conta quem cruza a linha até o fim do amarelo. ` +
      `${SEMENTES_SEMAFORO} sementes por combinação (sementes 1 a ${SEMENTES_SEMAFORO}). ` +
      `Fração de distraídos: ${pct(P.distracao.fracao)} dos motoristas humanos (padrão). ` +
      'Entre parênteses: intervalo de 95% da média (média ± 1,96 · desvio / raiz de n). ' +
      'O intervalo mostra a incerteza do sorteio, não a incerteza dos parâmetros.'
  );
  partes.push(
    'Tipos de carro: **humano** (motorista comum), **aviso** (humano com app no celular que avisa quando o sinal ' +
      'abre e quando o carro da frente anda; o motorista decide) e **conectado** (carro automatizado que troca ' +
      'dados com o semáforo e com os vizinhos). "Aviso no celular" é a fração dos carros não conectados que usam o app. ' +
      'Comparação justa: em todas as combinações, a mesma semente dá os mesmos motoristas de base; só muda o equipamento.'
  );

  const ref = rodarSemaforo({ fracaoConectados: 0, fracaoAviso: 0 });
  const linhas = [];
  const linhasGanho = [];
  for (const fc of CONECTADOS) {
    for (const fa of AVISO_CELULAR) {
      if (fc === 1 && fa > 0) continue; // sem humanos restantes: igual à linha de aviso 0%
      const r = fc === 0 && fa === 0 ? ref : rodarSemaforo({ fracaoConectados: fc, fracaoAviso: fa });
      linhas.push([
        pct(fc),
        fc === 1 ? '—' : pct(fa),
        comIntervalo(r.cruzaram, 2),
        comIntervalo(r.atraso10, 2),
        comIntervalo(r.headway, 3)
      ]);
      const d = diferencaPareada(r, ref);
      linhasGanho.push([
        pct(fc),
        fc === 1 ? '—' : pct(fa),
        comIntervalo(d, 2),
        variacao(r.cruzaram.media, ref.cruzaram.media)
      ]);
    }
  }
  partes.push('### Carros que cruzam, largada e headway');
  partes.push(
    '"Atraso do 10º carro" = instante em que o 10º carro da fila começa a andar, contado do verde. ' +
      '"Headway" = intervalo médio entre cruzamentos da linha do 5º carro em diante. Ele não é dado ao modelo: ' +
      'surge da reação e do jeito de seguir o carro da frente.'
  );
  partes.push(
    tabela(
      ['Conectados', 'Aviso no celular', `Cruzam em ${S.verde} s + ${S.amarelo} s`, 'Atraso do 10º carro (s)', 'Headway do 5º em diante (s)'],
      linhas
    )
  );
  partes.push('### Ganho contra a fila só de humanos (mesmas sementes)');
  partes.push(
    'Diferença pareada: para cada semente, carros que cruzam na combinação menos carros que cruzam só com humanos ' +
      '(0% conectados, 0% aviso). Entre parênteses, intervalo de 95% da diferença média.'
  );
  partes.push(tabela(['Conectados', 'Aviso no celular', 'Carros a mais por verde', 'Variação'], linhasGanho));

  // sensibilidade à distração
  const casos = [
    ['0%', '0%', { fracaoConectados: 0, fracaoAviso: 0 }],
    ['0%', '100%', { fracaoConectados: 0, fracaoAviso: 1 }],
    ['50%', '0%', { fracaoConectados: 0.5, fracaoAviso: 0 }],
    ['100%', '—', { fracaoConectados: 1, fracaoAviso: 0 }]
  ];
  const linhasDist = [];
  const sens = {};
  for (const fd of DISTRAIDOS) {
    for (const [nc, na, op] of casos) {
      const r = rodarSemaforo(Object.assign({ fracaoDistraidos: fd }, op));
      sens[`${fd}|${nc}|${na}`] = r;
      linhasDist.push([pct(fd), nc, na, comIntervalo(r.cruzaram, 2), comIntervalo(r.atraso10, 2)]);
    }
  }
  partes.push('### Sensibilidade: fração de motoristas distraídos');
  partes.push(
    'Distraído = motorista humano sem app, distraído no vermelho, que só volta a olhar a rua num instante sorteado depois do verde ' +
      `(lognormal, mediana ${num(P.distracao.mediana, 2)} s). Se o carro da frente andou antes disso, ele perde a diferença. ` +
      'Quem usa o app ou está num carro conectado não se distrai no modelo (para o app, isso é HIPÓTESE). ' +
      'Com 100% de aviso ou 100% conectados, a fração de distraídos não muda nada por construção.'
  );
  partes.push(
    tabela(['Distraídos', 'Conectados', 'Aviso no celular', 'Cruzam no verde + amarelo', 'Atraso do 10º carro (s)'], linhasDist)
  );

  // atraso do aviso do verde (medido em Hamburgo: mediana de 2,0 s)
  const atrasos = {};
  const linhasAtraso = [['na hora, e também avisa do carro da frente (padrão)', null], ...ATRASOS_AVISO.map((a) => [`só o verde, ${num(a, 1)} s depois`, a])].map(([nome, at]) => {
    const r = rodarSemaforo({ fracaoAviso: 1, atrasoAviso: at });
    atrasos[at] = variacao(r.cruzaram.media, ref.cruzaram.media);
    return [nome, comIntervalo(r.cruzaram, 2), comIntervalo(diferencaPareada(r, ref), 2), atrasos[at]];
  });
  partes.push('### Sensibilidade: atraso do aviso do verde');
  partes.push(
    'O padrão do modelo é o caso ideal: o app sabe do verde e do carro da frente na hora. Um aviso que vem da nuvem chega depois. ' +
      'Em Hamburgo, em 11/12/2026, a mediana foi de 2,0 s entre a troca do sinal e a chegada da mensagem (`docs/dados/hamburgo.md`, CONFIRMADO, teste próprio). ' +
      'Aqui o app avisa só o verde, com atraso fixo, para 100% dos motoristas. Vale o que vier primeiro: ver o verde sozinho ou receber o aviso. ' +
      'O distraído volta a olhar a rua quando o aviso toca (HIPÓTESE).'
  );
  partes.push(tabela(['Aviso chega', `Cruzam em ${S.verde} s + ${S.amarelo} s`, 'Carros a mais por verde', 'Variação'], linhasAtraso));

  // sem o teto da fila
  const refLonga = rodarSemaforo({ N: N_SEM_TETO });
  const semTeto = {};
  const linhasTeto = CONECTADOS.filter((fc) => fc > 0).map((fc) => {
    const r = rodarSemaforo({ N: N_SEM_TETO, fracaoConectados: fc });
    semTeto[fc] = variacao(r.cruzaram.media, refLonga.cruzaram.media);
    return [pct(fc), comIntervalo(r.cruzaram, 2), semTeto[fc], linhasGanho.find((l) => l[0] === pct(fc) && (l[1] === '0%' || l[1] === '—'))[3]];
  });
  partes.push(`### Sem o teto da fila: ${N_SEM_TETO} carros`);
  partes.push(
    `Com ${S.N} carros, a fila inteira passa quando todos são conectados, e o ganho fica cortado. Com ${N_SEM_TETO} carros parados, sempre sobra fila. ` +
      `Para "todos conectados", o número certo do modelo é o desta tabela. A fila só de humanos dá ${num(refLonga.cruzaram.media, 2)} carros por verde. ` +
      'As outras linhas mudam um pouco também porque os conectados caem em outras posições.'
  );
  partes.push(tabela(['Conectados', `Cruzam em ${S.verde} s + ${S.amarelo} s`, `Variação, fila de ${N_SEM_TETO}`, `Variação, fila de ${S.N}`], linhasTeto));

  // ---------------- anel
  const aneis = AMORTECEDORES.map((k) => [k, rodarAnel(k)]);
  const base = aneis[0][1];
  partes.push('## Anel: a onda fantasma sem obstáculo');
  partes.push(
    `Montagem inspirada em Sugiyama et al. 2008 (nota 03; PISTA OU ANEL DE TESTE lá, SIMULAÇÃO aqui): ` +
      `${A.N} carros num anel de ${A.L} m, uma faixa, sem obstáculo. Motoristas humanos seguem o IDM ` +
      `(v0 = ${num(A.v0 * 3.6, 0)} km/h, T = ${num(A.T, 1)} s, a = ${num(A.a, 1)} m/s², b = ${num(A.b, 1)} m/s²) ` +
      `e enxergam o carro da frente com atraso de ${num(A.tauMin, 1)} a ${num(A.tauMax, 1)} s, mais um ruído pequeno de aceleração. ` +
      `${A.duracao} s simulados; os primeiros ${A.aquecimento} s (aquecimento) ficam fora das medidas. ` +
      `${SEMENTES_ANEL} sementes por linha.`
  );
  partes.push(
    '**Amortecedor**: carro automatizado com um controle simples, inspirado em Stern et al. 2018 (nota 03). ' +
      `Ele tenta andar na média da própria velocidade dos últimos ${A.amortecedor.janela} s, sobe um pouco quando ` +
      'o espaço à frente fica grande e nunca acelera mais do que um IDM de segurança permite. Ele não sabe nada dos outros carros: ' +
      'só usa a própria velocidade e o espaço até o carro da frente.'
  );
  const linhasAnel = aneis.map(([k, r]) => [
    String(k),
    comIntervalo(r.desvio, 3),
    comIntervalo(r.vmedia, 3),
    comIntervalo(r.paradas, 2),
    comIntervalo(r.energia, 4),
    comIntervalo(r.vmin, 3)
  ]);
  partes.push(
    tabela(
      ['Amortecedores', 'Desvio da velocidade (m/s)', 'Velocidade média (m/s)', 'Paradas por carro por km', 'Índice de energia', 'Velocidade mínima (m/s)'],
      linhasAnel
    )
  );
  partes.push(
    'Parada = velocidade abaixo de 1 m/s; a parada só acaba quando o carro passa de 2 m/s de novo. ' +
      '**Índice de energia** = soma dos aumentos de energia cinética por massa e por metro andado ' +
      '(energia cinética positiva, PKE em inglês). É um índice relativo para comparar linhas. Não é litro de combustível.'
  );
  partes.push(
    tabela(
      ['Amortecedores', 'Desvio da velocidade', 'Velocidade média', 'Paradas por carro por km', 'Índice de energia'],
      aneis.slice(1).map(([k, r]) => [
        `${k} contra 0`,
        variacao(r.desvio.media, base.desvio.media),
        variacao(r.vmedia.media, base.vmedia.media),
        variacao(r.paradas.media, base.paradas.media),
        variacao(r.energia.media, base.energia.media)
      ])
    )
  );
  const correcoes = aneis.map(([k, r]) => `${k} amortecedor(es): ${r.correcoes}`).join('; ');
  partes.push(
    `Correções anti-colisão (vezes em que a regra de distância mínima segurou um carro, somadas nas ${SEMENTES_ANEL} sementes): ${correcoes}. ` +
      'Zero quer dizer que o próprio modelo de motorista evitou a batida sozinho.'
  );

  // ---------------- leitura
  const ultimo = linhasGanho.find((l) => l[0] === '100%');
  const soAviso = linhasGanho.find((l) => l[0] === '0%' && l[1] === '100%');
  partes.push('## O que isso quer dizer');
  partes.push(
    [
      `- Na fila só de humanos, o modelo dá em média ${num(ref.cruzaram.media, 2)} carros cruzando em ${S.verde} s de verde mais ${S.amarelo} s de amarelo, ` +
        `e o 10º carro começa a andar ${num(ref.atraso10.media, 2)} s depois do verde. Esse atraso em cadeia é o "tempo fantasma" do arranque.`,
      `- Com o app de aviso em todos os carros (sem carro conectado), a variação média é ${soAviso[3]} carros por verde. ` +
        'Quase todo esse ganho vem de uma suposição do modelo: quem usa o app não se distrai. ' +
        `Sem nenhum distraído na fila, só humanos dão ${num(sens['0|0%|0%'].cruzaram.media, 2)} carros e todos com app dão ` +
        `${num(sens['0|0%|100%'].cruzaram.media, 2)}. O app só encurta a reação; ele não muda a distância que cada um mantém andando. ` +
        'Se o app vale alguma coisa depende de ele tirar mesmo a distração, e isso é HIPÓTESE a testar com gente.',
      `- Com 100% de carros conectados, a variação média é ${ultimo[3]}. O ganho vem de duas coisas: todos arrancam juntos ao receber o verde pela rede ` +
        `e andam mais perto uns dos outros (intervalo de ${num(P.conectado.Tc, 2)} s contra ${num(P.humano.T, 2)} s do humano), com a mesma aceleração máxima. ` +
        `Atenção ao teto: a fila tem só ${S.N} carros, e com 100% conectados todos cruzam. Com ${N_SEM_TETO} carros na fila, sem teto, a variação é ${semTeto[1]}.`,
      `- Esses ganhos do app supõem aviso na hora. Se ele só avisa o verde e chega 2 s depois, como em Hamburgo, a variação cai de ${soAviso[3]} para ${atrasos[2]}.`,
      `- Com poucos conectados, o ganho é pequeno (${linhasGanho.find((l) => l[0] === '10%' && l[1] === '0%')[3]} com 10% e ` +
        `${linhasGanho.find((l) => l[0] === '25%' && l[1] === '0%')[3]} com 25%, sem app): um carro conectado atrás de um humano ainda espera o humano andar.`,
      `- O headway que surge do modelo só com humanos é ${num(ref.headway.media, 3)} s. A faixa de calibração é de 1,9 a 2,1 s (notas 01 e 10, RUA REAL), ` +
        `e o modelo fica ${ref.headway.media > 2.1 ? 'acima' : ref.headway.media < 1.9 ? 'abaixo' : 'dentro'} dela. ` +
        'No Brasil, as medições achadas vão de 2,1 a 2,3 s, com motos e ônibus que o modelo não tem.',
      `- No anel, a onda de para-e-anda nasce sozinha, sem obstáculo. Um carro amortecedor em ${A.N} muda o desvio da velocidade em ` +
        `${variacao(aneis[1][1].desvio.media, base.desvio.media)} e o índice de energia em ${variacao(aneis[1][1].energia.media, base.energia.media)}. ` +
        'A direção do efeito combina com o teste de Stern et al. 2018 em pista. O tamanho no modelo é maior que o medido (veja a tabela de calibração).',
      '- Nada aqui diz quantos carros vão usar o app, se o motorista vai obedecer ao aviso, nem se o aviso no celular é seguro e legal (CTB, art. 252). ' +
        'Isso precisa de teste com gente e de consulta jurídica.'
    ].join('\n')
  );

  partes.push('## Limites');
  partes.push(
    [
      '- Uma faixa só. Sem troca de faixa, sem conversões, sem pedestres, sem motos, sem ônibus nem caminhões.',
      '- Semáforo de tempo fixo, sem semáforo atuado (que muda o tempo conforme a fila).',
      '- Carros iguais: mesmo tamanho e mesma aceleração máxima. Na rua, a frota é misturada.',
      '- Fila sempre cheia e parada no início; sem chegada de carros durante o verde.',
      `- Fila de ${S.N} carros: com muitos conectados, quase todos cruzam e o resultado bate no teto (veja a tabela sem o teto).`,
      '- Rede perfeita para os conectados: latência fixa de 0,2 s, bem abaixo dos 2,0 s medidos em Hamburgo, sem perda de mensagem, sem ataque (hacker) e sem falha de sensor.',
      '- O motorista com app sempre reage ao aviso e não se distrai. Na rua, isso é HIPÓTESE.',
      `- O anel de ${A.L} m com ${A.N} carros (${num(A.N / A.L, 3)} carro/m) é mais denso que o de Stern (0,081 carro/m). ` +
        `Nele, a velocidade média é ${num(base.vmedia.media * 3.6, 1)} km/h sem amortecedor. ` +
        'Para comparar com Stern, a tabela de calibração usa um anel de 260 m com 21 carros.',
      '- A calibração usa dados de outros países e de outras décadas (EUA de 1946 a 2022, Turquia, Polônia, Arábia Saudita, Japão). ' +
        'Medição no Espírito Santo: NÃO ENCONTRADO.',
      '- Os distraídos foram ajustados a dois estudos (Arlington 2022 e Dammam 2021). Outra fonte dá efeito maior ' +
        '(Erzurum 2023: cerca de 2,9 s por usuário de celular, ESTIMATIVA da nota 01). Com efeito maior, o app ganharia mais.',
      '- Os intervalos de 95% medem só o sorteio das sementes. Mudar um parâmetro pode mudar o resultado bem mais que o intervalo.',
      '- Resultado de simulação não é resultado de rua.'
    ].join('\n')
  );

  return partes.join('\n\n') + '\n';
}

function principal() {
  const texto = gerar();
  const destino = path.join(__dirname, '..', 'docs', 'RESULTADOS-SIMULACAO.md');
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, texto, 'utf8');
  console.log(`Gerado: ${destino}`);
}

if (require.main === module) principal();

module.exports = { gerar, resumo };
