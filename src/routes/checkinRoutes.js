import { Router } from 'express';
import * as checkinController from '../controllers/checkinController.js';
import authMiddleware from '../lib/middlewares/authMiddleware.js';
import roleMiddleware from '../lib/middlewares/roleMiddleware.js';

const router = Router();

router.post(
  '/validar',
  authMiddleware,
  roleMiddleware('ORGANIZADOR', 'EQUIPE'),
  checkinController.validar,
);

export default router;