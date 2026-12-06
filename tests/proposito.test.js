import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ehDiaDeEncontro, ehSegundaDeEncontro, frequenciaProposito, proximasSegundas } from '../public/app/js/proposito-config.js';

const dia = (iso) => new Date(iso + 'T12:00:00');

test('Mulheres de Propósito: toda segunda até dezembro e 1ª e 3ª segunda do mês a partir de janeiro de 2027', () => {
  assert.deepEqual(proximasSegundas(8, dia('2026-12-06')), [
    '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-18', '2027-02-01', '2027-02-15',
  ]);
  // Março de 2027 tem cinco segundas: só a 1ª (1/3) e a 3ª (15/3) contam.
  assert.deepEqual(['2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22', '2027-03-29'].map(ehSegundaDeEncontro),
    [true, false, true, false, false]);
  assert.equal(ehSegundaDeEncontro('2027-01-05'), false); // terça
  assert.equal(ehDiaDeEncontro('2027-01-11', dia('2026-12-06')), false);
  assert.equal(frequenciaProposito(dia('2026-12-06')), 'Toda segunda (a partir de janeiro: 1ª e 3ª segunda do mês)');
  assert.equal(frequenciaProposito(dia('2027-01-10')), '1ª e 3ª segunda do mês');
});

test('hora no padrão do Brasil: 16h, 16h30, 9h', async () => {
  const { horaBR } = await import('../public/app/js/proposito-config.js');
  assert.deepEqual(['16:00', '16:30', '09:00', '09:05', '', null].map(horaBR), ['16h', '16h30', '9h', '9h05', '', '']);
});
