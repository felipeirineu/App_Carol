-- Banco de dados do app Caroline Vessani (Cloudflare D1 / SQLite)
-- Migração inicial do esquema.

CREATE TABLE IF NOT EXISTS locais (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT NOT NULL,
  endereco    TEXT,
  cidade      TEXT,
  maps_url    TEXT,
  capacidade  INTEGER,
  observacoes TEXT,
  criado_em   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eventos (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT UNIQUE NOT NULL,
  comunidade   TEXT NOT NULL,            -- 'mais-perto-de-deus' | 'prosperas' | 'conexao' (segundas 20h)
  titulo       TEXT NOT NULL,
  descricao    TEXT,
  data         TEXT NOT NULL,            -- AAAA-MM-DD
  hora         TEXT,                     -- HH:MM
  local_id     INTEGER REFERENCES locais(id) ON DELETE SET NULL,
  modalidade   TEXT DEFAULT 'custo',     -- 'custo' (preço de custo) | 'especial' (valor maior)
  valor        REAL DEFAULT 0,
  vagas        INTEGER,
  link_hotmart TEXT,
  pix_chave    TEXT,
  link_online  TEXT,                     -- link da reunião (Conexão, online)
  publicado    INTEGER DEFAULT 1,
  criado_em    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contatos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT NOT NULL,
  telefone    TEXT,
  email       TEXT,
  instagram   TEXT,
  cidade      TEXT,
  comunidade  TEXT,
  origem      TEXT,                      -- 'manual' | 'inscricao' | 'conexao' | 'consultoria'
  observacoes TEXT,
  criado_em   TEXT DEFAULT (datetime('now')),
  importacao_id TEXT                     -- identifica reenvios de um mesmo lote de importação
);

CREATE TABLE IF NOT EXISTS inscricoes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id   INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  contato_id  INTEGER REFERENCES contatos(id) ON DELETE SET NULL,
  nome        TEXT NOT NULL,
  telefone    TEXT,
  status      TEXT DEFAULT 'pendente',   -- 'pendente' | 'pago' | 'confirmado' (gratuito) | 'cancelado'
  forma       TEXT,                      -- 'pix' | 'hotmart' | 'dinheiro'
  valor       REAL DEFAULT 0,
  criado_em   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lancamentos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id   INTEGER REFERENCES eventos(id) ON DELETE SET NULL,
  tipo        TEXT NOT NULL,             -- 'receita' | 'despesa'
  descricao   TEXT NOT NULL,
  valor       REAL NOT NULL,
  data        TEXT,
  criado_em   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS interesses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  produto     TEXT DEFAULT 'consultoria',
  nome        TEXT NOT NULL,
  telefone    TEXT,
  mensagem    TEXT,
  criado_em   TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_eventos_data ON eventos(data);
CREATE INDEX IF NOT EXISTS idx_inscricoes_evento ON inscricoes(evento_id, status);
CREATE INDEX IF NOT EXISTS idx_contatos_telefone ON contatos(telefone);
CREATE INDEX IF NOT EXISTS idx_contatos_nome ON contatos(nome COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_lancamentos_evento ON lancamentos(evento_id);
CREATE INDEX IF NOT EXISTS idx_lancamentos_data ON lancamentos(data);
CREATE INDEX IF NOT EXISTS idx_interesses_criado ON interesses(criado_em);
CREATE UNIQUE INDEX IF NOT EXISTS idx_contatos_importacao_id ON contatos(importacao_id) WHERE importacao_id IS NOT NULL;

-- Importação de contatos: espelha telefoneImportacao da API (functions/api/[[route]].js).
CREATE INDEX IF NOT EXISTS idx_contatos_importacao_telefone ON contatos (
  CASE
    WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 2) = '00' THEN substr(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), ''), 3)
    WHEN substr(ltrim(telefone, ' ' || char(9, 160, 8239)), 1, 1) <> '+'
      AND length(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')) IN (10, 11) THEN '55' || replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')
    ELSE replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(telefone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '/', ''), '+', ''), char(9), ''), char(160), ''), char(8239), '')
  END
);

-- Agenda pública (/agenda): lista de eventos publicados por data.
CREATE INDEX IF NOT EXISTS idx_eventos_agenda_publica ON eventos(publicado, data, hora);

-- Agenda pública: contadores de tentativas por hora. A chave contém apenas um HMAC (sem IP ou telefone).
CREATE TABLE IF NOT EXISTS agenda_limites (
  janela INTEGER NOT NULL,
  chave TEXT NOT NULL,
  tentativas INTEGER NOT NULL,
  PRIMARY KEY (janela, chave)
) WITHOUT ROWID;

-- Checklist de cada evento (Agendar local, Decoração, ...). Apagar o evento apaga o checklist.
CREATE TABLE IF NOT EXISTS evento_tarefas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id   INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  titulo      TEXT NOT NULL,
  feito       INTEGER NOT NULL DEFAULT 0,
  ordem       INTEGER NOT NULL DEFAULT 0,
  criado_em   TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_evento_tarefas_evento ON evento_tarefas(evento_id, feito);


-- Anotações do calendário (C10)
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

-- Notificações (C11)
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
