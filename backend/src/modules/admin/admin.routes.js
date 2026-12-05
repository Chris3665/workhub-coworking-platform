import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import { getDashboardStats } from './admin.controller.js';

const router = Router();

router.get('/stats', authenticate, authorize('ADMIN'), getDashboardStats);

export default router;