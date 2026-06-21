import {
  pgTable,
  pgEnum,
  serial,
  bigint,
  varchar,
  text,
  integer,
  timestamp,
  date,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const planEnum = pgEnum('plan', ['free', 'pro']);
export const userStatusEnum = pgEnum('user_status', ['active', 'paused', 'blocked']);
export const entityTypeEnum = pgEnum('entity_type', ['general', 'person', 'company']);
export const topicStatusEnum = pgEnum('topic_status', ['active', 'paused']);
export const frequencyEnum = pgEnum('frequency', ['daily', 'weekly']);
export const sourceTypeEnum = pgEnum('source_type', ['news_api', 'rss', 'web_search', 'telegram_channel', 'youtube', 'reddit']);
export const sourceStatusEnum = pgEnum('source_status', ['active', 'broken']);
export const digestRunStatusEnum = pgEnum('digest_run_status', ['success', 'no_news', 'error']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['active', 'cancelled', 'expired']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  telegramId: bigint('telegram_id', { mode: 'number' }).notNull().unique(),
  telegramUsername: varchar('telegram_username', { length: 255 }),
  plan: planEnum('plan').default('free').notNull(),
  planExpiresAt: timestamp('plan_expires_at'),
  status: userStatusEnum('status').default('active').notNull(),
  timezone: varchar('timezone', { length: 64 }).default('Asia/Almaty').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const topics = pgTable('topics', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  entityType: entityTypeEnum('entity_type').default('general').notNull(),
  entityName: varchar('entity_name', { length: 255 }),
  status: topicStatusEnum('status').default('active').notNull(),
  frequency: frequencyEnum('frequency').default('daily').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sources = pgTable('sources', {
  id: serial('id').primaryKey(),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
  type: sourceTypeEnum('type').notNull(),
  config: jsonb('config').notNull(),
  status: sourceStatusEnum('status').default('active').notNull(),
  lastCheckedAt: timestamp('last_checked_at'),
});

export const digestRuns = pgTable('digest_runs', {
  id: serial('id').primaryKey(),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
  runDate: date('run_date').notNull(),
  itemsFound: integer('items_found').default(0).notNull(),
  status: digestRunStatusEnum('status').notNull(),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sentItems = pgTable(
  'sent_items',
  {
    id: serial('id').primaryKey(),
    topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
    sourceUrl: text('source_url').notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    sentAt: timestamp('sent_at').defaultNow().notNull(),
    digestRunId: integer('digest_run_id').references(() => digestRuns.id, { onDelete: 'set null' }),
  },
  (t) => ({
    uniqTopicContentHash: uniqueIndex('uniq_topic_content_hash').on(t.topicId, t.contentHash),
  }),
);

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  plan: planEnum('plan').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at'),
  paymentProvider: varchar('payment_provider', { length: 64 }),
  status: subscriptionStatusEnum('status').default('active').notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  topics: many(topics),
  subscriptions: many(subscriptions),
}));

export const topicsRelations = relations(topics, ({ one, many }) => ({
  user: one(users, { fields: [topics.userId], references: [users.id] }),
  sources: many(sources),
  digestRuns: many(digestRuns),
  sentItems: many(sentItems),
}));

export const sourcesRelations = relations(sources, ({ one }) => ({
  topic: one(topics, { fields: [sources.topicId], references: [topics.id] }),
}));

export const digestRunsRelations = relations(digestRuns, ({ one, many }) => ({
  topic: one(topics, { fields: [digestRuns.topicId], references: [topics.id] }),
  sentItems: many(sentItems),
}));

export const sentItemsRelations = relations(sentItems, ({ one }) => ({
  topic: one(topics, { fields: [sentItems.topicId], references: [topics.id] }),
  digestRun: one(digestRuns, { fields: [sentItems.digestRunId], references: [digestRuns.id] }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
}));
