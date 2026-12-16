// Testes do gerador dos números do "Semáforo que se ajusta" (simulador/experimentos-sinal-ajusta.js) e das duas opções
// novas de avenida.js que ele usa (travessiaPorHora e passagem).
// Rodar da raiz: node --test simulador/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const TF = require('./nucleo.js');
const AV = require('./avenida.js');
const G = require('./experimentos-sinal-ajusta.js');
const MC = require('./modelo-cena.js');
const GR = require('./graficos.js');
const { numerosSemMarcacao } = require('./checar-marcacao.js');

const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 600 };
function rodar(opcoes) {
  const sim = AV.criarAvenida(Object.assign({ semente: 9000, travessia: true }, CURTO, opcoes));
  while (!sim.terminou()) sim.passo();
  return sim.resultado();
}

// ------------------------------------------------------------ opções novas de avenida.js
test('avenida: travessiaPorHora no padrão é a rua que cruza de CENA_E, com o mesmo sorteio', () => {
  assert.strictEqual(AV.CENA_E.travessia.porHora, 400, 'CENA_E não muda');
  assert.deepStrictEqual(rodar({ travessiaPorHora: 400 }), rodar({}));
});

test('avenida: travessiaPorHora muda só quantos carros chegam pela rua que cruza', () => {
  const pouca = rodar({ travessiaPorHora: 150 }), muita = rodar({});
  assert.ok(pouca.cenaE.travessia.chegaram < muita.cenaE.travessia.chegaram, `${pouca.cenaE.travessia.chegaram} < ${muita.cenaE.travessia.chegaram}`);
  // no tempo fixo a avenida não vê a rua que cruza
  assert.strictEqual(pouca.viagem, muita.viagem);
  for (const ruim of [0, -1, 'muita', NaN]) assert.throws(() => AV.criarAvenida({ travessia: true, travessiaPorHora: ruim }), /travessiaPorHora/);
});

test('avenida: passagem no padrão é a de CONTROLE, e outra passagem muda o atuado', () => {
  assert.strictEqual(AV.CONTROLE.passagem, 3.0, 'CONTROLE não muda');
  assert.deepStrictEqual(rodar({ controle: 'atuado', passagem: 3 }), rodar({ controle: 'atuado' }));
  assert.notDeepStrictEqual(rodar({ controle: 'atuado', passagem: 2 }).controle, rodar({ controle: 'atuado' }).controle);
  for (const ruim of [0, -2, '3', NaN]) assert.throws(() => AV.criarAvenida({ travessia: true, controle: 'atuado', passagem: ruim }), /passagem/);
});

// ------------------------------------------------------------ a grade
test('sinal-ajusta: 3 controles × 3 ajudas × 2 demandas da transversal, sementes 9000 a 9199', () => {
  assert.strictEqual(G.PRIMEIRA, 9000);
  assert.strictEqual(G.SORTEIOS, 200);
  assert.deepStrictEqual(G.TRANSVERSAL, { pouca: 150, muita: 400 });
  assert.deepStrictEqual(G.CONTROLES.map((c) => c[0]), ['fixo', 'coordenado', 'atuado']);
  assert.deepStrictEqual(G.AJUDAS.map((a) => [a[0], a[2]]), [
    ['hoje', {}], ['aviso', { fracaoAviso: 1 }], ['proposto', { fracaoAviso: 1, fracaoConectados: 0.25 }]
  ]);
  assert.strictEqual(G.CENARIOS.length, 9);
  assert.strictEqual(G.BASE, 'fixoHoje');
  assert.deepStrictEqual(G.opcoes('pouca', 'atuadoProposto'), { travessia: true, travessiaPorHora: 150, controle: 'atuado', fracaoAviso: 1, fracaoConectados: 0.25 });
  assert.deepStrictEqual(G.opcoes('muita', 'fixoHoje'), { travessia: true, travessiaPorHora: 400, controle: 'fixo' });
  assert.deepStrictEqual(G.SENSIBILIDADE, { condicao: 'pouca', cenario: 'atuadoHoje', passagens: [2, 3, 4], sorteios: 50 });
});

