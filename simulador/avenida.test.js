// Testes da avenida do dia a dia: duas faixas por sentido, três semáforos, ônibus, ruas laterais,
// troca de faixa e a escolha de cada motorista no amarelo.
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');
const CO = require('./corredor.js');
const AV = require('./avenida.js');

const SEMENTES = Array.from({ length: 20 }, (_, i) => 900 + i);
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const SEM_NADA = { onibus: false, amarelo: false, trocas: false, laterais: false, distraidos: false };
const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 900 };
const op = (o) => Object.assign({ semente: 1 }, CURTO, o);

// Roda passo a passo e chama `ver(sim)` depois de cada passo.
function acompanhar(opcoes, segundos, ver) {
  const sim = AV.criarAvenida(opcoes);
  while (sim.t < segundos && !sim.terminou()) { sim.passo(); ver(sim); }
  return sim;
}
const faixasDe = (v) => (v.faixaAntiga === null ? [v.faixa] : [v.faixa, v.faixaAntiga]);

// ------------------------------------------------------------------ demanda e semáforos

test('demanda: mesma semente, mesmos pedidos; não depende de ajuda nem dos problemas ligados', () => {
  const a = AV.gerarDemanda({ semente: 5, duracao: 900 });
  assert.deepEqual(a, AV.gerarDemanda({ semente: 5, duracao: 900 }));
  assert.deepEqual(a, AV.gerarDemanda({ semente: 5, duracao: 900, fracaoAviso: 1, problemas: SEM_NADA }));
  assert.notDeepEqual(a, AV.gerarDemanda({ semente: 6, duracao: 900 }));
});

test('demanda: 600 carros por hora por faixa, com 2 s ou mais entre dois pedidos da mesma faixa', () => {
  const porFaixa = [];
  SEMENTES.forEach((s) => {
    const d = AV.gerarDemanda({ semente: s, duracao: 3600 });
    [0, 1].forEach((f) => {
      const l = d.principal.filter((p) => p.faixa === f);
      porFaixa.push(l.filter((p) => !p.onibus).length);
      for (let i = 1; i < l.length; i++) assert.ok(l[i].t - l[i - 1].t >= 2 - 1e-9, `intervalo ${l[i].t - l[i - 1].t}`);
    });
  });
  assert.ok(media(porFaixa) > 570 && media(porFaixa) < 630, `média ${media(porFaixa)}`);
});

test('demanda: ônibus só na direita, 55 por hora, metade para no ponto entre 5 e 60 s', () => {
  const todos = SEMENTES.flatMap((s) => AV.gerarDemanda({ semente: s, duracao: 3600 }).principal.filter((p) => p.onibus));
  assert.ok(todos.every((p) => p.faixa === 0 && p.saiEm === null));
  const porHora = todos.length / SEMENTES.length;
  assert.ok(porHora > 49 && porHora < 61, `${porHora} por hora`);
  const param = todos.filter((p) => p.paraNoPonto);
  assert.ok(Math.abs(param.length / todos.length - 0.5) < 0.06);
  assert.ok(todos.every((p) => p.tempoNoPonto >= 5 && p.tempoNoPonto <= 60));
  const m = media(todos.map((p) => p.tempoNoPonto));
  assert.ok(m > 13 && m < 17, `média ${m}`);
});

test('demanda: 8% saem em cada cruzamento e a mesma quantidade entra pelas laterais', () => {
  let passou = [0, 0, 0], sai = [0, 0, 0], entra = [0, 0, 0];
  SEMENTES.forEach((s) => {
    const d = AV.gerarDemanda({ semente: s, duracao: 3600 });
    d.principal.concat(d.laterais).filter((p) => !p.onibus).forEach((p) => {
      const de = p.entraEm === null ? 0 : p.entraEm + 1;
      if (p.entraEm !== null) entra[p.entraEm]++;
      for (let j = de; j < 3; j++) { passou[j]++; if (p.saiEm === j) { sai[j]++; break; } }
    });
  });
  for (let j = 0; j < 3; j++) {
    assert.ok(Math.abs(sai[j] / passou[j] - 0.08) < 0.02, `cruzamento ${j}: ${sai[j] / passou[j]}`);
    assert.ok(Math.abs(entra[j] / sai[j] - 1) < 0.15, `cruzamento ${j}: entram ${entra[j]}, saem ${sai[j]}`);
  }
});

