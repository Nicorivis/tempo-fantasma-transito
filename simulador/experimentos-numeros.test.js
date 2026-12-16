'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('./experimentos-numeros.js');
const E = require('./estrada.js');

test('a diferença é calculada dia a dia, com o intervalo de 95% e a parte dos dias em que melhorou', () => {
  const hoje = Array.from({ length: 20 }, (_, i) => 100 + i), ajuda = hoje.map((x, i) => x - (i < 18 ? 10 : -2));
  const r = G.comparar(ajuda, hoje, 'menos');
  assert.ok(Math.abs(r.dif + 8.8) < 1e-9);
  assert.ok(r.de < -8.8 && r.ate > -8.8 && r.claro);
  assert.strictEqual(r.melhorou, 90);
});

test('empate não conta como melhora e intervalo que passa pelo zero não é claro', () => {
  const hoje = Array.from({ length: 20 }, () => 5), ajuda = hoje.map((x, i) => x + (i % 2 ? 1 : -1));
  const r = G.comparar(ajuda, hoje, 'mais');
  assert.strictEqual(r.claro, false);
  assert.strictEqual(r.melhorou, 50);
  assert.strictEqual(G.comparar(hoje, hoje, 'mais').melhorou, 0);
});

test('resumo traz média e os limites de 8 em cada 10 dias', () => {
  const r = G.resumo(Array.from({ length: 11 }, (_, i) => i));
  assert.deepStrictEqual([r.media, r.p10, r.p90], [5, 1, 9]);
});

test('toda cena tem hoje e a ajuda de 25 a 100%, e toda medida diz para que lado é melhor', () => {
  assert.strictEqual(G.AJUDAS[0][0], 'hoje');
  // as ajudas comuns (as de toda cena que não escolhe as suas); os cenários próprios de uma cena ficam fora delas
  assert.deepStrictEqual(G.COMUNS.map((a) => a[0]), G.AJUDAS.slice(0, G.COMUNS.length).map((a) => a[0]));
  for (const tipo of ['aviso', 'conectados']) assert.deepStrictEqual(G.COMUNS.filter((a) => a[0].startsWith(tipo)).map((a) => Number(a[0].slice(tipo.length))), [25, 50, 75, 100]);
  // cada chave aparece uma vez só no catálogo
  assert.strictEqual(new Set(G.AJUDAS.map((a) => a[0])).size, G.AJUDAS.length);
  for (const c of G.CENAS) {
    // a estrada roda só nas duas densidades calibradas na I-80
    assert.ok(c.condicoes.length >= (c.chave === 'estrada' ? 2 : 3), c.chave);
    for (const m of c.medidas) assert.ok(['mais', 'menos'].includes(m.melhor), `${c.chave}.${m.chave}`);
    for (const a of G.ajudasDe(c)) assert.ok(G.AJUDAS.some((x) => x[0] === a[0]), `${c.chave}.${a[0]}`);
    assert.strictEqual(G.ajudasDe(c)[0][0], 'hoje', c.chave);
  }
});

// Decisão de 15/12/2026: a estrada é o trânsito denso que trava sozinho (HDM em anel), não mais o animal na pista.
const ESTRADA = G.CENAS.find((c) => c.chave === 'estrada');
// Decisão 6 de 15/12/2026: o que o modelo reproduz, dito com os números da rodada (os {…} são preenchidos por
// textoDaEstrada com a média de "hoje", o alvo e a densidade da I-80 e a faixa entre modelos).
const JUIZ_MODELO = 'O modelo reproduz a velocidade da onda de freada (cerca de 22 km/h) e as distâncias entre carros medidas na I-80 (EUA, 2005). A fração de carros que quase param chega perto da medida num período e não no outro: no trânsito muito pesado, {quase:muitoPesado}% no modelo e {rua:muitoPesado}% na I-80; no pesado, {quase:pesado}% e {rua:pesado}%. A densidade não bate: o modelo usa {densidade:pesado} e {densidade:muitoPesado} carros por km, e a I-80 tinha {densidadeRua:pesado} e {densidadeRua:muitoPesado}. O tamanho do ganho do aviso e dos carros conectados depende do modelo: em modelos diferentes ele variou de {conectados} pontos (conectados) e de {aviso} pontos (aviso).{ressalvaAviso}';

