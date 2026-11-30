CREATE TABLE IF NOT EXISTS push_inscricoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('carol', 'dev')),
  criado_em INTEGER NOT NULL,
  valido_ate INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_inscricoes_validade ON push_inscricoes(valido_ate);

CREATE TABLE IF NOT EXISTS notificacoes_enviadas (
  chave TEXT PRIMARY KEY,
  criado_em INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_eventos_push_horario ON eventos(data || 'T' || hora)
  WHERE comunidade IN ('mais-perto-de-deus', 'prosperas', 'conexao') AND hora IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_anotacoes_push_horario ON anotacoes(lembrete_minutos, data || 'T' || COALESCE(hora, '09:00'))
  WHERE lembrete_minutos IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_eventos_push_data ON eventos(data)
  WHERE comunidade IN ('mais-perto-de-deus', 'prosperas', 'conexao');
