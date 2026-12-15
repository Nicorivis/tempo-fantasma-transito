// Testes do modelo da freada fantasma na estrada. Rodar da raiz do projeto: node --test simulador/
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('./estrada.js');

function media(cenario, campo, sementes) {
  let soma = 0;
  for (let s = 1; s <= sementes; s++) soma += E.compararComSemEvento(Object.assign({ semente: s }, cenario))[campo];
  return soma / sementes;
}

test('sem o animal, a fila segue sem parar e quase na mesma velocidade', () => {
  const r = E.simularEstrada({ semente: 1, semEvento: true });
  assert.strictEqual(r.paradas, 0);
  assert.ok(r.menorVelocidade > E.PADRAO.vInicial * 0.9, 'menor velocidade ' + r.menorVelocidade);
});

test('a mesma semente dá o mesmo resultado', () => {
  const a = E.simularEstrada({ semente: 5, fracaoAviso: 1 });
  const b = E.simularEstrada({ semente: 5, fracaoAviso: 1 });
  assert.deepStrictEqual(a, b);
});

test('os cenários começam com os carros nos mesmos lugares', () => {
  const h = E.criarEstrada({ semente: 2 });
  const c = E.criarEstrada({ semente: 2, fracaoConectados: 1 });
  assert.deepStrictEqual(h.carros.map(x => x.x), c.carros.map(x => x.x));
});

test('nenhum carro encosta no da frente', () => {
  for (const op of [{}, { fracaoAviso: 1 }, { fracaoConectados: 0.5 }, { fracaoConectados: 1 }]) {
    const s = E.criarEstrada(Object.assign({ semente: 4 }, op));
    let menorEspaco = Infinity;
    while (!s.terminou()) {
      s.passo();
      for (let i = 1; i < s.carros.length; i++) menorEspaco = Math.min(menorEspaco, s.carros[i - 1].x - E.PADRAO.comprimento - s.carros[i].x);
    }
    assert.ok(menorEspaco >= 0.49, JSON.stringify(op) + ' espaço mínimo ' + menorEspaco);
  }
});

test('hoje a freada cresce para trás: alguém fica mais lento que o carro que freou', () => {
  const r = E.simularEstrada({ semente: 1 });
  assert.ok(r.menorVelocidade < E.PADRAO.evento.vMin, 'menor velocidade ' + r.menorVelocidade);
  assert.ok(r.paradas > 0);
});

test('com todos conectados ninguém fica mais lento que o carro que freou', () => {
  for (let s = 1; s <= 10; s++) {
    const r = E.simularEstrada({ semente: s, fracaoConectados: 1 });
    assert.ok(r.menorVelocidade >= E.PADRAO.evento.vMin - 0.05, 'semente ' + s + ': ' + r.menorVelocidade);
  }
});

test('o aviso no celular reduz paradas e atraso em média', () => {
  const pHoje = media({}, 'paradas', 15), pAviso = media({ fracaoAviso: 1 }, 'paradas', 15);
  const aHoje = media({}, 'atrasoTotal', 15), aAviso = media({ fracaoAviso: 1 }, 'atrasoTotal', 15);
  assert.ok(pAviso < pHoje, 'paradas ' + pAviso + ' contra ' + pHoje);
  assert.ok(aAviso < aHoje, 'atraso ' + aAviso + ' contra ' + aHoje);
});

test('todos conectados atrasam menos que hoje', () => {
  assert.ok(media({ fracaoConectados: 1 }, 'atrasoTotal', 10) < media({}, 'atrasoTotal', 10));
});

test('o aviso chega depois da latência da rede, não antes', () => {
  const s = E.criarEstrada({ semente: 1, fracaoAviso: 1 });
  while (s.tFreada === null) s.passo();
  s.passo();
  // o 1º carro é o que freia; o aviso é para os de trás
  const comAviso = s.carros.filter(c => c.tipo === 'aviso' && c.i > 0);
  assert.ok(comAviso.length > 0);
  comAviso.forEach(c => assert.ok(Math.abs(c.avisoEm - (s.tFreada + E.PADRAO.aviso.latencia)) < 1e-9));
});

test('a trava de 0,5 m conta os carros que segurou, e conectados não precisam dela', () => {
  const hoje = E.criarEstrada({ semente: 3 });
  let tocou = 0;
  while (!hoje.terminou()) {
    const antes = hoje.carros.map(c => c.segurado);
    hoje.passo();
    hoje.carros.forEach((c, i) => {
      if (c.segurado && !antes[i]) { tocou++; assert.ok(hoje.carros[i - 1].x - E.PADRAO.comprimento - c.x < 0.51 || c.v <= hoje.carros[i - 1].v + 1e-9, 'carro ' + i); }
    });
  }
  assert.ok(tocou > 0, 'a semente 3 da página tem carro segurado');
  assert.strictEqual(hoje.resultado().segurados, tocou);
  assert.strictEqual(E.simularEstrada({ semente: 3, fracaoConectados: 1 }).segurados, 0);
});

