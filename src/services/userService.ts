import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { users } from '../db/schema.js';
import type { PlanType } from '../config/plans.js';

export async function getOrCreateUser(telegramId: number, username?: string) {
  const existing = await db.query.users.findFirst({
    where: eq(users.telegramId, telegramId),
  });

  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({
      telegramId,
      telegramUsername: username,
    })
    .returning();

  return created;
}

export async function getUserByTelegramId(telegramId: number) {
  return db.query.users.findFirst({
    where: eq(users.telegramId, telegramId),
  });
}

export async function setUserPlan(userId: number, plan: PlanType, expiresAt?: Date) {
  await db
    .update(users)
    .set({ plan, planExpiresAt: expiresAt })
    .where(eq(users.id, userId));
}
