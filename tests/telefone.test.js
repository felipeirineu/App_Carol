import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarTelefone, normalizarTelefone } from '../public/app/js/contatos-importacao.js';

test('telefone: formatos do Brasil, marcas invisíveis do iPhone e números sem DDD', () => {
  const casos = {
    '(11) 99999-8888': '+5511999998888',
    '+55 11 99999-8888': '+5511999998888',
    '\u202a+55 (11) 99999-8888\u202c': '+5511999998888',
    '\u200e11 99999-8888': '+5511999998888',
    '(011) 99999-8888': '+5511999998888',
    '015 11 99999-8888': '+5511999998888',
    '0055 11 99999-8888': '+5511999998888',
    '11 3333-4444': '+551133334444',
    '0 21 11 3333-4444': '+551133334444',
    '(00) 90000-0002': '+5500900000002', // dado sintético dos testes continua igual
    '99999-8888': '',
    'tel:+351912345678': '+351912345678',
    'abc': '',
  };
  for (const [entrada, esperado] of Object.entries(casos)) assert.equal(normalizarTelefone(entrada), esperado, entrada);
});

test('telefone: mostra no formato do Brasil sem mudar o que vai ao WhatsApp', () => {
  assert.equal(formatarTelefone('+5567988001234'), '(67) 98800-1234');
  assert.equal(formatarTelefone('+556733334444'), '(67) 3333-4444');
  assert.equal(formatarTelefone('+351912345678'), '+351912345678');
  assert.equal(formatarTelefone(null), '');
});
