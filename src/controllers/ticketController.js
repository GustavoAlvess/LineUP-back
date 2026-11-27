import * as ticketService from '../lib/services/ticketService.js';
import controllerHandler from '../lib/controllerHandler.js';

const criarLote = controllerHandler('Não foi possível criar o lote de ingressos.', async (req, res) => {
  res.status(201).json(await ticketService.criarLote(
    req.params.eventoId,
    req.user.id,
    req.body,
  ));
});

const listarLotes = controllerHandler('Não foi possível listar os lotes disponíveis.', async (req, res) => {
  res.json(await ticketService.listarLotes(req.params.eventoId));
});

const comprar = controllerHandler('Não foi possível realizar a compra do ingresso.', async (req, res) => {
  res.status(201).json(await ticketService.comprar(req.params.loteId, req.user.id));
});

const listarMinhasInscricoes = controllerHandler('Não foi possível listar suas inscrições.', async (req, res) => {
  res.json(await ticketService.listarMinhasInscricoes(req.user.id));
});

export { criarLote, listarLotes, comprar, listarMinhasInscricoes };