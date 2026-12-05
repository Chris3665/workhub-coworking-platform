import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import authRoutes from './modules/auth/auth.routes.js';
import spacesRoutes from './modules/spaces/spaces.routes.js';
import reservationRoutes from './modules/reservations/reservations.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

const app = express();



app.use(cors());
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));


app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'WorkHub API running in UTC' });
});

app.use('/api/auth', authRoutes);
app.use('/api/spaces', spacesRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin', adminRoutes);

export default app;