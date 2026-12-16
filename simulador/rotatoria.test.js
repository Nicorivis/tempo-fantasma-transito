// Testes do modelo da rotatória de 1 faixa com vizinhos colados, dosador e falta de seta.
// Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rotatoria.js');
const N = require('./nucleo.js');

const MARCACOES = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];

// Roda o motor por `segundos` com o passo padrão. `aCada` (opcional) recebe o estado depois de cada passo.
function rodar(motor, segundos, aCada) {
  const dt = R.PADRAO.dt;
  const passos = Math.round(segundos / dt);
  for (let k = 0; k < passos; k++) {
    motor.passo(dt);
    if (aCada) aCada(motor.estado());
  }
  return motor.medir();
}

function media(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// Aquecimento padrão (5 min) e 15 min medidos; 20 sorteios pareados pela semente.
const MEDE = 900;
const SORTEIOS = Array.from({ length: 20 }, (_, i) => 201 + i);

const memoria = new Map();
function medidas(opcoes) {
  const chave = JSON.stringify(opcoes);
  if (!memoria.has(chave)) {
    memoria.set(chave, SORTEIOS.map((s) => rodar(R.criar(Object.assign({ semente: s }, opcoes)), R.PADRAO.aquece + MEDE)));
  }
  return memoria.get(chave);
}

// Ensaio de capacidade: só a entrada `entrada` tem carros, sempre com fila; o anel recebe `vc` veíc/h que passam na
// frente dela e `saindo` veíc/h que saem no ramo dela.
function capacidade(ensaio, extra, sementes) {
  const lista = (sementes || [11, 12]).map((s) => {
    const m = R.criar(Object.assign({ vizinhos: 'nenhum', semente: s, aquece: 120, ensaio }, extra || {}));
    return rodar(m, 120 + 3600).capacidadePorEntrada[ensaio.entrada];
  });
  return { capacidade: media(lista.map((c) => c.capacidade)), vc: media(lista.map((c) => c.vc)) };
}

// ------------------------------------------------------------ aviso, parâmetros e origem
test('rotatória: o AVISO é o de nucleo.js e vem no estado e na medida', () => {
  assert.strictEqual(R.AVISO, N.AVISO);
  const m = R.criar({ vizinhos: 'nenhum', semente: 1 });
  m.passo(R.PADRAO.dt);
  assert.strictEqual(m.estado().aviso, N.AVISO);
  assert.strictEqual(m.medir().aviso, N.AVISO);
});

test('rotatória: os valores do estudo estão no PADRAO', () => {
  const P = R.PADRAO;
  assert.strictEqual(P.geometria.ramos, 4);
  assert.strictEqual(P.geometria.diametroInscrito, 32);
  assert.strictEqual(P.entrada.tc, 5.0);
  assert.strictEqual(P.entrada.tf, 2.6);
  assert.strictEqual(P.entrada.tfLocal, 3.2);
  // ajuste contra o HCM (regra.ajusteHCM): brecha do motorista de Wisconsin e anel a 30 km/h, dentro de 20 a 30 km/h
  assert.strictEqual(P.entrada.tcMotorista, 3.8);
  assert.ok(Math.abs(P.anel.velocidade * 3.6 - 30) < 1e-9);
  assert.deepStrictEqual(P.vizinhos.colados, { leste: 40, norte: 60, oeste: 80 });
  assert.strictEqual(P.vizinhos.longe, 100);
  assert.strictEqual(P.demanda.total, 1400);
  assert.strictEqual(P.demanda.eixoForte, 0.7);
  assert.strictEqual(P.seta.semSeta, 0);
  assert.strictEqual(P.seta.setaEsquecida, 0);
});

test('rotatória: motorista e comprimento vêm de nucleo.js (importados, não copiados)', () => {
  const H = N.PARAMETROS_PADRAO;
  assert.strictEqual(R.PADRAO.motorista, H.humano);
  assert.strictEqual(R.PADRAO.comprimento, H.geometria.comprimento);
  assert.match(R.ORIGEM['motorista.T'], /nucleo\.js/);
});

test('rotatória: todo parâmetro do PADRAO tem ORIGEM com marcação', () => {
  const folhas = [];
  (function andar(o, pre) {
    Object.keys(o).forEach((k) => {
      const v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) andar(v, pre + k + '.');
      else folhas.push(pre + k);
    });
  })(R.PADRAO, '');
  assert.ok(folhas.length > 25);
  for (const f of folhas) {
    assert.strictEqual(typeof R.ORIGEM[f], 'string', 'sem origem: ' + f);
    assert.ok(MARCACOES.some((m) => R.ORIGEM[f].startsWith(m)), f + ': ' + R.ORIGEM[f]);
  }
  for (const k of Object.keys(R.ORIGEM)) {
    assert.ok(MARCACOES.some((m) => R.ORIGEM[k].startsWith(m)), k + ': ' + R.ORIGEM[k]);
  }
  assert.match(R.ORIGEM['entrada.tc'], /^CONFIRMADO \(texto\).*HCM 6.*WisDOT/);
  assert.match(R.ORIGEM['entrada.tf'], /^CONFIRMADO \(texto\).*HCM 6.*WisDOT/);
  assert.match(R.ORIGEM['entrada.tfLocal'], /Wisconsin.*3,0.*CONFIRMADO \(texto\)/);
  assert.match(R.ORIGEM['entrada.tfLocal'], /Louisiana.*3,36.*SÓ TRECHO/);
  assert.match(R.ORIGEM['anel.velocidade'], /^ESCOLHA DO PROJETO.*NÃO ENCONTRADO/);
  assert.match(R.ORIGEM['anel.T'], /^ESCOLHA DO PROJETO \(ajustado\)/);
  assert.match(R.ORIGEM['entrada.tcMotorista'], /^CONFIRMADO \(texto\).*3,8 s.*Wisconsin/);
  assert.match(R.ORIGEM['entrada.impaciencia.inclinacao'], /^CONFIRMADO \(texto\).*Polus/);
  assert.match(R.ORIGEM['regra.ajusteHCM'], /^ESCOLHA DO PROJETO/);
  assert.match(R.ORIGEM['vizinhos.colados.leste'], /^ESCOLHA DO PROJETO.*Klobučar/);
  assert.match(R.ORIGEM['demanda.total'], /^ESCOLHA DO PROJETO/);
  // o efeito da falta de seta é hipótese do modelo, sem medição de campo
  assert.match(R.ORIGEM['seta.semSeta'], /^HIPÓTESE/);
  assert.match(R.ORIGEM['seta.setaEsquecida'], /^HIPÓTESE/);
  assert.match(R.ORIGEM['regra.semSeta'], /^HIPÓTESE/);
  assert.match(R.ORIGEM['regra.setaEsquecida'], /^HIPÓTESE/);
  assert.match(R.ORIGEM['regra.capacidadeHCM'], /HCM/);
});