test('sinal-ajusta: com pouca demanda, o atuado + hoje tem ciclo médio abaixo de 90 s nas sementes 9000 e 9001', () => {
  for (const semente of [9000, 9001]) {
    const r = G.medir({ condicao: 'pouca', cenario: 'atuadoHoje', semente, curta: true });
    assert.ok(r.cicloMedio < 90, `semente ${semente}: ${r.cicloMedio}`);
    for (const k of ['atrasoAvenida', 'esperaTransversal', 'atrasoTotal', 'paradas', 'fracaoVerdeAvenida']) assert.ok(Number.isFinite(r[k]), k);
  }
  const fixo = G.medir({ condicao: 'pouca', cenario: 'fixoHoje', semente: 9000, curta: true });
  assert.strictEqual(fixo.cicloMedio, undefined, 'o tempo fixo não tem ciclo médio medido');
});

test('sinal-ajusta: o atraso das duas ruas soma avenida e transversal, em veíc·h por hora medida', () => {
  const r = rodar({ travessiaPorHora: 150, controle: 'atuado' });
  const m = G.ler(r, CURTO.medido);
  const carros = r.porSentido[0].carros + r.porSentido[1].carros, tr = r.cenaE.travessia;
  assert.ok(Math.abs(m.atrasoAvenida - (r.viagem - r.tempoLivre)) < 1e-9);
  assert.strictEqual(m.esperaTransversal, tr.esperaMedia);
  const esperado = ((r.viagem - r.tempoLivre) * carros + tr.esperaMedia * tr.passaram) / CURTO.medido;
  assert.ok(Math.abs(m.atrasoTotal - esperado) < 1e-9, `${m.atrasoTotal} ≠ ${esperado}`);
  assert.strictEqual(m.paradas, r.paradas);
  assert.strictEqual(m.cicloMedio, r.controle.cicloMedio);
});

// Rodada de teste: 2 sorteios curtos, sem gravar nada.
let curta = null;
const rodadaCurta = () => (curta = curta || G.gerar({ sorteios: 2, curta: true }));

function conferir(R, sorteios) {
  assert.strictEqual(R.aviso, TF.AVISO);
  assert.strictEqual(R.sorteios, sorteios);
  assert.strictEqual(R.primeiraSemente, 9000);
  // sem data: rodar de novo noutro dia, com os mesmos números, não muda o .js gerado
  assert.ok(!('geradoEm' in R), 'geradoEm');
  const c = R.cenas.sinalAjusta;
  assert.deepStrictEqual(Object.keys(c.condicoes), ['pouca', 'muita']);
  let chaves = 0;
  for (const [cond, x] of Object.entries(c.condicoes)) {
    assert.strictEqual(x.porHora, G.TRANSVERSAL[cond]);
    assert.strictEqual(Object.keys(x.cenarios).length, 9, cond);
    for (const [k, cen] of Object.entries(x.cenarios)) {
      chaves++;
      const atuado = !k.startsWith('fixo');
      for (const m of c.medidas) {
        const q = cen[m.chave];
        if (m.soAtuados && !atuado) { assert.strictEqual(q, undefined, `${cond}.${k}.${m.chave}`); continue; }
        assert.ok(q, `${cond}.${k}.${m.chave}`);
        assert.ok(Number.isFinite(q.media), `${cond}.${k}.${m.chave}.media`);
        assert.ok(Array.isArray(q.faixa95) && q.faixa95.length === 2 && q.faixa95[0] <= q.faixa95[1], `${cond}.${k}.${m.chave}.faixa95`);
        assert.strictEqual(q.casas, m.casas);
        assert.ok('contraBase' in q, `${cond}.${k}.${m.chave}.contraBase`);
        if (m.compara === false) assert.strictEqual(q.contraBase, null);
        else for (const f of ['dif', 'de', 'ate']) assert.ok(Number.isFinite(q.contraBase[f]), `${cond}.${k}.${m.chave}.contraBase.${f}`);
      }
    }
  }
  assert.strictEqual(chaves, 18);
  for (const cond of ['pouca', 'muita']) {
    const b = c.condicoes[cond].cenarios.fixoHoje.atrasoTotal.contraBase;
    assert.deepStrictEqual([b.dif, b.de, b.ate, b.claro], [0, 0, 0, false], `${cond}: a base contra ela mesma`);
  }
  assert.deepStrictEqual(R.hipoteses.map((h) => h.chave), ['H1', 'H2', 'H3']);
  for (const h of R.hipoteses) {
    assert.ok(['confirmada', 'não confirmada', 'sem diferença clara'].includes(h.veredito), h.chave);
    assert.ok(h.partes.length > 0);
    for (const p of h.partes) assert.ok(Number.isFinite(p.de) && Number.isFinite(p.ate) && p.de <= p.ate, `${h.chave}: ${p.texto}`);
  }
  assert.deepStrictEqual(Object.keys(R.sensibilidade.passagens), ['2', '3', '4']);
  assert.strictEqual(R.sensibilidade.sorteios, Math.min(50, sorteios));
}

