/*
 * Calibração do simulador "tempo fantasma" (demonstração de estudo, não produto). Só Node.
 *
 * ALVOS: valores medidos nas notas de pesquisa (01, 03 e 10), com fonte, marcação e tipo de evidência.
 * medirSemaforo(n) e medirAnel(n): os mesmos números saídos do modelo, com os PARAMETROS_PADRAO.
 * linhasTabela(...): linhas da tabela "medido contra simulado" de docs/RESULTADOS-SIMULACAO.md.
 *
 * `faixa` = faixa que o modelo precisa respeitar (testada em calibracao.test.js).
 * `faixaReferencia` = faixa só mostrada na tabela (dentro ou fora), sem teste: são os pontos que o modelo
 * ainda não reproduz e ficam registrados como limite.
 */
'use strict';

const TF = require('./nucleo.js');

const ALVOS = [
  // ------------------------------------------------------------ semáforo, cenário "Hoje"
  {
    id: 'headwaySaturacao', cenario: 'semaforo', unidade: 's', casas: 3,
    nome: 'Headway de saturação (do 5º carro em diante)',
    medido: '1,8 a 2,1 s (Austin 1995: 1,82 s; Greenshields 1946: 2,1 s; Honolulu 2002: 1,90 a 1,98 s; HCM: 1,895 a 2,0 s). No Brasil: 2,10 a 2,23 s (SP, 2010) e 2,2 a 2,3 s (Fortaleza 2020)',
    faixa: [1.9, 2.1],
    fonte: 'notas 01 e 10; faixa usada = parte comum de 1,8 a 2,1 s (nota 01) e 1,9 a 2,4 s (nota 10)',
    marcacao: 'CONFIRMADO (texto) nas notas', evidencia: 'RUA REAL'
  },
  {
    id: 'primeirosHeadways', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Headways do 1º ao 6º carro',
    medido: 'Greenshields 1946: 3,8; 3,1; 2,7; 2,4; 2,2; 2,1 s (ao entrar no cruzamento; erro de leitura até 0,682 s). Nebraska: 2,90; 2,04; 2,10; 2,04 s (posições 1 a 4)',
    fonte: 'notas 01 e 10 (relatório SWUTC de 1995)',
    marcacao: 'CONFIRMADO (texto), via fonte secundária', evidencia: 'RUA REAL'
  },
  {
    id: 'tempoPerdido', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Tempo perdido no início do verde (cruzamento do 5º carro menos 5 headways de saturação)',
    medido: 'HCM: 2,0 s; MBST (Contran 2022): 3 s "em geral"; Toledo-PR 2016: 2,5 ± 1 s; Arlington 2022, sem distraídos: 2,2 a 3,1 s; Greenshields 1946: 3,7 s (ESTIMATIVA)',
    faixa: [2.0, 3.5],
    fonte: 'nota 01; as definições variam entre as fontes',
    marcacao: 'CONFIRMADO (texto) e CONFIRMADO (resumo) para o HCM', evidencia: 'RUA REAL'
  },
  {
    id: 'reacaoPrimeiro', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Reação média do 1º da fila ao verde (até começar a andar)',
    medido: 'Izmir 2018: 1,48 s (DP 0,89 s, só quem segue reto); conversões 1,26 e 1,39 s; Fuzhou 2026: 2,05 s; Pequim: 2,12 s',
    faixa: [1.26, 2.12],
    fonte: 'nota 01',
    marcacao: 'CONFIRMADO (texto); Fuzhou CONFIRMADO (resumo)', evidencia: 'RUA REAL'
  },
  {
    id: 'intervaloPartidas', cenario: 'semaforo', unidade: 's', casas: 3,
    nome: 'Intervalo entre a partida de um carro e a do seguinte (2º ao 10º)',
    medido: 'Greenshields 1946: 1,25 s (1,09 a 1,79 s); Varsóvia 2020: mediana de 1,267 s; George e Heroy 1966: cerca de 1,3 s',
    faixa: [1.09, 1.4],
    fonte: 'notas 01 e 10',
    marcacao: 'CONFIRMADO (texto), Greenshields via fonte secundária', evidencia: 'RUA REAL'
  },
  {
    id: 'ondaLargada', cenario: 'semaforo', unidade: 'km/h', casas: 1,
    nome: 'Velocidade da onda de largada (para trás)',
    medido: '17 a 25 km/h (conta com 6 a 7 m e 1,0 a 1,25 s); cerca de 28 km/h num artigo do NGSIM',
    faixa: [17, 28],
    fonte: 'nota 01',
    marcacao: 'ESTIMATIVA (17 a 25 km/h); SÓ TRECHO (28 km/h)', evidencia: 'RUA REAL (conta sobre medições)'
  },
  {
    id: 'atraso10', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Instante em que o 10º carro começa a andar',
    medido: 'cerca de 11,3 a 12,75 s (1,5 s + 9 x 1,09 a 1,25 s); medição direta NÃO ENCONTRADO',
    faixa: [11.3, 13.0],
    fonte: 'nota 01',
    marcacao: 'ESTIMATIVA', evidencia: 'conta com dados de RUA REAL'
  },
  {
    id: 'distraido1a5', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Tempo perdido a mais com 1 distraído nas posições 1 a 5',
    medido: 'Arlington 2022: +0,6 a 0,95 s; Dammam 2021 (celular, posições 1 a 4): +0,66 s',
    faixa: [0.6, 0.95],
    fonte: 'nota 01',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'RUA REAL'
  },
  {
    id: 'distraido5a10', cenario: 'semaforo', unidade: 's', casas: 2,
    nome: 'Tempo perdido a mais com 1 distraído nas posições 5 a 10',
    medido: 'Dammam 2021 (celular, posições 4 a 10): +0,05 s, sem significância estatística',
    faixa: [-0.1, 0.2],
    fonte: 'nota 01',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'RUA REAL'
  },
  // ------------------------------------------------------------ anel
  {
    id: 'ondaSugiyama', cenario: 'anel', unidade: 'km/h', casas: 1,
    nome: 'Velocidade da onda no anel de 230 m com 22 carros (negativa = para trás)',
    medido: 'cerca de −20 km/h (Sugiyama 2008; Tadaki 2013 achou o mesmo)',
    faixa: [-25, -15],
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'foraAglomerado', cenario: 'anel', unidade: 'km/h', casas: 1,
    nome: 'Velocidade fora do aglomerado, anel de 230 m (simulado: percentil 90 das velocidades)',
    medido: 'cerca de 40 km/h (Sugiyama 2008)',
    faixaReferencia: [35, 45],
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'sternVelocidade', cenario: 'anel', unidade: 'km/h', casas: 1,
    nome: 'Velocidade média com onda, anel de 260 m com 21 carros, sem controle',
    medido: 'cerca de 22,6 km/h (teste A de Stern 2018: vazão / densidade = 1.827 / 80,8)',
    faixa: [18, 26],
    fonte: 'nota 03',
    marcacao: 'ESTIMATIVA sobre dados CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'sternDesvio', cenario: 'anel', unidade: 'm/s', casas: 2,
    nome: 'Desvio-padrão da velocidade com onda, anel de 260 m, sem controle',
    medido: '3,31 m/s (teste A); 2,36 m/s (B); 3,85 m/s (C), Stern 2018',
    faixa: [2.36, 3.85],
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'sternAmortDesvio', cenario: 'anel', unidade: '%', casas: 1,
    nome: 'Variação do desvio da velocidade com 1 carro controlado em 21',
    medido: '−80,8% (teste A, melhor trecho); −54,7% (C); −49,5% com humano seguindo velocidade-alvo (B)',
    fonte: 'nota 03; no modelo, o carro controla desde o início e a média é do teste todo',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'sternAmortVelocidade', cenario: 'anel', unidade: '%', casas: 1,
    nome: 'Variação da velocidade média com 1 carro controlado (no anel, vazão e velocidade média variam juntas)',
    medido: 'vazão +14,1% (teste A); −2,5% (C)',
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'sternAmortParadas', cenario: 'anel', unidade: '%', casas: 1,
    nome: 'Variação das paradas por carro por km com 1 carro controlado',
    medido: 'freadas fortes por carro por km: −98,6% (A); −74,4% (C). Medem coisas diferentes',
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'tadaki25', cenario: 'anel', unidade: 'm/s', casas: 2,
    nome: 'Desvio da velocidade com 25 carros em 314 m (simulado)',
    medido: 'sem para-e-anda com 25 carros; com para-e-anda a partir de 30 carros (Tadaki 2013)',
    faixaReferencia: [0, 1],
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  },
  {
    id: 'tadaki30', cenario: 'anel', unidade: 'm/s', casas: 2,
    nome: 'Desvio da velocidade com 30 carros em 314 m (simulado)',
    medido: 'para-e-anda (Tadaki 2013)',
    faixaReferencia: [1, Infinity],
    fonte: 'nota 03',
    marcacao: 'CONFIRMADO (texto)', evidencia: 'PISTA OU ANEL DE TESTE'
  }
];

