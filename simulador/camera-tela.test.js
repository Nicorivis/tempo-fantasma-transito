// Testes da tela "Câmera real" (camera.html): textos, cores e arrumação no celular.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pagina = fs.readFileSync(path.join(__dirname, 'camera.html'), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
const COR = new Function(pagina.match(/\n  var COR = \{[^}]*\};/)[0] + '\nreturn COR;')();

test('câmera: no celular as duas câmeras ficam lado a lado', () => {
  const celular = pagina.match(/@media \(max-width: 700px\) \{ \.palco \{[^}]*\}[^\n]*/)[0];
  assert.match(celular, /\.palco \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/);
  assert.match(celular, /\.lado \{ grid-column: 1 \/ -1;/);
  assert.match(pagina, /matchMedia\('\(max-width: 700px\)'\)\.matches \? ESTREITO : LARGO/);
});

test('câmera: o amarelo não quer dizer duas coisas', () => {
  // "Com ajuda" é amarelo nas barras e na fita; o carro parado não pode ter a mesma cor.
  assert.notEqual(COR.parado.toLowerCase(), COR.com.toLowerCase());
  assert.ok(pagina.includes('<li><i style="border-color:' + COR.parado + ';background:' + COR.parado + '40"></i>parado, freio aceso</li>'));
});

test('câmera: a tela explica a espera somada', () => {
  assert.ok(pagina.includes('Para cada carro, o tempo do verde até ele arrancar; somado para a fila toda.'));
});

test('câmera: velocidade escrita como nas outras telas', () => {
  assert.ok(pagina.includes('>0,5x</button>'));
  assert.ok(!pagina.includes('½x'));
});

test('câmera: a fita usa os nomes das barras, sem cortar o texto', () => {
  assert.ok(!pagina.includes("'Simulado: ' + CEN"));
  assert.ok(pagina.includes("'Simulado com ajuda'"));
});

test('câmera: a página mantém o aviso de simulação', () => {
  assert.ok(pagina.includes('Simulação: carros desenhados por computador. Não mede o trânsito real.'));
  assert.ok(pagina.includes("$('aviso').textContent = simRes.aviso"));
});

// ------------------------------------------------------------ revisão Nielsen, rodada 2
// letraPara(w, naTela): escala da letra no quadro interno de w px que aparece com naTela px de largura.
const letraPara = new Function(pagina.match(/\n  var LARGO = 420, ESTREITO = 260;/)[0] + pagina.match(/\n  function letraPara\(w, naTela\) \{[^\n]*\}/)[0] + '\nreturn letraPara;')();
const naTela = (w, larg) => 11.5 * letraPara(w, larg) * larg / w; // px da letra das etiquetas na tela

test('câmera: as etiquetas dos carros têm pelo menos 10 px na tela, também no celular pequeno', () => {
  // A 320 px cada câmera tem 133 px de largura: as etiquetas ficavam com 7,7 px.
  for (const larg of [120, 133, 150, 168]) assert.ok(naTela(260, larg) >= 10, larg + ' px: ' + naTela(260, larg).toFixed(1));
  assert.ok(letraPara(260, 168) <= 1.4, 'a 390 px quase não muda');
  assert.equal(letraPara(260, 400), 1.3, 'nunca menor que antes no celular');
  assert.equal(letraPara(420, 432), 1, 'no computador, como antes');
  for (const larg of [190, 300, 354]) assert.ok(naTela(420, larg) >= 10, 'câmera larga com ' + larg + ' px');
});

test('câmera: a letra acompanha o tamanho do quadro na tela', () => {
  const medidas = pagina.match(/\n  function medidasDaCamera\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(medidas, /letraPara\(W, cv && cv\.clientWidth\)/);
  assert.match(medidas, /return LETRA !== antes;/);
  // ao girar ou mudar a janela sem cruzar 700 px, a letra também é refeita
  assert.match(pagina, /if \(medidasDaCamera\(\)\) \{ vinheta = fazerVinheta\(\); carregar\(\); return; \}/);
  assert.match(pagina, /function carregar\(\) \{\n    medidasDaCamera\(\);/);
});

test('câmera: com letra grande, o semáforo do quadro não fica embaixo da caixa do nome', () => {
  const sob = pagina.match(/\n  function sobreposicao\([\s\S]*?\n  \}/)[0];
  assert.match(sob, /if \(10 \+ bw > sx - 6\) \{ sx = 10; sy = 10 \+ 40 \* LETRA \+ 6; desceu = true; \}/);
});

test('câmera: no celular deitado, a fila inteira das duas câmeras cabe na altura da tela', () => {
  const deitado = pagina.match(/@media \(max-height: 500px\) and \(min-width: 701px\) \{[^\n]*/);
  assert.ok(deitado, 'regra para tela baixa e larga');
  assert.match(deitado[0], /\.feed canvas \{ width: auto; max-width: 100%; height: calc\(100svh - 110px\); margin: 0 auto; \}/);
  assert.match(deitado[0], /\.feed header small \{ display: none; \}/);
});
