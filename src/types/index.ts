export type EntityType = 'general' | 'person' | 'company';
export type SourceType = 'news_api' | 'rss' | 'web_search';

export type SourceConfig =
  | { url: string } // rss
  | { query: string; lang?: string } // news_api
  | { query: string }; // web_search

export interface CollectedItem {
  title: string;
  url: string;
  summary?: string;
  publishedAt?: string;
  sourceName?: string;
}
