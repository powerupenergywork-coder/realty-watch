import type { SourceType, SourceConfig, CollectedItem } from '../../types/index.js';
import { collectRss } from './rssCollector.js';
import { collectYoutube } from './youtubeCollector.js';
import { collectTelegramChannel } from './telegramCollector.js';
import { collectReddit } from './redditCollector.js';
import { collectNewsApi } from './newsApiCollector.js';
import { collectWebSearch } from './webSearchCollector.js';

export async function runCollector(type: SourceType, config: SourceConfig): Promise<CollectedItem[]> {
  const cfg = config as Record<string, string>;

  switch (type) {
    case 'rss':
      return collectRss(cfg.url);
    case 'youtube':
      return collectYoutube(cfg.url);
    case 'telegram_channel':
      return collectTelegramChannel(cfg.channel);
    case 'reddit':
      return collectReddit(cfg.query);
    case 'news_api':
      return collectNewsApi(cfg.query, cfg.lang);
    case 'web_search':
      return collectWebSearch(cfg.query);
  }
}
