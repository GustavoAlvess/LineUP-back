import { Router } from 'express';
import * as scheduleController from '../controllers/scheduleController.js';
import authMiddleware from '../lib/middlewares/authMiddleware.js';
import roleMiddleware from '../lib/middlewares/roleMiddleware.js';

const router = Router();

router.get('/eventos/:eventoId', scheduleController.listar);
router.post(
  '/eventos/:eventoId',
  authMiddleware,
  roleMiddleware('ORGANIZADOR'),
  scheduleController.criar,
);
router.post(
  '/itens/:itemId/favoritos',
  authMiddleware,
  roleMiddleware('PARTICIPANTE'),
  scheduleController.favoritar,
);
router.delete(
  '/itens/:itemId/favoritos',
  authMiddleware,
  roleMiddleware('PARTICIPANTE'),
  scheduleController.desfavoritar,
);

export default router;