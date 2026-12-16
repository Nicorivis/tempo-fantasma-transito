// Testes do núcleo do simulador "tempo fantasma".
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');

const P = TF.PARAMETROS_PADRAO;

function media(lista) {
  return lista.reduce((s, x) => s + x, 0) / lista.length;
}

// ---------------------------------------------------------------- aviso

test('AVISO tem o texto combinado', () => {
  assert.equal(
    TF.AVISO,
    'Simulação: carros desenhados por computador. Mostra o efeito do modelo, não mede o trânsito real.'
  );
});

// ---------------------------------------------------------------- gerador aleatório

test('gerador: mesma semente, mesma sequência', () => {
  const g1 = TF.criarAleatorio(42);
  const g2 = TF.criarAleatorio(42);
  for (let i = 0; i < 100; i++) assert.equal(g1.uniforme(), g2.uniforme());
});

test('gerador: sementes diferentes, sequências diferentes', () => {
  const g1 = TF.criarAleatorio(1);
  const g2 = TF.criarAleatorio(2);
  const a = Array.from({ length: 10 }, () => g1.uniforme());
  const b = Array.from({ length: 10 }, () => g2.uniforme());
  assert.notDeepEqual(a, b);
});

test('gerador: uniforme fica em [0, 1)', () => {
  const g = TF.criarAleatorio(7);
  for (let i = 0; i < 10000; i++) {
    const u = g.uniforme();
    assert.ok(u >= 0 && u < 1);
  }
});

test('gerador: normal tem média perto de 0 e desvio perto de 1', () => {
  const g = TF.criarAleatorio(3);
  const xs = Array.from({ length: 20000 }, () => g.normal());
  const m = media(xs);
  const dp = Math.sqrt(media(xs.map((x) => (x - m) ** 2)));
  assert.ok(Math.abs(m) < 0.03, `média ${m}`);
  assert.ok(Math.abs(dp - 1) < 0.03, `desvio ${dp}`);
});

test('gerador: lognormal tem mediana perto da pedida', () => {
  const g = TF.criarAleatorio(5);
  const xs = Array.from({ length: 20001 }, () => g.lognormal(1.0, 0.4)).sort((a, b) => a - b);
  const mediana = xs[10000];
  assert.ok(Math.abs(mediana - 1.0) < 0.03, `mediana ${mediana}`);
  assert.ok(xs[0] > 0);
});

// ---------------------------------------------------------------- IDM

test('IDM: carro sozinho e parado acelera com a', () => {
  const acc = TF.aceleracaoIDM(0, null, Infinity, P.humano);
  assert.ok(Math.abs(acc - P.humano.a) < 1e-9, `acc ${acc}`);
});

test('IDM: na velocidade desejada e sem ninguém à frente, aceleração perto de 0', () => {
  const acc = TF.aceleracaoIDM(P.humano.v0, null, Infinity, P.humano);
  assert.ok(Math.abs(acc) < 1e-9, `acc ${acc}`);
});

test('IDM: na distância de equilíbrio, aceleração perto de 0', () => {
  const p = P.humano;
  const v = 10;
  // distância de equilíbrio: s = s*(v) / sqrt(1 - (v/v0)^delta), com dv = 0
  const sEstrela = p.s0 + v * p.T;
  const sEq = sEstrela / Math.sqrt(1 - Math.pow(v / p.v0, p.delta));
  const acc = TF.aceleracaoIDM(v, v, sEq, p);
  assert.ok(Math.abs(acc) < 1e-9, `acc ${acc}`);
});

test('IDM humano atende a condição de estabilidade em baixa velocidade a ≥ s0/T² (nota 10)', () => {
  const h = P.humano;
  assert.ok(h.a >= h.s0 / (h.T * h.T), `a ${h.a} contra s0/T² ${h.s0 / (h.T * h.T)}`);
  assert.equal(h.s0, P.geometria.s0);
});

test('IDM: muito perto do carro da frente, freia', () => {
  const acc = TF.aceleracaoIDM(10, 10, 3, P.humano);
  assert.ok(acc < -P.humano.b, `acc ${acc}`);
});

// ---------------------------------------------------------------- semáforo: semente

test('semáforo: mesmas opções, mesmo resultado', () => {
  const op = { semente: 11, fracaoConectados: 0.3, fracaoAviso: 0.5 };
  assert.deepEqual(TF.simularSemaforo(op), TF.simularSemaforo(op));
});

