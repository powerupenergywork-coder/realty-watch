import { Bot } from 'grammy';
import { env } from '../config/env.js';

const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}

export async function sendDigestMessage(telegramId: number, text: string): Promise<void> {
  try {
    await bot.api.sendMessage(telegramId, text, { parse_mode: 'HTML' });
  } catch {
    // HTML не прошёл парсинг — отправляем plain text
    await bot.api.sendMessage(telegramId, stripHtml(text));
  }
}