test('semáforo: 45 s de verde, 4 s de amarelo, 1,5 s com tudo vermelho, e nunca dois verdes', () => {
  const sim = AV.criarAvenida(op({}));
  for (let j = 0; j < 3; j++) {
    const conta = { verde: 0, amarelo: 0, vermelho: 0 };
    let tudoVermelho = 0;
    for (let i = 0; i < 900; i++) {
      const t = i / 10, c = sim.cor(j, t), l = sim.corLateral(j, t);
      conta[c]++;
      assert.ok(c === 'vermelho' || l === 'vermelho', `t=${t}: avenida ${c}, lateral ${l}`);
      if (c === 'vermelho' && l === 'vermelho') tudoVermelho++;
    }
    assert.equal(conta.verde, 450);
    assert.equal(conta.amarelo, 40);
    assert.equal(tudoVermelho, 30);
  }
});

test('semáforo: os dois sentidos veem a mesma cor no mesmo cruzamento', () => {
  const sim = AV.criarAvenida(op({}));
  const [ida, volta] = sim.sentidos;
  for (let t = 0; t < 180; t += 0.7) for (let j = 0; j < 3; j++) assert.equal(ida.cor(j, t), volta.cor(2 - j, t));
});

// ------------------------------------------------------------------ andar, fila e amarelo

test('avenida: traz o aviso de simulação, é reprodutível e o passo a passo dá o mesmo que direto', () => {
  const a = AV.simularAvenida(op({ semente: 3 }));
  assert.equal(a.aviso, TF.AVISO);
  assert.deepEqual(a, AV.simularAvenida(op({ semente: 3 })));
  const sim = AV.criarAvenida(op({ semente: 3 }));
  while (!sim.terminou()) sim.passo(1);
  assert.deepEqual(sim.resultado(), a);
});

const CASOS = [
  ['tudo desligado', { problemas: SEM_NADA }],
  ['dia comum', {}],
  ['baia', { problemas: { onibus: 'baia' } }],
  ['metade com aviso', { fracaoAviso: 0.5 }],
  ['metade conectada', { fracaoConectados: 0.5 }],
  ['todos conectados', { fracaoConectados: 1 }],
  ['movimento de 700', { porFaixa: 700 }]
];
CASOS.forEach(([nome, o]) => {
  test(`avenida (${nome}): ninguém encosta, ninguém some, ninguém anda para trás, em 20 sementes`, () => {
    SEMENTES.forEach((s) => {
      const antes = new Map();
      const sim = acompanhar(op(Object.assign({ semente: s, aquecimento: 60, medido: 360 }, o)), 420, (m) => {
        m.sentidos.forEach((se, k) => {
          [0, 1, -1].forEach((f) => {
            const l = se.veiculos.filter((v) => faixasDe(v).includes(f)).sort((a, b) => b.x - a.x);
            for (let i = 1; i < l.length; i++) {
              const folga = l[i - 1].x - l[i - 1].L - l[i].x;
              assert.ok(folga > -1e-6, `semente ${s}, t=${m.t}, faixa ${f}: folga ${folga}`);
            }
          });
          se.veiculos.forEach((v) => {
            const id = k + ':' + v.id;
            assert.ok(v.v >= 0 && v.v < 25);
            if (antes.has(id)) assert.ok(v.x >= antes.get(id) - 1e-9);
            antes.set(id, v.x);
          });
        });
      });
      sim.sentidos.forEach((se) => assert.equal(se.entraram, se.sairam + se.veiculos.length));
      assert.equal(sim.resultado().encostou, 0, `semente ${s}`);
    });
  });
});

test('fila que chega ao começo da rua: o carro espera fora e a espera conta na viagem', () => {
  const r = AV.simularAvenida(op({ porFaixa: 1500, medido: 300, limiteExtra: 600, problemas: SEM_NADA }));
  assert.ok(r.esperaFora > 5, `espera ${r.esperaFora}`);
  assert.ok(r.saturou);
});

test('rua vazia e verde: anda perto da velocidade desejada', () => {
  const r = AV.simularAvenida(op({ porFaixa: 20, problemas: SEM_NADA, sempreVerde: true }));
  assert.ok(r.velocidadeMedia > 43 && r.velocidadeMedia < 48, `${r.velocidadeMedia} km/h`);
  assert.equal(r.paradas, 0);
});

