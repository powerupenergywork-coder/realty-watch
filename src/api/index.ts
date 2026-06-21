import express from 'express';
import cookieParser from 'cookie-parser';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { env } from '../config/env.js';
import { authRouter } from './routes/auth.js';
import { meRouter } from './routes/me.js';
import { topicsRouter } from './routes/topics.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

// Health check для Railway
app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api/me', meRouter);
app.use('/api/topics', topicsRouter);

// В продакшне раздаём собранный фронтенд
const __dirname = dirname(fileURLToPath(import.meta.url));
const webDist = join(__dirname, '../../dist/web');

if (existsSync(webDist)) {
  app.use(express.static(webDist));
  // SPA: все неизвестные маршруты отдают index.html
  app.get('*', (_req, res) => {
    res.sendFile(join(webDist, 'index.html'));
  });
}

app.listen(env.API_PORT, () => {
  console.log(`🚀 API сервер запущен на порту ${env.API_PORT}`);
});