// ------------------------------------------------------------ textos da página estrada.html
const pagina = require('node:fs').readFileSync(require('node:path').join(__dirname, 'estrada.html'), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git

test('estrada, página: o fim da rodada calcula o tempo perdido em partes, sem travar a tela', () => {
  // Cada comparação roda duas simulações inteiras; as duas juntas, num quadro só, travavam o celular.
  const fim = pagina.match(/function terminar\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(fim, /setTimeout/);
  assert.match(fim, /est !== meu/, 'uma rodada nova descarta a conta velha');
  assert.ok(!/compararComSemEvento\(est\.opcoes\.hoje\), ro = E\.compararComSemEvento/.test(fim));
});
const br = (x, c) => x.toFixed(c).replace('.', ',');

test('a página diz quantos carros a trava segura, com os números do modelo', () => {
  const N = 40; // a média de 200 filas dá o mesmo arredondado
  const segurados = op => { let s = 0; for (let k = 1; k <= N; k++) s += E.simularEstrada(Object.assign({ semente: k }, op)).segurados; return s / N; };
  const hoje = Math.round(segurados({})), aviso = Math.round(segurados({ fracaoAviso: 1 }));
  assert.ok(pagina.includes('em média ' + hoje + ' carros por fila hoje e ' + aviso + ' com o aviso'), hoje + ' e ' + aviso);
});

test('a página diz a distância em segundos que o modelo usa', () => {
  const s = E.espacoEquilibrio(E.PADRAO.vInicial, E.PADRAO.humano) / E.PADRAO.vInicial;
  assert.ok(pagina.includes('carros a cerca de ' + br(s, 1) + ' s um do outro'), br(s, 3));
});

test('a página não chama de parados os carros que já voltaram a andar', () => {
  assert.ok(!pagina.includes('10 carros parados'));
  assert.ok(pagina.includes('Hoje: 10 carros já pararam.'));
});

test('o botão de soltar o animal vem logo depois da câmera', () => {
  assert.match(pagina, /<canvas id="cena"[^>]*><\/canvas>\s*<\/div>\s*<div class="controles">\s*<div class="grupo">\s*<button class="principal" id="btPrincipal"/);
});

// ------------------------------------------------------------ revisão Nielsen de 14/12/2026
test('estrada, página: a narração segue contando enquanto a parada anda para trás', () => {
  // Depois dos 10 carros, a rodada durava mais um minuto sem nenhuma frase nova.
  assert.match(pagina, /\[20, 30\]\.forEach/);
  assert.ok(pagina.includes("' carros já pararam. A parada segue voltando pela fila.'"));
  assert.ok(pagina.includes("narrar('Faixa de baixo: o ' + "), 'a faixa com ajuda também conta a 1ª parada');
  assert.ok(pagina.includes("'Hoje: ninguém mais está parado. A fila termina de passar pela câmera; o tempo perdido aparece no fim.'"));
});

test('estrada, página: o placar diz de quantos carros, como a tabela das 200 filas', () => {
  const n = E.PADRAO.N - 1;
  assert.ok(pagina.includes('<th scope="col">Carros que pararam (de ' + n + ')</th>'));
  assert.ok(pagina.includes('Pararam (de ' + n + ')'));
});

test('estrada, página: o tempo perdido no fim não vem em letra miúda', () => {
  assert.doesNotMatch(pagina, /<p class="limites" id="atrasoTexto"/);
  assert.match(pagina, /<p class="resultado" id="atrasoTexto"/);
});

// ------------------------------------------------------------ fluidez, rodada 2
test('estrada, página: trocar a rodada não calcula a comparação do fim na hora do toque', () => {
  // "Outros motoristas", "Recomeçar" e os cenários travavam a tela calculando quatro simulações usadas só no fim.
  const nova = pagina.match(/function novaRodada\(\) \{[\s\S]*?\n  \}/)[0];
  assert.doesNotMatch(nova, /compararComSemEvento/);
  assert.match(nova, /opcoes: \{ hoje: base, outra: outraOp \}/);
  const fim = pagina.match(/function terminar\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(fim, /E\.compararComSemEvento\(meu\.opcoes\.hoje\)[\s\S]*E\.compararComSemEvento\(meu\.opcoes\.outra\)/);
  assert.equal((pagina.match(/compararComSemEvento/g) || []).length, 2, 'só o fim usa a comparação');
});