// ------------------------------------------------------------ fórmula do HCM 6
test('rotatória: capacidadeHCM é A·e^(−B·vc) com A = 3600/tf e B = (tc − tf/2)/3600', () => {
  const p = { tc: 5.0, tf: 2.6 };
  assert.ok(Math.abs(R.capacidadeHCM(0, p) - 3600 / 2.6) < 1e-9);
  // tabela B9 do estudo: 1.380 (coeficiente arredondado), 748 e 406
  assert.ok(Math.abs(R.capacidadeHCM(600, p) - 748) < 2, String(R.capacidadeHCM(600, p)));
  // a tabela arredonda os coeficientes (1.380 e 1,02×10⁻³): com 1.200 no anel a conta exata dá 403
  assert.ok(Math.abs(R.capacidadeHCM(1200, p) - 406) < 4, String(R.capacidadeHCM(1200, p)));
  const B = (5.0 - 1.3) / 3600;
  assert.ok(Math.abs(R.capacidadeHCM(900, p) - (3600 / 2.6) * Math.exp(-B * 900)) < 1e-9);
});

// ------------------------------------------------------------ validação contra o HCM
test('rotatória isolada: capacidade medida da entrada cheia fica a ±15% da curva do HCM 6', () => {
  const P = R.PADRAO.entrada;
  for (const vc of [0, 300, 600, 900, 1200]) {
    const r = capacidade({ entrada: 3, vc, saindo: 0 });
    if (vc === 0) assert.strictEqual(r.vc, 0);
    else assert.ok(Math.abs(r.vc - vc) / vc < 0.1, 'vc pedido ' + vc + ', medido ' + r.vc);
    const hcm = R.capacidadeHCM(r.vc, { tc: P.tc, tf: P.tf });
    const erro = (r.capacidade - hcm) / hcm;
    assert.ok(Math.abs(erro) <= 0.15, 'vc ' + r.vc.toFixed(0) + ': ' + r.capacidade.toFixed(0) + ' contra ' +
      hcm.toFixed(0) + ' do HCM (' + (100 * erro).toFixed(1) + '%)');
  }
});

