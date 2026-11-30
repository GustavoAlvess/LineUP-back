import * as checkinService from '../lib/services/checkinService.js';
import responderErroController from '../lib/controllerError.js';

const validar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const resultado = await checkinService.validar(req.body, req.user);
    return res.json(resultado);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível validar o ingresso.');
  }
};

export { validar };