import Parser from 'rss-parser';
import type { CollectedItem } from '../../types/index.js';

const parser = new Parser({ timeout: 10000 });

export async function collectRss(url: string): Promise<CollectedItem[]> {
  const feed = await parser.parseURL(url);

  return feed.items.slice(0, 20).map((item) => ({
    title: item.title ?? '(без заголовка)',
    url: item.link ?? url,
    summary: item.contentSnippet ?? item.content ?? undefined,
    publishedAt: item.pubDate ?? item.isoDate ?? undefined,
    sourceName: feed.title ?? undefined,
  }));
}
