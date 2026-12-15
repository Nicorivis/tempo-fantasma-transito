// Testes do corredor: 2 ou 3 semáforos seguidos na mesma avenida. A fila sai do 1º e pode parar de novo
// no 2º e no 3º, conforme a defasagem entre os verdes.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');
const CO = require('./corredor.js');

const SEMENTES = Array.from({ length: 20 }, (_, i) => 700 + i);
const media = (f) => SEMENTES.reduce((s, sem) => s + f(sem), 0) / SEMENTES.length;
const rodar = (op, s) => CO.simularCorredor(Object.assign({ semente: s }, op));

test('corredor: traz o aviso de simulação e é reprodutível', () => {
  const a = rodar({}, 1);
  const b = rodar({}, 1);
  assert.equal(a.aviso, TF.AVISO);
  assert.deepEqual(a.carros, b.carros);
});

test('corredor: padrão tem 3 semáforos em ordem e defasagens prontas', () => {
  const P = CO.PADRAO;
  assert.equal(P.sinais.length, 3);
  for (let i = 1; i < P.sinais.length; i++) assert.ok(P.sinais[i].x > P.sinais[i - 1].x);
  const d = CO.defasagens({ tipo: 'ondaVerde' });
  assert.equal(d[0], 0);
  assert.ok(d[1] > 0 && d[2] > d[1]);
});

test('corredor: com 1 semáforo só, passam no verde quase tantos quanto no núcleo', () => {
  const op = { N: 20, sinais: [{ x: 0, verde: 30, amarelo: 3, ciclo: 90, defasagem: 0 }], duracao: 33 };
  const corr = media((s) => rodar(op, s).passaram[0]);
  const nuc = media((s) => TF.simularSemaforo({ semente: s, N: 20, amostrarCada: 0 }).cruzaram);
  assert.ok(Math.abs(corr - nuc) <= 1.5, `corredor ${corr} x núcleo ${nuc}`);
});

test('corredor: ninguém passa a linha no vermelho (só quem já estava no amarelo perto da linha)', () => {
  for (const s of SEMENTES.slice(0, 8)) {
    const r = rodar({ defasagem: 'contraOnda' }, s);
    r.carros.forEach((c) => c.cruzou.forEach((t, j) => {
      if (t === null) return;
      const sin = r.sinais[j];
      const fase = (((t - sin.defasagem) % sin.ciclo) + sin.ciclo) % sin.ciclo;
      assert.ok(fase <= sin.verde + sin.amarelo + 0.5, `carro passou o sinal ${j + 1} no vermelho (fase ${fase})`);
    }));
  }
});

test('corredor: carros nunca se sobrepõem', () => {
  const r = rodar({ amostrarCada: 0.5 }, 3);
  r.trajetorias.forEach((q) => {
    for (let i = 1; i < q.x.length; i++) assert.ok(q.x[i - 1] - q.x[i] >= CO.PADRAO.comprimento - 0.01, `t ${q.t}`);
  });
});

test('corredor: com onda verde, menos carros param de novo que com os verdes contra a onda', () => {
  const onda = media((s) => rodar({ defasagem: 'ondaVerde' }, s).paramDeNovo);
  const contra = media((s) => rodar({ defasagem: 'contraOnda' }, s).paramDeNovo);
  assert.ok(onda < contra, `onda ${onda} x contra ${contra}`);
});

test('corredor: todos conectados têm menos atraso que hoje', () => {
  const hoje = media((s) => rodar({}, s).atrasoMedio);
  const con = media((s) => rodar({ fracaoConectados: 1 }, s).atrasoMedio);
  assert.ok(con < hoje, `${con} < ${hoje}`);
});

test('corredor: o 1º carro, saindo na frente com onda verde, não para no 2º sinal', () => {
  const r = rodar({ defasagem: 'ondaVerde' }, 5);
  assert.equal(r.carros[0].paradas[1], 0);
});

