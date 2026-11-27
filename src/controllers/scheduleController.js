import * as scheduleService from '../lib/services/scheduleService.js';
import controllerHandler from '../lib/controllerHandler.js';

const listar = controllerHandler('Não foi possível listar a programação.', async (req, res) => {
  res.json(await scheduleService.listar(req.params.eventoId));
});

const criar = controllerHandler('Não foi possível criar o item de programação.', async (req, res) => {
  res.status(201).json(await scheduleService.criar(
    req.params.eventoId,
    req.user.id,
    req.body,
  ));
});

const favoritar = controllerHandler('Não foi possível favoritar o item de programação.', async (req, res) => {
  res.status(201).json(await scheduleService.favoritar(req.params.itemId, req.user.id));
});

const desfavoritar = controllerHandler('Não foi possível remover o favorito.', async (req, res) => {
  await scheduleService.desfavoritar(req.params.itemId, req.user.id);
  res.status(204).end();
});

export { listar, criar, favoritar, desfavoritar };