test('rotatória: cenário local (seguimento 3,2 s) passa menos carros que o do HCM', () => {
  const base = capacidade({ entrada: 3, vc: 600, saindo: 0 });
  const local = capacidade({ entrada: 3, vc: 600, saindo: 0 }, { local: true });
  assert.ok(local.capacidade < 0.95 * base.capacidade, local.capacidade + ' contra ' + base.capacidade);
});

// ------------------------------------------------------------ falta de seta (HIPÓTESE do modelo)
test('rotatória: metade saindo sem seta corta de 5% a 35% da capacidade da entrada', () => {
  const ensaio = { entrada: 3, vc: 600, saindo: 400 };
  const com = capacidade(ensaio, { semSeta: 0 }, [11, 12, 13]);
  const sem = capacidade(ensaio, { semSeta: 0.5 }, [11, 12, 13]);
  const queda = 1 - sem.capacidade / com.capacidade;
  assert.ok(queda >= 0.05 && queda <= 0.35, 'queda de ' + (100 * queda).toFixed(1) + '% (' + com.capacidade.toFixed(0) +
    ' para ' + sem.capacidade.toFixed(0) + ')');
});

test('rotatória: sem seta desperdiça brecha; seta esquecida faz quem entra frear', () => {
  const ensaio = { entrada: 3, vc: 600, saindo: 400 };
  const base = rodar(R.criar({ vizinhos: 'nenhum', semente: 5, aquece: 60, ensaio }), 600);
  assert.strictEqual(base.brechasDesperdicadas, 0);
  assert.strictEqual(base.segundosPerdidosSemSeta, 0);
  assert.strictEqual(base.freadasSetaEsquecida, 0);
  const sem = rodar(R.criar({ vizinhos: 'nenhum', semente: 5, aquece: 60, ensaio, semSeta: 0.5 }), 600);
  assert.ok(sem.brechasDesperdicadas > 0);
  assert.ok(sem.segundosPerdidosSemSeta > 0);
  const esq = rodar(R.criar({ vizinhos: 'nenhum', semente: 5, aquece: 60, ensaio, setaEsquecida: 0.2 }), 600);
  assert.ok(esq.freadasSetaEsquecida > 0);
  assert.ok(esq.segundosPerdidosSemSeta > 0);
});

// ------------------------------------------------------------ vizinhos colados (média de 20 sorteios)
test('rotatória: vizinhos colados (40 m) atrasam mais que longe (100 m), e longe mais ou igual a nenhum', () => {
  const nenhum = media(medidas({ vizinhos: 'nenhum' }).map((m) => m.tempoMedioViagem));
  const longe = media(medidas({ vizinhos: 'longe' }).map((m) => m.tempoMedioViagem));
  const colados = media(medidas({ vizinhos: 'colados' }).map((m) => m.tempoMedioViagem));
  assert.ok(colados > longe, 'colados ' + colados.toFixed(1) + ' s contra longe ' + longe.toFixed(1) + ' s');
  assert.ok(longe >= nenhum, 'longe ' + longe.toFixed(1) + ' s contra nenhum ' + nenhum.toFixed(1) + ' s');
});

test('rotatória: com vizinhos colados o anel fica parado mais tempo', () => {
  const longe = media(medidas({ vizinhos: 'longe' }).map((m) => m.tempoAnelParado));
  const colados = media(medidas({ vizinhos: 'colados' }).map((m) => m.tempoAnelParado));
  assert.ok(colados > longe, 'colados ' + colados.toFixed(1) + ' s contra longe ' + longe.toFixed(1) + ' s');
  assert.ok(colados > 0);
});

