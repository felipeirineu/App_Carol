ALTER TABLE eventos ADD COLUMN link_instagram TEXT;

CREATE TABLE inscricao_links (
  inscricao_id INTEGER PRIMARY KEY REFERENCES inscricoes(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE
);

CREATE TABLE evento_fotos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  momento TEXT NOT NULL CHECK (momento IN ('antes', 'depois')),
  ordem INTEGER NOT NULL CHECK (ordem IN (1, 2)),
  tipo TEXT NOT NULL CHECK (tipo = 'image/jpeg'),
  dados BLOB NOT NULL CHECK (length(dados) BETWEEN 4 AND 300000),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(evento_id, momento, ordem)
);

CREATE TABLE push_participantes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inscricao_id INTEGER NOT NULL REFERENCES inscricao_links(inscricao_id) ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  criado_em INTEGER NOT NULL,
  vespera INTEGER NOT NULL DEFAULT 0,
  duas_horas INTEGER NOT NULL DEFAULT 0,
  depois INTEGER NOT NULL DEFAULT 0,
  UNIQUE(inscricao_id, endpoint)
);
CREATE INDEX idx_push_part_vespera ON push_participantes(evento_id, id) WHERE vespera = 0;
CREATE INDEX idx_push_part_duas_horas ON push_participantes(evento_id, id) WHERE duas_horas = 0;
CREATE INDEX idx_push_part_depois ON push_participantes(evento_id, id) WHERE depois = 0;
CREATE INDEX idx_eventos_publicos_horario ON eventos(data || 'T' || hora) WHERE publicado = 1 AND hora IS NOT NULL;

CREATE TRIGGER revogar_link_inscricao_alterada
AFTER UPDATE OF status, evento_id ON inscricoes
WHEN NEW.status = 'cancelado' OR NEW.evento_id != OLD.evento_id
BEGIN
  DELETE FROM inscricao_links WHERE inscricao_id = NEW.id;
END;
