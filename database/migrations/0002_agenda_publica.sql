CREATE INDEX IF NOT EXISTS idx_eventos_agenda_publica ON eventos(publicado, data, hora);

-- Contadores operacionais por hora. A chave contém apenas um HMAC.
CREATE TABLE IF NOT EXISTS agenda_limites (
  janela INTEGER NOT NULL,
  chave TEXT NOT NULL,
  tentativas INTEGER NOT NULL,
  PRIMARY KEY (janela, chave)
) WITHOUT ROWID;
