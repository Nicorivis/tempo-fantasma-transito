// Testes do gerador dos números das cenas "Fila dupla" (simulador/avenida.js) e "No gargalo" (simulador/gargalo.js):
// simulador/experimentos-gargalos.js. Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('./experimentos-gargalos.js');
const CRU = require('./experimentos-cruzamentos.js');
const AV = require('./avenida.js');
const GA = require('./gargalo.js');
const TF = require('./nucleo.js');
const { MARCACOES, numerosSemMarcacao } = require('./checar-marcacao.js');

// A régua de cruzamentos-tela.test.js: nada manda avançar, arrancar ou entrar (CTB, art. 252; regra do projeto).
const MANDA = /avance|avancem|arranque|arrancar rápido|saia antes|acelere|pode ir\b|pode entrar|pode avançar|entre agora|entre já|hora de entrar|siga em frente|vá agora/i;

const TETO = { toda: 66.7, metade: 50.0, nenhuma: 0, queda8: 61.5, queda15: 75.0 };

test('gargalos: os cenários pedidos, com a base de cada cena', () => {
  assert.strictEqual(G.PRIMEIRA, 8000);
  assert.strictEqual(G.SORTEIOS, 200);
  const fd = G.CENAS.find((c) => c.chave === 'filaDupla');
  const ga = G.CENAS.find((c) => c.chave === 'gargalo');
  assert.strictEqual(fd.modelo, 'simulador/avenida.js');
  assert.strictEqual(fd.base, 'nao0');
  assert.strictEqual(fd.aquece, AV.PADRAO.aquecimento);
  assert.strictEqual(fd.mede, AV.PADRAO.medido);
  const pos = { nao: 'nao', perto: 'perto', meio: 'meioDaQuadra' };
  const esperado = [];
  for (const p of ['nao', 'perto', 'meio']) for (const b of [0, 10, 20, 40]) esperado.push([p + b, { filaDupla: pos[p], travessia: true, bloqueiam: b / 100 }]);
  assert.deepStrictEqual(fd.cenarios.map((c) => [c[0], c[2]]), esperado);
  assert.deepStrictEqual(fd.medidas.map((m) => [m.chave, m.unidade, m.melhor, m.casas]), [
    ['viagem', 's', 'menos', 1],
    ['passaramNoMeio', 'veíc/h', 'mais', 0],
    ['esperaTravessia', 's', 'menos', 1],
    ['caixaBloqueada', 'min', 'menos', 2],
    ['concluidos', '% dos carros medidos que saíram', 'mais', 0]
  ]);
  assert.strictEqual(ga.modelo, 'simulador/gargalo.js');
  assert.strictEqual(ga.base, 'toda');
  assert.deepStrictEqual(ga.cenarios.map((c) => [c[0], c[2]]), [
    ['toda', { queda: 0.10 }], ['metade', { queda: 0.05 }], ['nenhuma', { queda: 0 }], ['queda8', { queda: 0.08 }], ['queda15', { queda: 0.15 }]
  ]);
  assert.deepStrictEqual(ga.medidas.map((m) => [m.chave, m.unidade, m.melhor, m.casas, m.compara !== false]), [
    ['filaNoPico', 'veíc·h', 'menos', 1, true],
    ['atrasoNoPico', 's', 'menos', 0, true],
    ['filaMaxima', 'carros', 'menos', 0, true],
    ['minutosAteSumir', 'min', 'menos', 1, true],
    ['vazaoNaFila', 'veíc/h', 'mais', 0, false]
  ]);
});

test('gargalos: a diferença pareada é a mesma conta de experimentos-cruzamentos.js (a mesma função)', () => {
  assert.strictEqual(G.comparar, CRU.comparar);
});

test('gargalos: concluídos é a parte dos carros medidos que saiu, contada desde o começo da rodada', () => {
  const fd = G.CENAS.find((c) => c.chave === 'filaDupla');
  const r = fd.ler({ viagem: 100, naoSairam: 25, encostou: 0,
    cenaE: { passaramNoMeio: 800, travessia: { esperaMedia: 20, caixaBloqueada: 1.5 } } }, 100);
  assert.strictEqual(r.concluidos, 75);
  assert.strictEqual(r.caixaBloqueada, 1.5);
});

// Uma rodada curta com 5 sorteios (fila dupla com duração curta, para o arquivo rodar em menos de 30 s).
let curta = null;
const rodadaCurta = () => (curta = curta || G.gerar({ sorteios: 5, curta: true }));

