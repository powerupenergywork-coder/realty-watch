import { InlineKeyboard } from 'grammy';

export function entityTypeKeyboard() {
  return new InlineKeyboard()
    .text('🌍 Общая тема', 'entity:general')
    .row()
    .text('👤 Конкретный человек', 'entity:person')
    .row()
    .text('🏢 Компания', 'entity:company');
}

export function sourceTypeKeyboard() {
  return new InlineKeyboard()
    .text('📰 Новости (по ключевым словам)', 'source:news_api')
    .row()
    .text('🔗 RSS-лента', 'source:rss')
    .row()
    .text('🔎 Веб-поиск (общий)', 'source:web_search')
    .row()
    .text('✅ Готово, сохранить тему', 'source:done');
}

export function topicListKeyboard(topics: { id: number; title: string; status: string }[]) {
  const kb = new InlineKeyboard();
  for (const t of topics) {
    const icon = t.status === 'active' ? '🟢' : '⏸️';
    kb.text(`${icon} ${t.title}`, `topic:${t.id}`).row();
  }
  return kb;
}

export function topicActionsKeyboard(topicId: number, isActive: boolean) {
  const kb = new InlineKeyboard();
  if (isActive) {
    kb.text('⏸️ Приостановить', `pause:${topicId}`);
  } else {
    kb.text('▶️ Возобновить', `resume:${topicId}`);
  }
  kb.row().text('🗑️ Удалить тему', `delete:${topicId}`);
  return kb;
}
