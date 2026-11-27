import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarTokenNfc, validarTokenNfc } from './nfcCrypto.js';

test('gera tokens NFC únicos e válidos', () => {
  const tokens = new Set(Array.from({ length: 100 }, gerarTokenNfc));
  assert.equal(tokens.size, 100);
  for (const token of tokens) assert.equal(validarTokenNfc(token), true);
});

test('rejeita tokens NFC com formato inválido', () => {
  assert.equal(validarTokenNfc(null), false);
  assert.equal(validarTokenNfc(''), false);
  assert.equal(validarTokenNfc('g'.repeat(64)), false);
  assert.equal(validarTokenNfc('a'.repeat(63)), false);
});
