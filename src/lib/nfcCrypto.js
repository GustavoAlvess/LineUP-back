import crypto from 'node:crypto';

function gerarTokenNfc() {
  return crypto.createHash('sha256').update(crypto.randomBytes(32)).digest('hex');
}

function validarTokenNfc(token) {
  return typeof token === 'string' && /^[a-f0-9]{64}$/i.test(token);
}

export { gerarTokenNfc, validarTokenNfc };