test('semáforo: sementes diferentes, resultados diferentes', () => {
  const r1 = TF.simularSemaforo({ semente: 1 });
  const r2 = TF.simularSemaforo({ semente: 2 });
  assert.notDeepEqual(
    r1.carros.map((c) => c.inicio),
    r2.carros.map((c) => c.inicio)
  );
});

test('semáforo: resultado traz as saídas pedidas', () => {
  const r = TF.simularSemaforo({ semente: 4 });
  assert.equal(r.aviso, TF.AVISO);
  assert.equal(r.carros.length, P.semaforo.N);
  for (const c of r.carros) {
    assert.ok(['humano', 'aviso', 'conectado'].includes(c.tipo));
    assert.ok(typeof c.inicio === 'number' || c.inicio === null);
    assert.ok(typeof c.cruzou === 'number' || c.cruzou === null);
  }
  assert.equal(typeof r.cruzaram, 'number');
  assert.equal(typeof r.headwaySaturacao, 'number');
  assert.equal(typeof r.atrasoLargada10, 'number');
  assert.equal(typeof r.tempoParadoTotal, 'number');
  assert.ok(Array.isArray(r.trajetorias) && r.trajetorias.length > 10);
  assert.equal(r.trajetorias[0].x.length, P.semaforo.N);
});

test('semáforo: comparação justa, o mesmo carro tem o mesmo motorista de base', () => {
  const sem = TF.simularSemaforo({ semente: 9, fracaoAviso: 0 });
  const com = TF.simularSemaforo({ semente: 9, fracaoAviso: 1 });
  assert.deepEqual(
    sem.carros.map((c) => c.zReacao),
    com.carros.map((c) => c.zReacao)
  );
  assert.ok(com.carros.every((c) => c.tipo === 'aviso'));
});

test('semáforo: mistura respeita as porcentagens', () => {
  const r = TF.simularSemaforo({ semente: 5, N: 20, fracaoConectados: 0.25, fracaoAviso: 0.5 });
  const conta = (t) => r.carros.filter((c) => c.tipo === t).length;
  assert.equal(conta('conectado'), 5);
  assert.equal(conta('aviso'), 8); // metade dos 15 restantes, arredondado
  assert.equal(conta('humano'), 7);
});

// ---------------------------------------------------------------- semáforo: segurança

test('semáforo: sem colisão e sem velocidade negativa em 200 sementes e misturas variadas', () => {
  const L = P.geometria.comprimento;
  let menor = Infinity;
  for (let s = 1; s <= 200; s++) {
    const fc = [0, 0.1, 0.25, 0.5, 0.75, 1][s % 6];
    const fa = [0, 0.25, 0.5, 1][s % 4];
    const sim = TF.criarSemaforo({ semente: s, fracaoConectados: fc, fracaoAviso: fa, amostrarCada: 0 });
    while (!sim.terminou()) {
      sim.passo();
      const cs = sim.carros;
      for (let i = 0; i < cs.length; i++) {
        assert.ok(cs[i].v >= 0, `velocidade negativa, semente ${s}`);
        if (i > 0) {
          const d = cs[i - 1].x - L - cs[i].x;
          if (d < menor) menor = d;
          assert.ok(d >= 0.5, `distância ${d.toFixed(3)} m, semente ${s}, carro ${i + 1}, t=${sim.t}`);
        }
      }
    }
  }
  assert.ok(menor >= 0.5);
});

// ---------------------------------------------------------------- semáforo: largada

test('largada humana: carros começam a andar em ordem', () => {
  for (let s = 1; s <= 20; s++) {
    const r = TF.simularSemaforo({ semente: s });
    for (let i = 1; i < r.carros.length; i++) {
      const a = r.carros[i - 1].inicio;
      const b = r.carros[i].inicio;
      if (b === null) continue;
      assert.ok(a !== null && b > a, `semente ${s}, carro ${i + 1}`);
    }
  }
});

test('largada humana: atraso do 10º carro passa de 6 s (média de 50 sementes)', () => {
  const atrasos = [];
  for (let s = 1; s <= 50; s++) atrasos.push(TF.simularSemaforo({ semente: s }).atrasoLargada10);
  assert.ok(media(atrasos) > 6, `média ${media(atrasos)}`);
});

test('largada coordenada: com 100% conectados todos andam até 0,5 s depois do verde', () => {
  for (let s = 1; s <= 10; s++) {
    const r = TF.simularSemaforo({ semente: s, fracaoConectados: 1 });
    for (const c of r.carros) assert.ok(c.inicio !== null && c.inicio <= 0.5, `início ${c.inicio}`);
  }
});

