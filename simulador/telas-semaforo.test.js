// Testes das telas "No semáforo" (cruzamento.html) e "No cruzamento" (duas-vias.html).
// O código de cada página roda aqui com uma tela de mentira: relógio, quadros, textos e desenhos ficam sob controle.
// Rodar a partir da raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TF = require('./nucleo.js');

const ler = (nome) => fs.readFileSync(path.join(__dirname, nome), 'utf8').replace(/\r\n/g, '\n'); // sem depender do fim de linha do Git

// ------------------------------------------------------------ tela de mentira
function abrir(pagina, { largura = 1280, sorteio = null, custo = 0, busca = '' } = {}) {
  const html = ler(pagina);
  const m = { agora: 1000, quadros: [], espera: [], narrado: [], desenho: [], rolou: [], custos: 0 };

  function elemento(id) {
    let texto = '';
    const e = {
      id, filhos: [], dataset: {}, style: {}, ouvintes: {}, attrs: {}, value: '', width: 300, height: 150,
      clientWidth: largura, className: '',
      retangulo: { top: 0, bottom: 400 },
      get textContent() { return e.filhos.length ? e.filhos.map((f) => f.textContent).join('') : texto; },
      set textContent(t) { texto = String(t); e.filhos = []; if (id === 'narracaoViva') m.narrado.push(texto); },
      get innerHTML() { return texto; },
      set innerHTML(t) { texto = String(t); e.filhos = []; },
      get firstChild() { return e.filhos[0] || (e.filhos[0] = elemento()); },
      get tBodies() { return [e.corpo || (e.corpo = elemento())]; },
      appendChild(f) { e.filhos.push(f); return f; },
      append(...fs) { fs.forEach((f) => e.filhos.push(typeof f === 'string' ? { textContent: f } : f)); },
      insertRow() { return e.appendChild(elemento()); },
      insertCell() { return e.appendChild(elemento()); },
      setAttribute(k, v) { e.attrs[k] = v; },
      addEventListener(tipo, fn) { (e.ouvintes[tipo] = e.ouvintes[tipo] || []).push(fn); },
      disparar(tipo) { (e.ouvintes[tipo] || []).forEach((fn) => fn({ target: e, preventDefault() {} })); },
      getBoundingClientRect() { return e.retangulo; },
      scrollIntoView(op) { m.rolou.push({ id, ...op }); },
      getContext() { return contexto; }
    };
    return e;
  }

  // caneta: guarda cada desenho com a cor e a posição do momento
  const caneta = { pos: [0, 0] };
  const contexto = new Proxy(caneta, {
    get(alvo, k) {
      if (k === 'measureText') return (t) => ({ width: t.length * 7 });
      if (k === 'translate') return (x, y) => { alvo.pos = [x, y]; };
      if (k in alvo) return alvo[k];
      return (...a) => { m.desenho.push({ op: k, a, pos: alvo.pos, traco: alvo.strokeStyle, tinta: alvo.fillStyle }); };
    }
  });

  const porId = {};
  const pai = elemento('pai');
  for (const x of html.matchAll(/\sid="([^"]+)"/g)) { porId[x[1]] = elemento(x[1]); porId[x[1]].parentElement = pai; }
  const botoes = [...html.matchAll(/<button type="button" data-([a-z]+)="([^"]*)"/g)].map((x) => {
    const b = elemento(); b.dataset[x[1]] = x[2]; return b;
  });
  const documento = elemento('documento');
  Object.assign(documento, {
    body: elemento('body'),
    getElementById: (id) => porId[id],
    createElement: () => elemento(),
    createTextNode: (t) => ({ textContent: t }),
    querySelectorAll: (s) => { const a = /^\[data-([a-z]+)\]$/.exec(s); return a ? botoes.filter((b) => a[1] in b.dataset) : []; }
  });

  // núcleo com custo de tempo por simulação, para medir o tamanho de cada lote
  const nucleo = { ...TF };
  m.simulados = []; m.criados = []; // opções de cada simulação: para os testes dos controles
  for (const f of ['simularSemaforo', 'simularCruzamento']) {
    nucleo[f] = (o) => { m.custos++; m.agora += custo; m.simulados.push(o); return TF[f](o); };
  }
  nucleo.criarSemaforo = (o) => { m.criados.push(o); return TF.criarSemaforo(o); };
  const matematica = Object.create(Math, { random: { value: () => (sorteio === null ? 0.5 : (sorteio - 1 + 0.5) / 100000) } });

  const quadro = (fn) => { m.quadros.push(fn); return m.quadros.length; };
  const esperar = (fn, ms) => { m.espera.push({ fn, ms }); return m.espera.length; };
  const largar = (n) => { if (m.espera[n - 1]) m.espera[n - 1].fn = null; };
  const local = { search: busca, hash: '', href: 'http://teste/' + pagina };
  const janela = { TempoFantasma: nucleo, devicePixelRatio: 1, innerHeight: 800, innerWidth: largura, addEventListener() {} };
  const codigo = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join('\n');
  new Function('window', 'document', 'location', 'history', 'performance', 'Math', 'requestAnimationFrame', 'setTimeout', 'clearTimeout', 'getComputedStyle', 'innerHeight', codigo)(
    janela, documento, local, { replaceState() {} }, { now: () => m.agora }, matematica, quadro, esperar, largar,
    () => ({ getPropertyValue: () => 'monospace' }), 800);

  return Object.assign(m, {
    el: (id) => porId[id],
    clicar: (id) => porId[id].disparar('click'),
    escolher: (attr, valor) => botoes.find((b) => b.dataset[attr] === valor).disparar('click'),
    ajustar: (id, valor) => { porId[id].value = String(valor); porId[id].disparar('change'); },
    // passa o tempo em quadros de 50 ms; `ver` recebe o que foi desenhado em cada quadro
    passar(segundos, ver) {
      for (let i = 0; i < Math.round(segundos / 0.05); i++) {
        m.agora += 50;
        const fila = m.quadros; m.quadros = []; m.desenho = [];
        fila.forEach((fn) => fn(m.agora));
        if (ver) ver(m.desenho);
      }
    },
    // roda os cálculos que a página adiou, até acabar
    calcular(cada) {
      for (let i = 0; i < m.espera.length; i++) {
        const { fn, ms } = m.espera[i];
        if (!fn) continue;
        const t0 = m.agora, n0 = m.custos;
        fn();
        if (cada) cada({ ms, gasto: m.agora - t0, filas: m.custos - n0 });
      }
      m.espera = [];
    }
  });
}
const numero = (t) => Number(t.replace(',', '.'));
const relogio = (desenho) => {
  const t = desenho.map((d) => d.op === 'fillText' && /^Simulação\s+(\d+):([\d,]+)$/.exec(d.a[0])).find(Boolean);
  return t ? Number(t[1]) * 60 + numero(t[2]) : null;
};

