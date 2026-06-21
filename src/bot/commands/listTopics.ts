import type { Context, CommandContext } from 'grammy';
import { getUserByTelegramId } from '../../services/userService.js';
import { listUserTopics, setTopicStatus, deleteTopic } from '../../services/topicService.js';
import { topicListKeyboard, topicActionsKeyboard } from '../keyboards.js';

export async function listTopicsCommand(ctx: CommandContext<Context>) {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;

  const user = await getUserByTelegramId(telegramId);
  if (!user) {
    await ctx.reply('Сначала выполните /start');
    return;
  }

  const topics = await listUserTopics(user.id);

  if (topics.length === 0) {
    await ctx.reply('У вас пока нет тем для отслеживания. Добавьте через /addtopic');
    return;
  }

  await ctx.reply('Ваши темы:', { reply_markup: topicListKeyboard(topics) });
}

export async function handleTopicDetailsCallback(ctx: Context, topicId: number) {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;

  const user = await getUserByTelegramId(telegramId);
  if (!user) return;

  const topics = await listUserTopics(user.id);
  const topic = topics.find((t) => t.id === topicId);
  if (!topic) {
    await ctx.reply('Тема не найдена.');
    return;
  }

  const sourcesList =
    topic.sources.length > 0
      ? topic.sources.map((s) => `  • ${s.type}`).join('\n')
      : '  (источников нет)';

  await ctx.reply(
    [
      `📌 ${topic.title}`,
      topic.description ? `Описание: ${topic.description}` : null,
      `Статус: ${topic.status === 'active' ? '🟢 активна' : '⏸️ на паузе'}`,
      `Источники:`,
      sourcesList,
    ]
      .filter(Boolean)
      .join('\n'),
    { reply_markup: topicActionsKeyboard(topic.id, topic.status === 'active') },
  );
}

export async function handlePauseResumeCallback(ctx: Context, topicId: number, action: 'pause' | 'resume') {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;
  const user = await getUserByTelegramId(telegramId);
  if (!user) return;

  await setTopicStatus(topicId, user.id, action === 'pause' ? 'paused' : 'active');
  await ctx.reply(action === 'pause' ? 'Тема приостановлена ⏸️' : 'Тема снова активна 🟢');
}

export async function handleDeleteTopicCallback(ctx: Context, topicId: number) {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;
  const user = await getUserByTelegramId(telegramId);
  if (!user) return;

  await deleteTopic(topicId, user.id);
  await ctx.reply('Тема удалена 🗑️');
}
