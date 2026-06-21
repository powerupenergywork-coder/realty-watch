import type { CommandContext, Context } from 'grammy';
import { getOrCreateUser } from '../../services/userService.js';

export async function startCommand(ctx: CommandContext<Context>) {
  const tgUser = ctx.from;
  if (!tgUser) return;

  await getOrCreateUser(tgUser.id, tgUser.username);

  await ctx.reply(
    [
      '👋 Привет! Я слежу за интересующими вас темами и присылаю ежедневный дайджест.',
      '',
      'Команды:',
      '/addtopic — добавить новую тему для отслеживания',
      '/mytopics — список ваших тем',
      '/upgrade — улучшить тариф',
      '',
      'На бесплатном тарифе доступна 1 тема с 1 источником.',
    ].join('\n'),
  );
}
