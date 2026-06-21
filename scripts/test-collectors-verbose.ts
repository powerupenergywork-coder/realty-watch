import 'dotenv/config';
import { collectRss } from '../src/worker/collectors/rssCollector.js';
import { collectYoutube } from '../src/worker/collectors/youtubeCollector.js';
import { collectTelegramChannel } from '../src/worker/collectors/telegramCollector.js';
import { collectReddit } from '../src/worker/collectors/redditCollector.js';
import { collectNewsApi } from '../src/worker/collectors/newsApiCollector.js';
import { collectWebSearch } from '../src/worker/collectors/webSearchCollector.js';
import type { CollectedItem } from '../src/types/index.js';

function printItems(items: CollectedItem[]) {
  if (items.length === 0) {
    console.log('  (нет результатов)');
    return;
  }
  items.slice(0, 3).forEach((item, i) => {
    console.log(`  [${i + 1}] ${item.title}`);
    console.log(`       URL: ${item.url}`);
    if (item.publishedAt) console.log(`       Дата: ${item.publishedAt}`);
    if (item.summary)     console.log(`       Анонс: ${item.summary.slice(0, 100)}...`);
    if (item.sourceName)  console.log(`       Источник: ${item.sourceName}`);
  });
  if (items.length > 3) console.log(`  ... и ещё ${items.length - 3} записей`);
}

async function run(label: string, fn: () => Promise<CollectedItem[]>) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`📡 ${label}`);
  console.log('─'.repeat(60));
  const start = Date.now();
  try {
    const items = await fn();
    console.log(`✅ Получено: ${items.length} записей (${Date.now() - start}ms)`);
    printItems(items);
  } catch (e) {
    console.log(`❌ Ошибка: ${(e as Error).message}`);
  }
}

// ── RSS ────────────────────────────────────────────────────────
await run('RSS — lenta.ru (российские новости)', () =>
  collectRss('https://lenta.ru/rss/news'));

await run('RSS — tengrinews.kz (казахстанские новости)', () =>
  collectRss('https://tengrinews.kz/rss/'));

// ── YouTube ────────────────────────────────────────────────────
await run('YouTube — BBC News (UCVzHjqCl4kEMdQ3pXq_8G8A)', () =>
  collectYoutube('https://www.youtube.com/channel/UC16niRr50-MSBwiO3YDb3RA'));

// ── Telegram ───────────────────────────────────────────────────
await run('Telegram — @durov (канал Павла Дурова)', () =>
  collectTelegramChannel('durov'));

// ── Reddit ────────────────────────────────────────────────────
await run('Reddit — r/Kazakhstan', () =>
  collectReddit('r/Kazakhstan'));

await run('Reddit — поиск "real estate Kazakhstan"', () =>
  collectReddit('real estate Kazakhstan'));

// ── NewsAPI ───────────────────────────────────────────────────
await run('NewsAPI — "недвижимость Казахстан"', () =>
  collectNewsApi('недвижимость Казахстан'));

await run('NewsAPI — "real estate Kazakhstan" (en)', () =>
  collectNewsApi('real estate Kazakhstan', 'en'));

// ── Web Search ────────────────────────────────────────────────
await run('Web Search — "недвижимость Алматы 2024"', () =>
  collectWebSearch('недвижимость Алматы 2024'));

console.log(`\n${'═'.repeat(60)}`);
console.log('✅ Тест всех коллекторов завершён');
console.log('═'.repeat(60));
