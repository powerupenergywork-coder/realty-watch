import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

export const meRouter = Router();

meRouter.get('/', requireAuth, (req, res) => {
  const user = res.locals.user as { id: number; telegramId: number; telegramUsername: string | null; plan: string };
  res.json({
    id: user.id,
    telegramId: user.telegramId,
    telegramUsername: user.telegramUsername,
    plan: user.plan,
  });
});
