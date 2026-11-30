import * as authService from '../lib/services/authService.js';
import responderErroController from '../lib/controllerError.js';

const registrar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const usuario = await authService.registrar(req.body);
    return res.status(201).json(usuario);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível cadastrar o usuário.');
  }
};

const autenticar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const resultado = await authService.autenticar(req.body);
    return res.json(resultado);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível autenticar o usuário.');
  }
};

export { registrar, autenticar };