test('sinal-ajusta: a rodada de teste tem as 18 chaves, média, faixa, diferença contra a base e casas', () => {
  conferir(rodadaCurta(), 2);
});

test('sinal-ajusta: o veredito sai do intervalo de 95%, pela regra registrada antes de rodar', () => {
  const p = (de, ate) => ({ de, ate });
  // lado: 'menor' = a hipótese pede intervalo todo abaixo de zero; 'maior', todo acima; 'naoMaior', que não fique todo acima
  assert.strictEqual(G.juntar([['menor', p(-3, -1)], ['menor', p(-2, -0.5)]]), 'confirmada');
  assert.strictEqual(G.juntar([['menor', p(-3, -1)], ['menor', p(-2, 0.5)]]), 'sem diferença clara');
  assert.strictEqual(G.juntar([['menor', p(-3, -1)], ['menor', p(0.2, 0.5)]]), 'não confirmada');
  assert.strictEqual(G.juntar([['maior', p(1, 2)], ['naoMaior', p(-1, 1)]]), 'confirmada');
  assert.strictEqual(G.juntar([['maior', p(1, 2)], ['naoMaior', p(0.1, 1)]]), 'não confirmada');
  assert.strictEqual(G.juntar([['maior', p(-1, 2)], ['naoMaior', p(-1, 1)]]), 'sem diferença clara');
});

test('sinal-ajusta: a regra de cada hipótese fica presa (pares comparados, medida e lado)', () => {
  const h3 = ['pouca', 'muita'].flatMap((d) => ['fixo', 'coordenado', 'atuado'].map((c) => [d, c + 'Aviso', c + 'Hoje', 'atrasoTotal', 'menor']))
    .concat([['pouca', 'atuadoAviso', 'atuadoHoje', 'cicloMedio', 'menor'], ['muita', 'atuadoAviso', 'atuadoHoje', 'cicloMedio', 'menor']]);
  assert.deepStrictEqual(G.HIPOTESES.map((h) => [h.chave, h.partes]), [
    ['H1', [['pouca', 'coordenadoHoje', 'fixoAviso', 'atrasoTotal', 'menor'], ['pouca', 'atuadoHoje', 'fixoAviso', 'atrasoTotal', 'menor']]],
    ['H2', [['muita', 'atuadoHoje', 'fixoHoje', 'atrasoAvenida', 'maior'], ['muita', 'coordenadoHoje', 'fixoHoje', 'atrasoAvenida', 'naoMaior']]],
    ['H3', h3]
  ]);
  // o coordenado fica fora da parte do ciclo porque mantém o ciclo do plano (desenho, decisão 6), e a regra diz isso
  assert.match(G.HIPOTESES[2].regra, /coordenado fica fora da parte do ciclo porque mantém o ciclo de 90 s do plano/);
});

test('sinal-ajusta: intervalo que encosta no zero depois de arredondado ganha casas', () => {
  assert.strictEqual(G.intervalo({ dif: -0.5, de: -0.7, ate: -0.3 }, 1, 3), '−0,5 (−0,7 a −0,3)');
  assert.strictEqual(G.intervalo({ dif: -0.08, de: -0.12, ate: -0.03 }, 1, 3), '−0,08 (−0,12 a −0,03)');
  assert.strictEqual(G.intervalo({ dif: 0.2, de: 0.004, ate: 0.4 }, 1, 3), '+0,200 (+0,004 a +0,400)');
  // não passa do que foi gravado
  assert.strictEqual(G.intervalo({ dif: 0.2, de: 0.0004, ate: 0.4 }, 1, 2), '+0,20 (0,00 a +0,40)');
});

