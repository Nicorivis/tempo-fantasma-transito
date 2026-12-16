// Testes do gerador dos números das cenas de ramos e da rotatória (simulador/experimentos-cruzamentos.js).
// Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('./experimentos-cruzamentos.js');
const NUM = require('./experimentos-numeros.js');
const TF = require('./nucleo.js');
// A checagem de número sem marcação é compartilhada com experimentos-gargalos.test.js.
const { MARCACOES, numerosSemMarcacao } = require('./checar-marcacao.js');

test('a checagem de número sem marcação pega frase, linha de tabela e título com número solto', () => {
  assert.deepStrictEqual(numerosSemMarcacao('Mede 10 min (ESCOLHA DO PROJETO). Atrasa 30 s.'), ['Atrasa 30 s.']);
  assert.deepStrictEqual(numerosSemMarcacao('| 4 ramos | 12,0 |\n|---|---:|\n| 6 ramos | 15,0 | ESTIMATIVA (simulação) |'), ['| 4 ramos | 12,0 |']);
  assert.deepStrictEqual(numerosSemMarcacao('## Com 6 ramos\nSem número aqui.'), ['## Com 6 ramos']);
});

test('cruzamentos: os cenários pedidos, com a base de cada cena', () => {
  assert.strictEqual(G.PRIMEIRA, 7000);
  assert.strictEqual(G.SORTEIOS, 200);
  const ramos = G.CENAS.find((c) => c.chave === 'ramos');
  const rot = G.CENAS.find((c) => c.chave === 'rotatoria');
  assert.deepStrictEqual(ramos.cenarios.map((c) => [c[0], c[2]]), [
    ['pare4', { ramos: 4, controle: 'pare', fechado: null }],
    ['semaforo4', { ramos: 4, controle: 'semaforo', fechado: null }],
    ['semaforo6', { ramos: 6, controle: 'semaforo', fechado: null }],
    ['semaforo6Fechado', { ramos: 6, controle: 'semaforo', fechado: 5 }]
  ]);
  assert.strictEqual(ramos.base, 'semaforo4');
  assert.deepStrictEqual(rot.cenarios.map((c) => [c[0], c[2]]), [
    ['nenhum', { vizinhos: 'nenhum' }],
    ['colados', { vizinhos: 'colados' }],
    ['longe', { vizinhos: 'longe' }],
    ['coladosDosador', { vizinhos: 'colados', dosador: true }],
    ['coladosSoDireita', { vizinhos: 'colados', soDireita: true }],
    ['coladosSemSeta25', { vizinhos: 'colados', semSeta: 0.25 }],
    ['coladosSemSeta50', { vizinhos: 'colados', semSeta: 0.5 }],
    ['coladosSemSeta575', { vizinhos: 'colados', semSeta: 0.575 }],
    ['coladosLocal', { vizinhos: 'colados', local: true }]
  ]);
  assert.strictEqual(rot.base, 'nenhum');
  for (const c of G.CENAS) for (const m of c.medidas) assert.ok(['mais', 'menos'].includes(m.melhor), c.chave + '.' + m.chave);
});

test('cruzamentos: a diferença pareada é a mesma conta de experimentos-numeros.js', () => {
  const base = Array.from({ length: 200 }, (_, i) => 100 + (i % 7)), outro = base.map((x, i) => x + 3 + (i % 3));
  assert.deepStrictEqual(G.comparar(outro, base, 'menos'), NUM.comparar(outro, base, 'menos'));
  // com 5 sorteios (opção de teste) também há valor t
  assert.ok(G.comparar([1, 2, 3, 4, 5], [0, 0, 0, 0, 0], 'menos').claro);
});

test('cruzamentos: nos ramos, a espera de brecha é por carro que cede e passou da linha, e sai a fração de concluídos', () => {
  const ramos = G.CENAS.find((c) => c.chave === 'ramos');
  const espera = ramos.medidas.find((m) => m.chave === 'esperaBrecha');
  assert.match(espera.nome, /parado na linha/);
  assert.match(espera.nome, /por carro que cede e passou da linha/);
  const conc = ramos.medidas.find((m) => m.chave === 'concluidos');
  assert.ok(conc, 'fração de carros medidos que já saíram');
  assert.strictEqual(conc.unidade, '%');
  const r = ramos.ler({ atrasoMedio: 1, tempoEsperandoBrecha: 2, fracaoConcluidos: 0.25, colisoes: 0, atravessouNoVermelho: 0 });
  assert.strictEqual(r.concluidos, 25);
});

