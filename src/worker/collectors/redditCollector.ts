import { collectRss } from './rssCollector.js';
import type { CollectedItem } from '../../types/index.js';

export async function collectReddit(query: string): Promise<CollectedItem[]> {
  // Принимает: "r/Kazakhstan", "Kazakhstan", поисковый запрос
  const clean = query.trim().replace(/^r\//, '');

  let rssUrl: string;
  if (/^\w+$/.test(clean)) {
    // Это название сабреддита — берём новые посты
    rssUrl = `https://www.reddit.com/r/${clean}/new.rss`;
  } else {
    // Это поисковый запрос — ищем по всему Reddit
    rssUrl = `https://www.reddit.com/search.rss?q=${encodeURIComponent(clean)}&sort=new`;
  }

  const items = await collectRss(rssUrl);
  return items.map((i) => ({ ...i, sourceName: `Reddit: ${query}` }));
}