function media(xs) {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
}

// ------------------------------------------------------------ semáforo

function tempoPerdido(r) {
  return r.carros[4].cruzou - 5 * r.headwaySaturacao;
}

function medirSemaforo(n) {
  const P = TF.PARAMETROS_PADRAO;
  const passoFila = P.geometria.comprimento + P.geometria.s0;
  const H = [[], [], [], [], [], []];
  const hs = [], tpi = [], r1 = [], dI = [], a10 = [], d15 = [], d510 = [];
  for (let s = 1; s <= n; s++) {
    const base = { semente: s, amostrarCada: 0, fracaoConectados: 0, fracaoAviso: 0 };
    const r = TF.simularSemaforo(base);
    const c = r.carros;
    for (let i = 0; i < 6; i++) {
      if (i === 0 && c[0].cruzou !== null) H[0].push(c[0].cruzou);
      else if (i > 0 && c[i].cruzou !== null && c[i - 1].cruzou !== null) H[i].push(c[i].cruzou - c[i - 1].cruzou);
    }
    hs.push(r.headwaySaturacao);
    tpi.push(tempoPerdido(r));
    r1.push(c[0].inicio);
    for (let i = 1; i < 10; i++) if (c[i].inicio !== null && c[i - 1].inicio !== null) dI.push(c[i].inicio - c[i - 1].inicio);
    a10.push(r.atrasoLargada10);
    // Efeito de 1 distraído (Arlington 2022 e Dammam 2021): mesma fila, com e sem ele.
    const atenta = TF.simularSemaforo(Object.assign({ distraidos: [] }, base));
    const com15 = TF.simularSemaforo(Object.assign({ distraidos: [s % 5] }, base));
    const com510 = TF.simularSemaforo(Object.assign({ distraidos: [4 + (s % 6)] }, base));
    d15.push(tempoPerdido(com15) - tempoPerdido(atenta));
    d510.push(tempoPerdido(com510) - tempoPerdido(atenta));
  }
  const intervalo = media(dI);
  return {
    sementes: n,
    headwaySaturacao: media(hs),
    primeirosHeadways: H.map(media),
    tempoPerdido: media(tpi),
    reacaoPrimeiro: media(r1),
    intervaloPartidas: intervalo,
    ondaLargada: (passoFila / intervalo) * 3.6,
    atraso10: media(a10),
    distraido1a5: media(d15),
    distraido5a10: media(d510)
  };
}

