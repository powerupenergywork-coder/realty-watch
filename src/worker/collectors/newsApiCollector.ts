import { env } from '../../config/env.js';
import type { CollectedItem } from '../../types/index.js';

type NewsApiArticle = {
  title: string;
  url: string;
  description: string | null;
  publishedAt: string;
  source: { name: string };
};

export async function collectNewsApi(query: string, lang = 'ru'): Promise<CollectedItem[]> {
  if (!env.NEWS_API_KEY) {
    throw new Error('NEWS_API_KEY не задан в .env');
  }

  const params = new URLSearchParams({
    q: query,
    language: lang,
    sortBy: 'publishedAt',
    pageSize: '20',
    apiKey: env.NEWS_API_KEY,
  });

  const res = await fetch(`https://newsapi.org/v2/everything?${params}`);
  if (!res.ok) {
    throw new Error(`NewsAPI ответил ${res.status}: ${await res.text()}`);
  }

  const data = await res.json() as { articles: NewsApiArticle[]; status: string; message?: string };

  if (data.status !== 'ok') {
    throw new Error(`NewsAPI error: ${data.message ?? data.status}`);
  }

  return data.articles.map((a) => ({
    title: a.title,
    url: a.url,
    summary: a.description ?? undefined,
    publishedAt: a.publishedAt,
    sourceName: a.source.name,
  }));
}