test('amarelo: metade para a 3,75 s da linha, 10% a 2,45 s e 90% a 5,05 s', () => {
  const z = SEMENTES.flatMap((s) => AV.gerarDemanda({ semente: s, duracao: 3600 }).principal.map((p) => p.z.amarelo));
  const param = (T) => z.filter((l) => T > l).length / z.length;
  assert.ok(Math.abs(param(3.75) - 0.5) < 0.02, `${param(3.75)}`);
  assert.ok(Math.abs(param(2.45) - 0.1) < 0.02, `${param(2.45)}`);
  assert.ok(Math.abs(param(5.05) - 0.9) < 0.02, `${param(5.05)}`);
});

test('amarelo: a menos de 2 s passa sempre; perto demais para frear também passa', () => {
  const z = { amarelo: 2, reacaoAmarelo: 1.1 };
  const v = 47 / 3.6;
  assert.equal(AV.decidirAmarelo({ dist: v * 1.9, v, z, cadaUm: true }), 'passa');
  assert.equal(AV.decidirAmarelo({ dist: v * 2.2, v, z, cadaUm: true }), 'passa'); // exigiria mais de 4,4 m/s²
  assert.equal(AV.decidirAmarelo({ dist: v * 3.5, v, z, cadaUm: true }), 'para');
  assert.equal(AV.decidirAmarelo({ dist: v * 3.5, v, z: { amarelo: 5, reacaoAmarelo: 1.1 }, cadaUm: true }), 'passa');
  assert.equal(AV.decidirAmarelo({ dist: v * 3.9, v, z: { amarelo: 5, reacaoAmarelo: 1.1 }, cadaUm: false }), 'para');
});

test('vermelho: com a escolha ligada alguém passa; desligada, quase ninguém; nunca depois de 4 s', () => {
  const soma = (p) => SEMENTES.reduce((a, s) => {
    const r = AV.simularAvenida(op({ semente: s, problemas: { amarelo: p } }));
    assert.ok(r.maiorAtrasoNoVermelho < 4, `semente ${s}: ${r.maiorAtrasoNoVermelho} s`);
    return a + r.vermelhoPorMil;
  }, 0) / SEMENTES.length;
  const com = soma(true), sem = soma(false);
  assert.ok(com > 0.3 && com < 8, `com a escolha: ${com} por mil`);
  assert.ok(sem < com / 2, `sem: ${sem}, com: ${com}`);
});

test('vazão no verde: com tudo desligado, perto da do corredor de uma faixa (até 10%)', () => {
  const sinais = [{ x: 0, verde: 45, amarelo: 4, ciclo: 90 }, { x: 200, verde: 45, amarelo: 4, ciclo: 90 }, { x: 400, verde: 45, amarelo: 4, ciclo: 90 }];
  const cor = media(SEMENTES.map((s) => CO.simularCorredor({ semente: s, N: 60, duracao: 49, sinais, fracaoDistraidos: 0 }).passaram[0]));
  const av = media(SEMENTES.map((s) => AV.simularAvenida(op({ semente: s, porFaixa: 1500, medido: 600, limiteExtra: 0, problemas: SEM_NADA })).porVerde));
  assert.ok(Math.abs(av / cor - 1) < 0.1, `avenida ${av}, corredor ${cor}`);
});

// ------------------------------------------------------------------ troca de faixa

test('troca de faixa: longe da linha, com espera de 5 s, ocupando as duas faixas por 3 s', () => {
  let n = 0;
  SEMENTES.slice(0, 8).forEach((s) => {
    const ultima = new Map(), trocando = new Map();
    acompanhar(op({ semente: s }), 600, (m) => m.sentidos.forEach((se, k) => se.veiculos.forEach((v) => {
      const id = k + ':' + v.id, estava = trocando.get(id) || false, esta = v.faixaAntiga !== null && !v.onibus;
      if (esta && !estava) {
        n++;
        se.sinais.forEach((g) => assert.ok(!(v.x > g.x - 30 + 1.5 && v.x < g.fim - 1.5), `x=${v.x}, linha ${g.x}`));
        if (ultima.has(id)) assert.ok(m.t - ultima.get(id) >= 5 - 1e-6);
        ultima.set(id, m.t);
      }
      if (!esta && estava) assert.ok(Math.abs(m.t - ultima.get(id) - 3) < 0.25);
      trocando.set(id, esta);
    })));
  });
  assert.ok(n > 100, `${n} trocas`);
});

