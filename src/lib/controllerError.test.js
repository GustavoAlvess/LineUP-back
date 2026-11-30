import test from 'node:test';
import assert from 'node:assert/strict';
import responderErroController from './controllerError.js';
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

test('preserva o status e a mensagem dos erros de validação', () => {
  const res = criarResponse();
  responderErroController(httpError(400, 'E-mail inválido.'), res, () => {}, 'Falha interna.');

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, { erro: 'E-mail inválido.' });
});

test('mapeia violação de unicidade do PostgreSQL para conflito', () => {
  const res = criarResponse();
  responderErroController(
    Object.assign(new Error('duplicate key'), { code: '23505' }),
    res,
    () => {},
    'Não foi possível cadastrar o usuário.',
  );

  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { erro: 'Não foi possível cadastrar o usuário.' });
});

test('usa a mensagem do controller para erros internos', () => {
  const res = criarResponse();
  const erroOriginal = console.error;
  console.error = () => {};
  try {
    responderErroController(new Error('detalhe interno'), res, () => {}, 'Falha ao criar evento.');
  } finally {
    console.error = erroOriginal;
  }

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { erro: 'Falha ao criar evento.' });
});
