-- Identifica reenvios de um mesmo lote, inclusive de contatos sem telefone.
ALTER TABLE contatos ADD COLUMN importacao_id TEXT;
CREATE UNIQUE INDEX idx_contatos_importacao_id ON contatos(importacao_id) WHERE importacao_id IS NOT NULL;

-- Espelha telefoneImportacao da API para consultar telefones de cadastros antigos.
CREATE INDEX idx_contatos_importacao_telefone ON contatos (
  CASE
    WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 2) = '00' THEN substr(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), ''), 3)
    WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 1) <> '+'
      AND length(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')) IN (10, 11) THEN '55' || replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')
    ELSE replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')
  END
);
