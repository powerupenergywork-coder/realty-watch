import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../config/env.js';
import type { CollectedItem } from '../../types/index.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export async function collectWebSearch(query: string): Promise<CollectedItem[]> {
  // Просим Claude найти статьи и вернуть их строго в JSON
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    tools: [{ type: 'web_search_20250305', name: 'web_search' } as any],
    messages: [
      {
        role: 'user',
        content: `Найди 5-10 последних новостей и публикаций по теме: "${query}".

После поиска верни ТОЛЬКО JSON-массив найденных статей в формате:
[
  {
    "title": "заголовок статьи",
    "url": "https://...",
    "summary": "краткое описание 1-2 предложения",
    "publishedAt": "дата если известна",
    "sourceName": "название сайта"
  }
]

Ничего кроме JSON не пиши.`,
      },
    ],
  });

  // Извлекаем текст из последнего сообщения ответа
  const text = response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  if (!text.trim()) return [];

  // Ищем JSON-массив в ответе
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];

  try {
    const parsed = JSON.parse(match[0]) as Array<{
      title?: string;
      url?: string;
      summary?: string;
      publishedAt?: string;
      sourceName?: string;
    }>;

    return parsed
      .filter((r) => r.title && r.url)
      .map((r) => ({
        title: r.title!,
        url: r.url!,
        summary: r.summary,
        publishedAt: r.publishedAt,
        sourceName: r.sourceName ?? new URL(r.url!).hostname,
      }));
  } catch {
    return [];
  }
}