// ------------------------------------------------------------ No semáforo: o que a tela diz
test('semáforo: a narração só culpa o celular quando ele atrasou mesmo', () => {
  for (const semente of [null, 38258, 11, 222, 3333]) {
    const p = abrir('cruzamento.html', { sorteio: semente });
    if (semente !== null) p.clicar('btOutros');
    p.clicar('btPrincipal');
    p.passar(40);
    const sim = TF.simularSemaforo({ semente: semente || 7, N: 20, verde: 30, fracaoDistraidos: 0.17 });
    const frases = p.narrado.map((t) => /Hoje, o (\d+)º carro estava no celular/.exec(t)).filter(Boolean).map((x) => Number(x[1]));
    assert.ok(frases.length <= 2);
    for (const n of frases) {
      const c = sim.carros[n - 1], frente = sim.carros[n - 2];
      assert.ok(c.olhaEm > frente.inicio, `semente ${semente}: o ${n}º já olhava a rua quando o da frente andou`);
    }
    if (semente === null) assert.deepEqual(frases, [3], 'na fila padrão só o 3º perdeu tempo no celular');
  }
});

test('semáforo: pausar antes do verde não acende o verde', () => {
  const p = abrir('cruzamento.html');
  p.clicar('btPrincipal'); p.passar(0.7); p.clicar('btPrincipal');
  let visto = [];
  p.passar(0.1, (d) => { visto = visto.concat(d); });
  assert.equal(p.el('sinalTexto').textContent, 'Vermelho: o cruzamento esvazia (pausado)');
  assert.equal(p.el('sinal').dataset.cor, 'vermelho');
  assert.equal(p.el('tHoje').textContent, 'parado');
  assert.ok(visto.length > 0);
  assert.ok(!visto.some((d) => d.tinta === '#34D27B'), 'luz verde acesa na cena');
  assert.ok(!visto.some((d) => d.op === 'stroke' && /^rgba\(155,123,255/.test(d.traco)), 'onda do aviso antes do verde');
  // continua de onde parou, e a pausa durante o verde segue igual
  p.clicar('btPrincipal'); p.passar(4); p.clicar('btPrincipal'); p.passar(0.1);
  assert.match(p.el('sinalTexto').textContent, /^Verde: faltam \d+ s \(pausado\)$/);
  assert.equal(p.el('tHoje').textContent, 'ainda parado');
});

test('semáforo: os textos contam verde e amarelo, como o modelo', () => {
  const p = abrir('cruzamento.html');
  p.clicar('btPrincipal'); p.passar(40);
  assert.ok(p.narrado.some((t) => /Amarelo: faltam 3 s\. Quem não passar a linha antes do vermelho fica para o próximo verde\./.test(t)));
  assert.ok(p.narrado.some((t) => /O sinal fechou\. Hoje passaram \d+ carros/.test(t)));
  const html = ler('cruzamento.html');
  assert.match(html, /<th scope="col">Passaram \(verde \+ amarelo\)<\/th>/);
  assert.doesNotMatch(html, /Passaram no verde|Fim do verde|vai parar/);
});

test('semáforo: a diferença do 10º carro fecha com os dois tempos mostrados', () => {
  let conferidas = 0;
  for (const semente of [38258, 77, 1234]) for (const cenario of ['aviso', 'metade', 'todos']) {
    const p = abrir('cruzamento.html', { sorteio: semente });
    p.escolher('cenario', cenario); p.escolher('rua', 'cheia'); p.clicar('btOutros');
    p.clicar('btPrincipal'); p.passar(40);
    const f = p.narrado.map((t) => /10º carro de hoje só saiu aos ([\d,]+) s\. .*saiu aos ([\d,]+) s(?:, ([\d,]+) s antes)?\.$/.exec(t)).find(Boolean);
    if (!f) continue;
    conferidas++;
    const conta = (numero(f[1]) - numero(f[2])).toFixed(1);
    if (f[3]) assert.equal(numero(f[3]).toFixed(1), conta, f[0]); else assert.ok(Number(conta) <= 0, f[0]);
  }
  assert.ok(conferidas >= 8, `só ${conferidas} rodadas com a frase`);
});

test('semáforo: quando a fila acaba antes de fechar, a tela avisa que a diferença podia ser maior', () => {
  const p = abrir('cruzamento.html');
  p.escolher('cenario', 'todos'); p.ajustar('verde', 60);
  p.clicar('btPrincipal'); p.passar(70);
  const fim = p.narrado.find((t) => /O sinal fechou/.test(t));
  assert.match(fim, /A fila de 20 carros acabou antes de o sinal fechar; com mais carros esperando, a diferença poderia ser maior\.$/);
  assert.doesNotMatch(fim, /não mudou o número/);
  p.calcular();
  assert.match(p.el('sorteiosTexto').textContent, /^Atenção: em \d+ das 200 filas, os 20 carros passaram antes de o sinal fechar\./);

  const padrao = abrir('cruzamento.html');
  padrao.clicar('btPrincipal'); padrao.passar(40); padrao.calcular();
  assert.ok(!padrao.narrado.some((t) => /acabou antes/.test(t)));
  assert.match(padrao.el('sorteiosTexto').textContent, /^Em 200 filas com motoristas sorteados/);
});

// ------------------------------------------------------------ No semáforo: o que a cena desenha
test('semáforo: o aviso atrasado toca uma vez, na hora em que chega', () => {
  const ondas = (atraso) => {
    const p = abrir('cruzamento.html');
    if (atraso) p.escolher('atraso', atraso);
    p.clicar('btPrincipal');
    const t = [];
    p.passar(20, (d) => { if (d.some((x) => x.op === 'stroke' && /^rgba\(155,123,255/.test(x.traco))) t.push(relogio(d)); });
    return t;
  };
  const tarde = ondas('2');
  assert.ok(tarde.length > 0, 'o aviso precisa aparecer');
  assert.ok(Math.min(...tarde) >= 2 && Math.max(...tarde) <= 3, `onda de ${Math.min(...tarde)} a ${Math.max(...tarde)} s`);
  const naHora = ondas('');
  assert.ok(Math.min(...naHora) < 0.2 && Math.max(...naHora) > 5, 'na hora, o aviso acompanha a fila');
});

test('semáforo: a caixa do semáforo fica na esquina, sem cobrir a fila nem a outra rua', () => {
  for (const largura of [1280, 700, 390, 360]) {
    const p = abrir('cruzamento.html', { largura });
    let caixa = null;
    p.passar(0.05, (d) => { caixa = d.find((x) => x.op === 'fillRect' && x.tinta === '#111417'); });
    const deitado = largura >= 640;
    const uMin = !deitado ? -78 : largura >= 1150 ? -128 : -100, uMax = deitado ? 32 : 27;
    const altura = parseFloat(p.el('cena').style.height);
    const s = (deitado ? largura : altura) / (uMax - uMin);
    const frente = (deitado ? caixa.pos[0] : altura - caixa.pos[1]) / s + uMin;
    const tras = frente + caixa.a[0] / s;
    assert.ok(tras > 0, `${largura}px: a caixa começa a ${tras.toFixed(1)} m, em cima da fila`);
    assert.ok(frente < 6, `${largura}px: a caixa termina a ${frente.toFixed(1)} m, em cima da outra rua`);
  }
});

// ------------------------------------------------------------ lugar dos botões
test('semáforo: os botões principais ficam logo abaixo da cena e a lista do lado tem altura fixa', () => {
  const html = ler('cruzamento.html');
  const bloco = /<canvas id="cena"[\s\S]*?<\/canvas>\s*<\/div>\s*<div class="controles" id="comandos">([\s\S]*?)<\/div>\s*<\/div>/.exec(html);
  assert.ok(bloco, 'grupo principal logo depois da cena');
  for (const id of ['btPrincipal', 'btRecomecar', 'btOutros']) assert.ok(bloco[1].includes(`id="${id}"`), id);
  assert.match(html, /<ol id="narracao" tabindex="0" aria-label="[^"]+" style="height: 16em; overflow-y: auto">/);
});

test('cruzamento: os botões principais ficam logo acima das duas cenas', () => {
  const bloco = /<div class="controles" id="comandos">([\s\S]*?)<\/div>\s*<\/div>\s*<div class="dupla">/.exec(ler('duas-vias.html'));
  assert.ok(bloco, 'grupo principal logo antes das cenas');
  for (const id of ['btTocar', 'btRecomecar', 'btOutros']) assert.ok(bloco[1].includes(`id="${id}"`), id);
});

test('semáforo: abrir o sinal traz a cena de volta para a tela, e pausar não mexe nela', () => {
  const p = abrir('cruzamento.html');
  p.el('cena').retangulo = { top: -300, bottom: 360 };
  p.clicar('btPrincipal');
  assert.deepEqual(p.rolou, [{ id: 'btPrincipal', block: 'end', behavior: 'smooth' }]);
  p.clicar('btPrincipal'); p.clicar('btPrincipal');
  assert.equal(p.rolou.length, 1);

  const visivel = abrir('cruzamento.html');
  visivel.el('cena').retangulo = { top: 12, bottom: 672 };
  visivel.clicar('btPrincipal');
  assert.equal(visivel.rolou.length, 0);
});

test('cruzamento: tocar traz as duas cenas para a tela, e pausar não mexe nelas', () => {
  const p = abrir('duas-vias.html');
  p.el('cenaHoje').retangulo = { top: 700, bottom: 900 };
  p.clicar('btTocar');
  assert.deepEqual(p.rolou, [{ id: 'comandos', block: 'start', behavior: 'smooth' }]);
  p.clicar('btTocar');
  assert.equal(p.rolou.length, 1);

  const visivel = abrir('duas-vias.html');
  visivel.el('cenaHoje').retangulo = { top: 300, bottom: 500 };
  visivel.clicar('btTocar');
  assert.equal(visivel.rolou.length, 0);

  // o título da direita pode ter uma linha a mais: a cena dela fica mais baixa
  const desnivel = abrir('duas-vias.html');
  desnivel.el('cenaHoje').retangulo = { top: 590, bottom: 790 };
  desnivel.el('cenaAjuda').retangulo = { top: 620, bottom: 820 };
  desnivel.clicar('btTocar');
  assert.equal(desnivel.rolou.length, 1);
});

// ------------------------------------------------------------ cálculo das 200 filas
for (const [pagina, botao, pronto] of [['cruzamento.html', 'btPrincipal', 'sorteiosTexto'], ['duas-vias.html', 'btTocar', 'riscoTexto']]) {
  test(`${pagina}: o cálculo das 200 filas cede a vez à animação em aparelho lento`, () => {
    const p = abrir(pagina, { custo: 4 }); // 4 ms por simulação: uma CPU bem lenta
    p.clicar(botao); p.passar(0.2);
    const lotes = [];
    p.calcular((l) => lotes.push(l));
    const maior = Math.max(...lotes.map((l) => l.gasto));
    assert.ok(maior <= 16, `um lote segurou a tela por ${maior} ms`);
    const seguidos = lotes.slice(2, -1);
    assert.ok(seguidos.length > 100 && seguidos.every((l) => l.ms === 30), 'enquanto toca, os lotes deixam folga entre si');
    assert.doesNotMatch(p.el(pronto).textContent, /Calculando/);
    assert.equal(lotes.reduce((s, l) => s + l.filas, 0), pagina === 'duas-vias.html' ? 200 * 7 : 200 * 2);
  });
}

test('cruzamento: a tabela das 200 filas continua com os mesmos números', () => {
  const p = abrir('duas-vias.html');
  p.calcular();
  const linhas = p.el('tabelaRisco').tBodies[0].filhos.map((tr) => tr.filhos.map((c) => c.textContent.trim()));
  const media = (op, campo) => {
    let s = 0;
    for (let i = 0; i < 200; i++) s += TF.simularCruzamento({ semente: 1000 + i, ...op })[campo];
    return s / 200;
  };
  const br = (v) => v.toFixed(1).replace('.', ',');
  const hoje = media({}, 'cruzaram');
  assert.equal(linhas.length, 9);
  assert.equal(linhas[0][2], br(hoje) + ' passam');
  assert.equal(linhas[0][1], br(1000 * media({}, 'probConflito')) + ' em mil');
  const todos = { fracaoConectados: 1 };
  assert.equal(linhas[6][2], '+' + br(media(todos, 'cruzaram') - hoje));
  assert.ok(linhas[6][1].endsWith(br(1000 * media(todos, 'probConflito')) + ' em mil'));
});

// ------------------------------------------------------------ revisão de Nielsen, 14/12/2026
test('semáforo: no computador, abrir o sinal sobe a cena até o placar caber na tela', () => {
  const p = abrir('cruzamento.html');
  p.el('cena').retangulo = { top: 370, bottom: 655 };
  p.el('placar').retangulo = { top: 820, bottom: 990 };
  p.clicar('btPrincipal');
  assert.deepEqual(p.rolou, [{ id: 'cena', block: 'start', behavior: 'smooth' }]);
  p.clicar('btPrincipal'); p.clicar('btPrincipal');
  assert.equal(p.rolou.length, 1, 'pausar e continuar não mexem na tela');

  // no celular em pé a cena e o placar não cabem juntos: fica como está
  const alto = abrir('cruzamento.html', { largura: 390 });
  alto.el('cena').retangulo = { top: 300, bottom: 963 };
  alto.el('placar').retangulo = { top: 1200, bottom: 1500 };
  alto.clicar('btPrincipal');
  assert.equal(alto.rolou.length, 0);
});

test('semáforo: a faixa das 200 filas fala em carros a mais, sem "+0 e +0"', () => {
  const p = abrir('cruzamento.html');
  p.escolher('cenario', 'todos'); p.escolher('rua', 'cheia');
  p.calcular();
  const faixa = p.el('sorteiosFaixa').textContent;
  assert.doesNotMatch(faixa, /\+0 e \+0|entre \+0/);
  assert.match(faixa, /^Em 8 de cada 10 filas, passou o mesmo número de carros\./);
  assert.doesNotMatch(p.el('sorteiosGrande').innerHTML, /^\+0,0|\(\+0%\)/);

  const livre = abrir('cruzamento.html');
  livre.calcular();
  assert.match(livre.el('sorteiosFaixa').textContent, /^Em 8 de cada 10 filas, passaram de 0 a 1 carro a mais\./);
});

test('cruzamento: a tabela das 200 filas usa letra de tabela, não o número grande do placar', () => {
  const p = abrir('duas-vias.html');
  p.calcular();
  const celulas = p.el('tabelaRisco').tBodies[0].filhos.flatMap((tr) => tr.filhos);
  assert.ok(celulas.length > 0);
  for (const c of celulas) assert.notEqual(c.className, 'n', 'a classe n do placar deixa o número enorme e corta a tabela no celular');
});

test('cruzamento: os tempos do quadro de cada lado dizem a partir de quando contam', () => {
  for (const avanco of [3, 0]) {
    const p = abrir('duas-vias.html', { busca: '?avanco=' + avanco });
    const pares = {};
    const dl = p.el('folgaHoje').filhos;
    for (let i = 0; i < dl.length; i += 2) pares[dl[i].textContent] = dl[i + 1].textContent;
    assert.match(pares['Entra na área'], /^\d+,\d s depois do verde$/);
    assert.match(pares['O outro sai da área'], /^\d+,\d s (depois|antes) do verde$/);
    assert.ok('Folga entre os dois' in pares, Object.keys(pares).join(' | '));
  }
  const html = ler('duas-vias.html');
  const legenda = html.indexOf('<ul class="legenda"');
  assert.ok(legenda > html.indexOf('<div class="dupla">') && legenda < html.indexOf('<div class="narracao'), 'legenda logo abaixo das duas cenas');
  assert.match(html, /Folga: tempo entre um carro sair da área e o outro entrar/);
});

test('semáforo: a hora em que o 10º saiu é contada do verde, como no cruzamento', () => {
  const html = ler('cruzamento.html');
  assert.match(html, /<th scope="col">O 10º da fila saiu<\/th>/);
  const p = abrir('cruzamento.html');
  p.clicar('btPrincipal'); p.passar(40);
  for (const id of ['tHoje', 'tOutra']) assert.match(p.el(id).textContent, /^\d+,\d s depois do verde$/, id);
});

test('cruzamento: no celular a fita mostra onde está o verde', () => {
  const html = ler('duas-vias.html');
  const celular = html.slice(html.indexOf('@media (max-width: 820px)'));
  // marcas da fita: -2 s, verde, 2 s, 4 s, 6 s, 8 s; no celular cabem só as do verde, 4 s e 8 s
  assert.match(celular, /\.fita2 \.eixo:nth-child\(odd\) span \{ display: none; \}/);
  assert.doesNotMatch(celular, /\.eixo:nth-child\(even\) span \{ display: none/);
});

test('cruzamento: a coluna de carros diz que conta a partir de hoje', () => {
  assert.match(ler('duas-vias.html'), /<th scope="col">Carros por verde \(a mais que hoje\)<\/th>/);
});

test('cruzamento: no notebook a cena encolhe para a linha da folga caber na tela durante a rodada', () => {
  const html = ler('duas-vias.html');
  const bloco = /@media \(min-width: 821px\) and \(min-height: 600px\) \{([^@]*?)\n  \}/.exec(html);
  assert.ok(bloco, 'regra do notebook');
  // a largura segue a altura da janela; a altura vem da proporção do próprio canvas, sem esticar
  assert.match(bloco[1], /\.lado-cena canvas \{[^}]*width: min\(100%, 520px, calc\(\(100vh - 400px\) \/ 0\.85\)\);[^}]*margin: 0 auto;/);
  assert.doesNotMatch(bloco[1], /height: (?!auto)/);
  // tela alta: a cena cabe, mas a folga ficou abaixo da dobra; tocar sobe até os botões
  const alta = abrir('duas-vias.html');
  alta.el('cenaHoje').retangulo = { top: 567, bottom: 1044 };
  alta.el('cenaAjuda').retangulo = { top: 567, bottom: 1044 };
  alta.el('folgaHoje').retangulo = { top: 1100, bottom: 1253 };
  alta.clicar('btTocar');
  assert.deepEqual(alta.rolou, [{ id: 'comandos', block: 'start', behavior: 'smooth' }]);
});

test('cruzamento: o controle do avanço diz também quando é, contado do seu verde', () => {
  const p = abrir('duas-vias.html', { busca: '?avanco=3' });
  assert.equal(p.el('oAvancoVerde').textContent, '1,0 s depois do seu verde');
  p.el('avanco').value = '0.5';
  p.el('avanco').disparar('input');
  assert.equal(p.el('oAvanco').textContent, '0,5 s');
  assert.equal(p.el('oAvancoVerde').textContent, '1,5 s antes do seu verde');
  p.el('avanco').value = '2';
  p.el('avanco').disparar('input');
  assert.equal(p.el('oAvancoVerde').textContent, 'junto com o seu verde');
  assert.match(ler('duas-vias.html'), /<label for="avanco">Passa a linha dele <output id="oAvanco" for="avanco">3,0 s<\/output> depois que o sinal dele fechou \(<span id="oAvancoVerde">1,0 s depois do seu verde<\/span>\)<\/label>/);
});

// ------------------------------------------------------------ No semáforo: controles da pesquisa (artigo vivo, Tarefa 7)
const ultimo = (lista) => lista[lista.length - 1];
const parDaRodada = (p) => p.criados.slice(-2); // [hoje, a outra faixa]

test('semáforo: a chave das reações troca hoje e a outra faixa para as medidas em Fortaleza, e volta', () => {
  const p = abrir('cruzamento.html');
  assert.match(ler('cruzamento.html'), /role="group" aria-label="Reações dos motoristas"/);
  for (const sim of parDaRodada(p)) assert.equal(sim.reacoes || 'ngsim', 'ngsim');
  p.escolher('reacoes', 'fortaleza');
  for (const sim of parDaRodada(p)) assert.equal(sim.reacoes, 'fortaleza');
  p.calcular();
  assert.ok(p.simulados.length > 0 && p.simulados.slice(-2).every((o) => o.reacoes === 'fortaleza'), 'as 200 filas também');
  p.escolher('reacoes', 'ngsim');
  for (const sim of parDaRodada(p)) assert.equal(sim.reacoes, 'ngsim');
});

test('semáforo: a chave "motos na fila" põe 30% de motos nas duas faixas', () => {
  const p = abrir('cruzamento.html');
  for (const sim of parDaRodada(p)) assert.equal(sim.fracaoMotos || 0, 0);
  p.escolher('motos', '0.3');
  for (const sim of parDaRodada(p)) assert.equal(sim.fracaoMotos, 0.3);
  p.calcular();
  assert.ok(p.simulados.slice(-2).every((o) => o.fracaoMotos === 0.3), 'as 200 filas também');
  p.escolher('motos', '0');
  for (const sim of parDaRodada(p)) assert.equal(sim.fracaoMotos, 0);
});

test('semáforo: "Autônomos sem conexão" é um cenário: metade autônomos, sem aviso nem conexão', () => {
  const p = abrir('cruzamento.html');
  p.escolher('cenario', 'autonomo');
  const [hoje, outra] = parDaRodada(p);
  assert.equal(hoje.fracaoAutonomos || 0, 0);
  assert.equal(outra.fracaoAutonomos, 0.5);
  assert.equal(outra.fracaoAviso, 0);
  assert.equal(outra.fracaoConectados, 0);
  assert.equal(p.el('nomeOutra').firstChild.textContent, 'Autônomos sem conexão');
  p.calcular();
  assert.equal(ultimo(p.simulados).fracaoAutonomos, 0.5);
  // os outros cenários continuam sem autônomos
  p.escolher('cenario', 'metade');
  assert.equal(ultimo(p.criados).fracaoAutonomos || 0, 0);
});

test('semáforo: motos e autônomos aparecem na cena e na legenda', () => {
  const h = ler('cruzamento.html');
  assert.match(h, /<li>[\s\S]{0,400}Moto<\/li>/);
  assert.match(h, /<li>[\s\S]{0,400}Autônomo sem conexão<\/li>/);
  const p = abrir('cruzamento.html');
  p.escolher('motos', '0.3');
  p.escolher('cenario', 'autonomo');
  let curtos = 0, marcas = 0;
  p.passar(0.1, (desenho) => {
    // a moto desenha uma carroceria mais estreita; o autônomo, o anel de sensor
    curtos += desenho.filter((d) => d.op === 'ellipse').length;
    marcas += desenho.filter((d) => d.op === 'arc' && d.traco === '#E9EAEA').length;
  });
  assert.ok(curtos > 0, 'motos desenhadas');
  assert.ok(marcas > 0, 'autônomos marcados');
});
