// Ajusta o lado simulado da câmera a cada fila real do NGSIM (simulador/filas-reais.js).
// Para cada fila, procura a reação ao verde do 1º, a reação ao carro da frente e a aceleração máxima
// que melhor reproduzem o instante em que cada carro cruza a linha. Motorista "médio": sem sorteio de
// reação e sem distração; o que a fila real teve de distração entra no valor ajustado.
// Uso, a partir de a raiz do repositório:  node analises/calibrar_filas_camera.js
// Gera simulador/filas-calibradas.js. Não edite esse arquivo à mão.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const TF = require('../simulador/nucleo.js');

const JANELA = 32; // s de verde simulados, como na câmera (36 s de janela, 4 s antes do verde)
const P = TF.PARAMETROS_PADRAO;
const RAZAO_AVISO = P.aviso.medianaReacao / P.reacao.mediana; // 0,8: o aviso corta a reação ao verde nessa proporção

function parametrosNucleo(c) {
  return {
    reacao: { mediana: c.mediana, medianaSeguidor: c.medianaSeguidor, sigma: 0, sigmaSeguidor: 0 },
    humano: { a: c.a },
    distracao: { fracao: 0 },
    aviso: { medianaReacao: c.mediana * RAZAO_AVISO }
  };
}

function opcoesFila(posicoes, c) {
  return { N: posicoes.length, posicoes: posicoes, verde: JANELA, amarelo: 0, semente: 1, fracaoDistraidos: 0, parametros: parametrosNucleo(c) };
}

// Raiz do erro quadrático médio do instante de cruzar a linha (s). Quem não cruza no modelo conta como JANELA.
function erro(fila, opcoes) {
  const r = TF.simularSemaforo(Object.assign({}, opcoes, { amostrarCada: 0 }));
  let soma = 0, n = 0;
  fila.forEach((c, i) => {
    if (c.cruza === null || c.cruza === undefined || c.cruza > JANELA) return;
    const s = r.carros[i].cruzou === null ? JANELA : r.carros[i].cruzou;
    soma += (s - c.cruza) ** 2; n++;
  });
  return n ? Math.sqrt(soma / n) : Infinity;
}

function grade(de, ate, passo) {
  const v = [];
  for (let x = de; x <= ate + 1e-9; x += passo) v.push(Math.round(x * 100) / 100);
  return v;
}

function calibrarFila(fila) {
  const posicoes = fila.map((c) => -c.d_parado);
  let melhor = null;
  const testar = (m1, m2, a) => {
    const e = erro(fila, opcoesFila(posicoes, { mediana: m1, medianaSeguidor: m2, a: a }));
    if (!melhor || e < melhor.e) melhor = { e: e, mediana: m1, medianaSeguidor: m2, a: a };
  };
  // grosso, depois fino em volta do melhor
  for (const a of [1.0, 1.5, 2.0, 2.5, 3.0, 3.5]) for (const m1 of grade(0.2, 8, 0.4)) for (const m2 of grade(0.2, 2.5, 0.2)) testar(m1, m2, a);
  const g = melhor;
  for (const m1 of grade(Math.max(0.2, g.mediana - 0.4), Math.min(8, g.mediana + 0.4), 0.1))
    for (const m2 of grade(Math.max(0.2, g.medianaSeguidor - 0.2), Math.min(2.5, g.medianaSeguidor + 0.2), 0.05)) testar(m1, m2, g.a);
  // modelo padrão: mesmas posições, motorista médio de PARAMETROS_PADRAO
  const padrao = erro(fila, opcoesFila(posicoes, { mediana: P.reacao.mediana, medianaSeguidor: P.reacao.medianaSeguidor, a: P.humano.a }));
  return {
    mediana: melhor.mediana,
    medianaSeguidor: melhor.medianaSeguidor,
    a: melhor.a,
    erroCalibrado: Math.round(melhor.e * 1000) / 1000,
    erroPadrao: Math.round(padrao * 1000) / 1000
  };
}

function carregarFilasReais() {
  const texto = fs.readFileSync(path.join(__dirname, '..', 'simulador', 'filas-reais.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(texto, ctx);
  return ctx.window.FILAS_REAIS.filas;
}

function principal() {
  const filas = carregarFilasReais();
  const saida = filas.map((f) => Object.assign({ local: f.local, aproximacao: f.aproximacao }, calibrarFila(f.fila)));
  const obj = {
    gerado_por: 'analises/calibrar_filas_camera.js',
    metodo: 'Ajuste por grade (grosso e fino) do instante de cruzar a linha: reação ao verde do 1º, reação ao carro da frente e aceleração máxima. Motorista médio, sem sorteio nem distração. Posições paradas da fila real.',
    marcacao: 'SIMULAÇÃO ajustada a RUA REAL (NGSIM, CC BY-SA 3.0)',
    filas: saida
  };
  const js = '// Gerado por analises/calibrar_filas_camera.js. Não edite à mão. Derivado do NGSIM (USDOT), CC BY-SA 3.0.\n' +
    'window.FILAS_CALIBRADAS = ' + JSON.stringify(obj) + ';\n';
  fs.writeFileSync(path.join(__dirname, '..', 'simulador', 'filas-calibradas.js'), js, 'utf8');
  saida.forEach((f) => console.log(f.aproximacao.padEnd(30), 'verde', f.mediana, 'seguidor', f.medianaSeguidor, 'a', f.a, 'erro', f.erroPadrao, '->', f.erroCalibrado));
}

module.exports = { calibrarFila, carregarFilasReais, parametrosNucleo, opcoesFila, erro, JANELA };
if (require.main === module) principal();
