import 'dotenv/config';
import { db } from '../src/db/client.js';
import { topics, sources, users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

// Берём первого пользователя из БД
const user = await db.query.users.findFirst();
if (!user) {
  console.log('❌ Нет пользователей. Сначала отправь /start боту или войди через веб.');
  process.exit(1);
}

console.log(`👤 Пользователь: ${user.telegramUsername ?? user.telegramId}`);

// Создаём тестовую тему
const [topic] = await db.insert(topics).values({
  userId: user.id,
  title: 'Тест воркера — Мировые новости',
  description: 'Геополитика, переговоры, международные события',
  entityType: 'general',
  status: 'active',
}).returning();

console.log(`📋 Тема создана: [${topic.id}] "${topic.title}"`);

// Добавляем RSS-источник (lenta.ru — стабильно работает)
await db.insert(sources).values({
  topicId: topic.id,
  type: 'rss',
  config: { url: 'https://lenta.ru/rss/news' },
  status: 'active',
});

console.log('🔗 Источник добавлен: RSS lenta.ru');
console.log('\n✅ Тестовая тема готова. Теперь запусти: npm run dev:worker');
