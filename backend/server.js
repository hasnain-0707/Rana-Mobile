import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase } from './config/db.js';
import { autoSeedAdmin } from './config/seedAdmin.js';
import { protect } from './middleware/authMiddleware.js';
import { publicStats, adminDashboard } from './controllers/statsController.js';
import authRoutes from './routes/authRoutes.js';
import brandRoutes from './routes/brandRoutes.js';
import mobileRoutes from './routes/mobileRoutes.js';
import inquiryRoutes from './routes/inquiryRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const startedAt = Date.now();

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

app.get('/api/health', (_, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
}));
app.get('/api/stats', publicStats);
app.get('/api/admin/dashboard', protect, adminDashboard);

const limit = (max) => rateLimit({
  windowMs: 15 * 60 * 1000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
});
app.use('/api/auth/login', limit(100));
app.use('/api/auth/verify-otp', limit(100));
app.use('/api/auth/resend-otp', limit(50));
app.use('/api/inquiries', (req, res, next) => (req.method === 'POST' ? limit(20)(req, res, next) : next()));

app.use('/api/auth', authRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/mobiles', mobileRoutes);
app.use('/api/inquiries', inquiryRoutes);

app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const port = process.env.PORT || 5000;
connectDatabase()
  .then(async () => {
    await autoSeedAdmin();
    app.listen(port, () => console.log(`API running on port ${port}`));
  })
  .catch((error) => { console.error(error.message); process.exit(1); });
