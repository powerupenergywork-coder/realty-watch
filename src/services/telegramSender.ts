import { Bot } from 'grammy';
import { env } from '../config/env.js';

const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

export async function sendDigestMessage(telegramId: number, text: string): Promise<void> {
  await bot.api.sendMessage(telegramId, text, { parse_mode: 'HTML' });
}
