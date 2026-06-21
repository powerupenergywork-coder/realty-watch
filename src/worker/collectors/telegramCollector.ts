import { collectRss } from './rssCollector.js';
import type { CollectedItem } from '../../types/index.js';

// Читает публичный Telegram-канал через tg.i-c-a.su (публичный RSS-прокси для Telegram)
export async function collectTelegramChannel(channel: string): Promise<CollectedItem[]> {
  const name = channel.replace(/^@/, '');

  // Пробуем несколько прокси по очереди
  const proxies = [
    `https://tg.i-c-a.su/rss/${name}`,
    `https://rsshub.app/telegram/channel/${name}`,
  ];

  for (const rssUrl of proxies) {
    try {
      const items = await collectRss(rssUrl);
      return items.map((i) => ({ ...i, sourceName: `Telegram: @${name}` }));
    } catch {
      // пробуем следующий прокси
    }
  }

  throw new Error(`Не удалось получить RSS для Telegram-канала @${name}`);
}
