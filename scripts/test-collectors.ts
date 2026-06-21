import 'dotenv/config';
import { runCollector } from '../src/worker/collectors/index.js';

async function test(label: string, fn: () => Promise<unknown>) {
  process.stdout.write(`\n🔄 ${label}... `);
  try {
    const result = await fn();
    const items = result as Array<{ title: string; url: string }>;
    console.log(`✅ ${items.length} записей`);
    if (items[0]) console.log(`   → ${items[0].title}`);
  } catch (e) {
    console.log(`❌ ${(e as Error).message}`);
  }
}

await test('RSS (lenta.ru)', () =>
  runCollector('rss', { url: 'https://lenta.ru/rss/news' }));

await test('YouTube (BBC News — реальный ID)', () =>
  runCollector('youtube', { url: 'https://www.youtube.com/channel/UC16niRr50-MSBwiO3YDb3RA' }));

await test('Telegram (@durov)', () =>
  runCollector('telegram_channel', { channel: 'durov' }));

await test('Reddit (r/Kazakhstan)', () =>
  runCollector('reddit', { query: 'r/Kazakhstan' }));

await test('NewsAPI (недвижимость Казахстан)', () =>
  runCollector('news_api', { query: 'недвижимость Казахстан' }));

await test('Web search (недвижимость Алматы 2024)', () =>
  runCollector('web_search', { query: 'недвижимость Алматы 2024' }));

console.log('\n✅ Тест коллекторов завершён');
