import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env.js';
import type { CollectedItem } from '../types/index.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export type SummaryResult = {
  text: string;       // готовый текст для отправки в Telegram (HTML-разметка)
  itemsUsed: number;  // сколько статей вошло в сводку (после фильтрации)
};

export async function summarize(
  items: CollectedItem[],
  topicTitle: string,
  topicDescription?: string,
): Promise<SummaryResult> {
  if (items.length === 0) {
    return { text: '', itemsUsed: 0 };
  }

  // Формируем список статей для промпта
  const articleList = items
    .slice(0, 30) // не больше 30 штук чтобы не раздувать контекст
    .map((item, i) => {
      const parts = [`[${i + 1}] ${item.title}`];
      if (item.publishedAt) parts.push(`Дата: ${item.publishedAt}`);
      if (item.sourceName) parts.push(`Источник: ${item.sourceName}`);
      if (item.summary) parts.push(`Анонс: ${item.summary.slice(0, 200)}`);
      parts.push(`URL: ${item.url}`);
      return parts.join('\n');
    })
    .join('\n\n');

  const relevanceClause = topicDescription
    ? `Тема интересует пользователя в следующем разрезе: "${topicDescription}". Включай только статьи, которые соответствуют этому фокусу. Нерелевантные — пропускай без упоминания.`
    : `Включай только статьи, напрямую относящиеся к теме "${topicTitle}".`;

  const prompt = `Ты — ассистент, который готовит ежедневный дайджест новостей для пользователя в Telegram.

Тема мониторинга: "${topicTitle}"
${relevanceClause}

Вот список найденных за сегодня статей:

${articleList}

Задача:
1. Отбери только релевантные статьи (если ничего подходящего нет — честно скажи об этом).
2. Напиши краткую сводку на русском языке — 3-7 пунктов, каждый пункт это одна ключевая новость/факт.
3. Используй HTML-разметку для Telegram: <b>жирный</b> для заголовков пунктов, <a href="URL">ссылка</a> для источников.
4. В конце добавь блок "🔗 Источники:" со списком ссылок.
5. Не пересказывай всё подряд — только самое важное и новое.
6. Общий объём — не более 15 строк.

Формат ответа — только готовый текст для Telegram, без пояснений от себя.`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  // Считаем сколько статей реально вошло в сводку (ищем [N] в тексте ответа)
  const usedIndexes = new Set<number>();
  for (const m of text.matchAll(/\[(\d+)\]/g)) {
    usedIndexes.add(Number(m[1]));
  }
  const itemsUsed = usedIndexes.size || (text.length > 50 ? 1 : 0);

  return { text, itemsUsed };
}