test('troca de faixa: desligada, só troca quem vai sair; sem laterais, ninguém troca', () => {
  const r = AV.simularAvenida(op({ problemas: { trocas: false } }));
  assert.equal(r.trocasPorKm, r.trocasObrigatoriasPorKm);
  assert.ok(r.trocasObrigatoriasPorKm > 0);
  assert.equal(AV.simularAvenida(op({ problemas: { trocas: false, laterais: false } })).trocasPorKm, 0);
});

test('saída à direita: quem não chega à faixa da direita segue reto, e a maioria consegue sair', () => {
  let sairam = 0, perderam = 0;
  SEMENTES.forEach((s) => {
    const sim = acompanhar(op({ semente: s, porFaixa: 700 }), 720, () => {});
    sim.sentidos.forEach((se) => { sairam += se.sairamADireita; perderam += se.perderamASaida; });
  });
  assert.ok(sairam > 100);
  assert.ok(perderam / (sairam + perderam) < 0.25, `${perderam} de ${sairam + perderam}`);
});

// ------------------------------------------------------------------ ônibus, laterais e cruzamento

test('ônibus na faixa: para com a traseira 30 m depois do cruzamento, pelo tempo sorteado', () => {
  let vistos = 0;
  [1, 2, 3].forEach((s) => {
    const parado = new Map();
    acompanhar(op({ semente: s }), 720, (m) => m.sentidos.forEach((se, k) => se.veiculos.forEach((v) => {
      const id = k + ':' + v.id;
      if (v.noPonto) {
        if (!parado.has(id)) parado.set(id, { de: m.t, x: v.x, f: v.faixa, quer: v.tempoNoPonto });
        parado.get(id).ate = m.t;
        assert.equal(v.v, 0);
      }
    })));
    parado.forEach((p) => {
      if (p.ate > 700) return;
      vistos++;
      assert.equal(p.f, 0);
      assert.ok(Math.abs(p.x - 12 - 407 - 30) < 3, `traseira em ${p.x - 12}`);
      assert.ok(Math.abs(p.ate - p.de - p.quer) < 0.4, `${p.ate - p.de} de ${p.quer}`);
    });
  });
  assert.ok(vistos > 5, `${vistos} paradas`);
});

test('ônibus em baia: para fora da faixa, um de cada vez, e todos voltam', () => {
  let vistos = 0;
  SEMENTES.forEach((s) => {
    const parado = new Set(), naBaia = new Map();
    const sim = acompanhar(op({ semente: s, fracaoPara: 1, problemas: { onibus: 'baia' } }), 720, (m) => m.sentidos.forEach((se, k) => {
      assert.ok(se.veiculos.filter((v) => v.faixa === -1).length <= 1);
      se.veiculos.forEach((v) => {
        if (v.noPonto) { assert.equal(v.faixa, -1); parado.add(k + ':' + v.id); }
        if (v.faixa === -1) {
          const id = k + ':' + v.id;
          if (!naBaia.has(id)) naBaia.set(id, m.t);
          assert.ok(m.t - naBaia.get(id) < 60 + 120, `preso na baia há ${m.t - naBaia.get(id)} s`);
        }
      });
    }));
    vistos += parado.size;
    assert.ok(sim);
  });
  assert.ok(vistos > 100, `${vistos}`);
});

test('ônibus desligado: os mesmos ônibus passam, sem parar no ponto', () => {
  let onibus = 0;
  acompanhar(op({ problemas: { onibus: false } }), 720, (m) => m.sentidos.forEach((se) => se.veiculos.forEach((v) => {
    if (v.onibus) onibus++;
    assert.ok(!v.noPonto);
  })));
  assert.ok(onibus > 0);
});

test('lateral: só entra no verde dela', () => {
  let n = 0;
  SEMENTES.slice(0, 8).forEach((s) => {
    const vistos = new Set();
    acompanhar(op({ semente: s }), 720, (m) => m.sentidos.forEach((se, k) => se.veiculos.forEach((v) => {
      const id = k + ':' + v.id;
      if (v.entraEm !== null && !vistos.has(id)) { n++; assert.equal(se.corLateral(v.entraEm, m.t - m.dt), 'verde'); }
      vistos.add(id);
    })));
  });
  assert.ok(n > 30, `${n}`);
});

