import * as scheduleService from '../lib/services/scheduleService.js';
import responderErroController from '../lib/controllerError.js';

const listar = async (req, res, next) => {
  try {
    const programacao = await scheduleService.listar(req.params.eventoId);
    return res.json(programacao);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível listar a programação.');
  }
};

const criar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const item = await scheduleService.criar(req.params.eventoId, req.user.id, req.body);
    return res.status(201).json(item);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível criar o item de programação.');
  }
};

const favoritar = async (req, res, next) => {
  try {
    const favorito = await scheduleService.favoritar(req.params.itemId, req.user.id);
    return res.status(201).json(favorito);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível favoritar o item de programação.');
  }
};

const desfavoritar = async (req, res, next) => {
  try {
    await scheduleService.desfavoritar(req.params.itemId, req.user.id);
    return res.status(204).end();
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível remover o favorito.');
  }
};

export { listar, criar, favoritar, desfavoritar };