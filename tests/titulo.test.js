import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrumarTitulo } from '../public/app/js/titulo.js';

test('título do evento: tira espaços sobrando e põe maiúscula no começo das palavras', () => {
  assert.equal(arrumarTitulo('Encerramento presencial - Mulheres de propósito '), 'Encerramento Presencial - Mulheres de Propósito');
  assert.equal(arrumarTitulo('  a força   da oração '), 'A Força da Oração');
  assert.equal(arrumarTitulo('café mais perto de deus'), 'Café Mais perto de Deus');
  assert.equal(arrumarTitulo('Live no iPhone sobre PIX'), 'Live no iPhone Sobre PIX');
  assert.equal(arrumarTitulo('   '), '');
});