test('cruzamento livre: com a fila do outro lado, ninguém para em cima do cruzamento', () => {
  let passos = 0, emCima = 0;
  SEMENTES.forEach((s) => acompanhar(op({ semente: s, porFaixa: 700, fracaoPara: 1, tempoNoPonto: 30 }), 720, (m) => m.sentidos.forEach((se) => {
    passos++;
    if (se.veiculos.some((v) => v.v < 0.1 && se.sinais.some((g) => v.x > g.x + 1 && v.x - v.L < g.fim - 0.5))) emCima++;
  })));
  assert.ok(emCima / passos < 0.02, `${((100 * emCima) / passos).toFixed(2)}% do tempo`);
});

test('ninguém trava: com 600 por faixa, nenhum veículo fica parado mais de 10 minutos e todos saem', () => {
  SEMENTES.forEach((s) => ['faixa', 'baia'].forEach((onibus) => {
    const r = AV.simularAvenida(op({ semente: s, medido: 1200, problemas: { onibus } }));
    assert.ok(r.maiorParada < 600, `semente ${s}, ${onibus}: ${r.maiorParada} s`);
    assert.ok(!r.saturou, `semente ${s}, ${onibus}`);
  }));
});

// ------------------------------------------------------------------ comparação

test('hoje e com ajuda recebem os mesmos carros nas mesmas horas', () => {
  const ids = (o) => {
    const l = new Set();
    acompanhar(op(o), 300, (m) => m.sentidos.forEach((se, k) => se.veiculos.forEach((v) => l.add([k, v.id, v.onibus, v.v0.toFixed(3), v.chegou].join()))));
    return l;
  };
  const a = ids({}), b = ids({ fracaoAviso: 0.5 });
  const comuns = [...a].filter((x) => b.has(x)).length;
  assert.ok(comuns / a.size > 0.95, `${comuns} de ${a.size}`);
});

test('ajuda: quem recebe com 25% também recebe com 50%; ônibus nunca recebe', () => {
  const com = (f) => {
    const l = new Set();
    acompanhar(op({ fracaoConectados: f }), 400, (m) => m.sentidos.forEach((se, k) => se.veiculos.forEach((v) => {
      if (v.onibus) assert.equal(v.tipo, 'humano');
      if (v.tipo === 'conectado') l.add(k + ':' + v.id);
    })));
    return l;
  };
  const a = com(0.25), b = com(0.5);
  assert.ok(a.size > 10 && b.size > a.size);
  assert.ok([...a].filter((x) => b.has(x)).length / a.size > 0.95);
});

test('fila que só cresce é avisada: todos os ônibus parando 30 s', () => {
  const r = AV.simularAvenida({ semente: 1, aquecimento: 300, medido: 3600, limiteExtra: 600, fracaoPara: 1, tempoNoPonto: 45, porFaixa: 700 });
  assert.ok(r.saturou);
});

test('cada parâmetro tem origem declarada', () => {
  Object.keys(AV.PADRAO).forEach((k) => assert.ok(AV.ORIGEM[k] && AV.ORIGEM[k].length > 10, `sem origem: ${k}`));
});

// ---- achados da revisão de 14/12/2026

test('ninguém fica parado no meio da quadra com a frente livre e o sinal verde', () => {
  for (const semente of [1001, 1002]) {
    const sim = AV.criarAvenida({ semente, medido: 3600, limiteExtra: 0 }), desde = new Map();
    let pior = 0;
    while (!sim.terminou()) {
      sim.passo();
      for (const se of sim.sentidos) for (const v of se.veiculos) {
        const j = se.sinais.findIndex((g) => g.x > v.x), frente = v.lider ? v.lider.x - v.lider.L - v.x : Infinity;
        const preso = v.v < 0.5 && v.faixa >= 0 && !v.noPonto && v.saindoDesde === null && frente > 12 && (j < 0 || (se.sinais[j].x - v.x > 30 && se.cor(j, sim.t) === 'verde'));
        if (!preso) { desde.delete(v); continue; }
        if (!desde.has(v)) desde.set(v, sim.t);
        pior = Math.max(pior, sim.t - desde.get(v));
      }
    }
    assert.ok(pior < 8, `semente ${semente}: ${pior.toFixed(1)} s parado sem motivo`);
  }
});

test('amarelo igual para todos: o limite é a média, e a distância do motorista não muda a decisão', () => {
  const z = (amarelo) => ({ amarelo, reacaoAmarelo: 1.1 });
  for (const v of [8, 13]) {
    assert.strictEqual(AV.decidirAmarelo({ v, dist: v * 3.6, z: z(2.5), cadaUm: false }), 'passa');
    assert.strictEqual(AV.decidirAmarelo({ v, dist: v * 3.9, z: z(5), cadaUm: false }), 'para');
  }
  assert.strictEqual(AV.decidirAmarelo({ v: 13, dist: 13 * 3.6, z: z(2.5), cadaUm: true }), 'para');
});

