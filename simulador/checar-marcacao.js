// Checagem de número sem marcação nos relatórios gerados (docs/RESULTADOS-*.md), usada pelos testes dos geradores.
// Veio de experimentos-cruzamentos.test.js sem mudar o que pega.
'use strict';

const MARCACOES = ['CONFIRMADO (texto)', 'CONFIRMADO (resumo)', 'SÓ TRECHO', 'RELATO', 'AFIRMAÇÃO DE FORNECEDOR',
  'ESTIMATIVA', 'INFERÊNCIA', 'HIPÓTESE', 'ESCOLHA DO PROJETO', 'NÃO ENCONTRADO'];

// Número sem marcação: linha de tabela com algarismo e sem marcação, ou frase de texto com algarismo e sem marcação.
// Títulos (#) e a linha que separa o cabeçalho da tabela não levam número.
function numerosSemMarcacao(md) {
  const soltos = [];
  md.replace(/\r\n/g, '\n').split('\n').forEach((linha) => {
    if (!/\d/.test(linha)) return;
    const tem = (t) => MARCACOES.some((m) => t.includes(m));
    if (linha.startsWith('#')) { soltos.push(linha); return; }
    if (linha.startsWith('|')) { if (!tem(linha)) soltos.push(linha); return; }
    linha.split(/(?<=\.)\s+/).forEach((frase) => { if (/\d/.test(frase) && !tem(frase)) soltos.push(frase); });
  });
  return soltos;
}

module.exports = { MARCACOES, numerosSemMarcacao };