test('rotatória: o dosador na entrada forte reduz o tempo de anel parado com vizinhos colados', () => {
  const sem = media(medidas({ vizinhos: 'colados' }).map((m) => m.tempoAnelParado));
  const com = media(medidas({ vizinhos: 'colados', dosador: true }).map((m) => m.tempoAnelParado));
  assert.ok(com < sem, 'com dosador ' + com.toFixed(1) + ' s contra ' + sem.toFixed(1) + ' s');
});

// ------------------------------------------------------------ segurança do modelo

function conferirSeguranca(opcoes, segundos) {
  const m = R.criar(opcoes);
  const geo = m.geometria;
  const P = R.PADRAO;
  // a menor brecha que um motorista do modelo aceita: a dele cortada em 2 desvios, menos a queda máxima pela espera
  const tcMinimo = P.entrada.tcMotorista - 2 * P.entrada.desvioTc - P.entrada.impaciencia.reducaoMaxima;
  const mod = (x) => ((x % geo.circunferencia) + geo.circunferencia) % geo.circunferencia;
  let anterior = null;
  let entradas = 0;
  const filaMaxima = [0, 0, 0, 0];
  let transbordou = false;
  const r = rodar(m, segundos, (e) => {
    const noAnel = e.carros.filter((c) => c.onde === 'anel');
    if (anterior) {
      const antes = new Set(anterior.filter((c) => c.onde === 'anel').map((c) => c.id));
      // a decisão de entrar é tomada com as posições depois do movimento do passo: as do estado atual
      const velhos = noAnel.filter((o) => antes.has(o.id));
      for (const c of noAnel) {
        if (antes.has(c.id) || c.origem === null) continue;
        // carro novo no anel: quem vem no anel e passa na frente desta entrada estava longe o bastante
        entradas++;
        const sEnt = geo.sEntrada[c.origem];
        for (const o of velhos) {
          const dUp = mod(sEnt - o.s);
          if (dUp === 0 || dUp >= o.resta || dUp > geo.circunferencia - P.comprimento) continue;
          // quem acabou de entrar pela mesma entrada e ainda se junta ao anel está à frente, não é conflito
          if (o.origem === c.origem && dUp <= P.comprimento + P.motorista.s0 + 1) continue;
          const lag = dUp / Math.max(o.v, P.entrada.vMinimaEstimativa);
          assert.ok(lag >= tcMinimo - 1e-9, 'entrou com brecha de ' + lag.toFixed(2) + ' s na entrada ' + c.origem);
          // e há espaço atrás de quem entrou (s0 entre a frente de quem vem e a traseira de quem entrou)
          const atras = mod(c.s - o.s) - P.comprimento;
          assert.ok(atras >= P.motorista.s0 - 1e-6, 'sem espaço atrás na entrada ' + c.origem + ': ' + atras.toFixed(2));
        }
      }
    }
    anterior = e.carros;
    e.vizinhos.forEach((v, j) => {
      if (v.distancia === null) return;
      filaMaxima[j] = Math.max(filaMaxima[j], v.antesDaLinha);
      const espaco = Math.floor(v.distancia / (P.comprimento + P.motorista.s0)) + 1;
      assert.ok(v.antesDaLinha <= espaco, 'saída ' + j + ': ' + v.antesDaLinha + ' carros em ' + v.distancia + ' m');
      if (v.antesDaLinha >= espaco - 1 && e.anelParado) transbordou = true;
    });
  });
  assert.ok(entradas > 50, 'poucas entradas: ' + entradas);
  assert.strictEqual(r.colisoes, 0);
  // a brecha de cada entrada é conferida acima, de fora do modelo, pelo lag de quem vem no anel (o contador interno
  // usava o mesmo tc da decisão e não podia subir: saiu na revisão final)
  assert.strictEqual(r.atravessouNoVermelho, 0);
  return { r, filaMaxima, transbordou };
}

