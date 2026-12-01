import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { createReservation, getMyReservations } from './reservations.controller.js';

const router = Router();

router.post('/', authenticate, createReservation);
router.get('/me', authenticate, getMyReservations);

export default router;