// ------------------------------------------------------------ anel

function percentil(xs, p) {
  const o = xs.slice().sort((a, b) => a - b);
  return o[Math.min(o.length - 1, Math.floor(o.length * p))];
}

function medirAnel(n) {
  const A = TF.PARAMETROS_PADRAO.anel;
  const onda = [], p90 = [], sv = [], sd = [], av = [], ad = [], ap = [], t25 = [], t30 = [];
  for (let s = 1; s <= n; s++) {
    const r = TF.simularAnel({ semente: s, amostrarCada: 1 });
    onda.push(TF.velocidadeOnda(r, A.L, A.aquecimento) * 3.6);
    const vs = [];
    r.velocidades.filter((a) => a.t >= A.aquecimento).forEach((a) => a.v.forEach((v) => vs.push(v)));
    p90.push(percentil(vs, 0.9) * 3.6);
    const stern0 = TF.simularAnel({ semente: s, N: 21, L: 260, amostrarCada: 0 });
    const stern1 = TF.simularAnel({ semente: s, N: 21, L: 260, amostrarCada: 0, amortecedores: 1 });
    sv.push(stern0.velocidadeMedia * 3.6);
    sd.push(stern0.desvioVelocidade);
    av.push({ com: stern1.velocidadeMedia, sem: stern0.velocidadeMedia });
    ad.push({ com: stern1.desvioVelocidade, sem: stern0.desvioVelocidade });
    ap.push({ com: stern1.paradasPorCarroKm, sem: stern0.paradasPorCarroKm });
    t25.push(TF.simularAnel({ semente: s, N: 25, L: 314, amostrarCada: 0 }).desvioVelocidade);
    t30.push(TF.simularAnel({ semente: s, N: 30, L: 314, amostrarCada: 0 }).desvioVelocidade);
  }
  const variacao = (lista) => (media(lista.map((x) => x.com)) / media(lista.map((x) => x.sem)) - 1) * 100;
  return {
    sementes: n,
    ondaSugiyama: media(onda),
    foraAglomerado: media(p90),
    sternVelocidade: media(sv),
    sternDesvio: media(sd),
    sternAmortDesvio: variacao(ad),
    sternAmortVelocidade: variacao(av),
    sternAmortParadas: variacao(ap),
    tadaki25: media(t25),
    tadaki30: media(t30)
  };
}

// ------------------------------------------------------------ tabela

function formatar(x, casas) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  if (Array.isArray(x)) return x.map((v) => formatar(v, casas)).join('; ');
  return x.toFixed(casas).replace('.', ',').replace(/^-/, '−');
}

// Linhas: [nome, medido (fonte, marcação, evidência), simulado, faixa, situação].
function linhasTabela(sem, anel) {
  return ALVOS.map((a) => {
    const v = (a.cenario === 'semaforo' ? sem : anel)[a.id];
    const f = a.faixa || a.faixaReferencia;
    let situacao = 'só referência';
    if (f && typeof v === 'number') situacao = v >= f[0] && v <= f[1] ? 'dentro' : 'fora';
    const un = a.unidade === '%' ? '%' : ` ${a.unidade}`;
    const limites = f && f[1] === Infinity ? `acima de ${formatar(f[0], a.casas)}` : f ? `${formatar(f[0], a.casas)} a ${formatar(f[1], a.casas)}` : '';
    const faixaTxt = f ? `${limites}${un}${a.faixa ? '' : ' (sem teste)'}` : '—';
    return [
      a.nome,
      `${a.medido}. Fonte: ${a.fonte}. ${a.marcacao}; ${a.evidencia}`,
      `${a.unidade === '%' && v > 0 ? '+' : ''}${formatar(v, a.casas)}${un}`,
      faixaTxt,
      situacao
    ];
  });
}

module.exports = { ALVOS, medirSemaforo, medirAnel, linhasTabela, formatar };
