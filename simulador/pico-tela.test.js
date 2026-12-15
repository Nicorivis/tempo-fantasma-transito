// Testes das frases da página do pico (simulador/pico.html): tempo por dia e horas a menos por ano.
// Rodar a partir de a raiz do repositório:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const TF = require('./nucleo.js');

const pagina = fs.readFileSync(path.join(__dirname, 'pico.html'), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git
function daPagina(nomes) {
  let fonte = pagina.match(/\n  var num = .*;/)[0];
  for (const n of nomes) {
    const f = pagina.match(new RegExp('\\n  function ' + n + '\\([\\s\\S]*?\\n  \\}'));
    assert.ok(f, 'função ' + n + ' na página');
    fonte += f[0];
  }
  return vm.runInNewContext(fonte + '\n({' + nomes.join(',') + '})');
}
const P = daPagina(['minutos', 'plural', 'quaseNada', 'fraseDoGanho', 'fraseDaFaixa', 'fraseDoAno', 'celulaDoGanho', 'mostrarResumo']);

test('pico, página: nunca mostra 60 minutos', () => {
  assert.equal(P.minutos(119.79), '2 h 0 min');
  assert.equal(P.minutos(59.7), '1 h 0 min');
  assert.equal(P.minutos(59.4), '59 min');
  assert.equal(P.minutos(98.2), '1 h 38 min');
  for (let m = 0; m < 400; m += 0.01) assert.doesNotMatch(P.minutos(m), /\b60 min/, String(m));
});

test('pico, página: ganho menor que 1 hora ou que 1% vira "quase nada"', () => {
  const cheia = 'Quase nada a menos que hoje: com a rua da frente parada, o espaço é que manda.';
  assert.equal(P.fraseDoGanho(1.06, 409, true), cheia);
  assert.equal(P.fraseDoGanho(0.4, 20, false), 'Quase nada a menos que hoje com essas filas.');
  assert.equal(P.fraseDoGanho(-2, 409, true), cheia);
  assert.equal(P.fraseDaFaixa([0.9, 1.2], 1.06, 409), '');
});

test('pico, página: hora e dia no singular e no plural', () => {
  assert.equal(P.fraseDoGanho(1.2, 20, false), '1 hora a menos por ano que hoje (6%).');
  assert.equal(P.fraseDoGanho(15, 250, false), '15 horas a menos por ano que hoje (6%).');
  assert.equal(P.fraseDaFaixa([4, 33.4], 15, 250), 'Conforme o tamanho da fila, de 4 a 33 horas a menos.');
  assert.equal(P.fraseDaFaixa([0.9, 1.2], 1.1, 60), 'Em qualquer uma dessas filas, cerca de 1 hora a menos.');
  assert.equal(P.fraseDoAno(250), '250 horas por ano paradas em semáforo: o mesmo que 31 dias de 8 horas de trabalho.');
  assert.equal(P.fraseDoAno(8.2), '8 horas por ano paradas em semáforo: o mesmo que 1 dia de 8 horas de trabalho.');
  assert.equal(P.fraseDoAno(3.7), '4 horas por ano paradas em semáforo.');
});

test('pico, página: no celular a tabela vira cartões, sem rolar para o lado', () => {
  assert.match(pagina, /@media \(max-width: \d+px\) \{\s*\.placar, \.placar tbody, \.placar tr, \.placar td \{ display: block; \}[\s\S]*?\.placar td::before \{[^}]*content: attr\(data-rotulo\)/);
  // cada célula leva o nome da coluna, tirado do cabeçalho
  assert.match(pagina, /setAttribute\('data-rotulo', rotulos\[k\]\)/);
});

test('pico, página: a tabela e os quadros usam a mesma régua para "quase nada"', () => {
  // rua cheia: 1 hora a menos em 409 é menos de 1%; o quadro diz "quase nada", a tabela também
  assert.equal(P.fraseDoGanho(1.06, 409, true).slice(0, 10), 'Quase nada');
  assert.equal(P.celulaDoGanho(1.06, 409), 'quase nada');
  assert.equal(P.celulaDoGanho(0.4, 20), 'quase nada');
  assert.equal(P.celulaDoGanho(15.2, 250), '15 h');
});

test('pico, página: no celular, mexer nos controles mostra o resultado no pé da tela', () => {
  const cel = 844;
  // controles na tela e quadros abaixo dela: a faixa aparece
  assert.equal(P.mostrarResumo({ top: 300, bottom: 1100 }, { top: 1120 }, cel), true);
  // os números grandes dos quadros já estão na tela: a faixa some
  assert.equal(P.mostrarResumo({ top: -200, bottom: 600 }, { top: 620 }, cel), false);
  // controles fora da tela: a faixa some
  assert.equal(P.mostrarResumo({ top: -900, bottom: -100 }, { top: -80 }, cel), false);
  assert.equal(P.mostrarResumo({ top: 900, bottom: 1700 }, { top: 1720 }, cel), false);
  // no computador os quadros ficam logo abaixo dos controles: a faixa não aparece
  assert.equal(P.mostrarResumo({ top: 420, bottom: 640 }, { top: 653 }, 768), false);
  // a faixa não fala sozinha (os quadros já avisam o leitor de tela) e não ocupa lugar na página
  assert.match(pagina, /<div class="resumo-fixo" id="resumoFixo" aria-hidden="true">/);
  assert.match(pagina, /\.resumo-fixo \{ position: fixed;/);
  for (const id of ['rHoje', 'rProposto', 'rTodos']) assert.match(pagina, new RegExp("\\$\\('" + id + "'\\)\\.textContent = "), id);
});

test('pico, página: em 320 px o nome do número quebra a linha e o número não passa da borda', () => {
  // comum.css deixa .placar td.s sem quebra de linha; no cartão, o nome (td::before) precisa quebrar
  const bloco = /@media \(max-width: 900px\) \{([\s\S]*?)\n  \}/.exec(pagina);
  assert.ok(bloco, 'bloco do celular');
  assert.match(bloco[1], /\.placar td::before \{[^}]*white-space: normal;/);
});

// Roda o script da página com um núcleo de mentira: cada fila sorteada "custa" `custo` ms no relógio.
function abrirPico(custo) {
  const m = { agora: 0, espera: [], sorteios: [], contas: [] };
  function elemento() {
    const e = {
      value: '', textContent: '', innerHTML: '', style: {}, attrs: {},
      classList: { toggle() {} },
      children: Array.from({ length: 7 }, () => ({ textContent: '', setAttribute() {} })),
      setAttribute(k, v) { e.attrs[k] = v; },
      getAttribute(k) { return e.attrs[k]; },
      addEventListener(tipo, fn) { e.ouvinte = fn; },
      appendChild(f) { return f; },
      querySelector() { return elemento(); },
      getBoundingClientRect() { return { top: 0, bottom: 400 }; }
    };
    return e;
  }
  const porId = {};
  for (const x of pagina.matchAll(/\sid="([^"]+)"/g)) porId[x[1]] = elemento();
  for (const id of ['aFrente', 'sinais', 'ciclo']) porId[id].value = new RegExp('id="' + id + '"[^>]*value="(\\d+)"').exec(pagina)[1];
  const botoes = [...pagina.matchAll(/data-rua="([a-z]+)"/g)].map((x) => { const b = elemento(); b.attrs['data-rua'] = x[1]; return b; });
  const documento = {
    getElementById: (id) => porId[id],
    createElement: () => elemento(),
    querySelector: () => elemento(),
    querySelectorAll: (s) => (s === '[data-rua]' ? botoes : [])
  };
  const resultado = { minutosPorDia: 50, horasPorAno: 200, porFila: [{ horasPorAno: 200 }], esperaPorSinal: 90, ciclosMedia: 1.5, carrosPorHora: 900 };
  const nucleo = {
    AVISO: TF.AVISO, PARAMETROS_PADRAO: TF.PARAMETROS_PADRAO,
    sortearFilasDoPico(o) {
      const n = o.sorteios === undefined ? TF.PARAMETROS_PADRAO.pico.sorteios : o.sorteios;
      const base = o.semente === undefined ? 1000 : o.semente;
      m.sorteios.push(o);
      m.agora += n * custo;
      return Array.from({ length: n }, (_, s) => ({ semente: base + s + 1 }));
    },
    tempoNoPicoMedio(o) { m.contas.push(o); return resultado; }
  };
  const codigo = [...pagina.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join('\n');
  // sem MessageChannel: a página cai no setTimeout, que o teste controla
  new Function('window', 'document', 'setTimeout', 'performance', 'addEventListener', 'innerHeight', 'MessageChannel', codigo)(
    { TempoFantasma: nucleo }, documento, (fn, ms) => { m.espera.push(fn); }, { now: () => m.agora }, () => {}, 800, undefined);
  return Object.assign(m, {
    el: (id) => porId[id],
    botao: (rua) => botoes.find((b) => b.attrs['data-rua'] === rua),
    // roda as tarefas adiadas; devolve quanto tempo cada uma prendeu a página
    calcular() {
      const gastos = [];
      while (m.espera.length) {
        const fn = m.espera.shift(); const t0 = m.agora; fn(); gastos.push(m.agora - t0);
        if (m.primeiros === undefined && /por dia/.test(porId.dHoje.innerHTML)) m.primeiros = gastos.length;
      }
      return gastos;
    }
  });
}

test('pico, página: sorteia as filas em pedaços curtos, sem prender a página', () => {
  // 12 ms por fila é um celular lento: nenhum pedaço pode passar de 50 ms
  const p = abrirPico(12);
  const gastos = p.calcular();
  assert.ok(Math.max(...gastos) <= 50, 'maior pedaço: ' + Math.max(...gastos) + ' ms');
  // as filas são as mesmas de antes: sementes 1001 a 1100 em cada cenário, nas duas ruas
  const esperado = Array.from({ length: 100 }, (_, i) => 1001 + i).join();
  p.botao('cheia').ouvinte();
  const porRua = { livre: p.contas.filter((o) => !o.ruaCheia), cheia: p.contas.filter((o) => o.ruaCheia) };
  for (const rua of ['livre', 'cheia']) {
    assert.equal(porRua[rua].length >= 5, true, rua);
    for (const o of porRua[rua].slice(-5)) assert.equal(o.filas.map((f) => f.semente).join(), esperado, rua);
  }
  // os números da rua livre aparecem antes de sortear a rua cheia
  assert.ok(p.primeiros < gastos.length / 2 + 2, p.primeiros + ' de ' + gastos.length);
});

test('pico, página: sortear aos pedaços dá as mesmas filas que sortear tudo de uma vez', () => {
  const op = { cenario: { fracaoAviso: 1 }, ruaCheia: true, N: 30 };
  const tudo = TF.sortearFilasDoPico(Object.assign({ sorteios: 6 }, op));
  const pedacos = [];
  for (let k = 0; k < 6; k++) pedacos.push(...TF.sortearFilasDoPico(Object.assign({ sorteios: 1, semente: 1000 + k }, op)));
  assert.deepEqual(pedacos, tudo);
});