test('ligar as ruas laterais não aumenta o movimento da avenida', () => {
  const soma = (laterais) => [1000, 1001, 1002, 1003].reduce((s, semente) => s + AV.simularAvenida({ semente, problemas: { laterais } }).passaramPorHora, 0);
  const com = soma(true), sem = soma(false);
  assert.ok(Math.abs(com / sem - 1) < 0.015, `${com} com laterais e ${sem} sem`);
});

test('baia cheia: o ônibus que espera a vaga não deixa ninguém parado em cima do cruzamento', () => {
  let parado = 0, total = 0;
  const sim = AV.criarAvenida({ semente: 1000, porFaixa: 700, fracaoPara: 1, tempoNoPonto: 30, medido: 1800, limiteExtra: 0, problemas: { onibus: 'baia' } });
  while (!sim.terminou()) {
    sim.passo();
    total++;
    if (sim.sentidos.some((se) => se.veiculos.some((v) => v.v < 0.5 && se.sinais.some((g) => v.x > g.x + 0.5 && v.x - v.L < g.fim)))) parado++;
  }
  assert.ok(parado / total < 0.02, `${(100 * parado / total).toFixed(2)}% do tempo`);
});

test('a viagem se divide em espera fora, andar livre, ficar parado e andar devagar', () => {
  const r = AV.simularAvenida({ semente: 1000 });
  assert.ok(r.tempoLivre > 55 && r.tempoLivre < 70, String(r.tempoLivre));
  assert.ok(r.tempoParado > 10 && r.tempoLivre + r.tempoParado < r.viagem);
});

test('aviso que chega 2 s depois do verde ajuda menos que o aviso na hora, e nunca atrapalha', () => {
  const media = (op) => [1000, 1001, 1002, 1003, 1004, 1005].reduce((s, semente) => s + AV.simularAvenida(Object.assign({ semente }, op)).viagem, 0) / 6;
  const hoje = media({}), naHora = media({ fracaoAviso: 0.5 }), tarde = media({ fracaoAviso: 0.5, atrasoAviso: 2 });
  assert.ok(naHora < tarde, `na hora ${naHora}, tarde ${tarde}`);
  assert.ok(tarde <= hoje + 0.5, `tarde ${tarde}, hoje ${hoje}`);
});

test('aviso com atraso: o motorista nunca sai depois do que sairia sem aviso', () => {
  const sim = AV.criarAvenida({ semente: 1000, fracaoAviso: 1, atrasoAviso: 2 });
  const base = AV.criarAvenida({ semente: 1000 });
  for (let k = 0; k < 300; k++) { sim.passo(); base.passo(); }
  const todos = (s) => s.sentidos.flatMap((se, k) => se.veiculos.map((v) => [k + ':' + v.id, v]));
  const deBase = new Map(todos(base));
  let comparados = 0;
  todos(sim).forEach(([id, v]) => {
    const b = deBase.get(id);
    if (!b) return;
    comparados++;
    assert.ok(v.olhaEm + v.reacaoVerde <= b.olhaEm + b.reacaoVerde + 1e-9, `carro ${v.id}`);
  });
  assert.ok(comparados > 20, String(comparados));
});

test('conectado só com a informação ganha menos que o conectado que anda mais perto', () => {
  const media = (op) => [1000, 1001, 1002, 1003].reduce((s, semente) => s + AV.simularAvenida(Object.assign({ semente, fracaoConectados: 0.5 }, op)).viagem, 0) / 4;
  const automatico = media({}), soInfo = media({ soInformacao: true });
  assert.ok(automatico < soInfo, `automatizado ${automatico}, só informação ${soInfo}`);
});

test('regra do freio no amarelo: para quem consegue frear com até 3,0 m/s²', () => {
  const op = (dist, v) => ({ dist, v, z: { amarelo: 0, reacaoAmarelo: 0 }, cadaUm: false, regraFreio: true });
  assert.equal(AV.decidirAmarelo(op(13.9 * 13.9 / 6 + 1, 13.9)), 'para');
  assert.equal(AV.decidirAmarelo(op(13.9 * 13.9 / 6 - 1, 13.9)), 'passa');
});
