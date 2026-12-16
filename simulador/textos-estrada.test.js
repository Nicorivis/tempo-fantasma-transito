// Textos que descrevem a cena da estrada (15/12/2026): a cena deixou de ser "um animal cruza, um carro
// freia e a fila para" e virou "trânsito denso que trava sozinho" (HDM em anel, simulador/estrada.js).
// Os números dos textos vêm dos arquivos gerados; se eles mudarem, estes testes falham e o texto precisa
// ser atualizado. Rodar a partir da raiz:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SO_PRIVADO } = require('./so-privado.js');

const RAIZ = path.join(__dirname, '..');
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8').replace(/\r\n/g, '\n');
const { AVISO } = require('./nucleo.js');
// Artigo vivo, Tarefa 4: o aviso dispara pela queda de velocidade à frente e tem número; a frase antiga saiu dos textos.
const NAO_MEDIDO = 'efeito ainda não medido: depende de quando ele dispara';
// "−1,9 (−2,3 a −1,5)" -> "1,9"
const ponto = (celula) => celula.split(' ')[0].replace('−', '');
// "1,9" -> "1,9 ponto"; "2,0" -> "2,0 pontos" (plural a partir de 2)
const pts = (v) => v + (Number(String(v).replace(',', '.')) >= 2 ? ' pontos' : ' ponto');
// Faixa entre modelos do arquivo gerado por simulador/experimentos-numeros.js (decisão de 15/12/2026).
const F = require('./numeros-resultados.js').cenas.estrada.faixaEntreModelos;
const FAIXA = F.conectados[0] + ' a ' + F.conectados[1] + ' pontos';

// docs/RESULTADOS-NUMEROS.md (gerado por simulador/experimentos-numeros.js)
function numerosGerados() {
  const md = ler('docs/RESULTADOS-NUMEROS.md');
  const sec = md.slice(md.indexOf('## Trânsito denso que trava sozinho'), md.indexOf('## A avenida do dia a dia'));
  // As colunas são lidas pelo cabeçalho da primeira tabela (quase param): a estrada tem várias ajudas desde a Tarefa 4.
  const cab = /^\| Circunstância \| ([^\n]*) \|$/m.exec(sec);
  assert.ok(cab, 'cabeçalho da tabela da estrada');
  const cols = cab[1].split(' | ');
  const linha = (rotulo) => {
    const m = new RegExp('^\\| ' + rotulo + ' \\(\\d+ carros por km\\) \\| ([^\\n]*) \\|$', 'm').exec(sec);
    assert.ok(m, 'linha de ' + rotulo + ' em RESULTADOS-NUMEROS.md');
    const cel = m[1].split(' | '), col = (nome) => cel[cols.indexOf(nome)];
    const h = /^([\d,]+) \(([\d,]+) a ([\d,]+)\)$/.exec(col('Hoje (8 em cada 10 dias)'));
    const c = /^−([\d,]+) /.exec(col('50% dos carros conectados'));
    assert.ok(h && c, 'células de ' + rotulo);
    return { hoje: h[1], de: h[2], ate: h[3], ganho: c[1], aviso: col('Aviso em 50% dos carros') };
  };
  return { sec, pesado: linha('Trânsito pesado'), muito: linha('Trânsito muito pesado') };
}

// docs/dados/cenarios.md (gerado por analises/cenarios.js)
function cenariosGerados() {
  const md = ler('docs/dados/cenarios.md');
  const c = (dens, cen) => {
    const m = new RegExp('\\| ' + dens + ' \\(\\d+ carros/km\\) \\| ' + cen + '[^|]* \\| ([\\d,]+%) \\| [^|]+ \\| ([\\d,]+ km/h) \\|').exec(md);
    assert.ok(m, dens + ' / ' + cen + ' em cenarios.md');
    return { quase: m[1], vel: m[2] };
  };
  const nomes = { hoje: 'Hoje', aviso: 'Aviso no celular para todos', proposto: 'Proposto', metade: 'Metade conectados', todos: 'Todos conectados' };
  const r = {};
  for (const d of ['pesado', 'muito pesado']) {
    r[d] = {};
    for (const k of Object.keys(nomes)) r[d][k] = c(d, nomes[k]);
  }
  const i80 = /\| Quase param: velocidade suavizada em 1 s, só quem cruza o trecho \(o alvo comparável\) \| ([\d,]+%) \| [\d,]+% \| ([\d,]+%) \|/.exec(md);
  assert.ok(i80, 'alvo da I-80 em cenarios.md');
  r.i80 = { a: i80[1], b: i80[2] };
  return r;
}

