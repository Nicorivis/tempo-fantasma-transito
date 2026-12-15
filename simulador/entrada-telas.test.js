// Telas de entrada (Início, Mapa, cronômetro, página única, versão técnica) e o estilo comum.
// Achados da revisão de usabilidade de 14/12/2026 (Nielsen), um teste por correção.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const J = require('./junto.js');

// regra CSS dentro de um @media com max-width, do jeito que está escrita
function regraNoCelular(css, seletor) {
  const blocos = [...css.matchAll(/@media \(max-width: (\d+)px\)(?:, \(max-height: \d+px\))? \{([\s\S]*?)\n\}/g)];
  for (const b of blocos) {
    const m = new RegExp(seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(b[2]);
    if (m) return { largura: +b[1], corpo: m[1] };
  }
  return null;
}

test('menu do topo: no celular fica numa linha só, que rola de lado, e não empurra a cena para baixo', () => {
  for (const [nome, css] of [['comum.css', ler('comum.css')], ['index.html', ler('index.html')]]) {
    const r = regraNoCelular(css, '.topo');
    assert.ok(r, nome + ': sem regra de .topo para tela estreita');
    assert.ok(r.largura >= 600, nome);
    assert.match(r.corpo, /flex-wrap:\s*nowrap/, nome);
    assert.match(r.corpo, /overflow-x:\s*auto/, nome);
    const a = regraNoCelular(css, '.topo a');
    assert.ok(a && /flex:\s*none/.test(a.corpo), nome + ': link do menu não pode encolher');
  }
});

test('menu do topo: a página aberta sozinha centra o item atual na linha do menu', () => {
  // menu de 300 px com o item atual em 500 a 600 px do começo da linha
  const nav = { scrollLeft: 0, getBoundingClientRect: () => ({ left: 10, width: 300 }) };
  const atual = { getBoundingClientRect: () => ({ left: 510, width: 100 }) };
  J.centrarMenu(nav, atual);
  assert.equal(nav.scrollLeft, 400); // meio do item (560) no meio do menu (160)
  const quieto = { scrollLeft: 0, getBoundingClientRect: () => ({ left: 0, width: 300 }) };
  J.centrarMenu(quieto, null); // página sem item atual: nada muda
  assert.equal(quieto.scrollLeft, 0);
});

test('página única: o cronômetro só abre ao lado depois que a pessoa usou o Medir', () => {
  assert.equal(J.querLado(null, false), false); // primeira visita: a simulação sozinha
  assert.equal(J.querLado(null, true), true); // abriu o Medir: volta junto da simulação
  assert.equal(J.querLado('sim', false), true); // escolheu antes, vale de novo
  assert.equal(J.querLado('nao', true), false);
  const tudo = ler('tudo.html');
  assert.match(tudo, /J\.querLado\(/);
  assert.ok(!/querLado = localStorage\.getItem\(CHAVE\) !== 'nao'/.test(tudo), 'não abre mais ao lado por padrão');
});

test('cronômetro: botão Apagar com 44 px de altura, como os outros', () => {
  const crono = ler('cronometro.html');
  const m = /td button \{([^}]*)\}/.exec(crono);
  assert.ok(m);
  const altura = /min-height:\s*(\d+)px/.exec(m[1]);
  assert.ok(altura && +altura[1] >= 44, 'Apagar com ' + (altura && altura[1]) + ' px');
});

test('cronômetro: o campo do clima não se chama "Tempo", que se confunde com o relógio', () => {
  const crono = ler('cronometro.html');
  assert.match(crono, /<label for="clima">Clima<\/label>/);
});

test('cronômetro: diz que o ciclo foi guardado e mostra a lista vazia', () => {
  const crono = ler('cronometro.html');
  assert.match(crono, /' guardado\. Espere o verde\.'/);
  assert.match(crono, /Nenhum ciclo medido ainda/);
});

test('Início: não promete carro que dirige sozinho e não usa milhas', () => {
  const inicio = ler('inicio.html');
  assert.ok(!/define o destino/.test(inicio), 'o ACC só cuida da velocidade e da distância');
  assert.match(inicio, /continua dirigindo/);
  for (const m of inicio.matchAll(/\d+ mph/g)) {
    assert.match(inicio.slice(m.index, m.index + 40), /km\/h/, m[0] + ' sem km/h ao lado');
  }
  assert.ok(!/docs\/ESTUDO\.md/.test(inicio), 'visitante não sabe abrir caminho de arquivo');
});

test('telas de entrada: todas mantêm o aviso de simulação', () => {
  const AVISO = require('./nucleo.js').AVISO;
  for (const p of ['inicio.html', 'mapa.html', 'tudo.html']) assert.ok(ler(p).includes(AVISO), p);
  assert.match(ler('index.html'), /TF\.AVISO/);
});

test('versão técnica: fila nova, ainda parada, não oferece "Continuar"', () => {
  const tec = ler('index.html');
  const montar = /function montar\(\) \{([\s\S]*?)\n  \}/.exec(tec);
  assert.ok(montar);
  assert.match(montar[1], /pararSemaforo\(\);[\s\S]*btPausar'\)\.textContent = 'Pausar'[\s\S]*btPausar'\)\.disabled = true/);
});

