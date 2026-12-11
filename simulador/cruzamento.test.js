// Testes do cruzamento com duas vias: a fila da via A sai no verde e um carro da via B
// pode ter avançado o vermelho. Mede a folga na área onde as duas vias se cruzam.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TF = require('./nucleo.js');

const P = TF.PARAMETROS_PADRAO;

test('cruzamento: parâmetros padrão existem e vêm do MBST e da nota 23', () => {
  const C = P.cruzamento;
  assert.equal(C.vermelhoGeral, 2);
  assert.ok(C.mediaAvanco > 0.6 && C.mediaAvanco < 0.8, 'exponencial com 94% nos 2 primeiros segundos');
  // 94% dos avanços nos 2 primeiros segundos do vermelho (nota 23, SÓ TRECHO)
  assert.ok(Math.abs(1 - Math.exp(-2 / C.mediaAvanco) - 0.94) < 0.002);
  assert.equal(C.limiteConflito, 1.5);
});

test('cruzamento: resultado traz aviso, janelas da área de conflito e probabilidade entre 0 e 1', () => {
  const r = TF.simularCruzamento({ semente: 3 });
  assert.equal(r.aviso, TF.AVISO);
  assert.ok(r.primeiro.entra > 0 && r.primeiro.sai > r.primeiro.entra);
  assert.ok(r.avanco.entraDepoisDoInicio > 0 && r.avanco.saiDepoisDoInicio > r.avanco.entraDepoisDoInicio);
  assert.ok(r.probConflito >= 0 && r.probConflito <= 1);
  assert.ok(r.cruzaram > 5);
});

test('cruzamento: janela do carro que avança segue a geometria', () => {
  const C = P.cruzamento;
  const r = TF.simularCruzamento({ semente: 1 });
  const v = C.velocidadeAvanco;
  assert.ok(Math.abs(r.avanco.entraDepoisDoInicio - C.distanciaB / v) < 1e-9);
  assert.ok(Math.abs(r.avanco.saiDepoisDoInicio - (C.distanciaB + C.larguraFaixaA + P.geometria.comprimento) / v) < 1e-9);
});

test('cruzamento: avanço num instante fixo bem antes do verde não dá conflito; bem tarde dá', () => {
  const cedo = TF.simularCruzamento({ semente: 2, avancoEm: 0 });
  assert.equal(cedo.conflito, false);
  const tarde = TF.simularCruzamento({ semente: 2 });
  const u = tarde.primeiro.entra + P.cruzamento.vermelhoGeral - tarde.avanco.entraDepoisDoInicio;
  const r = TF.simularCruzamento({ semente: 2, avancoEm: u });
  assert.equal(r.conflito, true);
  assert.ok(r.pet < P.cruzamento.limiteConflito);
});

test('cruzamento: probabilidade bate com a conta da exponencial', () => {
  const C = P.cruzamento;
  const r = TF.simularCruzamento({ semente: 5 });
  const v = C.velocidadeAvanco, L = P.geometria.comprimento, lim = C.limiteConflito;
  const u1 = Math.max(0, r.primeiro.entra - lim + C.vermelhoGeral - (C.distanciaB + C.larguraFaixaA + L) / v);
  const u2 = Math.max(0, r.primeiro.sai + lim + C.vermelhoGeral - C.distanciaB / v);
  const esperado = Math.exp(-u1 / C.mediaAvanco) - Math.exp(-u2 / C.mediaAvanco);
  assert.ok(Math.abs(r.probConflito - esperado) < 1e-12);
});

test('cruzamento: 1º carro conectado chega antes à área e aumenta o risco; sem ajuda no 1º volta ao de hoje', () => {
  let hoje = 0, con = 0, conSem = 0, tHoje = 0, tCon = 0;
  for (let s = 1; s <= 40; s++) {
    const a = TF.simularCruzamento({ semente: s, fracaoDistraidos: 0 });
    const b = TF.simularCruzamento({ semente: s, fracaoDistraidos: 0, fracaoConectados: 1 });
    const c = TF.simularCruzamento({ semente: s, fracaoDistraidos: 0, fracaoConectados: 1, primeiroSemAjuda: true });
    hoje += a.probConflito; con += b.probConflito; conSem += c.probConflito;
    tHoje += a.primeiro.entra; tCon += b.primeiro.entra;
  }
  assert.ok(tCon < tHoje - 0.5, 'conectado entra na área mais cedo');
  assert.ok(con > hoje * 1.5, 'mais risco com o 1º conectado');
  assert.ok(Math.abs(conSem - hoje) / hoje < 0.05, 'o 1º sem ajuda repõe a folga de hoje');
});

// Achado de 11/12/2026: quase todo o ganho do aviso vem do 1º carro (o aviso o tira do celular).
// Deixar o 1º sem aviso devolve a folga, mas perde a maior parte do ganho.
function medias(opcoes, n) {
  let p = 0, c = 0;
  for (let s = 1; s <= n; s++) {
    const r = TF.simularCruzamento(Object.assign({ semente: s }, opcoes));
    p += r.probConflito; c += r.cruzaram;
  }
  return { p: p / n, c: c / n };
}

test('cruzamento: 1º sem aviso perde a maior parte do ganho do aviso', () => {
  const hoje = medias({}, 60), aviso = medias({ fracaoAviso: 1 }, 60), sem1 = medias({ fracaoAviso: 1, primeiroSemAjuda: true }, 60);
  assert.ok(aviso.c > hoje.c);
  assert.ok((sem1.c - hoje.c) / (aviso.c - hoje.c) < 0.5);
});

test('cruzamento: espera mínima de 1,5 s no 1º mantém o ganho dos conectados sem aumentar o risco', () => {
  const hoje = medias({}, 60), todos = medias({ fracaoConectados: 1 }, 60);
  const espera = medias({ fracaoConectados: 1, esperaMinimaPrimeiro: 1.5 }, 60);
  assert.ok(todos.p > hoje.p * 2);
  assert.ok(espera.p <= hoje.p);
  assert.ok(Math.abs(espera.c - todos.c) < 0.1);
});

test('cruzamento: esperaMinimaPrimeiro não atrasa o humano sem ajuda', () => {
  const a = TF.simularSemaforo({ semente: 4, amostrarCada: 0 });
  const b = TF.simularSemaforo({ semente: 4, amostrarCada: 0, esperaMinimaPrimeiro: 5 });
  assert.deepEqual(a.carros.map((c) => c.inicio), b.carros.map((c) => c.inicio));
});

test('cruzamento: primeiroSemAjuda não muda o motorista nem o tipo dos outros', () => {
  const a = TF.simularSemaforo({ semente: 9, fracaoAviso: 1, amostrarCada: 0 });
  const b = TF.simularSemaforo({ semente: 9, fracaoAviso: 1, amostrarCada: 0, primeiroSemAjuda: true });
  assert.equal(b.carros[0].tipo, 'humano');
  assert.equal(a.carros[0].zReacao, b.carros[0].zReacao);
  for (let i = 1; i < a.carros.length; i++) assert.equal(a.carros[i].tipo, b.carros[i].tipo);
});
