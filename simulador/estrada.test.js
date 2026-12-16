// Testes do modelo da estrada: trânsito denso que trava sozinho (HDM em anel). Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('./estrada.js');
const N = require('./nucleo.js');

const CENARIOS = ['hoje', 'aviso50', 'avisoFreada50', 'conectados1', 'conectados2', 'conectados5', 'conectados10', 'conectados50', 'conectados100', 'acc50'];
const POUCOS_CONECTADOS = { conectados1: 0.01, conectados2: 0.02, conectados5: 0.05, conectados10: 0.1 };
const PERIODOS = ['pesado', 'muitoPesado'];
// Amostra pequena para o teste rodar em tempo razoável. Os sorteios 1 e 2 estão entre os usados na grade da
// calibração (sementes 1 a 40), que descartou quem batia: por isso há também um teste com sementes de fora da grade.
// A conferência com 40 sorteios nos dois dt e com 300 sorteios de fora da grade fica em
// docs/dados/estrada-calibracao.md (gerado por analises/estrada_calibracao.js).
const SORTEIOS_SEGURANCA = [1, 2];
const FORA_DA_GRADE = Array.from({ length: 30 }, (_, i) => 7000 + i);

// ------------------------------------------------------------ aviso e parâmetros
test('estrada: o AVISO é o mesmo de nucleo.js e vem em todo resultado', () => {
  assert.strictEqual(E.AVISO, N.AVISO);
  const r = E.simular({ semente: 1, parametros: { aquece: 20, mede: 20 } });
  assert.strictEqual(r.aviso, N.AVISO);
  const c = E.compararCenarios({ sementes: 2, cenarios: ['hoje', 'aviso50'], parametros: { aquece: 20, mede: 20 } });
  assert.strictEqual(c.aviso, N.AVISO);
});

test('estrada: os dois períodos têm a densidade calibrada e um nome para a tela', () => {
  assert.strictEqual(E.PERIODOS.pesado.densidade, 52);
  assert.strictEqual(E.PERIODOS.muitoPesado.densidade, 62);
  for (const p of PERIODOS) assert.ok(E.PERIODOS[p].nome.length > 0, p);
  assert.deepStrictEqual(Object.keys(E.CENARIOS), CENARIOS);
  assert.strictEqual(E.CENARIOS.aviso50.fracaoAviso, 0.5);
  assert.strictEqual(E.CENARIOS.aviso50.gatilho, 'queda');
  assert.strictEqual(E.CENARIOS.avisoFreada50.fracaoAviso, 0.5);
  assert.strictEqual(E.CENARIOS.avisoFreada50.gatilho, 'freada');
  assert.strictEqual(E.CENARIOS.conectados50.fracaoConectados, 0.5);
  assert.strictEqual(E.CENARIOS.conectados100.fracaoConectados, 1);
  for (const [c, f] of Object.entries(POUCOS_CONECTADOS)) {
    assert.strictEqual(E.CENARIOS[c].fracaoConectados, f, c);
    assert.ok(!E.CENARIOS[c].fracaoAviso && !E.CENARIOS[c].fracaoAcc, c);
  }
  assert.strictEqual(E.CENARIOS.acc50.fracaoAcc, 0.5);
  assert.ok(!E.CENARIOS.acc50.fracaoAviso && !E.CENARIOS.acc50.fracaoConectados);
  for (const c of CENARIOS) assert.ok(E.CENARIOS[c].nome.length > 0, c);
});

test('estrada: o ACC de fábrica usa os ganhos e o atraso publicados por Gunter et al., sem erro de estimativa', () => {
  // Gunter et al., arXiv 1905.02108v1 (2019), tabela II, veículo A na distância mínima: o modelo levado ao pelotão de 8 carros.
  const A = E.PADRAO.acc;
  assert.deepStrictEqual(A, { k1: 0.052, k2: 0.338, atraso: 0.948, motoristaFreia: 0 });
  for (const f of ['acc.k1', 'acc.k2', 'acc.atraso']) {
    assert.match(E.ORIGEM[f], /^PUBLICADO.*Gunter et al/, f);
    // a versão da IEEE T-ITS (2021) não foi lida: só o preprint do arXiv
    assert.match(E.ORIGEM[f], /SÓ TRECHO/, f);
  }
  // O motorista que freia por cima do ACC e o teto de aceleração não vêm de Gunter et al.: ficam em ORIGEM, de onde
  // sai a página de Fontes, como escolha do projeto (e não só no comentário do código).
  assert.match(E.ORIGEM['acc.motoristaFreia'], /^ESCOLHA DO PROJETO/);
  assert.match(E.ORIGEM['acc.motoristaFreia'], /sem fonte/);
  assert.match(E.ORIGEM['acc.teto'], /^ESCOLHA DO PROJETO/);
});

test('estrada: cada parâmetro do PADRAO diz de onde veio', () => {
  const marcas = ['MEDIDO NA I-80', 'PUBLICADO', 'CALIBRADO', 'ESCOLHA DO PROJETO', 'HIPÓTESE', 'ESTIMATIVA'];
  const folhas = [];
  (function andar(o, pre) {
    Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === 'object') andar(o[k], pre + k + '.'); else folhas.push(pre + k); });
  })(E.PADRAO, '');
  for (const f of folhas) {
    assert.ok(typeof E.ORIGEM[f] === 'string', 'sem origem: ' + f);
    assert.ok(marcas.some((m) => E.ORIGEM[f].startsWith(m)), f + ': ' + E.ORIGEM[f]);
  }
});

test('estrada: a calibração final do HDM está no PADRAO', () => {
  const P = E.PADRAO;
  assert.strictEqual(P.N, 100);
  assert.strictEqual(P.comprimento, 5.6);
  assert.strictEqual(P.idm.a, 1.5); // recalibrado com a soma do artigo (era 1,6 no rascunho)
  assert.strictEqual(P.idm.b, 1.5);
  assert.strictEqual(P.idm.s0, 3.4);
  assert.strictEqual(P.idm.T, 1.35); // medido de novo com os ids reusados separados (era 1,34)
  assert.strictEqual(P.idm.sigmaD, 0.4);
  assert.strictEqual(P.na, 3);
  assert.deepStrictEqual([P.reacao.mediana, P.reacao.sigma], [1.0, 0.2]);
  assert.deepStrictEqual([P.ruido.Vs, P.ruido.rc, P.ruido.tauCorr], [0.10, 0.02, 20]);
  assert.strictEqual(P.freioMaximo, 9);
  // gatilho antigo do aviso (freada de um carro): fica como estava, em avisoFreada50
  assert.strictEqual(P.aviso.limiar, -3.0);
  assert.strictEqual(P.aviso.alcance, 500);
});

test('estrada: o aviso novo dispara por queda de velocidade à frente, com os números das fontes', () => {
  const A = E.PADRAO.aviso;
  assert.strictEqual(A.gatilho, 'queda');
  assert.strictEqual(A.quedaVelocidade, 24 / 3.6);
  assert.strictEqual(A.quedaDiferenca, 10 / 3.6);
  assert.strictEqual(A.quedaDe, 50);
  assert.strictEqual(A.alcance, 500);
  assert.strictEqual(A.adesao, 0.21);
  assert.deepStrictEqual(A.tardio, { fracao: 0.08, atraso: 10 });
  assert.strictEqual(A.falsoAlarme, 0.43);
  assert.match(E.ORIGEM['aviso.quedaVelocidade'], /^ESTIMATIVA.*Ji et al/);
  assert.match(E.ORIGEM['aviso.quedaDiferenca'], /^ESCOLHA DO PROJETO/);
  for (const f of ['aviso.adesao', 'aviso.tardio.fracao', 'aviso.falsoAlarme']) assert.match(E.ORIGEM[f], /^ESTIMATIVA.*Purdue\/Drivewyze/, f);
});

// Revisão final do artigo vivo: o alarme falso vai só para quem não tem queda à frente NESTE passo. Antes, um carro de
// índice maior com queda nova neste passo ainda contava como "sem queda" e podia levar um falso antes do verdadeiro.
test('estrada: alarme falso só para carro sem queda à frente no passo atual, mesmo se a queda dele começou agora', () => {
  assert.strictEqual(typeof E.alertasDaQueda, 'function');
  const recebidos = [];
  // carros 0 e 1 com queda nova neste passo; só o 2 está sem queda. u() = 0 escolhe o primeiro da lista dos sem queda.
  E.alertasDaQueda([1, 1, 0], [0, 0, 0], () => true, 1, () => 0, (ii, falso) => recebidos.push([ii, falso]));
  assert.deepStrictEqual(recebidos, [[0, false], [2, true], [1, false], [2, true]]);
  // queda que continua não gera alerta; queda que acabou deixa o carro apto a um falso; sem ninguém apto, nenhum falso
  const r2 = [];
  E.alertasDaQueda([1, 0, 1], [0, 1, 1], (q) => q !== 2, 1, () => 0, (ii, falso) => r2.push([ii, falso]));
  assert.deepStrictEqual(r2, [[0, false], [1, true]]);
  const r3 = [];
  E.alertasDaQueda([1], [0], () => true, 1, () => 0, (ii, falso) => r3.push([ii, falso]));
  assert.deepStrictEqual(r3, [[0, false]]);
});

