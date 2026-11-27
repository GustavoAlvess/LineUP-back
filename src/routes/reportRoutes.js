import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import authMiddleware from '../lib/middlewares/authMiddleware.js';
import roleMiddleware from '../lib/middlewares/roleMiddleware.js';

const router = Router();

router.get(
  '/:eventoId',
  authMiddleware,
  roleMiddleware('ORGANIZADOR'),
  reportController.obter,
);

export default router;