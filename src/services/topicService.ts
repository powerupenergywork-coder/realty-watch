import { eq, and, count } from 'drizzle-orm';
import { db } from '../db/client.js';
import { topics, sources, users } from '../db/schema.js';
import { getPlanLimits } from '../config/plans.js';
import type { EntityType, SourceType, SourceConfig } from '../types/index.js';

export class LimitExceededError extends Error {}

export async function createTopic(
  userId: number,
  input: {
    title: string;
    description?: string;
    entityType?: EntityType;
    entityName?: string;
  },
) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw new Error('Пользователь не найден');

  const limits = getPlanLimits(user.plan);

  const [{ value: topicsCount }] = await db
    .select({ value: count() })
    .from(topics)
    .where(eq(topics.userId, userId));

  if (topicsCount >= limits.maxTopics) {
    throw new LimitExceededError(
      `Достигнут лимит тем для тарифа "${user.plan}" (макс. ${limits.maxTopics}). Обновите тариф через /upgrade`,
    );
  }

  const [topic] = await db
    .insert(topics)
    .values({
      userId,
      title: input.title,
      description: input.description,
      entityType: input.entityType ?? 'general',
      entityName: input.entityName,
    })
    .returning();

  return topic;
}

export async function addSourceToTopic(
  topicId: number,
  userId: number,
  type: SourceType,
  config: SourceConfig,
) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw new Error('Пользователь не найден');

  const limits = getPlanLimits(user.plan);

  const [{ value: sourcesCount }] = await db
    .select({ value: count() })
    .from(sources)
    .where(eq(sources.topicId, topicId));

  if (sourcesCount >= limits.maxSourcesPerTopic) {
    throw new LimitExceededError(
      `Достигнут лимит источников на тему для тарифа "${user.plan}" (макс. ${limits.maxSourcesPerTopic})`,
    );
  }

  const [source] = await db
    .insert(sources)
    .values({ topicId, type, config })
    .returning();

  return source;
}

export async function listUserTopics(userId: number) {
  return db.query.topics.findMany({
    where: eq(topics.userId, userId),
    with: { sources: true },
  });
}

export async function setTopicStatus(topicId: number, userId: number, status: 'active' | 'paused') {
  await db
    .update(topics)
    .set({ status })
    .where(and(eq(topics.id, topicId), eq(topics.userId, userId)));
}

export async function deleteTopic(topicId: number, userId: number) {
  await db.delete(topics).where(and(eq(topics.id, topicId), eq(topics.userId, userId)));
}