// ------------------------------------------------------------ frases da página corredor.html
const pagina = require('node:fs').readFileSync(require('node:path').join(__dirname, 'corredor.html'), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
// Tira da página a função nome (e as que ela usa, em outras) e devolve a função pronta.
function daPagina(nome, ...outras) {
  const num = pagina.match(/\n  var num = .*;/)[0];
  const corpo = [nome, ...outras].map((n) => {
    const f = pagina.match(new RegExp('\\n  function ' + n + '\\([\\s\\S]*?\\n  \\}'));
    assert.ok(f, 'função ' + n + ' na página');
    return f[0];
  }).join('');
  return require('node:vm').runInNewContext(num + corpo + '\n' + nome);
}

test('corredor, página: a frase do fim combina com o placar', () => {
  const f = daPagina('fraseDoFim');
  for (const def of ['ondaVerde', 'simultaneo', 'contraOnda']) {
    assert.equal(f(def, 0, 0), 'Com esses tempos, ninguém parou de novo.', def);
    assert.equal(f(def, 25, 22), 'Com a ajuda, 3 carros a menos pararam de novo.', def);
    assert.equal(f(def, 5, 4), 'Com a ajuda, 1 carro a menos parou de novo.', def);
    assert.equal(f(def, 24, 25), 'Com a ajuda, 1 carro a mais parou de novo.', def);
    assert.equal(f(def, 0, 3), 'Com a ajuda, 3 carros a mais pararam de novo.', def);
  }
  assert.match(f('simultaneo', 30, 30), /^Sem coordenação, a fila para de novo de qualquer jeito/);
  assert.match(f('ondaVerde', 1, 1), /quase ninguém para de novo/);
});

test('corredor, página: o resumo não escreve ganho negativo nem ganho de zero', () => {
  const f = daPagina('fraseDoResumo');
  assert.match(f([38, 35, 79, 73, 70, 66]), /^Coordenar os semáforos tira 41 s de cada carro, hoje\. A ajuda tira mais 3 s com os semáforos coordenados e 6 s sem coordenação\./);
  assert.match(f([18, 16, 17, 15, 18, 16]), /^Com esses tempos, coordenar os semáforos não muda quase nada, hoje\./);
  for (const m of [[18, 16, 17, 15, 18, 16], [18, 18.4, 18.2, 18.1, 18, 18]]) assert.doesNotMatch(f(m), /[-−]\d|\b0 s/);
});

test('corredor, página: o botão de abrir o sinal vem logo depois da câmera', () => {
  assert.match(pagina, /<canvas id="cena"[^>]*><\/canvas>\s*<\/div>\s*<div class="controles">\s*<div class="grupo">\s*<button class="principal" id="btPrincipal"/);
});

// ------------------------------------------------------------ revisão Nielsen de 14/12/2026
test('corredor, página: a diferença da tabela fecha com os dois números mostrados', () => {
  const f = daPagina('celulaAjuda');
  assert.equal(f(78.6, 68.4), '68 s (−11 s)'); // antes: 79 s e 68 s com "−10 s"
  assert.equal(f(153.4, 139.2), '139 s (−14 s)');
  assert.equal(f(79.4, 79.2), '79 s');
  assert.equal(f(79.6, 79.4), '79 s (−1 s)');
});

test('corredor, página: a frase do resumo também conta com os números arredondados', () => {
  const f = daPagina('fraseDoResumo');
  assert.match(f([78.6, 68.4, 153.4, 139.2, 129, 119]), /^Coordenar os semáforos tira 74 s de cada carro, hoje\. A ajuda tira mais 11 s com os semáforos coordenados e 14 s sem coordenação\./);
});

test('corredor, página: a tela explica o que é o atraso', () => {
  assert.ok(pagina.includes('Atraso: quanto tempo a mais o carro levou para passar o 3º semáforo, comparado com a mesma viagem sem parar.'));
});

test('corredor, página: espaço toca e pausa, como na estrada', () => {
  assert.match(pagina, /addEventListener\('keydown'[\s\S]*?e\.code !== 'Space'[\s\S]*?\$\('btPrincipal'\)\.click\(\)/);
});

test('corredor, página: a cena mostra o relógio da animação', () => {
  const cena = pagina.match(/function desenharCena\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(cena, /fillText\(relogioDaCena\(t, tocando\)/);
  const f = daPagina('relogioDaCena', 'antesDeAbrir');
  assert.equal(f(37.4, true), '37 s desde o verde');
  assert.equal(f(12, false), '12 s desde o verde', 'pausado continua contando');
});

// ------------------------------------------------------------ revisão Nielsen, rodada 2
test('corredor, página: antes de abrir, o 1º semáforo aparece vermelho', () => {
  // A cena mostrava o 1º semáforo verde e "0 s desde o verde" ao lado do botão "Abrir o sinal".
  const f = daPagina('relogioDaCena', 'antesDeAbrir');
  assert.equal(f(0, false), 'sinal vermelho');
  assert.equal(f(0, true), '0 s desde o verde', 'depois de apertar, já é verde');
  const cena = pagina.match(/function desenharCena\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(cena, /var c = CO\.cor\(s, antesDeAbrir\(t, tocando\) \? -0\.01 : t\)/);
});

test('corredor: antes de abrir, cada semáforo aparece como está um instante antes do 1º abrir', () => {
  // Sem coordenação e contra a onda, os outros semáforos apareciam verdes antes de o 1º abrir.
  ['simultaneo', 'ondaVerde', 'contraOnda'].forEach((defasagem) => {
    const r = CO.simularCorredor({ defasagem, semente: 1 });
    const sinais = r.semaforos || r.sinais;
    assert.ok(sinais && sinais.length === 3, defasagem);
    sinais.forEach((sinal, j) => assert.notEqual(CO.cor(sinal, -0.01), 'verde', `${defasagem}, semáforo ${j + 1}`));
  });
});

// ------------------------------------------------------------ fluidez, rodada 2
test('corredor, página: cada quadro só cola o diagrama pronto e traça a linha do tempo', () => {
  const diag = pagina.match(/function desenharDiagrama\(cv, r\) \{[\s\S]*?\n  \}/)[0];
  assert.match(diag, /drawImage\(fundoDoDiagrama\(cv, r, W, H\)/);
  assert.doesNotMatch(diag, /trajetorias\.forEach/, 'as trajetórias são pintadas uma vez, no fundo');
  const fundo = pagina.match(/function fundoDoDiagrama\([\s\S]*?\n  \}/)[0];
  assert.match(fundo, /trajetorias\.forEach/);
  assert.match(fundo, /f\.r === r && f\.W === W && f\.dpr === dpr && f\.tFim === tFim/);
  // o canvas só é recriado quando o tamanho muda
  const aj = pagina.match(/function ajustar\(cv, alt\) \{[\s\S]*?\n  \}/)[0];
  assert.match(aj, /if \(cv\.width !== lw \|\| cv\.height !== lh\)/);
});

test('corredor, página: tocar várias vezes não abre dois laços de animação', () => {
  assert.match(pagina, /function pedirQuadro\(\) \{ if \(!pedido\) pedido = requestAnimationFrame\(quadro\); \}/);
  assert.match(pagina, /function quadro\(agora\) \{\n    pedido = 0;/);
  assert.doesNotMatch(pagina, /requestAnimationFrame\(quadro\);\n  \}\n  \$\('btPrincipal'\)/);
  assert.equal((pagina.match(/requestAnimationFrame\(/g) || []).length, 1, 'um só lugar pede quadro');
});
