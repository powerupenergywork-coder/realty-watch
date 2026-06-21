import { collectRss } from './rssCollector.js';
import type { CollectedItem } from '../../types/index.js';

function extractChannelId(input: string): string | null {
  // Принимает: полный URL канала или голый ID (UCxxxx...)
  const patterns = [
    /youtube\.com\/channel\/(UC[\w-]+)/,
    /youtube\.com\/@([\w-]+)/,
  ];
  for (const re of patterns) {
    const m = input.match(re);
    if (m) return m[1];
  }
  // Если передан голый ID канала
  if (/^UC[\w-]{22}$/.test(input)) return input;
  return null;
}

export async function collectYoutube(url: string): Promise<CollectedItem[]> {
  const channelId = extractChannelId(url);

  let rssUrl: string;
  if (channelId && channelId.startsWith('UC')) {
    rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  } else {
    // Для @handle — пробуем через rsshub как запасной вариант
    const handle = url.match(/youtube\.com\/@([\w-]+)/)?.[1] ?? url;
    rssUrl = `https://rsshub.app/youtube/user/@${handle}`;
  }

  const items = await collectRss(rssUrl);
  return items.map((i) => ({ ...i, sourceName: `YouTube: ${i.sourceName ?? url}` }));
}
