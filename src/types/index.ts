export type EntityType = 'general' | 'person' | 'company';
export type SourceType = 'news_api' | 'rss' | 'web_search' | 'telegram_channel' | 'youtube' | 'reddit';

export type SourceConfig =
  | { url: string }                    // rss, youtube (RSS-лента канала)
  | { query: string; lang?: string }   // news_api
  | { query: string }                  // web_search, reddit
  | { channel: string };               // telegram_channel (например: tengrinews_kz)

export interface CollectedItem {
  title: string;
  url: string;
  summary?: string;
  publishedAt?: string;
  sourceName?: string;
}
