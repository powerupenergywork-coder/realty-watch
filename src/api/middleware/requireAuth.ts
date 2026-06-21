import type { Request, Response, NextFunction } from 'express';
import { parseSessionToken } from './session.js';
import { getUserByTelegramId } from '../../services/userService.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.session as string | undefined;
  if (!token) {
    res.status(401).json({ error: 'Не авторизован' });
    return;
  }

  const payload = parseSessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Сессия недействительна или истекла' });
    return;
  }

  const user = await getUserByTelegramId(payload.telegramId);
  if (!user) {
    res.status(401).json({ error: 'Пользователь не найден' });
    return;
  }

  res.locals.user = user;
  next();
}