// Tarefa 4b (artigo vivo): frações do aviso fora de [0, 1] não fazem sentido; o erro sai cedo, como no falsoAlarme.
test('estrada.js valida adesao e tardio.fracao em [0, 1]', () => {
  const anel = (aviso) => E.criarAnel({ semente: 1, fracaoAviso: 0.5, parametros: { aviso } });
  for (const x of [-0.1, 1.2, NaN]) {
    assert.throws(() => anel({ adesao: x }), /adesao fora de \[0, 1\]/, 'adesao ' + x);
    assert.throws(() => anel({ tardio: { fracao: x } }), /tardio\.fracao fora de \[0, 1\]/, 'tardio.fracao ' + x);
  }
  for (const x of [0, 1]) {
    assert.doesNotThrow(() => anel({ adesao: x }), 'adesao ' + x);
    assert.doesNotThrow(() => anel({ tardio: { fracao: x } }), 'tardio.fracao ' + x);
  }
  assert.throws(() => anel({ falsoAlarme: 1 }), /falsoAlarme fora de \[0, 1\)/);
});

// Tarefa 4b (artigo vivo): o que as revisões das Tarefas 1 e 2 pediram que ficasse escrito em ORIGEM (a página de
// Fontes e a tabela de docs/dados/estrada-calibracao.md saem dele).
test('estrada: ORIGEM diz de onde vem o gatilho, a base da adesão e os limites do ACC', () => {
  const O = E.ORIGEM;
  // os sistemas reais citados no gatilho: o projeto não leu como eles disparam, só infere
  assert.match(O['aviso.gatilho'], /Drivewyze\/INRIX.*e não a freada de um \(INFERÊNCIA, ondas-na-estrada\.md\)/);
  // sem histerese nem intervalo mínimo entre alertas: escolha do projeto, registrada como parâmetro sem valor próprio
  assert.match(O['aviso.histerese'], /^ESCOLHA DO PROJETO/);
  assert.match(O['aviso.histerese'], /não tem histerese nem intervalo mínimo entre alertas/);
  // a adesão de 21% tem base em todos os alertados, inclusive os falsos
  assert.match(O['aviso.adesao'], /inclusive os falsos/);
  assert.match(O['aviso.adesao'], /0,21\/0,57/);
  // o freio do ACC só é limitado pelo freio máximo do carro
  assert.match(O['acc.teto'], /o freio do ACC só é limitado por freioMaximo/);
  // ISO 15622 não foi lida: NÃO ENCONTRADO; e quem freia de 6 a 9 m/s² não foi medido, só a freada
  assert.match(O['acc.motoristaFreia'], /ISO 15622[^)]*NÃO ENCONTRADO[^)]*norma não lida/);
  assert.match(O['acc.motoristaFreia'], /freadas de até 6 a 9 m\/s²/);
  assert.doesNotMatch(O['acc.motoristaFreia'], /o motorista freia até 6 a 9/);
});

test('estrada: o que o PADRAO diz medir na I-80 é o que o arquivo de alvos mede (trecho, s0, T, comprimento)', () => {
  // Decisão de 15/12/2026: o trecho das quase paradas é o comprimento que se vê, na I-80, de quem cruza o trecho
  // (mediana), para comparar igual com igual com o alvo.
  const A = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'docs', 'dados', 'ngsim-alvos-estrada.json'), 'utf8'));
  const P = E.PADRAO;
  assert.strictEqual(P.trecho, Math.round(A.trecho_visto.mediana));
  assert.ok(E.ORIGEM.trecho.startsWith('MEDIDO NA I-80'), E.ORIGEM.trecho);
  assert.ok(E.ORIGEM.trecho.includes(String(P.trecho) + ' m'), E.ORIGEM.trecho);
  assert.strictEqual(P.idm.s0, Math.round(10 * A.s0_T.s0) / 10);
  assert.strictEqual(P.idm.T, A.s0_T.T);
  assert.strictEqual(P.comprimento, Math.round(10 * A.comprimento.media) / 10);
  for (const f of ['idm.s0', 'idm.T']) assert.ok(E.ORIGEM[f].includes(String(P[f.split('.')[0]][f.split('.')[1]]).replace('.', ',')), f + ': ' + E.ORIGEM[f]);
});

// ------------------------------------------------------------ fórmula do HDM
test('estrada: olhar mais carros à frente não muda a distância de equilíbrio (renormalização do artigo)', () => {
  const p = E.PADRAO.idm;
  for (const esp of [8, 12, 20]) {
    const v = E.vEquilibrio(esp, p);
    for (let n = 1; n <= 5; n++) {
      const s = [], dv = [];
      for (let j = 1; j <= n; j++) { s.push(j * esp); dv.push(0); }
      assert.ok(Math.abs(E.aceleracaoHDM(v, s, dv, n, p)) < 1e-6, 'espaço ' + esp + ', n ' + n);
    }
  }
});

test('estrada: com um carro só à frente, o HDM é o IDM puro', () => {
  const p = E.PADRAO.idm;
  const v = 12, s = 15, dv = 2;
  const sE = p.s0 + Math.max(0, v * p.T + v * dv / (2 * Math.sqrt(p.a * p.b)));
  const idm = p.a * (1 - Math.pow(v / p.v0, p.delta) - Math.pow(sE / s, 2));
  assert.ok(Math.abs(E.aceleracaoHDM(v, [s], [dv], 1, p) - idm) < 1e-12);
});

test('estrada: o termo de aproximação não é dividido pela renormalização (artigo, eq. 13 a 20)', () => {
  // Treiber, Kesting e Helbing (2006): só s0 e T são divididos por raiz(soma 1/j²); a parcela v·Δv/(2·raiz(ab)) não.
  const p = E.PADRAO.idm;
  const v = 12, n = 3, al = Math.sqrt(1 + 1 / 4 + 1 / 9);
  const s = [15, 30, 45], dv = [3, 3, 3];
  let inter = 0;
  for (let j = 0; j < n; j++) { const sE = p.s0 / al + Math.max(0, v * p.T / al + v * dv[j] / (2 * Math.sqrt(p.a * p.b))); inter += (sE / s[j]) ** 2; }
  const esperado = p.a * (1 - Math.pow(v / p.v0, p.delta)) - p.a * inter;
  assert.ok(Math.abs(E.aceleracaoHDM(v, s, dv, n, p) - esperado) < 1e-12);
});

// ------------------------------------------------------------ segurança
for (const dt of [0.1, 0.05]) {
  for (const periodo of PERIODOS) {
    test(`estrada, segurança nos sorteios da calibração: ${periodo}, dt ${dt} s: 0 batidas, espaço livre acima de 0,5 m, freio até 9 m/s²`, () => {
      for (const cen of CENARIOS) {
        for (const s of SORTEIOS_SEGURANCA) {
          const r = E.simular(Object.assign({ semente: s, periodo, parametros: { dt } }, E.CENARIOS[cen]));
          const id = `${cen}, sorteio ${s}`;
          assert.strictEqual(r.batidas, 0, id + ': batidas');
          assert.ok(r.menorEspaco > 0.5, id + ': menor espaço ' + r.menorEspaco.toFixed(2) + ' m');
          assert.ok(r.maxFreio <= 9 + 1e-9, id + ': freio ' + r.maxFreio);
        }
      }
    });
  }
}

for (const periodo of PERIODOS) {
  test(`estrada, segurança fora da grade da calibração (sementes 7000 a 7029): ${periodo}, hoje: batida rara, não zero`, () => {
    // Fora da grade a batida existe e é rara: nos 200 sorteios de "Os números" (sementes 5000 a 5199), 1 no muito pesado; nos 300 de 7000 a 7299, nenhuma desde 15/12/2026 (antes, a 7020). Vem da percepção (atraso e
    // erro de estimativa), não do limite do freio. O teste cobra uma taxa, não zero.
    const rs = FORA_DA_GRADE.map((s) => E.simular({ semente: s, periodo }));
    const comBatida = rs.filter((r) => r.batidas > 0).length;
    const perto = rs.filter((r) => r.menorEspaco <= 0.5).length;
    assert.ok(comBatida <= 1, 'sorteios com batida: ' + comBatida + ' de ' + rs.length);
    assert.ok(perto <= 3, 'sorteios com espaço livre de 0,5 m ou menos: ' + perto + ' de ' + rs.length);
    for (const r of rs) {
      assert.ok(r.menorEspaco > -1, 'menor espaço ' + r.menorEspaco.toFixed(2) + ' m');
      assert.ok(r.maxFreio <= 9 + 1e-9, 'freio ' + r.maxFreio);
    }
  });
}

