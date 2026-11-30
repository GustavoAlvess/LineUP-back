import * as ticketService from '../lib/services/ticketService.js';
import responderErroController from '../lib/controllerError.js';

const criarLote = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const lote = await ticketService.criarLote(req.params.eventoId, req.user.id, req.body);
    return res.status(201).json(lote);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível criar o lote de ingressos.');
  }
};

const listarLotes = async (req, res, next) => {
  try {
    const lotes = await ticketService.listarLotes(req.params.eventoId);
    return res.json(lotes);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível listar os lotes disponíveis.');
  }
};

const comprar = async (req, res, next) => {
  try {
    const inscricao = await ticketService.comprar(req.params.loteId, req.user.id);
    return res.status(201).json(inscricao);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível realizar a compra do ingresso.');
  }
};

const listarMinhasInscricoes = async (req, res, next) => {
  try {
    const inscricoes = await ticketService.listarMinhasInscricoes(req.user.id);
    return res.json(inscricoes);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível listar suas inscrições.');
  }
};

export { criarLote, listarLotes, comprar, listarMinhasInscricoes };