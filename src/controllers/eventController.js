import * as eventService from '../lib/services/eventService.js';
import responderErroController from '../lib/controllerError.js';
import { prepararCapa } from '../lib/capaEvento.js';

const obterCapa = async (req, res, next) => {
  try {
    const imagem = await eventService.obterCapa(req.params.capaId);
    return res.type('image/webp').set({
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    }).send(imagem);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível carregar a capa do evento.');
  }
};

const listarPublicos = async (req, res, next) => {
  try {
    const eventos = await eventService.listarPublicos();
    return res.json(eventos);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível listar os eventos publicados.');
  }
};

const obterPublico = async (req, res, next) => {
  try {
    const evento = await eventService.obterPublico(req.params.eventoId);
    return res.json(evento);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível buscar o evento.');
  }
};

const listarDoOrganizador = async (req, res, next) => {
  try {
    const eventos = await eventService.listarDoOrganizador(req.user.id);
    return res.json(eventos);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível listar os eventos do organizador.');
  }
};

const obterDoOrganizador = async (req, res, next) => {
  try {
    const evento = await eventService.obterDoOrganizador(req.params.eventoId, req.user.id);
    return res.json(evento);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível buscar o evento do organizador.');
  }
};

const criar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const evento = await eventService.criar(req.user.id, req.body, await prepararCapa(req.file));
    return res.status(201).json(evento);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível criar o evento.');
  }
};

const atualizar = async (req, res, next) => {
  try {
    const evento = await eventService.atualizar(req.params.eventoId, req.user.id, req.body, await prepararCapa(req.file));
    return res.json(evento);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível atualizar o evento.');
  }
};

const remover = async (req, res, next) => {
  try {
    await eventService.remover(req.params.eventoId, req.user.id);
    return res.status(204).end();
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível remover o evento.');
  }
};

export {
  obterCapa,
  listarPublicos,
  obterPublico,
  listarDoOrganizador,
  obterDoOrganizador,
  criar,
  atualizar,
  remover,
};