// Tarefa 4 (artigo vivo): os cenários novos da estrada (Tarefas 1 e 2) e do semáforo (Tarefa 3).
const NOVOS_ESTRADA = ['avisoFreada50', 'conectados1', 'conectados2', 'conectados5', 'conectados10', 'acc50'];
const NOVOS_SEMAFORO = ['fortaleza', 'motos30', 'autonomos50'];
const SEMAFORO = G.CENAS.find((c) => c.chave === 'semaforo');

test('estrada: hoje, os dois avisos, de 1 a 100% conectados e o ACC de fábrica, nas duas densidades, com 200 sorteios', () => {
  assert.match(ESTRADA.nome, /trava sozinho/);
  assert.strictEqual(ESTRADA.dias, 200);
  assert.deepStrictEqual(G.ajudasDe(ESTRADA).map((a) => a[0]),
    ['hoje', 'aviso50', 'avisoFreada50', 'conectados1', 'conectados2', 'conectados5', 'conectados10', 'conectados50', 'conectados100', 'acc50']);
  // cada ajuda da estrada roda o cenário de simulador/estrada.js com tudo o que ele define (gatilho do aviso, ACC)
  for (const [k, , op] of G.ajudasDe(ESTRADA)) {
    const c = E.CENARIOS[k];
    assert.ok(c, 'cenário da estrada: ' + k);
    // sem gatilho dito, vale o padrão do modelo ('queda')
    const efetivo = Object.assign({ gatilho: E.PADRAO.aviso.gatilho }, op);
    for (const [campo, valor] of Object.entries(c)) if (campo !== 'nome' && valor) assert.deepStrictEqual(efetivo[campo], valor, k + '.' + campo);
  }
  assert.deepStrictEqual(ESTRADA.condicoes.map((c) => [c[0], c[2].periodo]), [['pesado', 'pesado'], ['muitoPesado', 'muitoPesado']]);
  assert.deepStrictEqual(ESTRADA.medidas.map((m) => [m.chave, m.unidade, m.melhor]), [['quase', '%', 'menos'], ['vEspaco', 'km/h', 'mais']]);
  assert.doesNotMatch(JSON.stringify(ESTRADA.medidas), /célula/i); // a média por célula é artefato: não vai para a tela
});

