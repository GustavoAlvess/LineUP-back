import * as eventService from '../lib/services/eventService.js';
import controllerHandler from '../lib/controllerHandler.js';

const listarPublicos = controllerHandler('Não foi possível listar os eventos publicados.', async (req, res) => {
  res.json(await eventService.listarPublicos());
});

const obterPublico = controllerHandler('Não foi possível buscar o evento.', async (req, res) => {
  res.json(await eventService.obterPublico(req.params.eventoId));
});

const listarDoOrganizador = controllerHandler('Não foi possível listar os eventos do organizador.', async (req, res) => {
  res.json(await eventService.listarDoOrganizador(req.user.id));
});

const obterDoOrganizador = controllerHandler('Não foi possível buscar o evento do organizador.', async (req, res) => {
  res.json(await eventService.obterDoOrganizador(req.params.eventoId, req.user.id));
});

const criar = controllerHandler('Não foi possível criar o evento.', async (req, res) => {
  res.status(201).json(await eventService.criar(req.user.id, req.body));
});

const atualizar = controllerHandler('Não foi possível atualizar o evento.', async (req, res) => {
  res.json(await eventService.atualizar(req.params.eventoId, req.user.id, req.body));
});

const remover = controllerHandler('Não foi possível remover o evento.', async (req, res) => {
  await eventService.remover(req.params.eventoId, req.user.id);
  res.status(204).end();
});

export {
  listarPublicos,
  obterPublico,
  listarDoOrganizador,
  obterDoOrganizador,
  criar,
  atualizar,
  remover,
};