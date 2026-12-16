// Confere o arquivo de dados escrito à mão docs/dados/reacoes-fortaleza.md:
// os números que saem do simulador vêm depois do AVISO e separados da medição.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');

const ARQUIVO = path.join(__dirname, '..', 'docs', 'dados', 'reacoes-fortaleza.md');
const texto = fs.readFileSync(ARQUIVO, 'utf8').replace(/\r\n/g, '\n');

test('reacoes-fortaleza.md: AVISO do simulador antes dos números simulados', () => {
  const linhaAviso = '> ' + TF.AVISO;
  const posAviso = texto.indexOf(linhaAviso);
  assert.ok(posAviso >= 0, 'falta a linha do AVISO de simulador/nucleo.js');
  for (const numero of ['2,42 s', '1,86 s', '1,81 s']) {
    const pos = texto.indexOf(numero);
    assert.ok(pos >= 0, 'número simulado ' + numero + ' sumiu do arquivo');
    assert.ok(pos > posAviso, numero + ' aparece antes do AVISO');
  }
  assert.ok(
    posAviso < texto.indexOf('## Cuidados antes de usar em tela ou em número'),
    'o AVISO deve vir antes da seção de cuidados'
  );
});

test('reacoes-fortaleza.md: medido na rua e simulação em frases separadas', () => {
  // Cada frase (até o ponto final seguido de espaço ou fim de linha) não mistura
  // o 1,9 s / 1,5 s medido com os números do simulador.
  const frases = texto.split(/(?<=\.)\s+|\n/);
  for (const frase of frases) {
    const temSimulado = /2,42 s|1,86 s|1,81 s/.test(frase);
    const temMedido = /\b1,9 s\b|\b1,5 s\b/.test(frase);
    assert.ok(!(temSimulado && temMedido), 'frase mistura medido e simulado: ' + frase);
  }
  assert.match(texto, /Medido na rua/);
  assert.match(texto, /Simulação \(/);
});

// Tarefa 4b (artigo vivo): os números simulados escritos à mão no arquivo saem do simulador de hoje. Mesma rodada do
// documento: sementes 1 a 200, fila de 60, verde de 30 s (o padrão), reações de Fortaleza; tolerância de 0,05 s.
test('reacoes-fortaleza.md: 2,42 / 1,86 / 1,81 s batem com o simulador', () => {
  assert.match(texto, /Simulação \(sementes 1 a 200, fila de 60, verde de 30 s;/);
  const rodada = (extra) => {
    let largada = 0, intervalo = 0;
    for (let semente = 1; semente <= 200; semente++) {
      const c = TF.simularSemaforo(Object.assign({ semente, N: 60, amostrarCada: 0, reacoes: 'fortaleza' }, extra)).carros;
      largada += c[0].inicio;
      intervalo += (c[9].inicio - c[1].inicio) / 8; // intervalo médio entre as partidas do 2º ao 10º
    }
    return { largada: largada / 200, intervalo: intervalo / 200 };
  };
  const comDistraidos = rodada({}), semDistraidos = rodada({ fracaoDistraidos: 0 });
  const doc = (s) => Number(s.replace(',', '.'));
  const perto = (simulado, escrito, nome) => assert.ok(Math.abs(simulado - doc(escrito)) <= 0.05, `${nome}: simulador ${simulado.toFixed(3)} s, documento ${escrito} s`);
  perto(comDistraidos.largada, '2,42', 'largada do 1º, com distraídos');
  perto(semDistraidos.largada, '1,86', 'largada do 1º, sem distraídos');
  perto(comDistraidos.intervalo, '1,81', 'intervalo do 2º ao 10º, com distraídos');
  perto(semDistraidos.intervalo, '1,81', 'intervalo do 2º ao 10º, sem distraídos');
});
