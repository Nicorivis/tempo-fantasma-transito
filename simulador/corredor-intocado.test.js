// Trava da etapa do corredor com transversais (item 15); se um destes números mudar, a mudança não pode ser desta etapa.
// Confere, por impressão digital, que o corredor de semáforos (CO.PADRAO e rodadas), a avenida
// (AV.PADRAO, AV.CENA_E e uma rodada com a rua que cruza) e os arquivos gerados que já existem
// continuam como na base d3e9e38 (medidos em 16/12/2026, Node v24.19.0).
// (O commit de83f1c, que vem depois de d3e9e38, só mexe em docs/superpowers/; os números são os mesmos.)
// O simulador/avenida-intocada.test.js, da etapa das cenas E e F, fica como está.
// h(x) = sha256(JSON.stringify(x)) em hexadecimal, 16 primeiros caracteres.
// Arquivo gerado: sha256 do conteúdo com \r\n trocado por \n, 16 primeiros caracteres;
// em docs/dados/corredor.md e docs/dados/cenarios.md, a data de geração sai antes (veja tirarDataDeGeracao).
// Rodar na raiz do projeto:  node --test simulador/*.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const CO = require('./corredor.js');
const AV = require('./avenida.js');

const RAIZ = path.join(__dirname, '..');
const resumo = (texto) => crypto.createHash('sha256').update(texto).digest('hex').slice(0, 16);
const h = (x) => resumo(JSON.stringify(x));
const seis = (n) => n.toFixed(6);

// --- Modelos ---

const CHAVES_CO_PADRAO = [
  'N', 'comprimento', 's0', 'dt', 'duracao', 'amostrarCada', 'sinais', 'vProgressao',
  'freioDecisao', 'paradaAbaixoDe', 'paradaMinima'
];

test('CO.PADRAO tem as mesmas chaves, na mesma ordem, que na base', () => {
  assert.deepEqual(Object.keys(CO.PADRAO), CHAVES_CO_PADRAO);
});

test('CO.PADRAO tem os mesmos valores que na base', () => {
  assert.equal(h(CO.PADRAO), 'ea3087f304b31b37');
});

test('AV.PADRAO tem os mesmos valores que na base', () => {
  assert.equal(h(AV.PADRAO), '4c4e2d8ca101fa6f');
});

test('AV.CENA_E tem os mesmos valores que na base', () => {
  assert.equal(h(AV.CENA_E), 'b1a8d789fbea59ab');
});

// --- Rodadas do corredor de semáforos (simulador/corredor.js) ---

const RODADAS_CORREDOR = [
  { opcoes: { semente: 1 }, impressao: 'b5fce53f83f93bdc', atrasoMedio: '85.393767', paramDeNovo: '0.062500' },
  {
    opcoes: { semente: 2, defasagem: 'simultaneo' },
    impressao: '21cef3a383b43ae6', atrasoMedio: '148.164667', paramDeNovo: '0.500000'
  },
  {
    opcoes: { semente: 3, defasagem: 'contraOnda', fracaoAviso: 1 },
    impressao: '72891417329ddb09', atrasoMedio: '125.065800', paramDeNovo: '1.000000'
  },
  {
    opcoes: { semente: 4, fracaoConectados: 0.5 },
    impressao: 'f8bf02d91aff92e9', atrasoMedio: '58.897767', paramDeNovo: '0.000000'
  },
  {
    opcoes: {
      semente: 2001,
      sinais: [{ x: 0, verde: 36.4, amarelo: 3.2, ciclo: 95.1 }, { x: 155, verde: 36.4, amarelo: 3.2, ciclo: 95.1 }],
      defasagem: [0, 92.8], N: 20, duracao: 250
    },
    impressao: '53743d45079573be', atrasoMedio: '55.683650', paramDeNovo: '0.400000'
  }
];

for (const r of RODADAS_CORREDOR) {
  test(`rodada do corredor igual à base: ${JSON.stringify(r.opcoes)}`, () => {
    const resultado = CO.simularCorredor(r.opcoes);
    assert.equal(seis(resultado.atrasoMedio), r.atrasoMedio);
    assert.equal(seis(resultado.paramDeNovo), r.paramDeNovo);
    assert.equal(h(resultado), r.impressao);
  });
}