function conferirCenarios(R, sorteios) {
  assert.strictEqual(R.aviso, TF.AVISO);
  assert.strictEqual(R.primeiraSemente, 8000);
  assert.strictEqual(R.sorteios, sorteios);
  for (const cena of G.CENAS) {
    const c = R.cenas[cena.chave];
    assert.ok(c, 'cena ' + cena.chave);
    assert.strictEqual(c.base, cena.base);
    assert.deepStrictEqual(Object.keys(c.cenarios), cena.cenarios.map((x) => x[0]));
    for (const [k, cen] of Object.entries(c.cenarios)) {
      assert.ok(MARCACOES.some((m) => cen.marcacao.startsWith(m)), k + ': ' + cen.marcacao);
      for (const m of cena.medidas) {
        const x = cen[m.chave], rot = cena.chave + '.' + k + '.' + m.chave;
        assert.ok(x, rot);
        for (const q of ['media', 'de', 'ate']) assert.ok(Number.isFinite(x[q]), rot + '.' + q);
        assert.ok(x.de <= x.ate, rot + ': faixa ' + JSON.stringify(x));
        if (k === cena.base || m.compara === false) { assert.strictEqual(x.contraBase, undefined, rot); continue; }
        for (const q of ['dif', 'de', 'ate']) assert.ok(Number.isFinite(x.contraBase[q]), rot + '.contraBase.' + q);
        assert.strictEqual(typeof x.contraBase.claro, 'boolean', rot);
        assert.ok(x.contraBase.de <= x.contraBase.dif && x.contraBase.dif <= x.contraBase.ate, rot);
      }
    }
  }
  const ga = R.cenas.gargalo;
  assert.match(ga.marcacoes.teto, /^ESTIMATIVA/);
  assert.match(ga.marcacoes.semQuedaMenos, /^ESTIMATIVA/);
  assert.match(ga.marcacoes.semQuedaMenosAteSumir, /^ESTIMATIVA/);
  for (const [k, cen] of Object.entries(ga.cenarios)) {
    assert.strictEqual(cen.teto, Math.round(1000 * GA.tetoTeorico({ excesso: 0.05, queda: cen.opcoes.queda })) / 10, k);
    assert.strictEqual(cen.teto, TETO[k], k);
    for (const q of ['media', 'de', 'ate']) assert.ok(Number.isFinite(cen.semQuedaMenos[q]), k + '.semQuedaMenos.' + q);
    assert.ok(cen.semQuedaMenos.de <= cen.semQuedaMenos.ate, k);
    for (const q of ['media', 'de', 'ate']) assert.ok(Number.isFinite(cen.semQuedaMenosAteSumir[q]), k + '.semQuedaMenosAteSumir.' + q);
    assert.ok(cen.semQuedaMenosAteSumir.de <= cen.semQuedaMenosAteSumir.ate, k);
  }
  // avenida saturada: as três posições da van e o corte da vazão contra sem a van
  const sat = R.cenas.filaDupla.saturada;
  assert.ok(sat, 'cenas.filaDupla.saturada');
  assert.strictEqual(sat.porFaixa, G.SATURADA.porFaixa);
  assert.strictEqual(sat.sorteios, sorteios);
  assert.match(sat.marcacao, /^ESTIMATIVA/);
  for (const k of ['nao', 'perto', 'meio', 'cortePerto', 'corteMeio']) {
    for (const q of ['media', 'de', 'ate']) assert.ok(Number.isFinite(sat[k][q]), 'saturada.' + k + '.' + q);
    assert.ok(sat[k].de <= sat[k].ate, 'saturada.' + k);
  }
  assert.ok(sat.perto.media < sat.nao.media, 'a van perto tira vazão da avenida saturada');
  // sem queda, a fila do cenário é a mesma da conta: nada some
  // o espalhamento traz o objeto para este contexto (o arquivo gerado roda num vm.runInNewContext)
  assert.deepStrictEqual({ ...ga.cenarios.nenhuma.semQuedaMenos }, { media: 0, de: 0, ate: 0 });
  assert.deepStrictEqual({ ...ga.cenarios.nenhuma.semQuedaMenosAteSumir }, { media: 0, de: 0, ate: 0 });
}