test('mais conectados, mais carros cruzam (média de 100 sementes)', () => {
  const medias = [0, 0.5, 1].map((fc) => {
    const xs = [];
    for (let s = 1; s <= 100; s++) xs.push(TF.simularSemaforo({ semente: s, fracaoConectados: fc, amostrarCada: 0 }).cruzaram);
    return media(xs);
  });
  assert.ok(medias[0] < medias[1] && medias[1] < medias[2], `médias ${medias}`);
});

test('aviso no celular: mais carros cruzam que só humanos (média de 100 sementes)', () => {
  const m = [0, 1].map((fa) => {
    const xs = [];
    for (let s = 1; s <= 100; s++) xs.push(TF.simularSemaforo({ semente: s, fracaoAviso: fa, amostrarCada: 0 }).cruzaram);
    return media(xs);
  });
  assert.ok(m[0] < m[1], `médias ${m}`);
});

// ---------------------------------------------------------------- semáforo: distração (calibração de 10/12/2026)

test('distração: o distraído volta a olhar num instante sorteado; o 1º da fila só arranca depois disso', () => {
  for (let s = 1; s <= 30; s++) {
    const r = TF.simularSemaforo({ semente: s, amostrarCada: 0, distraidos: [0] });
    const c = r.carros[0];
    assert.equal(c.distraido, true);
    assert.equal(typeof c.olhaEm, 'number');
    assert.ok(c.inicio >= c.olhaEm + c.reacao - 0.06, `semente ${s}: início ${c.inicio}, olha ${c.olhaEm}, reação ${c.reacao}`);
  }
});

test('distração: quem já olhou antes de o da frente andar não perde tempo', () => {
  let casos = 0;
  for (let s = 1; s <= 60; s++) {
    const base = TF.simularSemaforo({ semente: s, amostrarCada: 0, distraidos: [] });
    const com = TF.simularSemaforo({ semente: s, amostrarCada: 0, distraidos: [12] });
    const c = com.carros[12];
    assert.equal(c.distraido, true);
    // os carros da frente não mudam
    assert.equal(com.carros[11].inicio, base.carros[11].inicio);
    if (c.olhaEm < base.carros[11].inicio) {
      casos += 1;
      assert.equal(c.inicio, base.carros[12].inicio, `semente ${s}`);
    }
  }
  assert.ok(casos > 30, `casos ${casos}`);
});

test('distração: forçar a lista de distraídos não muda o sorteio dos outros motoristas', () => {
  const a = TF.simularSemaforo({ semente: 4, amostrarCada: 0, distraidos: [] });
  const b = TF.simularSemaforo({ semente: 4, amostrarCada: 0, distraidos: [3] });
  assert.deepEqual(a.carros.map((c) => c.zReacao), b.carros.map((c) => c.zReacao));
  assert.deepEqual(b.carros.map((c) => c.distraido), b.carros.map((c, i) => i === 3));
});

test('distração muda o tempo perdido inicial e quase não muda o headway de saturação (como em Dammam 2021)', () => {
  const med = (fd) => {
    const hs = [];
    const tpi = [];
    for (let s = 1; s <= 150; s++) {
      const r = TF.simularSemaforo({ semente: s, amostrarCada: 0, fracaoDistraidos: fd });
      hs.push(r.headwaySaturacao);
      tpi.push(r.carros[4].cruzou - 5 * r.headwaySaturacao);
    }
    return { h: media(hs), tpi: media(tpi) };
  };
  const sem = med(0);
  const com = med(0.4);
  assert.ok(Math.abs(com.h - sem.h) < 0.06, `headway ${sem.h} contra ${com.h}`);
  assert.ok(com.tpi - sem.tpi > 0.3, `tempo perdido ${sem.tpi} contra ${com.tpi}`);
});

// ---------------------------------------------------------------- semáforo: honestidade da comparação

test('conectado: por padrão não acelera mais que o humano (sem vantagem escondida)', () => {
  assert.equal(P.conectado.a, null);
  let maior = 0;
  for (let s = 1; s <= 20; s++) {
    const sim = TF.criarSemaforo({ semente: s, fracaoConectados: [1, 0.5, 0.25][s % 3], amostrarCada: 0 });
    while (!sim.terminou()) {
      sim.passo();
      for (const c of sim.carros) if (c.tipo === 'conectado' && c.a > maior) maior = c.a;
    }
  }
  assert.ok(maior <= P.humano.a + 1e-9, `maior aceleração de conectado ${maior}`);
});

test('conectado: intervalo do CACC dentro da faixa publicada (0,6 a 1,1 s, PATH e Milanés e Shladover)', () => {
  assert.ok(P.conectado.Tc >= 0.6 && P.conectado.Tc <= 1.1);
});

