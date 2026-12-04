import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { createReservation, getMyReservations, cancelReservation } from './reservations.controller.js';

const router = Router();

router.post('/', authenticate, createReservation);
router.get('/me', authenticate, getMyReservations);
router.patch('/:id/cancel', authenticate, cancelReservation);

export default router;