import 'dotenv/config';
import { collectRss } from '../src/worker/collectors/rssCollector.js';
import { collectWebSearch } from '../src/worker/collectors/webSearchCollector.js';
import { summarize } from '../src/worker/summarizer.js';
import type { CollectedItem } from '../src/types/index.js';

function sep(label: string) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`🧪 ${label}`);
  console.log('═'.repeat(60));
}

// ── Тест 1: реальные RSS-статьи + фильтрация по описанию ──────
sep('Тест 1 — RSS lenta.ru + описание темы');

console.log('📡 Собираю новости с lenta.ru...');
let items1: CollectedItem[] = [];
try {
  items1 = await collectRss('https://lenta.ru/rss/news');
  console.log(`Собрано: ${items1.length} статей`);
  items1.slice(0, 5).forEach((i, n) => console.log(`  [${n+1}] ${i.title}`));
} catch (e) { console.log('RSS ошибка:', (e as Error).message); }

console.log('\n🤖 Саммаризирую с фокусом на геополитику...');
const r1 = await summarize(items1, 'Мировая политика', 'переговоры, дипломатия, военные конфликты');
console.log(`Использовано статей: ${r1.itemsUsed}`);
console.log('\n── Результат ───────────────────────────────────────────');
console.log(r1.text);

// ── Тест 2: web search + описание темы ────────────────────────
sep('Тест 2 — Web Search "недвижимость Алматы" + описание');

console.log('📡 Собираю через web_search...');
let items2: CollectedItem[] = [];
try {
  items2 = await collectWebSearch('недвижимость Алматы новостройки цены 2026');
  console.log(`Собрано: ${items2.length} статей`);
  items2.forEach((i, n) => console.log(`  [${n+1}] ${i.title}`));
} catch (e) { console.log('Web search ошибка:', (e as Error).message); }

if (items2.length > 0) {
  console.log('\n🤖 Саммаризирую с фокусом на первичку...');
  const r2 = await summarize(
    items2,
    'Недвижимость Алматы',
    'только новостройки и цены на первичное жильё',
  );
  console.log(`Использовано статей: ${r2.itemsUsed}`);
  console.log('\n── Результат ───────────────────────────────────────────');
  console.log(r2.text);
}

// ── Тест 3: нерелевантная выборка ─────────────────────────────
sep('Тест 3 — нерелевантные статьи (проверяем честность)');

const items3: CollectedItem[] = [
  { title: 'Рецепт борща от шефа', url: 'https://example.com/1', sourceName: 'Кулинария.ру', summary: 'Как приготовить настоящий украинский борщ' },
  { title: 'Погода на выходные в Москве', url: 'https://example.com/2', sourceName: 'Погода.ру', summary: 'Ожидается дождь и похолодание' },
  { title: 'Новый фильм Marvel вышел в прокат', url: 'https://example.com/3', sourceName: 'Кино.ру', summary: 'Сборы первого уикенда превысили 200 млн долларов' },
];

console.log('🤖 Прогоняю нерелевантные статьи через тему "Рынок нефти"...');
const r3 = await summarize(items3, 'Рынок нефти', 'цены на нефть, добыча, ОПЕК, санкции');
console.log('\n── Результат ───────────────────────────────────────────');
console.log(r3.text);
console.log(`Использовано статей: ${r3.itemsUsed} (ожидаем 0)`);

console.log(`\n${'═'.repeat(60)}`);
console.log('✅ Тест саммаризатора завершён');