test('comparação justa: quem continua humano tem a mesma distração em qualquer mistura', () => {
  const hoje = TF.simularSemaforo({ semente: 21, amostrarCada: 0 });
  const mist = TF.simularSemaforo({ semente: 21, amostrarCada: 0, fracaoConectados: 0.5, fracaoAviso: 0.5 });
  mist.carros.forEach((c, i) => {
    if (c.tipo === 'humano') {
      assert.equal(c.distraido, hoje.carros[i].distraido);
      assert.equal(c.olhaEm, hoje.carros[i].olhaEm);
    }
  });
});

test('calibração: só humanos, headway do 5º carro em diante entre 1,7 e 2,4 s (média de 100 sementes)', () => {
  const hs = [];
  for (let s = 1; s <= 100; s++) {
    const h = TF.simularSemaforo({ semente: s, amostrarCada: 0 }).headwaySaturacao;
    if (h !== null) hs.push(h);
  }
  const m = media(hs);
  assert.ok(m >= 1.7 && m <= 2.4, `headway médio ${m.toFixed(3)} s`);
});

// ---------------------------------------------------------------- anel

test('anel: só humanos, aparece para-e-anda depois do aquecimento', () => {
  const r = TF.simularAnel({ semente: 1 });
  assert.equal(r.aviso, TF.AVISO);
  assert.ok(r.velocidadeMinima < 2, `velocidade mínima ${r.velocidadeMinima}`);
  assert.ok(r.paradas > 0);
});

test('anel: com 1 amortecedor, desvio da velocidade menor que sem ele (mesma semente)', () => {
  const sem = TF.simularAnel({ semente: 1, amortecedores: 0 });
  const com = TF.simularAnel({ semente: 1, amortecedores: 1 });
  assert.ok(com.desvioVelocidade < sem.desvioVelocidade, `${com.desvioVelocidade} contra ${sem.desvioVelocidade}`);
});

test('anel: resultado traz índice de energia, paradas por km e velocidades amostradas', () => {
  const r = TF.simularAnel({ semente: 2 });
  assert.equal(typeof r.indiceEnergia, 'number');
  assert.ok(r.indiceEnergia > 0);
  assert.equal(typeof r.paradasPorCarroKm, 'number');
  assert.ok(Array.isArray(r.velocidades) && r.velocidades.length > 10);
  assert.equal(r.velocidades[0].v.length, P.anel.N);
});

test('anel: mesma semente, mesmo resultado', () => {
  assert.deepEqual(TF.simularAnel({ semente: 3, duracao: 120 }), TF.simularAnel({ semente: 3, duracao: 120 }));
});

test('anel: sempre N carros, posições dentro de [0, L), sem sobreposição', () => {
  const sim = TF.criarAnel({ semente: 4, duracao: 300, amortecedores: 1 });
  const N = P.anel.N;
  const L = P.anel.L;
  const C = P.geometria.comprimento;
  while (!sim.terminou()) {
    sim.passo();
    assert.equal(sim.carros.length, N);
    for (const c of sim.carros) {
      assert.ok(c.x >= 0 && c.x < L, `x=${c.x}`);
      assert.ok(c.v >= 0);
    }
    for (let i = 0; i < N; i++) {
      const frente = sim.carros[(i + 1) % N];
      const d = (((frente.x - sim.carros[i].x) % L) + L) % L - C;
      assert.ok(d > 0, `sobreposição: ${d}`);
    }
  }
});

test('passo a passo: passo(segundos) avança o tempo e bate com a função pura', () => {
  const sim = TF.criarSemaforo({ semente: 8 });
  sim.passo(5);
  assert.ok(Math.abs(sim.t - 5) < 1e-9, `t=${sim.t}`);
  while (!sim.terminou()) sim.passo(1);
  assert.deepEqual(sim.resultado(), TF.simularSemaforo({ semente: 8 }));
});

test('reação ao carro da frente separada da reação ao verde: seguidor mais lento, largada mais lenta', () => {
  const m = (med) => {
    const xs = [];
    for (let s = 1; s <= 30; s++) {
      xs.push(TF.simularSemaforo({ semente: s, amostrarCada: 0, parametros: { reacao: { medianaSeguidor: med } } }).atrasoLargada10);
    }
    return media(xs);
  };
  const rapido = m(0.5);
  const lento = m(1.0);
  assert.ok(lento > rapido + 3, `${rapido} contra ${lento}`);
  // o primeiro carro não muda: ele reage ao verde
  const r1 = TF.simularSemaforo({ semente: 3, parametros: { reacao: { medianaSeguidor: 0.5 } } });
  const r2 = TF.simularSemaforo({ semente: 3, parametros: { reacao: { medianaSeguidor: 1.0 } } });
  assert.equal(r1.carros[0].inicio, r2.carros[0].inicio);
});

