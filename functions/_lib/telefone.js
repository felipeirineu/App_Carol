// A expressão do telefone precisa corresponder ao índice idx_contatos_importacao_telefone (0001_inicial.sql).
const digitosImportacao = ["' '", "'-'", "'('", "')'", "'.'", "'/'", "'+'", 'char(9)', 'char(160)', 'char(8239)']
  .reduce((sql, separador) => `replace(${sql}, ${separador}, '')`, 'telefone');
export const telefoneImportacao = `CASE
  WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 2) = '00' THEN substr(${digitosImportacao}, 3)
  WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 1) <> '+'
    AND length(${digitosImportacao}) IN (10, 11) THEN '55' || ${digitosImportacao}
  ELSE ${digitosImportacao} END`;
