// Regras da lista de Palavras do dia (public/app/js/palavras.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATRIBUICAO, PALAVRAS, palavraDoDia, TRADUCAO } from '../public/app/js/palavras.js';

test('são 365 passagens, sem referência repetida', () => {
  assert.equal(PALAVRAS.length, 365);
  assert.equal(new Set(PALAVRAS.map((p) => p.ref)).size, 365);
});

test('cada passagem tem frase, referência e texto dentro dos limites', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  for (const p of PALAVRAS) {
    assert.deepEqual(Object.keys(p).sort(), ['frase', 'ref', 'texto'], p.ref);
    assert.ok(p.frase.trim() && p.frase.length <= 90, `${p.ref}: frase com ${p.frase.length} caracteres`);
    assert.ok(p.texto.trim() && p.texto.length <= 320, `${p.ref}: texto com ${p.texto.length} caracteres`);
    assert.match(p.ref, /^[1-3]? ?\p{Lu}[\p{L} ]+ \d+:\d+(-\d+)?$/u);
    assert.ok(!emoji.test(p.frase + p.texto), `${p.ref}: emoji`);
  }
});

test('a frase do encontro de segunda não usa o nome antigo (Conexão)', () => {
  assert.ok(!PALAVRAS.some((p) => /Conexão de segunda/.test(p.frase)));
});

test('tradução e atribuição da licença CC BY 3.0 BR', () => {
  assert.equal(TRADUCAO, 'BLIVRE');
  for (const trecho of ['Bíblia Livre (BLIVRE)', 'Diego Santos', 'Mario Sérgio', 'Marco Teles', 'Atribuição 3.0 Brasil']) {
    assert.ok(ATRIBUICAO.includes(trecho), trecho);
  }
});

test('a lista percorre os 365 itens antes de repetir', () => {
  const vistos = new Set();
  for (let i = 0; i < 365; i++) vistos.add(palavraDoDia(new Date(2027, 0, 1 + i)).ref);
  assert.equal(vistos.size, 365);
});