test('anel: resultado conta as correções anti-colisão', () => {
  const r = TF.simularAnel({ semente: 1, duracao: 120 });
  assert.equal(typeof r.correcoesAntiColisao, 'number');
});

test('contarParadas: conta uma parada só quando volta a andar acima do limiar de retomada', () => {
  // oscila em volta de 1 m/s sem voltar a 2 m/s: uma parada só
  assert.equal(TF.contarParadas([5, 3, 0.9, 1.1, 0.9, 1.1, 0.5], 1, 2), 1);
  // para, volta a 4 m/s, para de novo: duas paradas
  assert.equal(TF.contarParadas([5, 0.5, 4, 0.5], 1, 2), 2);
  assert.equal(TF.contarParadas([5, 4, 3], 1, 2), 0);
});

test('anel: modos de percepção existem e mudam o resultado', () => {
  const modos = ['atrasada', 'antecipa'];
  const rs = modos.map((modo) => TF.simularAnel({ semente: 1, duracao: 200, amostrarCada: 0, parametros: { anel: { percepcao: modo } } }));
  assert.notEqual(rs[0].desvioVelocidade, rs[1].desvioVelocidade);
});

test('anel: com 1 amortecedor, menos paradas que sem ele (média de 10 sementes)', () => {
  const m = (am) => {
    const xs = [];
    for (let s = 1; s <= 10; s++) xs.push(TF.simularAnel({ semente: s, amortecedores: am, amostrarCada: 0 }).paradasPorCarroKm);
    return media(xs);
  };
  const sem = m(0);
  const com = m(1);
  assert.ok(com < sem, `${com} contra ${sem}`);
});

test('anel: o amortecedor não deixa o anel mais lento (média de 10 sementes)', () => {
  const m = (am) => {
    const xs = [];
    for (let s = 1; s <= 10; s++) xs.push(TF.simularAnel({ semente: s, amortecedores: am, amostrarCada: 0 }).velocidadeMedia);
    return media(xs);
  };
  const sem = m(0);
  const com = m(1);
  assert.ok(com >= sem * 0.98, `${com} contra ${sem}`);
});

// ---------------------------------------------------------------- anel: velocidade da onda (calibração de 10/12/2026)

test('velocidadeOnda: acha a velocidade de uma onda sintética que anda para trás', () => {
  const L = 230;
  const N = 22;
  const c = -5; // m/s (para trás)
  const velocidades = [];
  for (let t = 0; t <= 100; t++) {
    const x = [];
    const v = [];
    for (let i = 0; i < N; i++) {
      const xi = (i * L) / N + 3 * t; // carros andando para frente
      const xm = ((xi % L) + L) % L;
      x.push(xm);
      const centro = (((c * t) % L) + L) % L; // a onda anda para trás
      v.push(5 - 4 * Math.cos((2 * Math.PI * (xm - centro)) / L));
    }
    velocidades.push({ t, x, v });
  }
  const w = TF.velocidadeOnda({ velocidades }, L, 0);
  assert.ok(Math.abs(w - c) < 0.05, `onda ${w}`);
});

test('anel calibrado: a onda anda para trás perto de 20 km/h, como em Sugiyama 2008 (média de 6 sementes)', () => {
  const ws = [];
  for (let s = 1; s <= 6; s++) {
    const r = TF.simularAnel({ semente: s, amostrarCada: 1 });
    ws.push(TF.velocidadeOnda(r, P.anel.L, P.anel.aquecimento) * 3.6);
  }
  const m = media(ws);
  assert.ok(m <= -15 && m >= -25, `onda ${m.toFixed(1)} km/h`);
});

test('anel calibrado: o amortecedor não causa correção anti-colisão e o modelo humano também não', () => {
  for (const am of [0, 1, 2]) {
    for (let s = 1; s <= 5; s++) assert.equal(TF.simularAnel({ semente: s, amortecedores: am, amostrarCada: 0 }).correcoesAntiColisao, 0);
  }
});

// ---------------------------------------------------------------- anel: funções para a página