const VELHOS = [/animal/i, /de 39/, /54 km\/h/, /36,7/, /36,9/, /20,5 carros/, /rende muito/, /informação mais rende/, /aviso ajuda muito/];

test('estrada, textos: os números gerados ainda têm o formato que estes testes leem', () => {
  const n = numerosGerados();
  assert.doesNotMatch(n.sec, new RegExp(NAO_MEDIDO));
  for (const p of [n.pesado, n.muito]) assert.match(p.aviso, /^−[\d,]+ \(/, 'o aviso tem número e diferença clara');
  const c = cenariosGerados();
  assert.match(c['muito pesado'].hoje.quase, /%$/);
});

test('estrada, ESTUDO: a tabela de cada situação usa os números gerados e não diz que a informação rende na estrada', SO_PRIVADO, () => {
  const md = ler('docs/ESTUDO.md');
  const n = numerosGerados();
  const sec = md.slice(md.indexOf('### 8.14 Os números de cada situação'), md.indexOf('## 9. Segurança viária'));
  assert.ok(sec.length > 100);
  for (const v of VELHOS) assert.doesNotMatch(sec, v);
  assert.ok(sec.includes(n.muito.hoje + '% quase param'), 'hoje, muito pesado: ' + n.muito.hoje);
  assert.ok(sec.includes('−' + n.muito.ganho + ' pontos'), 'ganho dos conectados: ' + n.muito.ganho);
  assert.ok(sec.includes('−' + ponto(n.muito.aviso) + ' pontos (aviso pela queda de velocidade à frente'), 'aviso, muito pesado: ' + n.muito.aviso);
  assert.ok(sec.includes(FAIXA));
  assert.doesNotMatch(md, new RegExp(NAO_MEDIDO));
  // o resumo do estudo aponta para a cena nova
  const topo = md.slice(0, md.indexOf('## 1. Resumo'));
  assert.match(topo, /15\/12\/2026/);
  assert.ok(topo.includes(pts(ponto(n.pesado.aviso)) + ' no trânsito pesado') && topo.includes(pts(ponto(n.muito.aviso)) + ' no muito pesado'), 'aviso no resumo');
});

test('estrada, artigo do LinkedIn: sem a "surpresa" do aviso na estrada, com a faixa entre modelos e novo OK pendente', SO_PRIVADO, () => {
  const md = ler('docs/ARTIGO-LINKEDIN.md');
  const n = numerosGerados();
  for (const v of VELHOS) assert.doesNotMatch(md, v);
  assert.match(md.slice(0, 900), /15\/12\/2026/);
  assert.match(md.slice(0, 900), /novo OK/);
  assert.ok(md.includes(n.muito.hoje + '%'), 'hoje, muito pesado: ' + n.muito.hoje);
  assert.ok(md.includes(FAIXA));
  assert.doesNotMatch(md, /efeito ainda não medido|ainda não foi medido/);
  assert.ok(md.includes(pts(ponto(n.muito.aviso)) + ' a menos') && md.includes('velocidade cai à frente'), 'aviso com o número gerado');
  assert.ok(md.includes(AVISO));
  // o texto do post não promete ganho do aviso na estrada
  const post = md.slice(md.indexOf('## Texto do post ao publicar'), md.indexOf('## Imagens'));
  assert.doesNotMatch(post, /estrada[^.]*(rende|ajuda muito|desfaz)/);
});

// Início virou atalho para o artigo (Tarefa 8 do artigo vivo): o teste da tabela e dos destaques dele saiu.

test('estrada, documento do projeto (PDF): cena nova, números de cenarios.md e legenda da foto nova', SO_PRIVADO, () => {
  const html = ler('docs/projeto-pdf/projeto.html');
  const c = cenariosGerados();
  for (const v of [/freia por um animal/, /de 39/, /54 km\/h/, /36,9/, /aviso ajuda muito/, /só 40%/, /40% quase pararam/, /31 s depois da freada/, /17 km\/h/]) {
    assert.doesNotMatch(html, v);
  }
  for (const d of ['pesado', 'muito pesado']) assert.ok(html.includes(c[d].hoje.quase), d + ': ' + c[d].hoje.quase);
  assert.ok(html.includes(c.i80.a) && html.includes(c.i80.b));
  // 15/12/2026: tabela inteira da estrada, trecho de 480 m e I-80 com os ids reusados separados
  for (const k of ['hoje', 'aviso', 'proposto', 'metade', 'todos']) {
    assert.ok(html.includes('<td class="n">' + c['muito pesado'][k].quase + '</td><td class="n">' + c['muito pesado'][k].vel + '</td>'), 'muito pesado, ' + k);
  }
  assert.doesNotMatch(html, /quase param(am)? em 500 m|trecho de 500 m\.|12\.663|982 veículos|394 de 982|83,2%|1 em 3 foi/);
  assert.match(html, /quase param em 480 m/);
  assert.doesNotMatch(html, new RegExp(NAO_MEDIDO + '|ainda não foi medido'));
  assert.ok(html.includes('<td class="n">' + c.pesado.aviso.quase + '</td><td class="n">' + c['muito pesado'].aviso.quase + '</td>'), 'aviso para todos, nos dois períodos');
  assert.ok(html.includes(FAIXA));
  assert.ok(html.includes(AVISO));
});

test('estrada, guias e plano: descrição do modelo novo, sem o modelo do animal', SO_PRIVADO, () => {
  const leia = ler('simulador/LEIA-ME.md');
  assert.doesNotMatch(leia, /fila de 40 carros/);
  assert.match(leia, /`estrada\.js` \| [^\n]*trava sozinho/);
  assert.match(ler('docs/LEIA-ME.md'), /estrada-calibracao\.md/);
  const plano = ler('docs/PLANO.md');
  for (const t of [plano.slice(0, 2500), ler('docs/PORTFOLIO.md').slice(0, 2500)]) {
    assert.ok(t.includes('queda de velocidade à frente'));
    assert.doesNotMatch(t, new RegExp(NAO_MEDIDO));
  }
});

test('estrada, painel de dados: a I-80 mostra quase paradas com a velocidade suavizada, não os 40% brutos', () => {
  const c = cenariosGerados();
  const md = ler('docs/dados/ngsim.md');
  const m1 = /Veículos na faixa: (\d+); pontos de trajetória \(a cada 0,1 s\): ([\d.]+)\./.exec(md);
  const m2 = /chegaram a quase parar \(abaixo de 5 km\/h\): (\d+ de \d+ \(\d+%\))/.exec(md);
  assert.ok(m1 && m2, 'linhas de ngsim.md');
  const ngsim = { carros: m1[1], pontos: m1[2], bruto: m2[1] };
  for (const arq of ['ferramentas/montar_painel.py', 'docs/painel/index.html']) {
    const t = ler(arq);
    assert.doesNotMatch(t, /'Carros que chegaram quase a parar','394 de 982 \(40%\)'/, arq);
    assert.ok(t.includes(c.i80.a) && t.includes(c.i80.b), arq);
    // 15/12/2026: leitura com os ids reusados separados (docs/dados/ngsim.md)
    assert.doesNotMatch(t, /em 982 carros|708\.586 pontos|de 982 \(/, arq);
    assert.ok(t.includes(ngsim.carros + ' carros reais') && t.includes(ngsim.pontos + ' pontos'), arq + ': carros e pontos de ngsim.md');
    assert.ok(t.includes(ngsim.bruto), arq + ': conta bruta de ngsim.md');
  }
});

test('estrada, I-80: o denominador das quase paradas são os carros que cruzaram o trecho, não os que passaram de 30 km/h', SO_PRIVADO, () => {
  // No período B, só 207 dos 293 carros que cruzaram passaram de 30 km/h: 34,1% é sobre os 293.
  for (const rel of ['docs/projeto-pdf/projeto.html']) { // Início virou atalho para o artigo (Tarefa 8)
    const t = ler(rel);
    assert.doesNotMatch(t, /passando de 30 km\/h/, rel);
    assert.match(t, /cruzaram (um|o) trecho[^.<]*?(foi|foram) (nele )?de mais de 30 a menos de 5 km\/h/, rel);
  }
});

test('estrada, página: não promete que ninguém bate; cita os sorteios com batida do arquivo gerado', () => {
  const pagina = ler('simulador/estrada.html');
  assert.doesNotMatch(pagina, /ninguém bate\b|nenhum carro bateu/i);
  const seg = /Segurança no modelo[^\n]*/.exec(numerosGerados().sec);
  assert.ok(seg, 'linha de segurança em RESULTADOS-NUMEROS.md');
  const n = (per) => { const m = new RegExp('trânsito ' + per + ', Hoje: (\\d+) com batida').exec(seg[0]); return m ? +m[1] : 0; };
  const frase = 'Nos 200 sorteios da tela "Os números", sem ajuda, houve batida em ' + n('muito pesado') + ' no muito pesado e em ' + n('pesado') + ' no pesado';
  assert.ok(pagina.includes(frase), 'falta: ' + frase);
});

// Tarefa 4b (artigo vivo): os números do aviso escritos à mão no README público, no PLANO e no PORTFOLIO vêm do
// arquivo gerado (numeros-resultados.js). Se a rodada mudar, este teste falha e o texto precisa mudar junto.
test('os números do aviso (0,9 e 2,0) no README público, PLANO e PORTFOLIO batem com numeros-resultados.js', SO_PRIVADO, () => {
  const C = require('./numeros-resultados.js').cenas.estrada.condicoes;
  const pontos = (p) => Math.abs(C[p].casas.aviso50.quase.dif).toFixed(1).replace('.', ',');
  const pe = pontos('pesado'), mp = pontos('muitoPesado');
  const readme = ler('ferramentas/montar_publico.py').replace(/\n/g, ' ');
  assert.ok(readme.includes(`as quase paradas caem ${pe} ponto no pesado e ${mp} no muito pesado`), 'README público: ' + pe + ' e ' + mp);
  const plano = ler('docs/PLANO.md');
  assert.ok(plano.slice(0, 2500).includes(`tira pouco (${pe} ponto no pesado e ${mp} no muito pesado`), 'PLANO, topo');
  assert.ok(plano.includes(`ele tira pouco: ${pe} ponto no pesado e ${mp} no muito pesado`), 'PLANO, fase da estrada');
  assert.ok(plano.includes(`ele tira só ${pe} a ${pts(mp)} de quase paradas`), 'PLANO, o que não afirmar');
  assert.ok(ler('docs/PORTFOLIO.md').slice(0, 2500).includes(`ele tira só ${pe} a ${pts(mp)} de quase paradas`), 'PORTFOLIO, topo');
});

test('estrada, ESTUDO: o aviso antigo "quase não ligou" (a diferença no pesado mostra que ligou em poucos sorteios)', SO_PRIVADO, () => {
  const md = ler('docs/ESTUDO.md');
  assert.doesNotMatch(md, /não chegou a ligar/);
  assert.match(md, /quase não ligou nos 200 sorteios/);
});

// Revisão final do artigo vivo: a legenda do gráfico principal da estrada cita a faixa do aviso entre modelos; a ressalva
// de segurança (o maior ganho do aviso veio com mais freadas no limite) vai logo depois, como em todo texto que a cita.
test('estrada: a legenda do gráfico que cita a faixa do aviso traz a ressalva de segurança junto', () => {
  const html = ler('simulador/estrada.html');
  const fig = /<figcaption[^>]*>((?:(?!<\/figcaption>)[\s\S])*faixaEntreModelos\.aviso[\s\S]*?)<\/figcaption>/.exec(html);
  assert.ok(fig, 'legenda com a faixa do aviso');
  const t = fig[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (F.ressalvaAviso) {
    const i = fig[1].indexOf('faixaEntreModelos.aviso.1'), r = fig[1].indexOf(F.ressalvaAviso);
    assert.ok(r > i, 'ressalva depois do número do aviso: ' + F.ressalvaAviso);
    assert.ok(r - fig[1].indexOf('</span>', i) < 140, 'ressalva logo depois do número, não no fim da página');
  } else {
    assert.doesNotMatch(t, /aumentou as freadas no limite/, 'sem ressalva no arquivo gerado, a legenda não a repete');
  }
  assert.match(t, /Os modelos não usam o mesmo aviso/, 'a frase de avisosDiferentes, resumida');
  assert.ok(F.avisosDiferentes.startsWith('Os modelos não usam o mesmo aviso'));
});