test('gargalos: com 5 sorteios o gerador é determinístico e todo cenário tem média, faixa e diferença contra a base', () => {
  const a = rodadaCurta();
  const b = G.gerar({ sorteios: 5, curta: true });
  assert.deepStrictEqual(a, b);
  conferirCenarios(a, 5);
  // vazão na fila não se compara (compara: false), e o markdown diz por quê
  for (const cen of Object.values(a.cenas.gargalo.cenarios)) assert.strictEqual(cen.vazaoNaFila.contraBase, undefined);
});

test('gargalos: "sem a queda, a fila no pico cai" é a conta sorteio a sorteio com a mesma semente', () => {
  const ga = G.CENAS.find((c) => c.chave === 'gargalo');
  const fila = (queda, s) => G.medir({ cena: 'gargalo', cenario: ga.cenarios.find((c) => c[2].queda === queda)[0], semente: s }).filaNoPico;
  const v = [8000, 8001, 8002, 8003, 8004].map((s) => 100 * (1 - fila(0, s) / fila(0.10, s)));
  const media = v.reduce((a, b) => a + b, 0) / v.length;
  assert.ok(Math.abs(rodadaCurta().cenas.gargalo.cenarios.toda.semQuedaMenos.media - media) < 0.006);
});

test('gargalos: "sem a queda, a fila some antes" é a mesma conta sorteio a sorteio, nos minutos até sumir', () => {
  const ga = G.CENAS.find((c) => c.chave === 'gargalo');
  const min = (queda, s) => G.medir({ cena: 'gargalo', cenario: ga.cenarios.find((c) => c[2].queda === queda)[0], semente: s }).minutosAteSumir;
  const v = [8000, 8001, 8002, 8003, 8004].map((s) => 100 * (1 - min(0, s) / min(0.10, s)));
  const media = v.reduce((a, b) => a + b, 0) / v.length;
  assert.ok(Math.abs(rodadaCurta().cenas.gargalo.cenarios.toda.semQuedaMenosAteSumir.media - media) < 0.006);
});

// Parágrafos de texto (sem títulos nem tabelas).
const paragrafos = (md) => md.replace(/\r\n/g, '\n').split(/\n\n+/).filter((p) => p && !p.startsWith('#') && !p.startsWith('|'));

test('gargalos: o markdown tem o AVISO, nenhum número sem marcação e nada que mande avançar', () => {
  const md = G.markdown(rodadaCurta());
  assert.ok(md.startsWith('# '));
  const linhas = md.trim().split('\n');
  assert.ok(linhas.slice(0, 4).join('\n').includes(TF.AVISO), 'AVISO no topo');
  assert.strictEqual(linhas[linhas.length - 1], TF.AVISO, 'AVISO no fim');
  assert.match(md, /Não edite à mão/);
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
  assert.ok(!md.includes('18%'), 'a faixa de 3% a 18% é NÃO ENCONTRADO e não entra');
  assert.doesNotMatch(md, MANDA);
  assert.ok(md.includes('Nada aqui manda ninguém avançar, entrar ou acelerar: é um modelo de como o trânsito anda, não um conselho.'));
});