test('anel: medidasRecentes cobrindo o tempo depois do aquecimento bate com resultado()', () => {
  const sim = TF.criarAnel({ semente: 5, duracao: 300, aquecimento: 100 });
  while (!sim.terminou()) sim.passo();
  const r = sim.resultado();
  const m = sim.medidasRecentes(200);
  assert.equal(m.aviso, TF.AVISO);
  assert.ok(Math.abs(m.segundos - 200) < 1e-9, `segundos=${m.segundos}`);
  assert.ok(Math.abs(m.desvioVelocidade - r.desvioVelocidade) < 1e-3, `${m.desvioVelocidade} contra ${r.desvioVelocidade}`);
  assert.ok(Math.abs(m.velocidadeMedia - r.velocidadeMedia) < 1e-3);
  assert.equal(m.paradas, r.paradas);
  assert.ok(Math.abs(m.paradasPorCarroKm - r.paradasPorCarroKm) < 1e-3);
  assert.ok(Math.abs(m.indiceEnergia - r.indiceEnergia) < 1e-4);
});

test('anel: medidasRecentes no início não passa do tempo já simulado', () => {
  const sim = TF.criarAnel({ semente: 5, duracao: 300 });
  const vazio = sim.medidasRecentes(60);
  assert.equal(vazio.segundos, 0);
  assert.equal(vazio.desvioVelocidade, null);
  sim.passo(10);
  const m = sim.medidasRecentes(60);
  assert.ok(Math.abs(m.segundos - 10) < 1e-9, `segundos=${m.segundos}`);
  assert.equal(typeof m.desvioVelocidade, 'number');
});

test('anel: definirAmortecedores liga e desliga o carro amortecedor no meio da simulação', () => {
  const sim = TF.criarAnel({ semente: 1, duracao: 400 });
  sim.passo(50);
  assert.equal(sim.carros.filter((c) => c.tipo === 'amortecedor').length, 0);
  sim.definirAmortecedores(1);
  assert.equal(sim.carros[0].tipo, 'amortecedor');
  assert.equal(sim.carros.filter((c) => c.tipo === 'amortecedor').length, 1);
  sim.passo(20);
  sim.definirAmortecedores(0);
  assert.equal(sim.carros.filter((c) => c.tipo === 'amortecedor').length, 0);
  sim.passo(10);
  assert.ok(Math.abs(sim.t - 80) < 1e-9);
});

test('anel: ligar o amortecedor com o para-e-anda já formado reduz o desvio nos minutos seguintes', () => {
  const rodar = (ligar) => {
    const sim = TF.criarAnel({ semente: 1, duracao: 600, amostrarCada: 0 });
    sim.passo(300);
    if (ligar) sim.definirAmortecedores(1);
    sim.passo(300);
    return sim.medidasRecentes(180);
  };
  const sem = rodar(false);
  const com = rodar(true);
  assert.ok(com.desvioVelocidade < sem.desvioVelocidade, `${com.desvioVelocidade} contra ${sem.desvioVelocidade}`);
});

test('anel: ligar o amortecedor no meio reduz as paradas por km (média de 5 sementes)', () => {
  // Numa semente só as paradas oscilam (antes da calibração de 10/12/2026, na semente 1 subiam);
  // por isso a afirmação é sobre a média.
  const m = (ligar) => {
    const xs = [];
    for (let s = 1; s <= 5; s++) {
      const sim = TF.criarAnel({ semente: s, duracao: 600, amostrarCada: 0 });
      sim.passo(300);
      if (ligar) sim.definirAmortecedores(1);
      sim.passo(300);
      xs.push(sim.medidasRecentes(180).paradasPorCarroKm);
    }
    return media(xs);
  };
  const sem = m(false);
  const com = m(true);
  assert.ok(com < sem, `${com} contra ${sem}`);
});

test('conectado nunca arranca antes do carro da frente, mesmo com a fila espaçada como na rua', () => {
  // Nas filas reais os carros param a distâncias diferentes. Com folga grande à frente, o conectado
  // avançava para encostar no pelotão antes de o carro da frente sair do lugar.
  const posicoes = [-2, -12, -19, -31, -38, -52];
  const emOrdem = (carros, rotulo) => {
    for (let i = 1; i < carros.length; i++) {
      if (carros[i].inicio === null) continue;
      assert.ok(carros[i - 1].inicio !== null && carros[i].inicio >= carros[i - 1].inicio,
        `${rotulo}: carro ${i + 1} saiu em ${carros[i].inicio} s e o da frente em ${carros[i - 1].inicio} s`);
    }
  };
  for (const fracaoConectados of [1, 0.5]) {
    for (let semente = 1; semente <= 10; semente++) {
      emOrdem(TF.simularSemaforo({ N: 6, semente, fracaoConectados, posicoes }).carros, `${fracaoConectados}, semente ${semente}`);
    }
  }
});