test('estrada: não há trava escondida: com reação de 3 s e sem corte, os carros batem e a batida é contada', () => {
  const r = E.simular({ semente: 1, periodo: 'muitoPesado', parametros: { reacao: { mediana: 3.0, sigma: 0.3 }, corteZ: 99, aquece: 300, mede: 300 } });
  assert.ok(r.batidas > 0, 'batidas ' + r.batidas);
  assert.ok(r.menorEspaco <= 0, 'menor espaço ' + r.menorEspaco);
});

test('estrada: carro parado atrás de carro parado não "freia": não conta freio no limite nem dispara o aviso', () => {
  // 160 carros/km: espaço livre de 0,65 m, menor que o s0. O IDM manda frear forte, mas o carro já está parado.
  // A aceleração guardada é a efetiva (variação da velocidade no passo), não a comandada.
  const op = { semente: 3, densidade: 160, parametros: { ruido: { Vs: 0, rc: 0 }, aquece: 0, mede: 30 } };
  const h = E.simular(op);
  assert.strictEqual(h.vezesNoLimite, 0, 'passos no limite');
  assert.ok(h.maxFreio < 1e-9, 'freio máximo ' + h.maxFreio);
  assert.strictEqual(h.freadasFortes, 0, 'freadas fortes');
  assert.strictEqual(h.batidas, 0);
  const av = E.simular(Object.assign({ fracaoAviso: 0.5, gatilho: 'freada' }, op));
  assert.strictEqual(av.freadasFortes, 0, 'aviso: freadas fortes');
  assert.strictEqual(av.fracaoAvisoLigado, 0, 'aviso ligado');
  const an = E.criarAnel(op);
  an.avancar(5);
  for (const c of an.carros()) assert.ok(Math.abs(c.a) < 1e-9, 'carro ' + c.i + ' parado com a = ' + c.a);
});

test('estrada: o freio no limite conta só quando o carro andando perde 9 m/s² de velocidade no passo', () => {
  // Reação de 3 s sem corte: os carros batem e freiam de verdade no limite.
  const r = E.simular({ semente: 1, periodo: 'muitoPesado', parametros: { reacao: { mediana: 3.0, sigma: 0.3 }, corteZ: 99, aquece: 300, mede: 300 } });
  assert.ok(r.vezesNoLimite > 0, 'vezes no limite ' + r.vezesNoLimite);
  assert.ok(Math.abs(r.maxFreio - E.PADRAO.freioMaximo) < 1e-9, 'freio máximo ' + r.maxFreio);
});

test('estrada: o gatilho do aviso exige carro andando acima de 5 km/h', () => {
  assert.ok(Math.abs(E.PADRAO.aviso.vMinima - 5 / 3.6) < 1e-12);
  assert.match(E.ORIGEM['aviso.vMinima'], /^ESCOLHA DO PROJETO/);
});

// ------------------------------------------------------------ conectado à mesma distância
test('estrada: o conectado anda na mesma distância do motorista dele', () => {
  // Trânsito calmo (sem erro de estimativa, densidade baixa), motoristas diferentes entre si.
  // Com os mesmos sorteios, cada carro fica com o mesmo espaço à frente, conectado ou não: o anel não encolhe nem
  // estica de um lado, e o conectado não pede mais espaço que o motorista dele.
  // (os humanos, com reação de cerca de 1 s, demoram mais para assentar: 2000 s de aquecimento)
  const base = { semente: 3, densidade: 25, parametros: { ruido: { Vs: 0, rc: 0 }, aquece: 2000, mede: 10 } };
  const espacos = (extra) => {
    const a = E.criarAnel(Object.assign({}, base, extra));
    a.pularAquecimento();
    return { esp: a.espacos(), tipos: a.carros().map((c) => c.tipo) };
  };
  const h = espacos({});
  for (const frac of [0.5, 1]) {
    const c = espacos({ fracaoConectados: frac });
    assert.ok(c.tipos.filter((t) => t === 'conectado').length === Math.round(100 * frac));
    for (let i = 0; i < h.esp.length; i++) {
      assert.ok(Math.abs(c.esp[i] - h.esp[i]) / h.esp[i] < 0.01, `fração ${frac}, carro ${i}: ${c.esp[i].toFixed(2)} contra ${h.esp[i].toFixed(2)} m`);
    }
  }
});

// ------------------------------------------------------------ ACC de fábrica
test('estrada: ACC de fábrica é instável em pelotão', () => {
  // 10 carros 'acc' em linha reta a 25 m/s, na distância de equilíbrio. O líder freia 1 m/s² por 2 s e volta a
  // manter a velocidade. Cada seguidor vê o da frente com o atraso do ACC (interpolação linear, como no anel).
  const p = Object.assign({}, E.PADRAO.idm, E.PADRAO.acc);
  const dt = 0.1, L = E.PADRAO.comprimento, V = 25, n = 10;
  const x = [], v = [], hx = [], hv = [];
  const sEq = p.s0 + p.T * V;
  assert.ok(Math.abs(E.aceleracaoACC(sEq, V, V, p)) < 1e-12, 'parte do equilíbrio');
  for (let i = 0; i < n; i++) { x.push(-i * (sEq + L)); v.push(V); }
  const menor = v.slice();
  const atrasado = (h, i) => {
    const f = p.atraso / dt, n0 = Math.floor(f), w = f - n0, k0 = Math.max(0, h.length - 1 - n0), k1 = Math.max(0, k0 - 1);
    return (1 - w) * h[k0][i] + w * h[k1][i];
  };
  for (let k = 0; k < 1500; k++) {
    hx.push(x.slice()); hv.push(v.slice());
    const ac = [k * dt < 2 ? -1 : 0];
    for (let i = 1; i < n; i++) {
      const s = atrasado(hx, i - 1) - atrasado(hx, i) - L;
      ac.push(Math.max(-E.PADRAO.freioMaximo, E.aceleracaoACC(s, atrasado(hv, i - 1), v[i], p)));
    }
    for (let i = 0; i < n; i++) {
      x[i] += v[i] * dt + 0.5 * ac[i] * dt * dt;
      v[i] = Math.max(0, v[i] + ac[i] * dt);
      if (v[i] < menor[i]) menor[i] = v[i];
    }
  }
  const queda = menor.map((m) => V - m);
  assert.ok(Math.abs(queda[0] - 2) < 1e-9, 'o líder perde 2 m/s: ' + queda[0]);
  assert.ok(queda[9] > queda[1], `a queda cresce para trás: 2º perde ${queda[1].toFixed(2)} m/s, 10º perde ${queda[9].toFixed(2)} m/s`);
});

