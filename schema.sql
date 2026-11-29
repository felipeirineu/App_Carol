-- Banco de dados do app Caroline Vessani (Cloudflare D1 / SQLite)
-- Aplicar:  npx wrangler d1 execute app-carol --remote --file=schema.sql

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
  criado_em   TEXT DEFAULT (datetime('now'))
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