// ---------------------------------------------------------------- reações de Fortaleza, motos e autônomo sem conexão

test('parâmetros novos do semáforo têm os valores combinados e entram na tabela com a fonte', () => {
  assert.deepEqual(P.moto, { comprimento: 2.2, atrasoExtra: [0.3, 0.7] });
  assert.deepEqual(P.autonomo, { reacaoVerde: 1.01, reacao: 1.82, s0: 5.2 });
  const F = P.reacaoFortaleza;
  for (const k of ['mediana', 'sigma', 'medianaSeguidor', 'sigmaSeguidor']) assert.ok(F[k] > 0, k);
  // Média de uma lognormal = mediana · exp(sigma²/2): tem de voltar a 1,9 s (1º da fila) e 1,5 s (seguintes).
  assert.ok(Math.abs(F.mediana * Math.exp(F.sigma ** 2 / 2) - 1.9) < 0.02);
  assert.ok(Math.abs(F.medianaSeguidor * Math.exp(F.sigmaSeguidor ** 2 / 2) - 1.5) < 0.02);
  const nomes = TF.ORIGEM_PARAMETROS.map((l) => l.join(' | '));
  assert.ok(nomes.some((l) => /Fortaleza/.test(l) && /Pedrosa/.test(l)), 'Fortaleza na tabela');
  assert.ok(nomes.some((l) => /[Mm]oto/.test(l) && /Torquato/.test(l)), 'moto na tabela');
  assert.ok(nomes.some((l) => /[Aa]utônomo/.test(l) && /Waymo/.test(l) && /5,2/.test(l)), 'autônomo na tabela');
});

test('opção reacoes: só aceita ngsim ou fortaleza', () => {
  assert.throws(() => TF.simularSemaforo({ reacoes: 'paris' }), /reacoes/);
});

test('Fortaleza: com as mesmas sementes, passam menos carros por verde que com o NGSIM', () => {
  const ngsim = [], fortaleza = [];
  for (let semente = 1; semente <= 40; semente++) {
    const base = { semente, N: 60, amostrarCada: 0 };
    ngsim.push(TF.simularSemaforo(base).cruzaram);
    fortaleza.push(TF.simularSemaforo(Object.assign({ reacoes: 'fortaleza' }, base)).cruzaram);
  }
  assert.ok(media(fortaleza) < media(ngsim), `${media(fortaleza)} contra ${media(ngsim)}`);
  // reação do 1º da fila: a mesma pessoa, mais lenta com os números de Fortaleza
  const r1 = TF.simularSemaforo({ semente: 3, fracaoDistraidos: 0 }).carros[0].reacao;
  const f1 = TF.simularSemaforo({ semente: 3, fracaoDistraidos: 0, reacoes: 'fortaleza' }).carros[0].reacao;
  assert.ok(f1 > r1, `${f1} contra ${r1}`);
});

test('motos: com fracaoMotos 0,3, o tempo perdido da fila cresce entre 0,3 e 0,7 s por moto à frente, em média', () => {
  // Sem distraídos, para a demora de um não esconder a do outro. Mede a largada do último da fila.
  const porMoto = [];
  for (let semente = 1; semente <= 40; semente++) {
    const base = { semente, N: 20, amostrarCada: 0, fracaoDistraidos: 0 };
    const sem = TF.simularSemaforo(base);
    const com = TF.simularSemaforo(Object.assign({ fracaoMotos: 0.3 }, base));
    const c = com.carros;
    assert.equal(c.filter((x) => x.veiculo === 'moto').length, 6);
    const ultimo = c.length - 1;
    let atras = 0; // carros logo atrás de uma moto, até o último
    for (let i = 1; i <= ultimo; i++) if (c[i - 1].veiculo === 'moto' && c[i].veiculo === 'carro') atras += 1;
    if (!atras) continue;
    porMoto.push((c[ultimo].inicio - sem.carros[ultimo].inicio) / atras);
  }
  const m = media(porMoto);
  assert.ok(porMoto.length > 30);
  assert.ok(m >= 0.3 && m <= 0.7, `média de ${m} s por moto`);
});

test('motos: a moto é um veículo curto e a fila fica mais curta', () => {
  const sim = TF.criarSemaforo({ semente: 2, N: 20, fracaoMotos: 0.3 });
  const L = P.geometria.comprimento, s0 = P.geometria.s0;
  const motos = sim.carros.filter((c) => c.veiculo === 'moto');
  assert.ok(motos.length > 0);
  motos.forEach((c) => assert.equal(c.comprimento, 2.2));
  for (let i = 1; i < sim.carros.length; i++) {
    const frente = sim.carros[i - 1], c = sim.carros[i];
    assert.ok(Math.abs(frente.x - frente.comprimento - c.x - s0) < 1e-9, `vão parado do ${i + 1}º`);
  }
  assert.ok(sim.carros[19].x > -s0 - 19 * (L + s0));
});