test('estrada: ACC anda na distância do motorista dele no equilíbrio, com o mesmo T', () => {
  // A distância desejada do ACC é s0 + v·T com o s0 e o T do motorista do carro (não a do carro testado por
  // Gunter et al.): o ACC não aperta nem folga a fila, e a comparação com hoje é no mesmo anel.
  const p = Object.assign({}, E.PADRAO.idm, E.PADRAO.acc);
  const motoristas = E.criarAnel({ semente: 3 }).motoristas();
  for (const m of motoristas) {
    const q = Object.assign({}, p, { s0: m.s0, T: m.T });
    for (const vel of [2, 5, 8]) {
      // ACC parado na distância do motorista: aceleração perto de 0 (a diferença do IDM perto de v0 é < 0,3% a 8 m/s)
      const sMot = E.espacoEquilibrio(vel, q);
      assert.ok(Math.abs(sMot - (m.s0 + vel * m.T)) / sMot < 0.003, `v ${vel}: ${sMot.toFixed(2)} contra ${(m.s0 + vel * m.T).toFixed(2)} m`);
      assert.ok(Math.abs(E.aceleracaoACC(m.s0 + vel * m.T, vel, vel, q)) < 1e-12);
    }
  }
  // No anel (mesmo comprimento), trânsito calmo a cerca de 68 km/h, sem erro de estimativa: com metade ou todos com
  // ACC, a velocidade é a de hoje e cada carro fica perto do espaço que tinha com o motorista. A sobra (até 5%) vem do
  // termo de v0 do IDM, que a 68 km/h pede cerca de 9% a mais que s0 + v·T: o motorista freia por cima do ACC e o
  // puxa para a distância dele. Um ACC com a distância do carro testado (η = 8,03 m, tₕ = 0,819 s) daria o mesmo
  // espaço a todos os carros e sairia muito disso.
  const base = { semente: 3, densidade: 25, parametros: { ruido: { Vs: 0, rc: 0 }, aquece: 2000, mede: 10 } };
  const anel = (extra) => {
    const a = E.criarAnel(Object.assign({}, base, extra));
    a.pularAquecimento();
    const cs = a.carros();
    return { esp: a.espacos(), tipos: cs.map((c) => c.tipo), v: cs.reduce((s, c) => s + c.v, 0) / cs.length };
  };
  const h = anel({});
  for (const frac of [0.5, 1]) {
    const c = anel({ fracaoAcc: frac });
    assert.strictEqual(c.tipos.filter((t) => t === 'acc').length, Math.round(100 * frac));
    assert.ok(Math.abs(c.v - h.v) / h.v < 0.005, `fração ${frac}: ${c.v.toFixed(3)} contra ${h.v.toFixed(3)} m/s`);
    for (let i = 0; i < h.esp.length; i++) {
      assert.ok(Math.abs(c.esp[i] - h.esp[i]) / h.esp[i] < 0.05, `fração ${frac}, carro ${i}: ${c.esp[i].toFixed(2)} contra ${h.esp[i].toFixed(2)} m`);
    }
  }
});

test('estrada: o motorista freia por cima do ACC: no anel denso o ACC não bate, mas a fila trava mais que hoje', () => {
  // O controle linear de Gunter et al. quase não freia com o espaço curto; o motorista atento pisa no freio quando o
  // HDM dele pede mais. Com metade dos carros com ACC, nenhum sorteio bate e a onda de freada fica pior que hoje.
  // A fila que trava vem do controle de Gunter et al., não da regra do motorista: sem o motorista (limiar 99 m/s²,
  // ele nunca entra) os carros batem e a fila trava também; com o motorista entrando só acima de 2 m/s², também.
  const op = (s, extra) => Object.assign({ semente: s, periodo: 'muitoPesado' }, E.CENARIOS.acc50, extra);
  for (const s of [1, 2, 3]) {
    const h = E.simular({ semente: s, periodo: 'muitoPesado' });
    const c = E.simular(op(s));
    assert.strictEqual(c.batidas, 0, 'sorteio ' + s);
    assert.ok(c.quase > h.quase, `sorteio ${s}: ${(100 * c.quase).toFixed(1)}% contra ${(100 * h.quase).toFixed(1)}% hoje`);
    const puro = E.simular(op(s, { parametros: { acc: { motoristaFreia: 99 } } }));
    assert.ok(puro.batidas > 0, `sorteio ${s}, ACC sem o motorista: ${puro.batidas} batidas`);
    assert.ok(puro.quase > h.quase, `sorteio ${s}, ACC sem o motorista: ${(100 * puro.quase).toFixed(1)}% contra ${(100 * h.quase).toFixed(1)}% hoje`);
    const dois = E.simular(op(s, { parametros: { acc: { motoristaFreia: 2 } } }));
    assert.ok(dois.quase > h.quase, `sorteio ${s}, motorista acima de 2 m/s²: ${(100 * dois.quase).toFixed(1)}% contra ${(100 * h.quase).toFixed(1)}% hoje`);
  }
});

// ------------------------------------------------------------ poucos conectados
test('estrada: conectados em 1% a 10%: menos quase paradas que hoje, ou iguais, na média de 10 sorteios do muito pesado, e nenhuma batida a mais que hoje', () => {
  const nomes = Object.keys(POUCOS_CONECTADOS);
  const c = E.compararCenarios({ periodo: 'muitoPesado', sementes: 10, cenarios: nomes });
  const h = c.cenarios.hoje;
  for (const cen of nomes) {
    const o = c.cenarios[cen];
    assert.ok(o.quase.media <= h.quase.media + 1e-12, `${cen}: ${(100 * o.quase.media).toFixed(2)}% contra ${(100 * h.quase.media).toFixed(2)}% hoje`);
    assert.ok(o.sorteiosComBatida <= h.sorteiosComBatida, `${cen}: ${o.sorteiosComBatida} sorteios com batida contra ${h.sorteiosComBatida} hoje`);
  }
  // o número de conectados é a fração dos 100 carros
  for (const cen of nomes) {
    const a = E.criarAnel(Object.assign({ semente: 1 }, E.CENARIOS[cen]));
    assert.strictEqual(a.carros().filter((q) => q.tipo === 'conectado').length, Math.round(100 * POUCOS_CONECTADOS[cen]), cen);
  }
});

// ------------------------------------------------------------ gerador da calibração
test('estrada: o gerador da calibração roda cada cenário com tudo o que ele define (ACC e gatilho do aviso)', () => {
  // analises/estrada_calibracao.js escreve docs/dados/estrada-calibracao.md com uma linha por cenário. Se passar só
  // fracaoAviso e fracaoConectados, "50% com ACC de fábrica" roda como hoje e o aviso por freada roda com 'queda'.
  const C = require('../analises/estrada_calibracao.js');
  for (const c of Object.keys(E.CENARIOS)) {
    const op = C.opDoSorteio(c, 'muitoPesado', 3, 0.05);
    assert.strictEqual(op.semente, 3, c);
    assert.strictEqual(op.periodo, 'muitoPesado', c);
    assert.deepStrictEqual(op.parametros, { dt: 0.05 }, c);
    for (const k of Object.keys(E.CENARIOS[c])) assert.deepStrictEqual(op[k], E.CENARIOS[c][k], c + '.' + k);
  }
  const h = E.simular(C.opDoSorteio('hoje', 'muitoPesado', 1, 0.1));
  const a = E.simular(C.opDoSorteio('acc50', 'muitoPesado', 1, 0.1));
  assert.notStrictEqual(a.quase, h.quase, 'acc50 igual a hoje no gerador');
});

// ------------------------------------------------------------ reprodutibilidade e pareamento
test('estrada: a mesma semente dá o mesmo resultado; outra semente, outro', () => {
  const op = { semente: 5, periodo: 'muitoPesado', fracaoAviso: 0.5, parametros: { aquece: 100, mede: 200 } };
  assert.deepStrictEqual(E.simular(op), E.simular(op));
  assert.notDeepStrictEqual(E.simular(op), E.simular(Object.assign({}, op, { semente: 6 })));
});

test('estrada: os cenários de uma semente têm os mesmos motoristas e começam nos mesmos lugares', () => {
  const h = E.criarAnel({ semente: 2 });
  for (const cen of CENARIOS) {
    const c = E.criarAnel(Object.assign({ semente: 2 }, E.CENARIOS[cen]));
    assert.deepStrictEqual(c.motoristas(), h.motoristas(), cen);
    assert.deepStrictEqual(c.carros().map((x) => x.x), h.carros().map((x) => x.x), cen);
  }
  // os conectados de 50% estão entre os de 100%; os com aviso não são conectados
  const c50 = E.criarAnel({ semente: 2, fracaoConectados: 0.5 }).carros();
  assert.strictEqual(c50.filter((c) => c.tipo === 'conectado').length, 50);
  const a50 = E.criarAnel({ semente: 2, fracaoAviso: 0.5 }).carros();
  assert.strictEqual(a50.filter((c) => c.tipo === 'aviso').length, 50);
  // os ACC de 50% são os mesmos carros que os conectados de 50%; os poucos conectados estão entre os de 50%
  const acc = E.criarAnel({ semente: 2, fracaoAcc: 0.5 }).carros();
  assert.strictEqual(acc.filter((c) => c.tipo === 'acc').length, 50);
  assert.deepStrictEqual(acc.map((c) => c.tipo === 'acc'), c50.map((c) => c.tipo === 'conectado'));
  const c5 = E.criarAnel({ semente: 2, fracaoConectados: 0.05 }).carros();
  assert.ok(c5.every((c, i) => c.tipo !== 'conectado' || c50[i].tipo === 'conectado'));
});

