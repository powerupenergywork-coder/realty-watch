import 'dotenv/config';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { db } from '../db/client.js';
import { topics, sources, users, digestRuns, sentItems } from '../db/schema.js';
import { runCollector } from './collectors/index.js';
import { summarize } from './summarizer.js';
import { sendDigestMessage } from '../services/telegramSender.js';
import type { CollectedItem, SourceType, SourceConfig } from '../types/index.js';

function contentHash(item: CollectedItem): string {
  return crypto
    .createHash('sha256')
    .update(item.url + item.title)
    .digest('hex')
    .slice(0, 64);
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

async function processTopics(): Promise<void> {
  const runDate = todayDate();
  console.log(`\n🚀 Daily digest — ${runDate}`);

  // Берём все активные темы со всеми источниками и пользователями
  const activeTopics = await db.query.topics.findMany({
    where: eq(topics.status, 'active'),
    with: {
      sources: { where: eq(sources.status, 'active') },
      user: true,
    },
  });

  console.log(`📋 Активных тем: ${activeTopics.length}`);

  for (const topic of activeTopics) {
    console.log(`\n── Тема [${topic.id}]: "${topic.title}" (${topic.sources.length} источников)`);

    if (topic.sources.length === 0) {
      console.log('  ⚠️  Нет источников — пропускаем');
      continue;
    }

    const user = topic.user as typeof users.$inferSelect;

    // Уже отправленные хэши по этой теме (для дедупликации)
    const alreadySent = await db.query.sentItems.findMany({
      where: eq(sentItems.topicId, topic.id),
      columns: { contentHash: true },
    });
    const sentHashes = new Set(alreadySent.map((s) => s.contentHash));

    // Собираем данные из всех источников
    const allItems: CollectedItem[] = [];
    for (const source of topic.sources) {
      try {
        const items = await runCollector(
          source.type as SourceType,
          source.config as SourceConfig,
        );
        allItems.push(...items);
        // Помечаем источник как рабочий
        await db
          .update(sources)
          .set({ lastCheckedAt: new Date(), status: 'active' })
          .where(eq(sources.id, source.id));

        console.log(`  ✅ [${source.type}] получено ${items.length} записей`);
      } catch (err) {
        console.error(`  ❌ [${source.type}] ошибка: ${(err as Error).message}`);
        // Помечаем источник как сломанный — воркер не падает из-за одного источника
        await db
          .update(sources)
          .set({ status: 'broken' })
          .where(eq(sources.id, source.id));
      }
    }

    // Дедупликация: оставляем только новые элементы
    const newItems = allItems.filter((item) => {
      const hash = contentHash(item);
      return !sentHashes.has(hash);
    });

    console.log(`  📊 Всего: ${allItems.length}, новых: ${newItems.length}`);

    if (newItems.length === 0) {
      // Нет новостей — записываем в БД, но НЕ отправляем в Telegram
      await db.insert(digestRuns).values({
        topicId: topic.id,
        runDate,
        itemsFound: 0,
        status: 'no_news',
      });
      console.log('  💤 Нет новых материалов — дайджест не отправляется');
      continue;
    }

    // Саммаризируем
    let summary: { text: string; itemsUsed: number };
    try {
      summary = await summarize(newItems, topic.title, topic.description ?? undefined);
    } catch (err) {
      console.error(`  ❌ Ошибка саммаризации: ${(err as Error).message}`);
      await db.insert(digestRuns).values({
        topicId: topic.id,
        runDate,
        itemsFound: newItems.length,
        status: 'error',
        errorMessage: (err as Error).message,
      });
      continue;
    }

    // Если саммаризатор решил что нет релевантных новостей
    if (!summary.text.trim() || summary.itemsUsed === 0) {
      await db.insert(digestRuns).values({
        topicId: topic.id,
        runDate,
        itemsFound: 0,
        status: 'no_news',
      });
      console.log('  💤 Нет релевантных материалов по теме — дайджест не отправляется');
      continue;
    }

    // Отправляем в Telegram
    const header = `📬 <b>Дайджест: ${topic.title}</b>\n\n`;
    const fullText = header + summary.text;

    try {
      await sendDigestMessage(user.telegramId, fullText);
      console.log(`  📨 Отправлено пользователю ${user.telegramId}`);
    } catch (err) {
      console.error(`  ❌ Ошибка отправки в Telegram: ${(err as Error).message}`);
      await db.insert(digestRuns).values({
        topicId: topic.id,
        runDate,
        itemsFound: newItems.length,
        status: 'error',
        errorMessage: (err as Error).message,
      });
      continue;
    }

    // Записываем успешный прогон в digest_runs
    const [digestRun] = await db
      .insert(digestRuns)
      .values({
        topicId: topic.id,
        runDate,
        itemsFound: newItems.length,
        status: 'success',
      })
      .returning();

    // Сохраняем отправленные элементы в sent_items (для дедупликации в следующий раз)
    const sentRecords = newItems.map((item) => ({
      topicId: topic.id,
      sourceUrl: item.url,
      contentHash: contentHash(item),
      digestRunId: digestRun.id,
    }));

    // Вставляем пачкой, игнорируя дубли (unique index защитит)
    for (const record of sentRecords) {
      try {
        await db.insert(sentItems).values(record).onConflictDoNothing();
      } catch { /* дубль — пропускаем */ }
    }

    console.log(`  ✅ Успех: ${newItems.length} новых материалов, digest_run #${digestRun.id}`);
  }

  console.log('\n✅ Daily digest завершён');
}

processTopics().catch((err) => {
  console.error('💥 Критическая ошибка воркера:', err);
  process.exit(1);
});
