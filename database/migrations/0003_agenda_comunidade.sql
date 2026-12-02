CREATE INDEX idx_eventos_agenda_comunidade ON eventos(comunidade, data, hora) WHERE publicado = 1;