test('cruzamentos: a espera de brecha não se compara entre cenários (grupos diferentes cedem)', () => {
  const ramos = G.CENAS.find((c) => c.chave === 'ramos');
  assert.strictEqual(ramos.medidas.find((m) => m.chave === 'esperaBrecha').compara, false);
  const R = rodadaCurta();
  for (const cen of Object.values(R.cenas.ramos.cenarios)) assert.strictEqual(cen.esperaBrecha.contraBase, undefined);
  const md = G.markdown(R);
  const sec = md.slice(md.indexOf('### Tempo parado na linha'), md.indexOf('### Carros medidos'));
  assert.doesNotMatch(sec, /melhor: menos/);
  assert.doesNotMatch(sec, /sem diferença clara|\| [+−]\d/);
  assert.match(sec, /não se compara/);
});

test('cruzamentos: o markdown dos ramos diz que a demanda satura, que o número depende da duração e que a ordem PARE/semáforo muda com ela', () => {
  const md = G.markdown(rodadaCurta());
  const ramos = md.slice(md.indexOf('## Muitos ramos'), md.indexOf('## Na rotatória'));
  assert.match(ramos, /satura/);
  assert.match(ramos, /a ordem entre PARE e semáforo muda/);
  assert.match(ramos, /não diz qual controle é melhor/);
  assert.match(ramos, /mais carros no total/, 'seis ramos recebem mais carros: não é o mesmo fluxo total');
});

// Uma rodada curta com 5 sorteios, usada por mais de um teste.
let curta = null;
const rodadaCurta = () => (curta = curta || G.gerar({ sorteios: 5 }));

function conferirCenarios(R, sorteios) {
  assert.strictEqual(R.aviso, TF.AVISO);
  assert.strictEqual(R.primeiraSemente, 7000);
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
        // a média pode cair fora da faixa quando o evento é raro (anel parado com vizinhos longe: poucos sorteios com
        // algum segundo parado puxam a média acima do percentil 97,5, que fica em zero)
        assert.ok(x.de <= x.ate, rot + ': faixa ' + JSON.stringify(x));
        // a base e as medidas que não se comparam (compara: false) não têm diferença contra a base
        if (k === cena.base || m.compara === false) { assert.strictEqual(x.contraBase, undefined, rot); continue; }
        for (const q of ['dif', 'de', 'ate']) assert.ok(Number.isFinite(x.contraBase[q]), rot + '.contraBase.' + q);
        assert.strictEqual(typeof x.contraBase.claro, 'boolean', rot);
        assert.ok(x.contraBase.de <= x.contraBase.dif && x.contraBase.dif <= x.contraBase.ate, rot);
      }
    }
  }
}

test('cruzamentos: com 5 sorteios o gerador é determinístico e todo cenário tem média, faixa e diferença contra a base', () => {
  const a = rodadaCurta();
  const b = G.gerar({ sorteios: 5 });
  assert.deepStrictEqual(a, b);
  conferirCenarios(a, 5);
});

test('cruzamentos: o markdown tem o AVISO e nenhum número sem marcação', () => {
  const md = G.markdown(rodadaCurta());
  assert.ok(md.includes(TF.AVISO));
  assert.match(md, /Não edite à mão/);
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
  // nada manda avançar nem entrar
  assert.doesNotMatch(md, /\b(avance|entre já|acelere|arranque)\b/i);
});

test('cruzamentos: os arquivos gerados têm os 200 sorteios de todos os cenários, o AVISO e nada escrito à mão', () => {
  const arq = path.join(__dirname, 'cruzamentos-resultados.js');
  const src = fs.readFileSync(arq, 'utf8');
  assert.match(src, /^\/\/ Gerado por node simulador\/experimentos-cruzamentos\.js\. Não edite à mão\./);
  // no navegador, o UMD põe os números em window.CruzamentosResultados
  const janela = {};
  vm.runInNewContext(src, janela);
  const R = janela.CruzamentosResultados;
  assert.ok(R, 'window.CruzamentosResultados');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(R)), require('./cruzamentos-resultados.js'));
  conferirCenarios(R, 200);
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'RESULTADOS-CRUZAMENTOS.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.strictEqual(md, G.markdown(R));
  assert.ok(md.includes(TF.AVISO));
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
});