test('rotatória: ninguém entra sem brecha, não há colisão e a fila do vizinho sobe para o anel quando enche', () => {
  const c = conferirSeguranca({ vizinhos: 'colados', semente: 7 }, 1500);
  // 40 m cabem 6 carros inteiros mais um com a traseira ainda no anel: daí em diante quem quer sair espera no anel
  assert.ok(c.transbordou, 'a fila da saída leste não chegou ao anel; fila máxima ' + c.filaMaxima.join(', '));
  conferirSeguranca({ vizinhos: 'colados', semente: 8, semSeta: 0.5, setaEsquecida: 0.1 }, 900);
  conferirSeguranca({ vizinhos: 'colados', semente: 9, dosador: true }, 900);
  conferirSeguranca({ vizinhos: 'longe', semente: 10, soDireita: true }, 900);
  conferirSeguranca({ vizinhos: 'nenhum', semente: 11, ensaio: { entrada: 3, vc: 900, saindo: 300 }, semSeta: 0.5,
    setaEsquecida: 0.1 }, 900);
});

test('rotatória: só conversão à direita com retorno adiante soma o tempo do retorno', () => {
  const r = rodar(R.criar({ vizinhos: 'colados', soDireita: true, semente: 3 }), R.PADRAO.aquece + 600);
  assert.ok(r.tempoDoRetorno > 0);
  const s = rodar(R.criar({ vizinhos: 'colados', semente: 3 }), R.PADRAO.aquece + 600);
  assert.strictEqual(s.tempoDoRetorno, 0);
});

// ------------------------------------------------------------ determinismo e o que a tela precisa
test('rotatória: a mesma semente dá o mesmo resultado; outra semente, outro', () => {
  const op = { vizinhos: 'colados', semSeta: 0.25, setaEsquecida: 0.05, dosador: true };
  const a = rodar(R.criar(Object.assign({ semente: 42 }, op)), 600);
  const b = rodar(R.criar(Object.assign({ semente: 42 }, op)), 600);
  const c = rodar(R.criar(Object.assign({ semente: 43 }, op)), 600);
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
});

test('rotatória: estado e medida trazem o que a tela precisa', () => {
  const m = R.criar({ vizinhos: 'colados', dosador: true, semSeta: 0.5, semente: 2 });
  rodar(m, 400);
  const e = m.estado();
  assert.strictEqual(e.filas.length, 4);
  assert.strictEqual(e.vizinhos.length, 4);
  assert.deepStrictEqual(e.vizinhos.map((v) => v.distancia), [40, 60, 80, null]);
  assert.deepStrictEqual(e.vizinhos.map((v) => v.tipo), ['semaforo', 'pare', 'semaforo', null]);
  assert.ok(['verde', 'vermelho'].includes(e.dosador));
  assert.strictEqual(typeof e.anelParado, 'boolean');
  assert.ok(e.carros.length > 0);
  for (const c of e.carros) {
    for (const k of ['id', 'onde', 'x', 'y', 'angulo', 'v', 'semSeta', 'setaLigada']) assert.ok(k in c, k);
  }
  const r = m.medir();
  for (const k of ['tempoMedioViagem', 'tempoAnelParado', 'brechasDesperdicadas', 'segundosPerdidosSemSeta',
    'freadasSetaEsquecida', 'veiculos', 'concluidos']) {
    assert.strictEqual(typeof r[k], 'number', k);
  }
  assert.strictEqual(r.atrasoPorEntrada.length, 4);
  assert.strictEqual(r.capacidadePorEntrada.length, 4);
  for (const c of r.capacidadePorEntrada) for (const k of ['capacidade', 'vc', 'tempoComFila']) assert.ok(k in c, k);
  // sem dosador, o estado diz null
  assert.strictEqual(R.criar({ vizinhos: 'nenhum', semente: 1 }).estado().dosador, null);
});

test('rotatória: carro sozinho quase não espera e a demanda divide 70:30 entre os eixos', () => {
  const r = rodar(R.criar({ vizinhos: 'nenhum', demanda: 100, semente: 4 }), R.PADRAO.aquece + 1800);
  assert.ok(media(r.atrasoPorEntrada.filter((x) => x !== null)) < 1.5, r.atrasoPorEntrada.join(', '));
  const cheia = rodar(R.criar({ vizinhos: 'nenhum', semente: 4 }), R.PADRAO.aquece + 1800);
  const forte = cheia.chegadasPorEntrada[0] + cheia.chegadasPorEntrada[2];
  const total = cheia.chegadasPorEntrada.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(forte / total - 0.7) < 0.04, String(forte / total));
});