// --- Rodada da avenida com a rua que cruza ligada ---

test('rodada curta da avenida com a rua que cruza igual à base', () => {
  const resultado = AV.simularAvenida({ aquecimento: 120, medido: 600, limiteExtra: 600, semente: 1, travessia: true });
  assert.equal(resultado.viagem, 137.353);
  assert.equal(resultado.passaramPorHora, 2328);
  assert.equal(h(resultado), 'f487ece4294b454b');
});

// --- Arquivos gerados ---

const GERADOS = {
  'simulador/avenida-resultados.js': 'e448c9f80c5cec5e',
  'simulador/cruzamentos-resultados.js': '3e678841eb081d06',
  'simulador/gargalos-resultados.js': 'efc3cc5bac29a0ba',
  'simulador/numeros-resultados.js': 'bb1b9a531e222b45',
  'docs/RESULTADOS-AVENIDA.md': '45c50f9fb6ee97d9',
  'docs/RESULTADOS-CRUZAMENTOS.md': '9438139dd4c3fd9b',
  'docs/RESULTADOS-GARGALOS.md': '2b1a1b473a7bb987',
  'docs/RESULTADOS-NUMEROS.md': 'c4a1d19642c1858d',
  'docs/RESULTADOS-SIMULACAO.md': '568e4104475d884f',
  'docs/dados/corredor.md': '229a91cb75c3d789', // sem a data de geração
  'docs/dados/ngsim-corredor.md': 'fc4963fda24a3a3f',
  'docs/dados/ngsim-corredor.json': '63651645746807d8',
  'docs/dados/cenarios.md': '21bfa213b5663494' // sem a data de geração
};

// analises/corredor.js e analises/cenarios.js gravam na linha "Gerado por ... em AAAA-MM-DD." a data
// do dia. Só essa data sai da impressão, para a trava pegar mudança nos números e não falhar só
// porque o arquivo foi regerado noutro dia. Os outros gerados ficam sem normalização.
const LINHA_DA_DATA = /^(Gerado por .* em )\d{4}-\d{2}-\d{2}\./m;
const tirarDataDeGeracao = (texto) => texto.replace(LINHA_DA_DATA, '$1AAAA-MM-DD.');
const COM_DATA = ['docs/dados/corredor.md', 'docs/dados/cenarios.md'];

const lerGerado = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), 'utf8');
const impressaoDoGerado = (arquivo, texto) => {
  const semCR = texto.replace(/\r\n/g, '\n');
  return resumo(COM_DATA.includes(arquivo) ? tirarDataDeGeracao(semCR) : semCR);
};

// No repositório público (ferramentas/montar_publico.py) alguns gerados não vão, como docs/RESULTADOS-SIMULACAO.md:
// lá, o teste do arquivo que falta pula em vez de cair com ENOENT.
const falta = (arquivo) => (fs.existsSync(path.join(RAIZ, arquivo)) ? false : 'fora deste repositório: ' + arquivo);

for (const [arquivo, impressao] of Object.entries(GERADOS)) {
  test(`arquivo gerado igual à base: ${arquivo}`, { skip: falta(arquivo) }, () => {
    assert.equal(impressaoDoGerado(arquivo, lerGerado(arquivo)), impressao);
  });
}

for (const arquivo of COM_DATA) {
  test(`a trava de ${arquivo} não depende da data de geração`, { skip: falta(arquivo) }, () => {
    const texto = lerGerado(arquivo);
    assert.match(texto, LINHA_DA_DATA, 'a linha com a data de geração sumiu ou mudou de forma');
    const outroDia = texto.replace(LINHA_DA_DATA, '$11999-01-02.');
    assert.notEqual(outroDia, texto);
    assert.equal(impressaoDoGerado(arquivo, outroDia), GERADOS[arquivo]);
  });

  test(`a trava de ${arquivo} ainda pega mudança fora da data`, { skip: falta(arquivo) }, () => {
    const texto = lerGerado(arquivo);
    const mudado = texto.replace(/\n/, '\n(mudado)\n');
    assert.notEqual(mudado, texto);
    assert.notEqual(impressaoDoGerado(arquivo, mudado), GERADOS[arquivo]);
  });
}
