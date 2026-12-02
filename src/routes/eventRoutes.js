import { Router } from 'express';
import * as eventController from '../controllers/eventController.js';
import authMiddleware from '../lib/middlewares/authMiddleware.js';
import roleMiddleware from '../lib/middlewares/roleMiddleware.js';
import { receberCapa } from '../lib/capaEvento.js';

const router = Router();

router.get('/', eventController.listarPublicos);
router.get('/capas/:capaId', eventController.obterCapa);
router.get(
  '/gerenciar',
  authMiddleware,
  roleMiddleware('ORGANIZADOR'),
  eventController.listarDoOrganizador,
);
router.get(
  '/gerenciar/:eventoId',
  authMiddleware,
  roleMiddleware('ORGANIZADOR'),
  eventController.obterDoOrganizador,
);
router.get('/:eventoId', eventController.obterPublico);
router.post('/', authMiddleware, roleMiddleware('ORGANIZADOR'), receberCapa, eventController.criar);
router.put('/:eventoId', authMiddleware, roleMiddleware('ORGANIZADOR'), receberCapa, eventController.atualizar);
router.delete('/:eventoId', authMiddleware, roleMiddleware('ORGANIZADOR'), eventController.remover);

export default router;
