// Alguns testes conferem documentos internos (estudo, plano, artigo do LinkedIn, PDF do projeto, montador).
// Eles rodam sempre no repositório privado. Na versão pública esses documentos não existem: o teste é pulado,
// com o motivo, em vez de falhar por arquivo ausente. Uso: test('nome', SO_PRIVADO, () => { ... }).
const fs = require('node:fs');
const path = require('node:path');

const privado = fs.existsSync(path.join(__dirname, '..', 'docs', 'ESTADO.md'));

module.exports = {
  privado,
  SO_PRIVADO: { skip: privado ? false : 'confere documento que só existe no repositório privado' },
};
