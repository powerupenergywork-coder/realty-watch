import express from 'express';
import cookieParser from 'cookie-parser';
import { env } from '../config/env.js';
import { authRouter } from './routes/auth.js';
import { meRouter } from './routes/me.js';
import { topicsRouter } from './routes/topics.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/me', meRouter);
app.use('/api/topics', topicsRouter);

app.listen(env.API_PORT, () => {
  console.log(`🚀 API сервер запущен на порту ${env.API_PORT}`);
});
