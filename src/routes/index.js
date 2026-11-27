import { Router } from 'express';
import authRoutes from './authRoutes.js';
import eventRoutes from './eventRoutes.js';
import ticketRoutes from './ticketRoutes.js';
import scheduleRoutes from './scheduleRoutes.js';
import checkinRoutes from './checkinRoutes.js';
import reportRoutes from './reportRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/eventos', eventRoutes);
router.use('/ingressos', ticketRoutes);
router.use('/programacao', scheduleRoutes);
router.use('/checkin', checkinRoutes);
router.use('/relatorios', reportRoutes);

export default router;