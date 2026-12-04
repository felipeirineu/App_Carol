ALTER TABLE inscricoes ADD COLUMN envio_id TEXT;
CREATE UNIQUE INDEX idx_inscricoes_envio ON inscricoes(envio_id) WHERE envio_id IS NOT NULL;

CREATE TABLE painel_estado (
  chave TEXT PRIMARY KEY,
  valor INTEGER NOT NULL
) WITHOUT ROWID;

INSERT INTO painel_estado (chave, valor)
VALUES ('interesses', (SELECT COUNT(*) FROM interesses)), ('revogacao_sessoes', 0);

CREATE TRIGGER contar_interesse_inserido AFTER INSERT ON interesses
BEGIN
  UPDATE painel_estado SET valor = valor + 1 WHERE chave = 'interesses';
END;

CREATE TRIGGER contar_interesse_removido AFTER DELETE ON interesses
BEGIN
  UPDATE painel_estado SET valor = valor - 1 WHERE chave = 'interesses';
END;
