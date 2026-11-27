import { Router } from 'express';
import * as authController from '../controllers/authController.js';

const router = Router();

router.post('/cadastro', authController.registrar);
router.post('/login', authController.autenticar);

export default router;