test('sinal-ajusta: o markdown diz a ordem da regra, o porquê de H2 não confirmada e explica ciclo e sensibilidade', () => {
  const R = rodadaCurta();
  const md = G.markdown(R);
  assert.match(md, /A regra de cada veredito foi escrita no gerador antes da rodada completa/);
  assert.doesNotMatch(md, /registrada antes de rodar/);
  assert.match(md, /começos do verde da avenida/);
  assert.match(md, /faixa dos sorteios\)/);
  assert.match(md, /primeiras sementes/);
  const comH2 = (v) => G.markdown(Object.assign({}, R, { hipoteses: R.hipoteses.map((h) => (h.chave === 'H2' ? Object.assign({}, h, { veredito: v }) : h)) }));
  const nao = comH2('não confirmada');
  assert.match(nao, /Por que não se confirmou \(INFERÊNCIA\)/);
  assert.match(nao, /45 s de verde em 90 s/);
  assert.deepStrictEqual(numerosSemMarcacao(nao), []);
  assert.doesNotMatch(comH2('confirmada'), /Por que não se confirmou/);
});

test('sinal-ajusta: o markdown tem o AVISO, SIMULAÇÃO nas tabelas, a frase das sementes, as três hipóteses e nada sem marcação', () => {
  const R = rodadaCurta();
  const md = G.markdown(R);
  assert.ok(md.includes(TF.AVISO));
  assert.match(md, /Não edite à mão/);
  assert.match(md, /Cada cenário roda 2 sorteios, com as sementes de 9000 a 9001 \(ESCOLHA DO PROJETO\)/);
  const linhas = md.split('\n').filter((l) => l.startsWith('|') && !/^\|[-:|]+\|$/.test(l) && !l.startsWith('| Cenário') && !l.startsWith('| Passagem'));
  assert.ok(linhas.length >= 18);
  for (const l of linhas) assert.match(l, /SIMULAÇÃO/, l);
  for (const h of R.hipoteses) {
    assert.ok(md.includes(`**${h.chave}**`), h.chave);
    assert.ok(md.includes(h.veredito), h.chave);
  }
  assert.match(md, /Sensibilidade da passagem/);
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
  assert.doesNotMatch(md, /inteligente|substitui/i);
  assert.doesNotMatch(md, /\b(avance|entre já|acelere|arranque)\b/i);
});

test('sinal-ajusta: o .js vira window.SinalAjustaResultados', () => {
  const src = G.conteudoJs(rodadaCurta());
  assert.match(src, /^\/\/ Gerado por node simulador\/experimentos-sinal-ajusta\.js\. Não edite à mão\./);
  const janela = {};
  vm.runInNewContext(src, janela);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(janela.SinalAjustaResultados)), JSON.parse(JSON.stringify(rodadaCurta())));
});

// ------------------------------------------------------------ modelo-cena.js com data-fonte="sinal-ajusta"
const elemento = (attrs) => ({ attrs, textContent: '', innerHTML: '', clientWidth: 700, getAttribute: (n) => (n in attrs ? attrs[n] : null), hasAttribute: (n) => n in attrs });

test('modelo: data-fonte="sinal-ajusta" escreve o número com as casas da medida', () => {
  const R = rodadaCurta();
  const caminho = 'cenas.sinalAjusta.condicoes.pouca.cenarios.atuadoHoje.atrasoTotal.contraBase.dif';
  const a = elemento({ 'data-numero': caminho, 'data-fonte': 'sinal-ajusta', 'data-sinal': '' });
  const b = elemento({ 'data-numero': 'cenas.sinalAjusta.condicoes.muita.cenarios.atuadoHoje.cicloMedio.media', 'data-fonte': 'sinal-ajusta' });
  const c = elemento({ 'data-numero': 'sorteios', 'data-fonte': 'sinal-ajusta' });
  const d = elemento({ 'data-numero': 'cenas.sinalAjusta.condicoes.muita.cenarios.fixoHoje.cicloMedio.media', 'data-fonte': 'sinal-ajusta' });
  const doc = { querySelectorAll: (s) => (s === '[data-numero]' ? [a, b, c, d] : []) };
  assert.strictEqual(MC.preencherNumeros(doc, { 'sinal-ajusta': R }), 3);
  const dif = R.cenas.sinalAjusta.condicoes.pouca.cenarios.atuadoHoje.atrasoTotal.contraBase.dif;
  assert.strictEqual(a.textContent, MC.formatar(dif, MC.casasSinalAjusta(R, caminho, dif), { sinal: true }));
  assert.strictEqual(MC.casasSinalAjusta(R, 'cenas.sinalAjusta.condicoes.pouca.cenarios.atuadoHoje.atrasoTotal.media', 12.34), 1);
  assert.strictEqual(MC.casasSinalAjusta(R, 'cenas.sinalAjusta.condicoes.pouca.cenarios.atuadoHoje.atrasoTotal.media', 0.01), 2, 'uma casa a mais quando daria zero');
  assert.strictEqual(b.textContent, GR.num(R.cenas.sinalAjusta.condicoes.muita.cenarios.atuadoHoje.cicloMedio.media, 1));
  assert.strictEqual(c.textContent, '2');
  assert.strictEqual(d.textContent, '', 'o tempo fixo não tem ciclo médio: fica o traço');
});