// ------------------------------------------------------------ API passo a passo
test('estrada: a API passo a passo dá posições no anel, velocidades, tipos e o histórico curto', () => {
  const a = E.criarAnel({ semente: 1, periodo: 'pesado', fracaoConectados: 0.5 });
  assert.strictEqual(a.comprimentoAnel, 100 * 1000 / 52);
  assert.strictEqual(a.comprimentoCarro, 5.6);
  assert.strictEqual(a.N, 100);
  assert.strictEqual(a.t, 0);
  a.avancar(30);
  assert.ok(Math.abs(a.t - 30) < 1e-9, 't ' + a.t);
  const cs = a.carros();
  assert.strictEqual(cs.length, 100);
  for (const c of cs) {
    assert.ok(c.x >= 0 && c.x < a.comprimentoAnel, 'x ' + c.x);
    assert.ok(c.v >= 0);
    assert.ok(['humano', 'aviso', 'conectado'].includes(c.tipo));
    assert.strictEqual(typeof c.avisoLigado, 'boolean');
  }
  const h = a.historico();
  assert.strictEqual(h.intervalo, 0.5);
  assert.ok(h.amostras.length >= 59 && h.amostras.length <= 61, 'amostras ' + h.amostras.length);
  assert.strictEqual(h.amostras[0].x.length, 100);
  a.avancar(200);
  assert.ok(a.historico().amostras.length <= E.PADRAO.historico / 0.5 + 1, 'o histórico é curto');
});

test('estrada: rodar passo a passo até o fim dá o mesmo resultado que simular', () => {
  const op = { semente: 4, periodo: 'muitoPesado', fracaoAviso: 0.5, parametros: { aquece: 60, mede: 120 } };
  const a = E.criarAnel(op);
  assert.strictEqual(a.aquecido(), false);
  a.pularAquecimento();
  assert.strictEqual(a.aquecido(), true);
  while (!a.terminou()) a.passo();
  assert.deepStrictEqual(a.resultado(), E.simular(op));
});

// ------------------------------------------------------------ métricas
test('estrada: o resultado traz todas as métricas', () => {
  const r = E.simular({ semente: 1, periodo: 'muitoPesado', fracaoAviso: 0.5 });
  for (const k of ['quase', 'passagens', 'vEspaco', 'vazao', 'onda', 'batidas', 'menorEspaco', 'maxFreio', 'vezesNoLimite', 'fracaoAvisoLigado', 'alertas', 'freadasFortes', 'vCelulas', 'quartisDistancia', 'densidade', 'aviso']) {
    assert.ok(k in r, 'falta ' + k);
  }
  assert.deepStrictEqual(Object.keys(r.alertas), ['verdadeiros', 'falsos', 'tardios']);
  assert.ok(r.quase >= 0 && r.quase <= 1);
  assert.ok(r.passagens > 100, 'passagens de 500 m ' + r.passagens);
  assert.ok(Math.abs(r.vazao - r.densidade * r.vEspaco) < 1e-6, 'vazão = densidade × velocidade no espaço');
  assert.ok(r.fracaoAvisoLigado >= 0 && r.fracaoAvisoLigado <= 1);
  assert.strictEqual(r.quartisDistancia.length, 3);
});

test('estrada: hoje o trânsito denso trava sozinho e a onda anda para trás a cerca de 22 km/h', () => {
  // O sorteio pesa muito: no período muito pesado há sorteios em que quase ninguém para (o 1) e outros em que
  // quase todos param (o 5 e o 6). O 2 fica perto da média de 40 sorteios.
  const r = E.simular({ semente: 2, periodo: 'muitoPesado' });
  assert.ok(r.quase > 0.2, 'quase param ' + r.quase);
  assert.ok(r.onda > 15 && r.onda < 30, 'onda ' + r.onda);
  assert.ok(r.vCelulas > 12 && r.vCelulas < 26, 'células ' + r.vCelulas);
});

test('estrada: com conectados a onda não é dada (sem anda-e-para ela não tem sentido)', () => {
  assert.strictEqual(E.simular({ semente: 1, fracaoConectados: 0.5, parametros: { aquece: 60, mede: 200 } }).onda, null);
  assert.strictEqual(E.simular({ semente: 1, fracaoConectados: 1, parametros: { aquece: 60, mede: 200 } }).onda, null);
});

test('estrada: no anel calmo ninguém quase para e a velocidade no espaço é a de equilíbrio', () => {
  const op = { semente: 1, densidade: 25, parametros: { ruido: { Vs: 0, rc: 0 }, idm: { sigmaD: 0 }, reacao: { sigma: 0 }, aquece: 200, mede: 300 } };
  const r = E.simular(op);
  const veq = E.vEquilibrio(1000 / 25 - E.PADRAO.comprimento, E.PADRAO.idm) * 3.6;
  assert.strictEqual(r.quase, 0);
  assert.ok(Math.abs(r.vEspaco - veq) < 0.5, r.vEspaco + ' contra ' + veq);
  assert.strictEqual(r.freadasFortes, 0);
  assert.strictEqual(E.simular(Object.assign({ fracaoAviso: 0.5, gatilho: 'freada' }, op)).fracaoAvisoLigado, 0);
  const q = E.simular(Object.assign({ fracaoAviso: 0.5, gatilho: 'queda' }, op));
  assert.strictEqual(q.fracaoAvisoLigado, 0);
  assert.deepStrictEqual(q.alertas, { verdadeiros: 0, falsos: 0, tardios: 0 });
});

test('estrada: o aviso antigo só liga quando há freada forte à frente; com o gatilho de -3 m/s² quase não liga', () => {
  const op = { semente: 1, periodo: 'muitoPesado', fracaoAviso: 0.5, gatilho: 'freada' };
  const atual = E.simular(op);
  assert.strictEqual(E.simular({ semente: 1, periodo: 'muitoPesado' }).fracaoAvisoLigado, 0, 'sem carro com aviso, nada liga');
  assert.ok(atual.fracaoAvisoLigado < 0.05, 'gatilho antigo: ' + atual.fracaoAvisoLigado);
  const sensivel = E.simular(Object.assign({}, op, { parametros: { aviso: { limiar: -1.0 } } }));
  assert.ok(sensivel.fracaoAvisoLigado > atual.fracaoAvisoLigado, 'com gatilho de -1 m/s² liga mais');
});

// ------------------------------------------------------------ aviso por queda de velocidade à frente
// Sem adesão parcial, atraso extra nem alarme falso: para ver só o gatilho.
const SO_GATILHO = { adesao: 1, tardio: { fracao: 0 }, falsoAlarme: 0 };

test('estrada, aviso por queda: não dispara com todos acima de 24 km/h', () => {
  // Anel sem ruído e motoristas iguais, todos em equilíbrio a 30 km/h.
  const idm = E.PADRAO.idm;
  const densidade = 1000 / (E.espacoEquilibrio(30 / 3.6, idm) + E.PADRAO.comprimento);
  const base = { semente: 1, densidade, fracaoAviso: 0.5, gatilho: 'queda' };
  const calmo = { ruido: { Vs: 0, rc: 0 }, idm: { sigmaD: 0 }, reacao: { sigma: 0 }, aquece: 0, mede: 120 };
  const r = E.simular(Object.assign({ parametros: Object.assign({ aviso: SO_GATILHO }, calmo) }, base));
  assert.ok(Math.abs(r.vEspaco - 30) < 0.5, 'velocidade ' + r.vEspaco);
  assert.strictEqual(r.alertas.verdadeiros, 0);
  assert.strictEqual(r.alertas.falsos, 0);
  assert.strictEqual(r.fracaoAvisoLigado, 0);
  // controle: com o limiar em 40 km/h e sem a diferença mínima, o mesmo anel dispara
  const c = E.simular(Object.assign({ parametros: Object.assign({ aviso: Object.assign({ quedaVelocidade: 40 / 3.6, quedaDiferenca: 0 }, SO_GATILHO) }, calmo) }, base));
  assert.ok(c.alertas.verdadeiros > 0, 'controle: ' + c.alertas.verdadeiros);
});

test('estrada, aviso por queda: dispara quando a média entre 50 e 500 m à frente cai abaixo de 24 km/h e 10 km/h abaixo da própria velocidade', () => {
  // Todos com aviso, no muito pesado desde a arrumação inicial. O teste calcula a condição por conta própria, a
  // cada passo, e acha o primeiro carro em que ela passa de falsa a verdadeira. Esse carro recebe o alerta depois da
  // latência.
  const an = E.criarAnel({ semente: 2, periodo: 'muitoPesado', fracaoAviso: 1, gatilho: 'queda', parametros: { aquece: 0, mede: 900, aviso: SO_GATILHO } });
  const P = an.parametros.aviso, L = an.comprimentoAnel;
  assert.strictEqual(P.quedaDe, 50);
  assert.strictEqual(P.alcance, 500);
  const antes = new Uint8Array(an.N);
  let achou = null, media = null, vProprio = null;
  while (achou === null && !an.terminou()) {
    const cs = an.carros();
    for (const c of cs) {
      let soma = 0, n = 0;
      for (const o of cs) {
        const d = (((o.x - c.x) % L) + L) % L;
        if (d >= P.quedaDe && d <= P.alcance) { soma += o.v; n++; }
      }
      const m = n ? soma / n : Infinity;
      const cond = n > 0 && m < P.quedaVelocidade && m <= c.v - P.quedaDiferenca && c.v > P.vMinima;
      if (cond && !antes[c.i] && !c.avisoLigado && achou === null) { achou = c.i; media = m; vProprio = c.v; }
      antes[c.i] = cond ? 1 : 0;
    }
    an.passo();
  }
  assert.ok(achou !== null, 'nenhuma queda à frente em 900 s');
  assert.ok(media * 3.6 < 24 && vProprio * 3.6 - media * 3.6 >= 10, `média ${media * 3.6} km/h, próprio ${vProprio * 3.6} km/h`);
  an.avancar(P.latencia + 0.1);
  assert.strictEqual(an.carros()[achou].avisoLigado, true, 'o carro ' + achou + ' recebeu o alerta');
  assert.ok(an.resultado().alertas.verdadeiros > 0);
});