test('gargalos: o teto vem com "nenhum teste de rua", e a metade é um "e se" NÃO ENCONTRADO', () => {
  const md = G.markdown(rodadaCurta());
  const ps = paragrafos(md);
  // "até sumir" também é teto (desenho, decisão 12): a fila demora mais a sumir com a queda
  const comTeto = ps.filter((p) => /teto|2\/3|até sumir/i.test(p));
  assert.ok(comTeto.length >= 1);
  for (const p of comTeto) assert.ok(p.includes('nenhum teste de rua chegou a esse teto com informação ao motorista'), p);
  assert.ok(comTeto.some((p) => p.includes('teto teórico')));
  // a "metade da queda" do gargalo; o "perto da metade" da vazão da fila dupla é outra coisa
  const comMetade = paragrafos(md.slice(md.indexOf('## No gargalo'))).filter((p) => /metade/i.test(p));
  assert.ok(comMetade.length >= 1);
  for (const p of comMetade) { assert.match(p, /e se/, p); assert.ok(p.includes('NÃO ENCONTRADO'), p); }
  // desenho, decisão 12: as duas medidas são teto, nunca ganho
  const f = md.slice(md.indexOf('## No gargalo'));
  assert.doesNotMatch(f, /ganho/i);
  assert.match(f, /### Parte da fila no pico que some sem a queda \(%, teto teórico\)/);
  assert.ok(f.includes('Se a queda de 10% sumisse, a fila acumulada no pico encolheria'), 'frase do teto sem misturar "sem a queda" e "com a queda"');
});

test('gargalos: a comparação entre "até sumir" e "fila no pico" vem dos números de R, não fixa no código', () => {
  const R = rodadaCurta();
  const t = R.cenas.gargalo.cenarios.toda;
  const achar = (md) => paragrafos(md.slice(md.indexOf('## No gargalo'))).find((p) => p.includes('até sumir'));
  const p = achar(G.markdown(R));
  assert.ok(p, 'parágrafo de "até sumir"');
  const br = (x) => x.toFixed(1).replace('.', ',');
  assert.ok(p.includes(br(t.semQuedaMenosAteSumir.media) + '%') && p.includes(br(t.semQuedaMenos.media) + '%'), p);
  assert.match(p, /ESTIMATIVA/);
  assert.match(p, t.semQuedaMenosAteSumir.media > t.semQuedaMenos.media ? /maior que/ : /não maior que/, p);
  // com os números trocados, a frase muda junto
  const T = JSON.parse(JSON.stringify(R));
  const tt = T.cenas.gargalo.cenarios.toda;
  [tt.semQuedaMenos, tt.semQuedaMenosAteSumir] = [tt.semQuedaMenosAteSumir, tt.semQuedaMenos];
  const q = achar(G.markdown(T));
  assert.match(q, tt.semQuedaMenosAteSumir.media > tt.semQuedaMenos.media ? /maior que/ : /não maior que/, q);
  assert.notStrictEqual(/não maior que/.test(p), /não maior que/.test(q));
});

test('gargalos: a cena E traz a linha "Segurança no modelo" com as somas dos sorteios, e a cena F não', () => {
  const R = rodadaCurta();
  const md = G.markdown(R);
  const e = md.slice(md.indexOf('## Fila dupla'), md.indexOf('## No gargalo'));
  const soma = (q) => Object.values(R.cenas.filaDupla.cenarios).reduce((s, k) => s + k.info[q], 0);
  const p = paragrafos(e).find((x) => x.startsWith('Segurança no modelo'));
  assert.ok(p, 'linha "Segurança no modelo" na cena E');
  assert.ok(p.includes(`${soma('encostou')} vezes em que um carro encostou no da frente`), p);
  // a rua que cruza só sai com a caixa vazia e no verde por construção: isso não é resultado, é escolha
  assert.ok(p.includes('Por construção, a rua que cruza só sai com a caixa do cruzamento vazia e no verde dela'), p);
  assert.match(p, /ESCOLHA DO PROJETO/);
  assert.doesNotMatch(p, /passaram com a caixa ocupada|passaram no vermelho/);
  for (const cen of Object.values(R.cenas.filaDupla.cenarios)) assert.deepStrictEqual(Object.keys(cen.info), ['encostou']);
  assert.ok(!md.slice(md.indexOf('## No gargalo')).includes('Segurança no modelo'));
});

test('gargalos: o nome do cenário diz que a porcentagem só para no meio se faltar espaço', () => {
  const fd = G.CENAS.find((c) => c.chave === 'filaDupla');
  for (const [k, nome, op] of fd.cenarios) {
    assert.doesNotMatch(nome, /bloqueia/, k);
    if (op.bloqueiam > 0) assert.ok(nome.endsWith(`${Math.round(100 * op.bloqueiam)}% param no meio do cruzamento se faltar espaço`), nome);
    else assert.ok(nome.endsWith('ninguém para no meio do cruzamento'), nome);
  }
});

test('gargalos: a vazão saturada vem no markdown, com o corte lido de R e "perto da metade" só se couber', () => {
  const R = rodadaCurta();
  const achar = (md) => paragrafos(md.slice(md.indexOf('## Fila dupla'), md.indexOf('## No gargalo'))).find((p) => p.includes('saturada'));
  const p = achar(G.markdown(R));
  assert.ok(p, 'parágrafo da avenida saturada');
  const sat = R.cenas.filaDupla.saturada, br0 = (x) => x.toFixed(0).replace('-', '−');
  assert.ok(p.includes(`${br0(sat.nao.media)} veíc/h sem a van, ${br0(sat.perto.media)} com a van perto`), p);
  assert.ok(p.includes(`a vazão cai ${br0(sat.cortePerto.media)}%`), p);
  assert.ok(p.includes('demanda, não a vazão máxima'), p);
  assert.ok(p.includes('HIPÓTESE') && p.includes('ESTIMATIVA'), p);
  const T = JSON.parse(JSON.stringify(R));
  T.cenas.filaDupla.saturada.cortePerto.media = 50;
  assert.ok(achar(G.markdown(T)).includes('perto da metade que a conta simples da nota 02 das causas previa'));
  T.cenas.filaDupla.saturada.cortePerto.media = 20;
  assert.ok(achar(G.markdown(T)).includes('longe da metade que a conta simples da nota 02 das causas previa'));
});

test('gargalos: a tabela do teto diz que cada linha é a queda do cenário sumindo inteira, e a metade traz a parte da queda toda', () => {
  const R = rodadaCurta();
  const md = G.markdown(R);
  const f = md.slice(md.indexOf('## No gargalo'));
  assert.ok(f.includes('| Cenário | Se a queda do cenário sumisse inteira: pela conta | Neste modelo, média |'), 'cabeçalho da tabela do teto');
  const t = R.cenas.gargalo.cenarios, parte = (100 * -t.metade.filaNoPico.contraBase.dif) / t.toda.filaNoPico.media;
  const p = paragrafos(f).find((x) => x.startsWith('O cenário "metade da queda"'));
  assert.ok(p.includes(`Isso é ${parte.toFixed(0)}% da fila no pico com a queda toda`), p);
});

test('gargalos: o relatório não cita o desenho, que não vai ao público', () => {
  const md = G.markdown(rodadaCurta());
  assert.doesNotMatch(md, /desenho, decisão|desenho das cenas/);
});

test('gargalos: a cena E diz que o tempo de viagem conta só quem saiu', () => {
  const e = G.markdown(rodadaCurta()).split('## No gargalo')[0];
  const p = paragrafos(e).find((x) => x.includes('conta só quem saiu'));
  assert.ok(p && p.includes('INFERÊNCIA') && p.includes('Concluídos'), p);
});

test('gargalos: o markdown diz o que cada cena é e o que não é', () => {
  const md = G.markdown(rodadaCurta());
  const e = md.slice(md.indexOf('## Fila dupla'), md.indexOf('## No gargalo'));
  const f = md.slice(md.indexOf('## No gargalo'));
  assert.ok(e.length > 0 && f.length > 0);
  // cena E
  assert.match(e, /a hora toda/);
  assert.match(e, /fila sem quadra/);
  assert.match(e, /travamento em grade/);
  const uf = paragrafos(e).find((p) => p.includes('Universidade da Flórida'));
  assert.ok(uf, 'referência da UF');
  assert.ok(uf.includes('SÓ TRECHO') && uf.includes('SIMULAÇÃO') && /não reproduz/.test(uf), uf);
  const was = paragrafos(e).find((p) => p.includes('Washington'));
  assert.ok(was, 'Washington');
  assert.ok(was.includes('−64%') && was.includes('retorno') && was.includes('SÓ TRECHO') && was.includes('RUA') && /infrações, não tempo/.test(was), was);
  // cena F
  const ad = paragrafos(f).find((p) => p.includes('Anderson e Davis'));
  assert.ok(ad && ad.includes('CONFIRMADO (resumo)') && /Califórnia/.test(ad), ad);
  assert.ok(f.includes('modelo de fila: aplica a queda medida, não a faz nascer'));
  assert.match(f, /não se compara/);
});

test('gargalos: os arquivos gerados têm os 200 sorteios de todos os cenários, o AVISO e nada escrito à mão', () => {
  const arq = path.join(__dirname, 'gargalos-resultados.js');
  const src = fs.readFileSync(arq, 'utf8');
  assert.match(src, /^\/\/ Gerado por node simulador\/experimentos-gargalos\.js\. Não edite à mão\./);
  // no navegador, o UMD põe os números em window.GargalosResultados
  const janela = {};
  vm.runInNewContext(src, janela);
  const R = janela.GargalosResultados;
  assert.ok(R, 'window.GargalosResultados');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(R)), require('./gargalos-resultados.js'));
  conferirCenarios(R, 200);
  assert.strictEqual(R.cenas.filaDupla.aquece, AV.PADRAO.aquecimento);
  assert.strictEqual(R.cenas.filaDupla.mede, AV.PADRAO.medido);
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-GARGALOS.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.strictEqual(md, G.markdown(R));
  assert.ok(md.includes(TF.AVISO));
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
  assert.ok(!md.includes('18%'));
});
