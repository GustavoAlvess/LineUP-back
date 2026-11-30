import test from 'node:test';
import assert from 'node:assert/strict';
import controllerHandler from './controllerHandler.js';
import { httpError } from './errors.js';

function criarResponse() {
  return {
    headersSent: false,
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('preserva status e mensagem dos erros de negócio', async () => {
  const res = criarResponse();
  const handler = controllerHandler('Falha inesperada.', async () => {
    throw httpError(400, 'E-mail inválido.');
  });

  await handler({}, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, { erro: 'E-mail inválido.' });
});

test('retorna a mensagem contextual do controller para erros internos', async () => {
  const res = criarResponse();
  const erroOriginal = console.error;
  console.error = () => {};
  try {
    const handler = controllerHandler('Não foi possível criar o evento.', async () => {
      throw new Error('detalhe interno');
    });

    await handler({}, res, () => {});
  } finally {
    console.error = erroOriginal;
  }

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { erro: 'Não foi possível criar o evento.' });
});

test('mapeia violação de unicidade do PostgreSQL para conflito', async () => {
  const res = criarResponse();
  const handler = controllerHandler('Não foi possível cadastrar o usuário.', async () => {
    throw Object.assign(new Error('duplicate key'), { code: '23505' });
  });

  await handler({}, res, () => {});

  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { erro: 'Não foi possível cadastrar o usuário.' });
});
