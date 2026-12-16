// Testes do texto e da ligação da tela "Na avenida" com o resto do simulador.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = (n) => fs.readFileSync(path.join(__dirname, n), 'utf8');
const html = ler('avenida.html');

test('avenida: aviso de simulação, sem rede, e os arquivos na ordem certa', () => {
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes('id="aviso"') && html.includes('AV.AVISO'));
  const ordem = ['nucleo.js', 'corredor.js', 'avenida.js', 'avenida-resultados.js'].map((n) => html.indexOf(`<script src="${n}">`));
  ordem.forEach((p, i) => assert.ok(p > 0 && (i === 0 || p > ordem[i - 1])));
});

test('avenida: um controle para cada problema, a ajuda e o movimento', () => {
  ['faixa', 'baia', 'nao'].forEach((v) => assert.ok(html.includes(`data-onibus="${v}"`), v));
  ['amarelo', 'trocas', 'laterais', 'distraidos'].forEach((v) => assert.ok(html.includes(`id="p-${v}"`), v));
  ['aviso', 'conectados'].forEach((v) => assert.ok(html.includes(`data-ajuda="${v}"`), v));
  assert.ok(/id="movimento"[^>]*min="300"[^>]*max="700"/.test(html));
  assert.ok(/id="quantos"[^>]*min="0"[^>]*max="100"/.test(html));
});

test('avenida: os números do momento dizem que são só deste dia', () => {
  assert.ok(html.includes('Só deste dia'));
});

test('avenida: nenhum texto manda o motorista andar', () => {
  assert.ok(!/acelere|avance|pode ir|siga em frente/i.test(html));
});

test('avenida: está no menu da página única, nas rotas, no mapa e no menu de cada página', () => {
  assert.equal(require('./junto.js').ROTAS.avenida, 'avenida.html');
  assert.ok(ler('tudo.html').includes('href="#avenida" data-pagina="avenida.html"'));
  fs.readdirSync(__dirname).filter((n) => n.endsWith('.html') && n !== 'tudo.html').forEach((n) => {
    if (ler(n).includes('href="corredor.html"')) assert.ok(ler(n).includes('href="avenida.html"'), n);
  });
});

// Revisão de usabilidade (Nielsen) de 14/12/2026.
// Só os itens da legenda dos carros (o resumo em três linhas, no topo, também tem <li> com 'aviso').
const legenda = (texto) => ((html.split('<ul class="legenda"')[1] || '').split('</ul>')[0].match(/<li>[^\n]*<\/li>/g) || []).find((l) => l.includes(texto)) || '';

test('avenida: cores dos carros iguais às outras telas (aviso violeta, conectado ciano, distraído no celular)', () => {
  assert.match(legenda('aviso'), /#9B7BFF/);
  assert.match(legenda('Conectado'), /#2BC0D6/);
  assert.match(legenda('Distraído'), /#8FD3FF/);
  assert.doesNotMatch(legenda('Distraído'), /#9B7BFF|#6E46F0/);
  assert.ok(html.includes("v.tipo === 'aviso' ? '#9B7BFF'"));
  assert.ok(!html.includes('#6E46F0') && !/'aviso' \? '#F2B705'/.test(html));
});

test('avenida: a palavra "Ajuda" só fala da ajuda ao motorista', () => {
  assert.ok(!html.includes('Ajuda: sem isso'));
});

test('avenida: a tabela explica o "entre" e não rola de lado no celular', () => {
  assert.match(html, /"Entre" é a faixa onde a média/);
  assert.match(html, /@media \(max-width: 400px\)[^}]*\.custos td b \{ white-space: normal/);
});

test('avenida: dá para voltar ao dia comum e saber que o dia recomeçou', () => {
  assert.match(html, /id="btPadrao"[^>]*>Voltar às escolhas comuns</);
  assert.match(html, /id="mudou" role="status"/);
  assert.match(html, /id="btVer"[^>]*>Ver a avenida</);
});

test('avenida: o relógio diz quanto do dia já passou e o botão não engana no fim', () => {
  assert.ok(html.includes("' de ' + Math.round(hoje.opcoes.medido / 60) + ' min medidos neste dia.'"));
  assert.ok(html.includes("'Ver de novo'"));
});

test('avenida: diz como mudar de trecho (miniatura e arrastar)', () => {
  assert.match(html, /A faixa fina embaixo é a avenida inteira/);
});

test('avenida: no celular, os números deste dia vêm logo depois da avenida', () => {
  assert.match(html, /<div class="ao-vivo">\s*<table class="placar">/);
  assert.match(html, /@media \(max-width: 820px\) \{ \.ao-vivo \{ order: -1;/);
});

test('avenida: o relógio diz qual dia é e avisa que poucos minutos ainda enganam', () => {
  assert.ok(html.includes("'Dia ' + cfg.semente + ': '"));
  assert.match(html, /Com poucos minutos, poucos carros terminaram: os números ainda mudam muito\./);
});

test('avenida: diz de quem é a passagem no vermelho e por que "Os números" mostra outro valor', () => {
  assert.ok(html.includes("'Mas, com isso, as passagens no vermelho '"));
  assert.match(html, /A tela Os números sorteou outros 20 dias/);
});

// Segunda rodada da revisão (14/12/2026).
test('avenida: o botão de voltar não se confunde com "Outro dia" e sempre responde', () => {
  assert.match(html, /id="btPadrao"[^>]*>Voltar às escolhas comuns</);
  assert.ok(!html.includes('Voltar ao dia comum'));
  // Quando as escolhas já são as comuns, nada recomeça, mas a tela diz isso.
  assert.ok(html.includes('Nada mudou: as escolhas já são as comuns. Para sortear outros carros, use "Outro dia".'));
  assert.ok(html.includes("if (!igual) preparar('Pronto: o dia comum recomeçou, como na tabela lá em cima.');"));
});

test('avenida: a passagem no vermelho deste dia é a cada mil, como na tabela de cima', () => {
  assert.ok(html.includes("['Passagens no vermelho, a cada mil', 'vermelhoPorMil', 1, '']"));
  assert.ok(html.includes('vermelhoPorMil: r.vermelhoPorMil'));
  assert.ok(!html.includes("'Passaram no vermelho'"));
});

test('avenida: explica por que as ruas laterais aparecem encurtando a viagem', () => {
  assert.ok(html.includes("l.chave === 'laterais' && l.claro && l.dif < 0"));
  assert.ok(html.includes('Parece estranho, mas no modelo as ruas laterais encurtam um pouco a viagem. Ainda não conferimos por quê.'));
});
