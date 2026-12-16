// Trava da etapa das cenas E e F; se um destes números mudar, a mudança não pode ser desta etapa.
// Confere, por impressão digital, que a avenida (AV.PADRAO e rodadas curtas) e os arquivos
// gerados que já existem continuam como na base 05b8f8f (medidos em 15/12/2026, Node 24).
// (O commit 8ce5c1a, que vem depois de 05b8f8f, só mexe em docs/superpowers/; os números são os mesmos.)
// h(x) = sha256(JSON.stringify(x)) em hexadecimal, 16 primeiros caracteres.
// Arquivo gerado: sha256 do conteúdo com \r\n trocado por \n, 16 primeiros caracteres;
// em docs/dados/cenarios.md, a data de geração sai antes (veja tirarDataDeGeracao).
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const AV = require('./avenida.js');

const RAIZ = path.join(__dirname, '..');
const resumo = (texto) => crypto.createHash('sha256').update(texto).digest('hex').slice(0, 16);
const h = (x) => resumo(JSON.stringify(x));

const CHAVES_PADRAO = [
  'comprimentoVia', 'centros', 'larguraCruzamento', 'semaforo', 'porFaixa', 'intervaloMinimo',
  'velocidade', 'velocidadeOnibus', 'amarelo', 'reacaoAmarelo', 'freioAmarelo', 'troca', 'saida',
  'onibus', 'ponto', 'cruzamentoLivre', 'paradaAbaixoDe', 'paradaMinima', 'freadaForte',
  'aquecimento', 'medido', 'limiteExtra', 'dt'
];

const CURTO = { aquecimento: 120, medido: 600, limiteExtra: 600 };
const RODADAS = [
  { opcoes: { semente: 1 }, impressao: 'e558d4058c470e5e', viagem: 137.353, passaramPorHora: 2328 },
  { opcoes: { semente: 2 }, impressao: '6d69e611213f15c3', viagem: 137.368, passaramPorHora: 2514 },
  {
    opcoes: { semente: 3, fracaoAviso: 0.5, problemas: { onibus: 'baia' } },
    impressao: '39c3eb2fe5cb3096', viagem: 133.847, passaramPorHora: 2610
  }
];

const GERADOS = {
  'simulador/avenida-resultados.js': 'e448c9f80c5cec5e',
  'docs/RESULTADOS-AVENIDA.md': '45c50f9fb6ee97d9',
  'simulador/numeros-resultados.js': 'bb1b9a531e222b45',
  'docs/RESULTADOS-NUMEROS.md': 'c4a1d19642c1858d',
  'simulador/cruzamentos-resultados.js': '3e678841eb081d06',
  'docs/RESULTADOS-CRUZAMENTOS.md': '9438139dd4c3fd9b',
  'docs/RESULTADOS-SIMULACAO.md': '568e4104475d884f',
  // Sem a data de geração (veja tirarDataDeGeracao abaixo). Medido em 15/12/2026 duas vezes no
  // arquivo da base 05b8f8f; o valor antigo, '1de7dbdd5ab5d937', incluía a data 2026-12-15.
  'docs/dados/cenarios.md': '21bfa213b5663494'
};

test('AV.PADRAO tem as mesmas chaves, na mesma ordem, que na base', () => {
  assert.deepEqual(Object.keys(AV.PADRAO), CHAVES_PADRAO);
});

test('AV.PADRAO tem os mesmos valores que na base', () => {
  assert.equal(h(AV.PADRAO), '4c4e2d8ca101fa6f');
});

for (const r of RODADAS) {
  test(`rodada curta igual à base: ${JSON.stringify(r.opcoes)}`, () => {
    const resultado = AV.simularAvenida(Object.assign({}, CURTO, r.opcoes));
    assert.equal(resultado.viagem, r.viagem);
    assert.equal(resultado.passaramPorHora, r.passaramPorHora);
    assert.equal(h(resultado), r.impressao);
  });
}

// docs/dados/cenarios.md não se reproduz byte a byte: analises/cenarios.js grava na linha
// "Gerado por ... em AAAA-MM-DD." a data do dia (new Date(), UTC). Só essa data sai da impressão,
// para a trava pegar mudança nos números e não falhar só porque o arquivo foi regerado noutro dia.
// Os outros 7 gerados se reproduziram byte a byte e ficam sem normalização.
const tirarDataDeGeracao = (texto) => texto.replace(/^(Gerado por .* em )\d{4}-\d{2}-\d{2}\./m, '$1AAAA-MM-DD.');
const NORMALIZAR = { 'docs/dados/cenarios.md': tirarDataDeGeracao };

const lerGerado = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), 'utf8');
const impressaoDoGerado = (arquivo, texto) => {
  const semCR = texto.replace(/\r\n/g, '\n');
  return resumo(NORMALIZAR[arquivo] ? NORMALIZAR[arquivo](semCR) : semCR);
};

// No repositório público (ferramentas/montar_publico.py) alguns gerados não vão, como docs/RESULTADOS-SIMULACAO.md:
// lá, o teste do arquivo que falta pula em vez de cair com ENOENT.
const falta = (arquivo) => (fs.existsSync(path.join(RAIZ, arquivo)) ? false : 'fora deste repositório: ' + arquivo);

for (const [arquivo, impressao] of Object.entries(GERADOS)) {
  test(`arquivo gerado igual à base: ${arquivo}`, { skip: falta(arquivo) }, () => {
    assert.equal(impressaoDoGerado(arquivo, lerGerado(arquivo)), impressao);
  });
}

test('a trava de docs/dados/cenarios.md não depende da data de geração', { skip: falta('docs/dados/cenarios.md') }, () => {
  const arquivo = 'docs/dados/cenarios.md';
  const texto = lerGerado(arquivo);
  const linhaDaData = /^Gerado por .* em \d{4}-\d{2}-\d{2}\./m;
  assert.match(texto, linhaDaData, 'a linha com a data de geração sumiu ou mudou de forma');
  const outroDia = texto.replace(/^(Gerado por .* em )\d{4}-\d{2}-\d{2}\./m, '$11999-01-02.');
  assert.notEqual(outroDia, texto);
  assert.equal(impressaoDoGerado(arquivo, outroDia), GERADOS[arquivo]);
});

test('a trava de docs/dados/cenarios.md ainda pega mudança fora da data', { skip: falta('docs/dados/cenarios.md') }, () => {
  const arquivo = 'docs/dados/cenarios.md';
  const mudado = lerGerado(arquivo).replace('## Todos os cenários', '## Todos os cenários (mudado)');
  assert.notEqual(impressaoDoGerado(arquivo, mudado), GERADOS[arquivo]);
});
