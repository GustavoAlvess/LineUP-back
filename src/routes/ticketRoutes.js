import { Router } from 'express';
import * as ticketController from '../controllers/ticketController.js';
import authMiddleware from '../lib/middlewares/authMiddleware.js';
import roleMiddleware from '../lib/middlewares/roleMiddleware.js';

const router = Router();

router.get('/eventos/:eventoId/lotes', ticketController.listarLotes);
router.post(
  '/eventos/:eventoId/lotes',
  authMiddleware,
  roleMiddleware('ORGANIZADOR'),
  ticketController.criarLote,
);
router.get(
  '/minhas-inscricoes',
  authMiddleware,
  roleMiddleware('PARTICIPANTE'),
  ticketController.listarMinhasInscricoes,
);
router.post(
  '/lotes/:loteId/comprar',
  authMiddleware,
  roleMiddleware('PARTICIPANTE'),
  ticketController.comprar,
);

export default router;