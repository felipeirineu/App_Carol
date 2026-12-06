-- Prazo do pagamento de um evento (AAAA-MM-DD). Depois dele a inscrição pelo site fecha.
ALTER TABLE eventos ADD COLUMN pagamento_ate TEXT
  CHECK (pagamento_ate IS NULL OR pagamento_ate GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');

-- Evento especial da Mulheres de Propósito (pago, com data própria). Os encontros de segunda continuam com 0.
ALTER TABLE eventos ADD COLUMN especial INTEGER NOT NULL DEFAULT 0 CHECK (especial IN (0, 1));
