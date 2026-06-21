import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../config/env.js';
import type { CollectedItem } from '../../types/index.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

type SearchResult = { type: 'web_search_result'; url: string; title: string; encrypted_content: string };

export async function collectWebSearch(query: string): Promise<CollectedItem[]> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    tools: [{ type: 'web_search_20250305', name: 'web_search' } as any],
    messages: [
      {
        role: 'user',
        content: `Найди последние новости и публикации по теме: "${query}". Используй поиск и верни результаты.`,
      },
    ],
  });

  const items: CollectedItem[] = [];

  for (const block of response.content) {
    if (block.type === 'tool_result' || block.type === 'tool_use') continue;
    // Извлекаем результаты поиска из tool_result блоков
  }

  // Результаты поиска находятся во входящих сообщениях tool_result
  // Anthropic возвращает их в content блоках типа 'web_search_result'
  for (const block of response.content) {
    if ((block as any).type === 'web_search_result') {
      const r = block as unknown as SearchResult;
      items.push({
        title: r.title,
        url: r.url,
        sourceName: new URL(r.url).hostname,
      });
    }
  }

  // Если результаты не в content — делаем второй запрос чтобы получить структурированный список
  if (items.length === 0) {
    const followUp = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      tools: [{ type: 'web_search_20250305', name: 'web_search' } as any],
      messages: [
        { role: 'user', content: `Найди последние новости по теме: "${query}". Используй поиск.` },
        { role: 'assistant', content: response.content },
        {
          role: 'user',
          content: 'Перечисли найденные статьи в формате JSON: [{"title":"...","url":"...","summary":"..."}]',
        },
      ],
    });

    for (const block of followUp.content) {
      if (block.type !== 'text') continue;
      const match = block.text.match(/\[[\s\S]*\]/);
      if (!match) continue;
      try {
        const parsed = JSON.parse(match[0]) as Array<{ title: string; url: string; summary?: string }>;
        for (const r of parsed) {
          if (r.title && r.url) {
            items.push({ title: r.title, url: r.url, summary: r.summary, sourceName: 'web_search' });
          }
        }
      } catch { /* не JSON — пропускаем */ }
    }
  }

  return items;
}