test('cronômetro: apagar um ciclo ou trocar o local tira a frase "Ciclo N guardado"', () => {
  const crono = ler('cronometro.html');
  assert.match(crono, /ciclos\.splice\(onde, 1\);\s*guardou = 0; guardar\(\); pintar\(\); resumir\(\);/);
  assert.match(crono, /\['cruzamento', 'clima'\]\.forEach\(function \(id\) \{ \$\(id\)\.addEventListener\('change', function \(\) \{ guardou = 0; reler\(\);/);
});

test('menu do topo: com o celular deitado também fica numa linha só', () => {
  const comum = ler('comum.css');
  assert.match(comum, /@media \(max-width: 600px\), \(max-height: 500px\) \{\s*\.topo \{ flex-wrap: nowrap;/);
  const tec = ler('index.html');
  const deitado = /@media \(max-height: 500px\) \{([\s\S]*?)\n\}/.exec(tec);
  assert.ok(deitado, 'index.html: sem bloco para tela baixa');
  assert.match(deitado[1], /\.topo \{[^}]*flex-wrap:\s*nowrap[^}]*overflow-x:\s*auto/);
  assert.match(deitado[1], /\.topo a \{[^}]*flex:\s*none/);
});

test('versão técnica: com o anel rodando, o mapa de calor é refeito no máximo 2 vezes por segundo', () => {
  const tec = ler('index.html');
  const quadro = /function quadro\(agora\) \{([\s\S]*?)\n  \}/.exec(tec);
  assert.ok(quadro);
  assert.ok(!/avancarAnel\(m\); desenharAnel\(\);/.test(quadro[1]), 'cada quadro refazia o mapa de calor');
  assert.match(quadro[1], /desenharAnel\(!calor\)/);
  assert.match(quadro[1], /agora - ultimoCalor > 500/);
  // parado, passo a passo ou ao mudar o tamanho: desenha tudo
  assert.match(tec, /function desenharAnel\(semCalor\) \{[\s\S]*?if \(!semCalor\) desenharCalor\(\);/);
});

test('telas com narração: o botão de tocar e pausar fica acima da lista, que cresce sem empurrá-lo', () => {
  for (const [p, bt] of [['cruzamento.html', 'btPrincipal'], ['estrada.html', 'btPrincipal'], ['corredor.html', 'btPrincipal'], ['duas-vias.html', 'btTocar']]) {
    const h = ler(p), b = h.indexOf('id="' + bt + '"'), n = h.indexOf('<ol id="narracao"');
    assert.ok(b > 0 && n > 0 && b < n, p);
  }
});
