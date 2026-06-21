import { Router } from 'express';
import { verifyTelegramAuth, isTelegramAuthFresh } from '../middleware/verifyTelegram.js';
import { createSessionToken } from '../middleware/session.js';
import { getOrCreateUser } from '../../services/userService.js';
import type { TelegramAuthData } from '../middleware/verifyTelegram.js';

export const authRouter = Router();

// Только для локальной разработки — в продакшне недоступен
authRouter.post('/dev-login', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const { id, username } = req.body as { id?: number; username?: string };
  const telegramId = id ?? 123456789;
  const user = await getOrCreateUser(telegramId, username ?? 'testuser');
  const token = createSessionToken(user.telegramId);
  res.cookie('session', token, { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 30 });
  res.json({ ok: true, user: { id: user.id, telegramId: user.telegramId, plan: user.plan } });
});

authRouter.post('/telegram', async (req, res) => {
  const data = req.body as TelegramAuthData;

  if (!data?.id || !data?.auth_date || !data?.hash) {
    res.status(400).json({ error: 'Неверный формат данных' });
    return;
  }

  if (!isTelegramAuthFresh(data.auth_date)) {
    res.status(401).json({ error: 'Данные авторизации устарели' });
    return;
  }

  if (!verifyTelegramAuth(data)) {
    res.status(401).json({ error: 'Неверная подпись' });
    return;
  }

  const user = await getOrCreateUser(data.id, data.username);

  const token = createSessionToken(user.telegramId);

  res.cookie('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 дней
  });

  res.json({ ok: true, user: { id: user.id, telegramId: user.telegramId, plan: user.plan } });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('session');
  res.json({ ok: true });
});