test('motos: desligadas, a fila e a largada não mudam', () => {
  for (let semente = 1; semente <= 5; semente++) {
    const a = TF.simularSemaforo({ semente, N: 20 });
    const b = TF.simularSemaforo({ semente, N: 20, fracaoMotos: 0, fracaoAutonomos: 0, reacoes: 'ngsim' });
    assert.deepEqual(b, a);
  }
});

test('autônomo sem conexão: uma fila só de autônomos passa menos carros por verde que uma só de humanos sem distração', () => {
  const humanos = [], autonomos = [];
  for (let semente = 1; semente <= 20; semente++) {
    const base = { semente, N: 60, amostrarCada: 0 };
    humanos.push(TF.simularSemaforo(Object.assign({ fracaoDistraidos: 0 }, base)).cruzaram);
    const r = TF.simularSemaforo(Object.assign({ fracaoAutonomos: 1 }, base));
    assert.ok(r.carros.every((c) => c.tipo === 'autonomo'), 'fila só de autônomos');
    autonomos.push(r.cruzaram);
  }
  assert.ok(media(autonomos) < media(humanos), `${media(autonomos)} contra ${media(humanos)}`);
});

test('autônomo sem conexão: reações da Waymo, 5,2 m parado e nada de pelotão pela rede', () => {
  const sim = TF.criarSemaforo({ semente: 1, N: 5, fracaoAutonomos: 1 });
  sim.carros.forEach((c) => assert.equal(c.tipo, 'autonomo'));
  for (let i = 1; i < 5; i++) {
    const frente = sim.carros[i - 1], c = sim.carros[i];
    assert.ok(Math.abs(frente.x - frente.comprimento - c.x - 5.2) < 1e-9, `vão parado do ${i + 1}º`);
  }
  const r = TF.simularSemaforo({ semente: 1, N: 5, fracaoAutonomos: 1 });
  assert.equal(r.carros[0].reacao, 1.01);
  for (let i = 1; i < 5; i++) assert.equal(r.carros[i].reacao, 1.82);
  // Só sensor: o 1º sai 1,01 s depois do verde (não 0,2 s pela rede), e cada um sai depois do da frente.
  assert.ok(r.carros[0].inicio >= 1.0 && r.carros[0].inicio < 1.1, `${r.carros[0].inicio}`);
  for (let i = 1; i < 5; i++) assert.ok(r.carros[i].inicio - r.carros[i - 1].inicio >= 1.82, `intervalo do ${i + 1}º`);
});

test('opções novas desligadas: os números de hoje não mudam', () => {
  // numeros-resultados.js do semáforo e do cruzamento é igual ao do main (conferido em 15/12/2026, antes da mudança).
  const N = require('./numeros-resultados.js');
  const X = require('./experimentos-numeros.js');
  const arred = (x, c) => Math.round(x * 10 ** c) / 10 ** c;
  for (const chave of ['semaforo', 'cruzamento']) {
    const cena = X.CENAS.find((c) => c.chave === chave);
    const guardada = N.cenas[chave];
    for (const [cond] of cena.condicoes) {
      const porAjuda = {};
      for (const [ajuda] of X.ajudasDe(cena)) {
        porAjuda[ajuda] = Array.from({ length: cena.dias }, (_, i) => X.medir({ cena: chave, cond, ajuda, semente: X.PRIMEIRA + i }));
      }
      for (const [ajuda] of X.ajudasDe(cena)) {
        for (const m of cena.medidas) {
          const v = porAjuda[ajuda].map((d) => d[m.chave]), r = X.resumo(v), q = m.casas + 1;
          const cel = guardada.condicoes[cond].casas[ajuda][m.chave];
          const rotulo = `${chave} ${cond} ${ajuda}`;
          assert.equal(arred(r.media, q), cel.media, rotulo);
          assert.equal(arred(r.p10, q), cel.p10, rotulo);
          assert.equal(arred(r.p90, q), cel.p90, rotulo);
          if (ajuda !== 'hoje') {
            const k = X.comparar(v, porAjuda.hoje.map((d) => d[m.chave]), m.melhor);
            assert.equal(arred(k.dif, q + 1), cel.dif, rotulo);
            assert.equal(k.melhorou, cel.melhorou, rotulo);
          }
        }
      }
    }
  }
});