test('estrada, aviso por queda: carro parado ou abaixo de 5 km/h não recebe alerta', () => {
  // 160 carros/km: todos parados. Sem a diferença mínima, só a regra aviso.vMinima segura o alerta.
  const op = { semente: 3, densidade: 160, fracaoAviso: 0.5, gatilho: 'queda' };
  const calmo = { ruido: { Vs: 0, rc: 0 }, aquece: 0, mede: 30 };
  const aviso = Object.assign({ quedaDiferenca: 0 }, SO_GATILHO);
  const r = E.simular(Object.assign({ parametros: Object.assign({ aviso }, calmo) }, op));
  assert.deepStrictEqual(r.alertas, { verdadeiros: 0, falsos: 0, tardios: 0 });
  assert.strictEqual(r.fracaoAvisoLigado, 0);
  // controle: sem a regra (vMinima abaixo de 0), os 50 carros com aviso recebem o alerta
  const c = E.simular(Object.assign({ parametros: Object.assign({ aviso: Object.assign({}, aviso, { vMinima: -1 }) }, calmo) }, op));
  assert.strictEqual(c.alertas.verdadeiros, 50);
});

test('estrada, aviso por queda: com adesão 0, os números são iguais aos de hoje', () => {
  // Ninguém reage: o trânsito é o de hoje, sorteio a sorteio. Os sorteios do aviso vêm de um gerador próprio.
  let alertas = 0;
  for (const s of [1, 2, 3]) {
    const base = { semente: s, periodo: 'muitoPesado', parametros: { aquece: 100, mede: 300 } };
    const h = E.simular(base);
    const a = E.simular(Object.assign({}, base, { fracaoAviso: 0.5, gatilho: 'queda', parametros: { aquece: 100, mede: 300, aviso: { adesao: 0 } } }));
    alertas += a.alertas.verdadeiros;
    const sem = (r) => { const o = Object.assign({}, r); delete o.alertas; return o; };
    assert.deepStrictEqual(sem(a), sem(h), 'sorteio ' + s);
  }
  assert.ok(alertas > 0, 'houve alertas: ' + alertas);
});

test('estrada, aviso por queda: a fração de alertas falsos fica em 0,43 ± 0,05 em 20 sorteios do muito pesado', () => {
  let v = 0, f = 0, t = 0;
  for (let s = 1; s <= 20; s++) {
    const r = E.simular({ semente: s, periodo: 'muitoPesado', fracaoAviso: 0.5, gatilho: 'queda' });
    v += r.alertas.verdadeiros; f += r.alertas.falsos; t += r.alertas.tardios;
  }
  const falsos = f / (v + f);
  assert.ok(Math.abs(falsos - E.PADRAO.aviso.falsoAlarme) <= 0.05, `falsos ${falsos.toFixed(3)} de ${v + f} alertas`);
  // a fração de alertas tardios também fica perto da fonte (8%)
  assert.ok(Math.abs(t / (v + f) - E.PADRAO.aviso.tardio.fracao) <= 0.03, `tardios ${(t / (v + f)).toFixed(3)}`);
});

test('estrada, aviso antigo: avisoFreada50 reproduz os números do aviso50 de antes', async () => {
  // Origem: simulador/numeros-resultados.js no commit 6b00d2c (main depois do PR 23), cena "estrada", casa "aviso50"
  // (os mesmos de docs/RESULTADOS-NUMEROS.md). 200 sorteios, sementes 5000 a 5199, como em experimentos-numeros.js.
  const ANTES = {
    pesado: { quase: { media: 6.92, p10: 0, p90: 26.28 }, vEspaco: { media: 23.41, p10: 22.25, p90: 24.53 },
      info: { onda: 21.6, diasComOnda: 200, avisoLigado: 0, diasAbaixoDe5: 143, diasAcimaDe50: 1, diasComBatida: 0, diasNoLimite: 0, menorEspaco: 0.01 } },
    muitoPesado: { quase: { media: 26.52, p10: 0.15, p90: 65.66 }, vEspaco: { media: 16.13, p10: 15.21, p90: 17.01 },
      info: { onda: 21.6, diasComOnda: 200, avisoLigado: 0, diasAbaixoDe5: 56, diasAcimaDe50: 45, diasComBatida: 1, diasNoLimite: 0, menorEspaco: -0.32 } }
  };
  const cen = E.CENARIOS.avisoFreada50;
  const tarefas = [];
  for (const periodo of PERIODOS) for (let i = 0; i < 200; i++) {
    tarefas.push({ periodo, i, op: { semente: 5000 + i, periodo, semHistorico: true, fracaoAviso: cen.fracaoAviso, fracaoConectados: cen.fracaoConectados, gatilho: cen.gatilho } });
  }
  const rs = await simularEmParalelo(tarefas);
  const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const arred = (x, c) => Math.round(x * 10 ** c) / 10 ** c;
  const quantil = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s[Math.round(p * (s.length - 1))]; };
  const resumo = (l) => ({ media: arred(media(l), 2), p10: arred(quantil(l, 0.1), 2), p90: arred(quantil(l, 0.9), 2) });
  for (const periodo of PERIODOS) {
    const dias = tarefas.map((t, k) => [t, rs[k]]).filter(([t]) => t.periodo === periodo).map(([, r]) => r);
    const quase = dias.map((r) => 100 * r.quase), ondas = dias.map((r) => r.onda).filter((o) => o !== null);
    const agora = {
      quase: resumo(quase), vEspaco: resumo(dias.map((r) => r.vEspaco)),
      info: {
        onda: arred(media(ondas), 1), diasComOnda: ondas.length,
        avisoLigado: arred(media(dias.map((r) => 100 * r.fracaoAvisoLigado)), 3),
        diasAbaixoDe5: quase.filter((q) => q < 5).length, diasAcimaDe50: quase.filter((q) => q > 50).length,
        diasComBatida: dias.filter((r) => r.batidas > 0).length, diasNoLimite: dias.filter((r) => r.vezesNoLimite > 0).length,
        menorEspaco: arred(Math.min(...dias.map((r) => r.menorEspaco)), 2)
      }
    };
    assert.deepStrictEqual(agora, ANTES[periodo], periodo);
    assert.ok(dias.every((r) => r.alertas.falsos === 0 && r.alertas.tardios === 0), periodo + ': o gatilho antigo não tem alarme falso nem atraso extra');
  }
});

// Roda E.simular em várias threads (os 400 sorteios do teste acima levam cerca de 2 min numa só).
function simularEmParalelo(tarefas) {
  const { Worker } = require('node:worker_threads');
  const codigo = "const { parentPort, workerData } = require('node:worker_threads'); const E = require(workerData);" +
    ' parentPort.on("message", (t) => parentPort.postMessage({ k: t.k, r: E.simular(t.op) }));';
  const n = Math.max(1, Math.min(8, require('node:os').availableParallelism() - 1));
  const saida = new Array(tarefas.length);
  let prox = 0, feitas = 0;
  return new Promise((ok, erro) => {
    for (let p = 0; p < n; p++) {
      const w = new Worker(codigo, { eval: true, workerData: require.resolve('./estrada.js') });
      const dar = () => { if (prox < tarefas.length) { w.postMessage({ k: prox, op: tarefas[prox].op }); prox++; } else w.terminate(); };
      w.on('message', ({ k, r }) => { saida[k] = r; feitas++; dar(); if (feitas === tarefas.length) ok(saida); });
      w.on('error', erro);
      dar();
    }
  });
}

