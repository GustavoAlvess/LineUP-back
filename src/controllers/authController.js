import * as authService from '../lib/services/authService.js';
import controllerHandler from '../lib/controllerHandler.js';

const registrar = controllerHandler('Não foi possível cadastrar o usuário.', async (req, res) => {
  res.status(201).json(await authService.registrar(req.body));
});

const autenticar = controllerHandler('Não foi possível autenticar o usuário.', async (req, res) => {
  res.json(await authService.autenticar(req.body));
});

export { registrar, autenticar };