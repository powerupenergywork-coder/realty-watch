import { Bot } from 'grammy';
import { env } from '../config/env.js';
import { startCommand } from './commands/start.js';
import {
  listTopicsCommand,
  handleTopicDetailsCallback,
  handlePauseResumeCallback,
  handleDeleteTopicCallback,
} from './commands/listTopics.js';
import { upgradeCommand } from './commands/upgrade.js';

const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

// ---------- Команды ----------
bot.command('start', startCommand);
bot.command('mytopics', listTopicsCommand);
bot.command('upgrade', upgradeCommand);

// ---------- Callback-кнопки ----------
bot.callbackQuery(/^topic:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  await handleTopicDetailsCallback(ctx, Number(ctx.match[1]));
});

bot.callbackQuery(/^(pause|resume):(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const action = ctx.match[1] as 'pause' | 'resume';
  await handlePauseResumeCallback(ctx, Number(ctx.match[2]), action);
});

bot.callbackQuery(/^delete:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  await handleDeleteTopicCallback(ctx, Number(ctx.match[1]));
});

// ---------- Обработка ошибок ----------
bot.catch((err) => {
  console.error('❌ Ошибка в боте:', err.error);
});

bot.start();
console.log('🤖 Бот запущен');