test('estrada: todos conectados quase não param, e a velocidade no espaço sobe', () => {
  const h = E.simular({ semente: 2, periodo: 'muitoPesado' });
  const c = E.simular({ semente: 2, periodo: 'muitoPesado', fracaoConectados: 1 });
  assert.ok(c.quase < h.quase, c.quase + ' contra ' + h.quase);
  assert.ok(c.vEspaco > h.vEspaco);
});

// ------------------------------------------------------------ comparação pareada
test('estrada: a comparação pareada dá média e IC 95% ao longo das sementes', () => {
  const c = E.compararCenarios({ periodo: 'muitoPesado', sementes: 4, parametros: { aquece: 100, mede: 300 } });
  assert.strictEqual(c.sementes, 4);
  assert.strictEqual(c.periodo, 'muitoPesado');
  assert.deepStrictEqual(Object.keys(c.cenarios), CENARIOS);
  const h = c.cenarios.hoje;
  assert.ok(h.quase.ic[0] <= h.quase.media && h.quase.media <= h.quase.ic[1]);
  assert.strictEqual(typeof h.sorteiosComBatida, 'number');
  assert.ok(!('hoje' in c.diferencas));
  for (const cen of ['aviso50', 'conectados50', 'conectados100']) {
    const d = c.diferencas[cen];
    assert.ok(d.quase.ic[0] <= d.quase.media && d.quase.media <= d.quase.ic[1], cen);
    assert.strictEqual(d.quase.n, 4);
    // diferença pareada = média das diferenças sorteio a sorteio
    assert.ok(Math.abs(d.vEspaco.media - (c.cenarios[cen].vEspaco.media - h.vEspaco.media)) < 1e-9);
  }
  assert.ok('onda' in c.diferencas.aviso50);
  assert.ok(!('onda' in c.diferencas.conectados50), 'sem onda com conectados');
  // o ACC de fábrica entra na comparação (não roda como hoje) e tem onda
  assert.ok('onda' in c.diferencas.acc50);
  assert.ok(c.diferencas.acc50.vEspaco.media !== 0, 'acc50 igual a hoje: a fração de ACC não chegou à simulação');
});

test('estrada: o quantil t de 97,5% bate com a tabela', () => {
  assert.ok(Math.abs(E.t975(39) - 2.0227) < 0.001);
  assert.ok(Math.abs(E.t975(9) - 2.2622) < 0.002);
  assert.ok(Math.abs(E.t975(3) - 3.1824) < 0.005);
});
// ------------------------------------------------------------ textos da página estrada.html
// Cena de 15/12/2026: trânsito denso que trava sozinho (decisão do autor). O animal saiu.
const fs = require('node:fs');
const path = require('node:path');
const lerTexto = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const pagina = lerTexto(path.join(__dirname, 'estrada.html'));
const calib = lerTexto(path.join(__dirname, '..', 'docs', 'dados', 'estrada-calibracao.md'));
// A faixa entre modelos vem do arquivo gerado por simulador/experimentos-numeros.js (decisão de 15/12/2026).
const TEXTO_JUIZ = require('./experimentos-numeros.js').textoDaEstrada('O modelo reproduz a velocidade da onda de freada (cerca de 22 km/h) e as distâncias entre carros medidas na I-80 (EUA, 2005). A fração de carros que quase param chega perto da medida num período e não no outro: no trânsito muito pesado, {quase:muitoPesado}% no modelo e {rua:muitoPesado}% na I-80; no pesado, {quase:pesado}% e {rua:pesado}%. A densidade não bate: o modelo usa {densidade:pesado} e {densidade:muitoPesado} carros por km, e a I-80 tinha {densidadeRua:pesado} e {densidadeRua:muitoPesado}. O tamanho do ganho do aviso e dos carros conectados depende do modelo: em modelos diferentes ele variou de {conectados} pontos (conectados) e de {aviso} pontos (aviso).{ressalvaAviso}', require('./numeros-resultados.js').cenas.estrada);
const NAO_MEDIDO = 'efeito ainda não medido: depende de quando ele dispara';