test('estrada: o aviso por queda de velocidade tem número; o aviso antigo também, e a faixa entre modelos vai junto', () => {
  // Tarefa 1 (artigo vivo): o aviso50 dispara pela queda de velocidade à frente e passa a ter efeito medido no modelo.
  // O aviso antigo (freada forte de um carro) é o resultado nulo: mostra o número e diz quanto ele disparou.
  assert.ok(!ESTRADA.rotulos || (!ESTRADA.rotulos.aviso50 && !ESTRADA.rotulos.avisoFreada50));
  const f = ESTRADA.faixaEntreModelos;
  assert.strictEqual(f.medida, 'quase');
  // Decisão de 15/12/2026: a faixa só usa modelos rodados de verdade; o HDM em uso entra com os números da rodada.
  assert.deepStrictEqual(f.outros.map((o) => [o.conectados, o.aviso]), [[[6.9], [0]], [[26.0, 62.2], [3.5, 11.6]]]);
  for (const o of f.outros) assert.ok(o.modelo && /sorteios/.test(o.modelo), o.modelo);
  assert.ok(ESTRADA.notas.some((n) => /otimista/.test(n) && /6,9/.test(n)));
  // a fonte da faixa tem de estar no repositório (no repositório público, um caminho local vira "dados-brutos", que não existe)
  assert.doesNotMatch(f.origem, /[A-Z]:\//);
  const fonte = /docs\/dados\/[\w-]+\.md/.exec(f.origem);
  assert.ok(fonte, 'origem sem arquivo: ' + f.origem);
  const resumo = fs.readFileSync(path.join(__dirname, '..', fonte[0]), 'utf8');
  for (const n of ['6,9', '26,0', '62,2', '3,5', '11,6']) assert.ok(resumo.includes(n), 'falta ' + n + ' em ' + fonte[0]);
  // Segurança viária primeiro: o anel IDM, de onde vem o maior ganho do aviso, também aumentou as freadas no limite
  // de 9 m/s² (abordagem-anel/medirA.txt: epis9 +2,6 a 43 carros/km e +2,1 a 57); isso vai junto do número.
  assert.deepStrictEqual(f.outros.map((o) => o.avisoAumentouFreadasNoLimite === true), [false, true]);
  assert.match(resumo, /o aviso aumentou as freadas a 9 m\/s²/);
});

test('estrada: a faixa entre modelos junta o HDM da rodada aos outros modelos; sem diferença clara conta 0', () => {
  const casa = (dif, claro) => ({ quase: { dif, claro } });
  const condicoes = {
    pesado: { casas: { conectados50: casa(-9.6, true), aviso50: casa(-0.1, false) } },
    muitoPesado: { casas: { conectados50: casa(-34.9, true), aviso50: casa(-0.3, true) } }
  };
  const f = G.faixaDaEstrada(ESTRADA.faixaEntreModelos, condicoes);
  // arredondada para fora (piso do menor, teto do maior): o 6,9 do Gipps e o 62,2 do anel IDM cabem dentro da faixa
  assert.deepStrictEqual([f.medida, f.conectados, f.aviso], ['quase', [6, 63], [0, 12]]);
  for (const q of ['conectados', 'aviso']) {
    for (const v of f.modelos.flatMap((m) => m[q])) assert.ok(f[q][0] <= v && v <= f[q][1], q + ': ' + v + ' fora de ' + f[q]);
  }
  assert.deepStrictEqual(f.modelos[0], { modelo: 'HDM em anel (o modelo desta tela), 200 sorteios', conectados: [9.6, 34.9], aviso: [0, 0.3] });
  assert.strictEqual(f.modelos.length, 3);
  // o HDM pode puxar a faixa para cima
  const g = G.faixaDaEstrada(ESTRADA.faixaEntreModelos, { a: { casas: { conectados50: casa(-80.4, true), aviso50: casa(0, false) } } });
  assert.deepStrictEqual(g.conectados, [6, 81]);
  // o texto das notas recebe a faixa calculada
  assert.strictEqual(G.textoComFaixa('de {conectados} pontos (conectados) e de {aviso} pontos (aviso).', f), 'de 6 a 63 pontos (conectados) e de 0 a 12 pontos (aviso).');
  // o maior ganho do aviso vem de um modelo em que ele também aumentou as freadas no limite: a ressalva vai junto
  assert.strictEqual(f.ressalvaAviso, 'No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s².');
  assert.strictEqual(G.textoComFaixa('de {aviso} pontos (aviso).{ressalvaAviso}', f), 'de 0 a 12 pontos (aviso). No modelo em que o aviso tirou mais pontos, ele também aumentou as freadas no limite de 9 m/s².');
  // se o maior ganho do aviso vier de um modelo sem esse problema, não há ressalva
  const h = G.faixaDaEstrada(ESTRADA.faixaEntreModelos, { a: { casas: { conectados50: casa(-30, true), aviso50: casa(-20, true) } } });
  assert.deepStrictEqual(h.aviso, [0, 20]);
  assert.strictEqual(h.ressalvaAviso, null);
  assert.strictEqual(G.textoComFaixa('(aviso).{ressalvaAviso}', h), '(aviso).');
  // e os números de hoje contra a I-80, por período
  const cena = { faixaEntreModelos: f, condicoes: {
    pesado: { casas: { hoje: { quase: { media: 6.99 } } }, rua: { quase: 24.1, densidade: 43.4 } },
    muitoPesado: { casas: { hoje: { quase: { media: 26.42 } } }, rua: { quase: 32.5, densidade: 56.7 } } } };
  assert.strictEqual(G.textoDaEstrada('{quase:muitoPesado}% e {rua:muitoPesado}%; {quase:pesado}%; {densidade:pesado} e {densidadeRua:muitoPesado}; {conectados}', cena),
    `26,4% e 32,5%; 7,0%; ${E.PERIODOS.pesado.densidade} e 56,7; 6 a 63`);
  assert.throws(() => G.textoDaEstrada('{quase:outro}', cena), /outro/);
});

test('estrada: a onda de freada só é medida sem carros conectados', () => {
  const hoje = G.medir({ cena: 'estrada', cond: 'muitoPesado', ajuda: 'hoje', semente: G.PRIMEIRA });
  const con = G.medir({ cena: 'estrada', cond: 'muitoPesado', ajuda: 'conectados50', semente: G.PRIMEIRA });
  assert.ok(hoje.onda > 10 && hoje.onda < 40, String(hoje.onda));
  assert.strictEqual(con.onda, null);
  assert.ok(hoje.quase >= 0 && hoje.quase <= 100); // em %
  for (const r of [hoje, con]) assert.strictEqual(r.batidas, 0);
});

test('semáforo: reações de Fortaleza, 30% de motos e metade autônomos sem conexão, contra hoje, com os mesmos sorteios', () => {
  assert.strictEqual(SEMAFORO.dias, 200);
  const ops = Object.fromEntries(G.ajudasDe(SEMAFORO).map((a) => [a[0], a[2]]));
  for (const a of G.COMUNS) assert.ok(a[0] in ops, 'semáforo mantém ' + a[0]);
  // a troca é uma só, contra o "hoje" de cada circunstância (a de Fortaleza não mexe nos distraídos: veja a nota)
  assert.deepStrictEqual(ops.fortaleza, { reacoes: 'fortaleza' });
  assert.deepStrictEqual(ops.motos30, { fracaoMotos: 0.3 });
  assert.deepStrictEqual(ops.autonomos50, { fracaoAutonomos: 0.5 });
  // as cenas que não escolhem as suas ajudas ficam com as comuns
  for (const c of G.CENAS.filter((x) => !x.ajudas)) assert.deepStrictEqual(G.ajudasDe(c).map((a) => a[0]), G.COMUNS.map((a) => a[0]), c.chave);
  for (const k of NOVOS_SEMAFORO) {
    const r = G.medir({ cena: 'semaforo', cond: 'v30', ajuda: k, semente: G.PRIMEIRA });
    assert.ok(r.carros > 0, k);
  }
  // a nota da cena diz que a reação de Fortaleza já inclui os distraídos e aponta a linha sem distraídos
  assert.ok(SEMAFORO.observacoes.some((n) => /Fortaleza/.test(n) && /distraíd/.test(n) && /ninguém distraído/.test(n)));
  assert.ok(SEMAFORO.observacoes.some((n) => /motos/.test(n) && /ESCOLHA DO PROJETO/.test(n)));
});

const ARQ = path.join(__dirname, 'numeros-resultados.js');
test('o arquivo gravado confere com os motores de hoje', { skip: !fs.existsSync(ARQ) && 'rode node simulador/experimentos-numeros.js' }, () => {
  const R = require('./numeros-resultados.js');
  assert.match(R.aviso, /Simulação/);
  for (const c of G.CENAS) {
    const g = R.cenas[c.chave];
    assert.deepStrictEqual(Object.keys(g.condicoes), c.condicoes.map((x) => x[0]), c.chave);
    // refaz o primeiro sorteio de uma casa da tabela e compara com a impressão digital guardada
    const cond = c.condicoes[c.amostra || 0];
    const feito = G.medir({ cena: c.chave, cond: cond[0], ajuda: 'hoje', semente: G.PRIMEIRA });
    for (const m of c.medidas) assert.ok(Math.abs(feito[m.chave] - g.digital[m.chave]) < 1e-6, `${c.chave}.${m.chave}: rode de novo node simulador/experimentos-numeros.js`);
  }
});

test('cada cenário novo existe em numeros-resultados.js com média, ic e n = 200', { skip: !fs.existsSync(ARQ) && 'rode node simulador/experimentos-numeros.js' }, () => {
  const R = require('./numeros-resultados.js');
  const confere = (cena, novos) => {
    const g = R.cenas[cena];
    assert.strictEqual(g.dias, 200, cena + ': n');
    for (const [cond, k] of Object.entries(g.condicoes)) {
      for (const a of novos) {
        const cel = k.casas[a];
        assert.ok(cel, `${cena}.${cond}.${a}`);
        for (const m of g.medidas) {
          const x = cel[m.chave];
          for (const campo of ['media', 'p10', 'p90', 'dif', 'de', 'ate']) assert.strictEqual(typeof x[campo], 'number', `${cena}.${cond}.${a}.${m.chave}.${campo}`);
          assert.ok(x.de <= x.dif && x.dif <= x.ate, `${cena}.${cond}.${a}.${m.chave}: ic`);
          assert.strictEqual(typeof x.claro, 'boolean');
        }
      }
    }
  };
  confere('estrada', NOVOS_ESTRADA);
  assert.deepStrictEqual(Object.keys(R.cenas.estrada.condicoes), ['pesado', 'muitoPesado']);
  confere('semaforo', NOVOS_SEMAFORO);
  for (const a of NOVOS_SEMAFORO) assert.ok(R.ajudas.some((x) => x[0] === a), 'nome de ' + a);
  // a ordem das colunas de cada cena é a dela
  assert.deepStrictEqual(R.cenas.semaforo.ajudas, SEMAFORO.ajudas);
});

test('estrada gravada: sem onda com conectados, os dois avisos com número, comparação com a I-80', { skip: !fs.existsSync(ARQ) && 'rode node simulador/experimentos-numeros.js' }, () => {
  const R = require('./numeros-resultados.js'), e = R.cenas.estrada;
  assert.deepStrictEqual(e.ajudas, ESTRADA.ajudas);
  assert.ok(!e.rotulos, 'nenhuma ajuda da estrada fica sem número');
  // o aviso novo dispara de fato; o antigo quase não dispara
  for (const k of Object.values(e.condicoes)) assert.ok(k.casas.aviso50.info.avisoLigado > k.casas.avisoFreada50.info.avisoLigado);
  assert.ok(e.notas.includes(G.textoDaEstrada(JUIZ_MODELO, e)), 'nota do juiz com os números e a faixa da rodada');
  assert.ok(e.notas.every((n) => !/\{[\w:]+\}/.test(n)));
  // o que o texto do juiz afirma ainda vale com os números da rodada (se mudar, reescreva o texto)
  const c = e.condicoes, perto = (k) => Math.abs(c[k].casas.hoje.quase.media - c[k].rua.quase);
  assert.ok(perto('muitoPesado') < 10, 'muito pesado: modelo perto da I-80');
  assert.ok(perto('pesado') > 10, 'pesado: modelo longe da I-80');
  for (const k of ['pesado', 'muitoPesado']) assert.ok(E.PERIODOS[k].densidade > c[k].rua.densidade + 3, k + ': densidade do modelo acima da medida');
  for (const [k, cond] of Object.entries(e.condicoes)) {
    assert.deepStrictEqual(Object.keys(cond.casas), e.ajudas, k);
    assert.ok(cond.casas.hoje.info.onda > 10, k);
    for (const a of ['conectados1', 'conectados10', 'conectados50', 'conectados100']) assert.strictEqual(cond.casas[a].info.onda, null, `${k}.${a}`);
    assert.ok(cond.rua.quase > 20 && cond.rua.quase < 40, `${k}: quase param na I-80, suavizado, só quem cruza o trecho`);
    assert.strictEqual(cond.rua.onda, 21.6);
  }
  const md = G.markdown(R), sec = md.slice(md.indexOf('## ' + e.nome), md.indexOf('\n## ', md.indexOf('## ' + e.nome) + 3));
  assert.doesNotMatch(sec, /efeito ainda não medido/);
  // o texto dos dois gatilhos, com quanto tempo cada aviso ficou em efeito
  assert.match(sec, /queda de velocidade/);
  assert.match(sec, /aviso antigo/i);
  for (const k of Object.values(e.condicoes)) for (const a of ['aviso50', 'avisoFreada50']) assert.ok(sec.includes(G.br(k.casas[a].info.avisoLigado, 2) + '%'), a);
  assert.ok(sec.includes(G.textoDaEstrada(JUIZ_MODELO, e)));
  assert.doesNotMatch(sec, /Aviso em 25%|Aviso em 100%|25% dos carros conectados/);
  for (const a of ['1% dos carros conectados', '10% dos carros conectados', 'ACC de fábrica', 'freada forte']) assert.ok(sec.includes(a), a);
  // segurança primeiro: as batidas do ACC vão junto do texto dele
  assert.ok(sec.includes('houve batida no modelo em ' + e.condicoes.pesado.casas.acc50.info.diasComBatida + ' dos ' + e.dias + ' sorteios no trânsito pesado'), 'batidas do ACC');
  assert.match(sec, /I-80/);
  assert.match(sec, new RegExp(R.aviso.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

// ------------------------------------------------------------ Tarefa 4b (artigo vivo): marcações e frases dos textos gerados
test('semáforo: as observações dos autônomos e das motos trazem a marcação de evidência', () => {
  const auto = SEMAFORO.observacoes.find((n) => /autônomos/.test(n));
  assert.match(auto, /Wang et al\., TRR 2023; CONFIRMADO \(texto\)/);
  assert.match(auto, /fração de 50%[^.]*ESCOLHA DO PROJETO/);
  const motos = SEMAFORO.observacoes.find((n) => /motos/.test(n));
  assert.match(motos, /ocupa 2,2 m \(ESCOLHA DO PROJETO\)/);
});

test('estrada: a faixa do aviso diz que os modelos não usam o mesmo aviso', () => {
  const casa = (dif, claro) => ({ quase: { dif, claro } });
  const f = G.faixaDaEstrada(ESTRADA.faixaEntreModelos, { a: { casas: { conectados50: casa(-30, true), aviso50: casa(-2, true) } } });
  assert.match(f.avisosDiferentes, /^Os modelos não usam o mesmo aviso/);
  assert.ok(f.avisosDiferentes.includes(G.br(100 * E.PADRAO.aviso.adesao, 0) + '% dos alertados reagem'), f.avisosDiferentes);
  assert.match(f.avisosDiferentes, /Parte da diferença vem do aviso, não só do modelo\./);
});

test('estrada: a frase das batidas do ACC só cita os períodos com batida', () => {
  const k = (nome, b) => ({ nome, casas: { acc50: { info: { diasComBatida: b } } } });
  const curto = (x) => x.nome;
  assert.strictEqual(G.batidasDoAcc([k('pesado', 10), k('muito pesado', 7)], 200, curto),
    'Mesmo assim, houve batida no modelo em 10 dos 200 sorteios no pesado e 7 dos 200 sorteios no muito pesado (veja a segurança abaixo).');
  assert.strictEqual(G.batidasDoAcc([k('pesado', 0), k('muito pesado', 3)], 200, curto),
    'Mesmo assim, houve batida no modelo em 3 dos 200 sorteios no muito pesado; no pesado, nenhuma (veja a segurança abaixo).');
  const nenhuma = G.batidasDoAcc([k('pesado', 0), k('muito pesado', 0)], 200, curto);
  assert.doesNotMatch(nenhuma, /em 0 dos/);
  assert.strictEqual(nenhuma, 'Nos 200 sorteios de cada período, o modelo não contou batida com o ACC (veja a segurança abaixo).');
});

test('experimentos-numeros.js não guarda mais o mecanismo rotulos, que nenhuma cena usa', () => {
  const fonte = fs.readFileSync(path.join(__dirname, 'experimentos-numeros.js'), 'utf8');
  assert.doesNotMatch(fonte, /rotulos/);
  for (const c of G.CENAS) assert.ok(!c.rotulos, c.chave);
});

test('textos gerados (Tarefa 4b): RESULTADOS-NUMEROS.md e cenarios.md trazem as marcações, a frase dos avisos e "−" nos negativos', { skip: !fs.existsSync(ARQ) && 'rode node simulador/experimentos-numeros.js' }, () => {
  const R = require('./numeros-resultados.js'), f = R.cenas.estrada.faixaEntreModelos;
  assert.ok(f.avisosDiferentes, 'numeros-resultados.js: faixa sem a frase dos avisos; rode de novo node simulador/experimentos-numeros.js');
  const ler = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\r\n/g, '\n');
  const res = ler('docs/RESULTADOS-NUMEROS.md'), cen = ler('docs/dados/cenarios.md');
  for (const [nome, md] of [['RESULTADOS-NUMEROS.md', res], ['cenarios.md', cen]]) {
    assert.ok(md.includes(f.avisosDiferentes), nome + ': frase dos avisos diferentes');
    assert.match(md, /Wang et al\., TRR 2023; CONFIRMADO \(texto\)/, nome);
  }
  assert.ok(res.includes(G.markdown(R)), 'RESULTADOS-NUMEROS.md igual ao que o gerador escreve hoje');
  assert.match(res, /ocupa 2,2 m \(ESCOLHA DO PROJETO\)/);
  assert.match(cen, /fração de 50%[^.]*ESCOLHA DO PROJETO/);
  // negativos com o sinal de menos (U+2212), como no RESULTADOS
  assert.doesNotMatch(cen, /\(-\d/);
  assert.match(cen, /^\| Reações medidas em Fortaleza \| [\d,]+ \(−[\d,]+\) \|/m);
});
