CREATE TABLE IF NOT EXISTS anotacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  data TEXT NOT NULL,
  hora TEXT,
  titulo TEXT NOT NULL,
  texto TEXT,
  lembrete_minutos INTEGER CHECK (lembrete_minutos IN (0, 60, 1440)),
  criado_em TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_anotacoes_data ON anotacoes(data);