test('estrada, calibração gerada: segurança fora da grade, freio efetivo e nada que mude com a máquina', () => {
  assert.match(calib, /#### Fora da grade da calibração \(sementes 7000 a 7299\)/);
  assert.match(calib, /as mesmas da grade da calibração/);
  assert.match(calib, /Freio efetivo máximo/);
  assert.doesNotMatch(calib, /Desempenho:|ms no Node/, 'o tempo da máquina muda a cada geração');
  assert.match(calib, /ids reusados separados/);
  // decisão de 15/12/2026: a calibração declara que usa as sementes dela e que as telas citam "Os números"
  assert.match(calib, /Este arquivo é a CALIBRAÇÃO: usa as sementes dela/);
  assert.match(calib, /sorteios de "Os números" \(sementes 5000 a 5199/);
  assert.match(calib, /trechos de 480 m/);
});

// Tarefa 4b (artigo vivo): o arquivo gerado acompanha o modelo da Tarefa 1 (gatilho 'queda') e da Tarefa 2 (ACC).
test('estrada-calibracao.md não diz "gatilho provisório" e traz acc50 e o gatilho \'queda\'', () => {
  assert.doesNotMatch(calib, /gatilho provisório/);
  assert.doesNotMatch(calib, /nos quatro cenários/);
  for (const c of Object.keys(E.CENARIOS)) assert.ok(calib.includes('| ' + E.CENARIOS[c].nome + ' |'), 'cenário ' + c);
  assert.ok(calib.includes('| aviso.gatilho | queda | '), 'gatilho na tabela de parâmetros');
  // a tabela de parâmetros traz o aviso novo e o ACC, inclusive o que não é folha do PADRAO
  for (const f of ['aviso.adesao', 'aviso.falsoAlarme', 'aviso.tardio.fracao', 'aviso.tardio.atraso', 'aviso.histerese', 'acc.k1', 'acc.motoristaFreia', 'acc.teto']) {
    assert.ok(calib.includes('| ' + f + ' | '), 'parâmetro ' + f);
    assert.ok(calib.includes(E.ORIGEM[f]), 'origem de ' + f + ' igual à de estrada.js');
  }
  // o ACC depende de uma regra sem fonte: o arquivo diz isso junto dos números
  assert.match(calib, /acc\.motoristaFreia/);
});

test('estrada, página: a cena nova é o trânsito denso que trava sozinho, sem animal', () => {
  assert.match(pagina, /<h1>[^<]*trava sozinho[^<]*<\/h1>/);
  assert.match(pagina, /sem motivo aparente/);
  assert.doesNotMatch(pagina, /animal/i);
  assert.doesNotMatch(pagina, /Soltar o animal|Proposto|compararComSemEvento|criarEstrada|simularEstrada/);
  assert.match(pagina, /E\.criarAnel\(/);
});

test('estrada, página: o AVISO de nucleo.js aparece na tela', () => {
  assert.equal(E.AVISO, N.AVISO);
  assert.match(pagina, /<p class="aviso-sim" id="avisoSim"><\/p>/);
  assert.match(pagina, /getElementById\('avisoSim'\)\.textContent = E\.AVISO/);
});

test('estrada, página: o botão de tocar vem logo depois da cena, com Recomeçar e Outros motoristas', () => {
  assert.match(pagina, /<canvas id="cena"[^>]*><\/canvas>\s*<\/div>\s*<div class="controles">\s*<div class="grupo">\s*<button class="principal" id="btPrincipal"/);
  assert.match(pagina, /<button id="btRecomecar" type="button">Recomeçar<\/button>/);
  assert.match(pagina, /<button id="btOutros" type="button">Outros motoristas<\/button>/);
});

test('estrada, página: escolhe o período e o cenário com botões que dizem qual está ligado', () => {
  const periodos = [...pagina.matchAll(/data-periodo="(\w+)" aria-pressed="(true|false)"/g)].map(m => m[1]);
  assert.deepEqual(periodos, ['pesado', 'muitoPesado']);
  for (const p of periodos) assert.ok(E.PERIODOS[p], p);
  const cenarios = [...pagina.matchAll(/data-cenario="(\w+)" aria-pressed="(true|false)"/g)].map(m => m[1]);
  assert.deepEqual(cenarios, ['aviso50', 'conectados50', 'conectados100']);
  for (const c of cenarios) assert.ok(E.CENARIOS[c], c);
  assert.match(pagina, />Aviso no celular</);
  assert.match(pagina, />Metade conectados</);
  assert.match(pagina, />Todos conectados</);
  assert.ok([...pagina.matchAll(/data-vel="(\d+)"/g)].length >= 3, 'velocidades de reprodução');
  for (const g of ['Período', 'Comparar hoje com', 'Velocidade da animação']) assert.match(pagina, new RegExp('role="group" aria-label="' + g + '"'));
  // um botão ligado por grupo, e o clique troca o aria-pressed
  assert.match(pagina, /setAttribute\('aria-pressed', x === b \? 'true' : 'false'\)/);
});

test('estrada, página: o aviso no celular dispara pela queda de velocidade à frente e tem número (artigo vivo, Tarefa 4)', () => {
  assert.ok(!pagina.includes(NAO_MEDIDO), 'o aviso de hoje tem número');
  assert.match(pagina, /id="notaAviso"[^>]*><strong>Aviso no celular:<\/strong> toca quando a velocidade cai à frente/);
  assert.match(pagina, /1 em 5/);
  assert.match(pagina, /aviso antigo/);
  assert.doesNotMatch(pagina, /freou forte e o aviso tocou|gatilho de hoje/);
});

test('estrada, página: a narração do primeiro aviso não afirma uma queda (o alarme falso também liga o aviso)', () => {
  // Tarefa 4b: avisoLigado também liga com alerta falso (sem queda à frente), então a frase diz só que o aviso tocou.
  assert.doesNotMatch(pagina, /a velocidade caiu à frente, e/);
  // Tarefa 13: sem repetir "aviso" ("Aviso no celular: o aviso tocou").
  assert.match(pagina, /narrar\('Aviso no celular: tocou, e ' \+ /);
});

test('estrada, página: a onda não aparece nos cenários com conectados', () => {
  const cen = pagina.match(/var CENARIOS = \{[\s\S]*?\n  \};/)[0];
  const fn = pagina.match(/function textoOnda\(chave, r\) \{[\s\S]*?\n  \}/)[0];
  const textoOnda = new Function('E', 'fmt', cen + '\n' + fn + '\nreturn textoOnda;')(E, (x, c) => x.toFixed(c).replace('.', ','));
  const r = { onda: 21.6 };
  assert.match(textoOnda('hoje', r), /21,6 km\/h/);
  assert.match(textoOnda('aviso50', r), /21,6 km\/h/);
  for (const c of ['conectados50', 'conectados100']) assert.doesNotMatch(textoOnda(c, r), /km\/h/, c);
  assert.doesNotMatch(textoOnda('hoje', { onda: null }), /km\/h/);
});

test('estrada, página: mostra a velocidade no espaço, nunca a média por célula', () => {
  assert.doesNotMatch(pagina, /vCelulas/);
  assert.match(pagina, /\.vEspaco, 1\)/);
  assert.match(pagina, /velocidade média no espaço/i);
});

// As muitas simulações, o ganho e o sorteio da cena vêm dos sorteios de "Os números": simulador/sorteios-unicos.test.js.
test('estrada, página: o ganho dos conectados vem como faixa entre modelos, com o texto do juiz', () => {
  assert.ok(pagina.includes(TEXTO_JUIZ));
  const f = require('./numeros-resultados.js').cenas.estrada.faixaEntreModelos;
  assert.ok(pagina.includes('de ' + f.conectados[0] + ' a ' + f.conectados[1] + ' pontos'));
  assert.match(pagina, /6,9 pontos/, 'Gipps com perturbações reais');
  assert.match(pagina, /otimista/);
});

test('estrada, página: os 10 minutos de aquecimento rodam em partes, sem travar a tela', () => {
  const nova = pagina.match(/function novaRodada\(\) \{[\s\S]*?\n  \}/)[0];
  assert.doesNotMatch(nova, /pularAquecimento/);
  const prep = pagina.match(/function preparar\(meu\) \{[\s\S]*?\n  \}/)[0];
  assert.match(prep, /setTimeout/);
  assert.match(prep, /est !== meu/, 'uma rodada nova descarta a preparação velha');
});

// Monta a função eventos() da página com dublês: devolve as frases narradas.
function narracoes(estado) {
  const fonteCentro = pagina.match(/function centro\(lista, ref, Lr, de, ate\) \{[\s\S]*?\n  \}/)[0];
  const fonteEventos = pagina.match(/function eventos\(\) \{[\s\S]*?\n  \}/)[0];
  const ditas = [];
  const est = Object.assign({ fase: 'rodando', marcos: {}, onda: null,
    hoje: { carros: () => [], comprimentoAnel: 1923, t: 0 }, outra: { carros: () => [], comprimentoAnel: 1923, t: 0 } }, estado);
  const eventos = new Function('est', 'cfg', 'CENARIOS', 'tRel', 'QUASE', 'narrar', 'pct',
    fonteCentro + '\n' + fonteEventos + '\nreturn eventos;')(
    est, { cenario: 'conectados50' }, { conectados50: { nome: 'Metade conectados' } }, () => estado.tRel, 5 / 3.6,
    (texto) => ditas.push(texto), (x) => Math.round(100 * x) + '%');
  eventos();
  return ditas;
}

test('estrada, página: depois do fim da rodada a narração não acrescenta o resumo de 3 minutos', () => {
  const r = { quase: 0.34, batidas: 0 }, o = { quase: 0, batidas: 0 };
  assert.ok(narracoes({ tRel: 900, rHoje: r, rOutra: o }).some((t) => /Até agora/.test(t)), 'rodando, o resumo sai');
  assert.deepEqual(narracoes({ fase: 'fim', tRel: 900, rHoje: r, rOutra: o }), []);
});

test('estrada, página: quando o modelo conta uma batida, a narração diz', () => {
  const ditas = narracoes({ tRel: 100, rHoje: { quase: 0.5, batidas: 1 }, rOutra: { quase: 0, batidas: 0 } });
  assert.ok(ditas.some((t) => /Hoje: houve batida no modelo/.test(t)), JSON.stringify(ditas));
  const nada = narracoes({ tRel: 100, rHoje: { quase: 0.5, batidas: 0 }, rOutra: { quase: 0, batidas: 0 } });
  assert.ok(!nada.some((t) => /batida/.test(t)));
  const outra = narracoes({ tRel: 100, rHoje: { quase: 0.5, batidas: 0 }, rOutra: { quase: 0, batidas: 2 } });
  assert.ok(outra.some((t) => /Metade conectados: houve batida no modelo/.test(t)), JSON.stringify(outra));
  // e o resumo do fim também, para a batida dos últimos segundos
  const fim = pagina.match(/function terminar\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(fim, /rh\.batidas \|\| ro\.batidas/);
});

test('estrada, página: o placar não refaz as contas a cada quadro', () => {
  const quadro = pagina.match(/function quadro\(ts\) \{[\s\S]*?\n  \}/)[0];
  assert.match(quadro, /ts - ultPlacar > \d{3,}/);
  assert.doesNotMatch(quadro, /\.resultado\(\)/);
  // o passo usa acumulador: avancar(seg) do anel arredonda para passos inteiros e pararia em quadros curtos
  assert.match(pagina, /est\.acum >= dt/);
});

test('estrada, página: acessível: cena descrita, texto vivo e espaço só fora dos controles', () => {
  assert.match(pagina, /<canvas id="cena" tabindex="0" role="img" aria-label="[^"]+"/);
  assert.match(pagina, /<canvas id="tira" role="img" aria-label="[^"]+"/);
  assert.match(pagina, /cena\.setAttribute\('aria-label', /);
  assert.match(pagina, /<p id="narracaoViva" class="so-leitor" aria-live="polite"><\/p>/);
  assert.match(pagina, /e\.code !== 'Space' \|\| \/\^\(INPUT\|BUTTON\|SUMMARY\|A\|SELECT\|TEXTAREA\)\$\/\.test\(e\.target\.tagName\)/);
  assert.match(pagina, /prefers-reduced-motion/);
});

test('estrada, página: nada manda avançar nem pede para mexer no celular', () => {
  assert.doesNotMatch(pagina, /pode ir|avance|acelere/i);
  assert.match(pagina, /nunca manda/);
  assert.match(pagina, /CTB, art\. 252/);
});

test('estrada, página: diz o que mediu na I-80 com a velocidade suavizada, não os 40% brutos', () => {
  assert.doesNotMatch(pagina, /40%/);
  assert.match(pagina, /mediana de 1,0 s/);
  assert.match(pagina, /cerca de 22 km\/h/);
});

test('links que descrevem a estrada falam do trânsito que trava sozinho', () => {
  for (const p of ['mapa.html']) { // Início virou atalho para o artigo (Tarefa 8): não descreve mais as cenas
    const h = lerTexto(path.join(__dirname, p));
    const link = h.match(/<a (?:class="cartao" )?href="estrada\.html">[\s\S]*?<\/a>/g).find(a => a.length > 60);
    assert.ok(link, p);
    assert.doesNotMatch(link, /animal/i, p);
    assert.match(link, /trava sozinho/, p);
  }
});
