// A versão "para colar" no Console do D1 (sem comentários, um comando por linha) precisa
// continuar igual à migração 0001. Se mudar a 0001, gere de novo (veja docs/PUBLICAR.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('0001_para_colar.sql corresponde à migração 0001', () => {
  const origem = readFileSync('database/migrations/0001_inicial.sql', 'utf8').replace(/--[^\n]*/g, '');
  const esperado = origem.split(';').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).map((x) => x + ';').join('\n') + '\n';
  assert.equal(readFileSync('database/painel/0001_para_colar.sql', 'utf8'), esperado);
});
