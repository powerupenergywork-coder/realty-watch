import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  createTopic,
  addSourceToTopic,
  listUserTopics,
  setTopicStatus,
  deleteTopic,
  LimitExceededError,
} from '../../services/topicService.js';
import { db } from '../../db/client.js';
import { digestRuns, topics } from '../../db/schema.js';
import type { SourceType, SourceConfig } from '../../types/index.js';

export const topicsRouter = Router();

// Все роуты требуют авторизации
topicsRouter.use(requireAuth);

// GET /api/topics — список тем пользователя с источниками
topicsRouter.get('/', async (_req, res) => {
  const user = res.locals.user;
  const list = await listUserTopics(user.id);
  res.json(list);
});

// POST /api/topics — создать тему
topicsRouter.post('/', async (req, res) => {
  const user = res.locals.user;
  const { title, description, entityType, entityName } = req.body as {
    title?: string;
    description?: string;
    entityType?: string;
    entityName?: string;
  };

  if (!title?.trim()) {
    res.status(400).json({ error: 'Поле title обязательно' });
    return;
  }

  try {
    const topic = await createTopic(user.id, { title: title.trim(), description, entityType: entityType as any, entityName });
    res.status(201).json(topic);
  } catch (err) {
    if (err instanceof LimitExceededError) {
      res.status(403).json({ error: err.message });
    } else {
      throw err;
    }
  }
});

// POST /api/topics/:id/sources — добавить источник к теме
topicsRouter.post('/:id/sources', async (req, res) => {
  const user = res.locals.user;
  const topicId = Number(req.params.id);

  // Проверяем что тема принадлежит пользователю
  const topic = await db.query.topics.findFirst({
    where: eq(topics.id, topicId),
  });
  if (!topic || topic.userId !== user.id) {
    res.status(404).json({ error: 'Тема не найдена' });
    return;
  }

  const { type, config } = req.body as { type?: SourceType; config?: SourceConfig };
  if (!type || !config) {
    res.status(400).json({ error: 'Поля type и config обязательны' });
    return;
  }

  try {
    const source = await addSourceToTopic(topicId, user.id, type, config);
    res.status(201).json(source);
  } catch (err) {
    if (err instanceof LimitExceededError) {
      res.status(403).json({ error: err.message });
    } else {
      throw err;
    }
  }
});

// PATCH /api/topics/:id — пауза или возобновление
topicsRouter.patch('/:id', async (req, res) => {
  const user = res.locals.user;
  const topicId = Number(req.params.id);
  const { status } = req.body as { status?: string };

  if (status !== 'active' && status !== 'paused') {
    res.status(400).json({ error: 'status должен быть "active" или "paused"' });
    return;
  }

  await setTopicStatus(topicId, user.id, status);
  res.json({ ok: true });
});

// DELETE /api/topics/:id — удалить тему
topicsRouter.delete('/:id', async (req, res) => {
  const user = res.locals.user;
  const topicId = Number(req.params.id);
  await deleteTopic(topicId, user.id);
  res.json({ ok: true });
});

// GET /api/topics/:id/digests — история дайджестов по теме
topicsRouter.get('/:id/digests', async (req, res) => {
  const user = res.locals.user;
  const topicId = Number(req.params.id);

  // Проверяем что тема принадлежит пользователю
  const topic = await db.query.topics.findFirst({
    where: eq(topics.id, topicId),
  });
  if (!topic || topic.userId !== user.id) {
    res.status(404).json({ error: 'Тема не найдена' });
    return;
  }

  const runs = await db.query.digestRuns.findMany({
    where: eq(digestRuns.topicId, topicId),
    orderBy: (t, { desc }) => [desc(t.runDate)],
    limit: 30,
  });

  res.json(runs);
});