test('modelo: gráfico com data-fonte="sinal-ajusta" desenha as barras de uma demanda, com tabela e AVISO', () => {
  const R = rodadaCurta();
  const g = elemento({ 'data-grafico': '', 'data-fonte': 'sinal-ajusta', 'data-cena': 'sinalAjusta', 'data-condicao': 'muita', 'data-medida': 'atrasoTotal', 'data-itens': 'fixoHoje|atuadoHoje|coordenadoAviso', 'data-titulo': 'x' });
  const s = MC.seriesSinalAjusta(R, g);
  const cen = R.cenas.sinalAjusta.condicoes.muita.cenarios;
  assert.deepStrictEqual(s.map((x) => x.nome), ['fixoHoje', 'atuadoHoje', 'coordenadoAviso'].map((k) => cen[k].nome));
  assert.deepStrictEqual(s.map((x) => x.valor), ['fixoHoje', 'atuadoHoje', 'coordenadoAviso'].map((k) => cen[k].atrasoTotal.media));
  const doc = { querySelectorAll: (q) => (q === '[data-grafico]' ? [g] : []) };
  assert.strictEqual(MC.desenharGraficos(doc, null, GR, null, null, R), 1);
  assert.match(g.innerHTML, /^<svg[\s\S]*<\/svg><div class="rolagem"><table class="tabela-grafico">/);
  assert.ok(g.innerHTML.includes(TF.AVISO));
  const n = elemento({ 'data-numero': 'cenas.sinalAjusta.condicoes.pouca.cenarios.fixoAviso.paradas.media', 'data-fonte': 'sinal-ajusta' });
  const g2 = elemento(Object.assign({}, g.attrs));
  const doc2 = { querySelectorAll: (q) => (q === '[data-numero]' ? [n] : q === '[data-grafico]' ? [g2] : []) };
  const r = MC.montar({ document: doc2, TempoFantasma: TF, Graficos: GR, SinalAjustaResultados: R }, 'sinal-ajusta');
  assert.deepStrictEqual(r.erros, []);
  assert.strictEqual(n.textContent, GR.num(R.cenas.sinalAjusta.condicoes.pouca.cenarios.fixoAviso.paradas.media, 2));
  assert.match(g2.innerHTML, /<svg/);
});

// ------------------------------------------------------------ os arquivos gerados
test('sinal-ajusta: os arquivos gerados têm os 200 sorteios dos 18 cenários, o AVISO e nada escrito à mão', () => {
  const src = fs.readFileSync(path.join(__dirname, 'sinal-ajusta-resultados.js'), 'utf8');
  assert.match(src, /^\/\/ Gerado por node simulador\/experimentos-sinal-ajusta\.js\. Não edite à mão\./);
  const janela = {};
  vm.runInNewContext(src, janela);
  const R = janela.SinalAjustaResultados;
  assert.ok(R, 'window.SinalAjustaResultados');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(R)), require('./sinal-ajusta-resultados.js'));
  // as listas de R são do contexto do vm (outro Array): a conferência usa a cópia do require, igual a R
  conferir(require('./sinal-ajusta-resultados.js'), 200);
  // o .md fica em docs/, que não vai inteiro ao repositório público: lá, esta parte pula
  const arqMd = path.join(__dirname, '..', 'docs', 'RESULTADOS-SINAL-AJUSTA.md');
  if (!fs.existsSync(arqMd)) return;
  const md = fs.readFileSync(arqMd, 'utf8').replace(/\r\n/g, '\n');
  assert.strictEqual(md, G.markdown(R));
  assert.deepStrictEqual(numerosSemMarcacao(md), []);
});
