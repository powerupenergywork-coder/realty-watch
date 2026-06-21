import type { Context, CommandContext } from 'grammy';
import { getUserByTelegramId } from '../../services/userService.js';
import { createTopic, addSourceToTopic, LimitExceededError } from '../../services/topicService.js';
import { entityTypeKeyboard, sourceTypeKeyboard } from '../keyboards.js';
import type { EntityType, SourceType } from '../../types/index.js';

// Простая in-memory машина состояний диалога на пользователя.
// Для MVP достаточно; при росте нагрузки — вынести в Redis/БД.
type DraftState =
  | { step: 'awaiting_title' }
  | { step: 'awaiting_entity_type'; title: string }
  | { step: 'awaiting_entity_name'; title: string; entityType: EntityType }
  | { step: 'awaiting_description'; title: string; entityType: EntityType; entityName?: string }
  | { step: 'awaiting_source_type'; topicId: number }
  | { step: 'awaiting_source_value'; topicId: number; sourceType: SourceType };

const drafts = new Map<number, DraftState>();

export async function addTopicCommand(ctx: CommandContext<Context>) {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;

  drafts.set(telegramId, { step: 'awaiting_title' });
  await ctx.reply('Как назвать тему? Например: "Недвижимость Казахстан" или "Компания ТОО Ромашка"');
}

export async function handleTopicDialogText(ctx: Context) {
  const telegramId = ctx.from?.id;
  const text = ctx.message?.text;
  if (!telegramId || !text) return false;

  const draft = drafts.get(telegramId);
  if (!draft) return false; // не в диалоге — пусть обработают другие хендлеры

  switch (draft.step) {
    case 'awaiting_title': {
      drafts.set(telegramId, { step: 'awaiting_entity_type', title: text.trim() });
      await ctx.reply('Это отслеживание конкретного человека/компании или общая тема?', {
        reply_markup: entityTypeKeyboard(),
      });
      return true;
    }

    case 'awaiting_entity_name': {
      drafts.set(telegramId, {
        step: 'awaiting_description',
        title: draft.title,
        entityType: draft.entityType,
        entityName: text.trim(),
      });
      await ctx.reply(
        'Опишите, что именно интересует (для точной фильтрации новостей). Например: "изменения цен, новые проекты, судебные споры". Можно написать "пропустить".',
      );
      return true;
    }

    case 'awaiting_description': {
      const description = text.trim().toLowerCase() === 'пропустить' ? undefined : text.trim();

      const user = await getUserByTelegramId(telegramId);
      if (!user) {
        await ctx.reply('Сначала выполните /start');
        drafts.delete(telegramId);
        return true;
      }

      try {
        const topic = await createTopic(user.id, {
          title: draft.title,
          description,
          entityType: draft.entityType,
          entityName: draft.entityName,
        });

        drafts.set(telegramId, { step: 'awaiting_source_type', topicId: topic.id });
        await ctx.reply(`Тема "${topic.title}" создана. Теперь добавьте хотя бы один источник:`, {
          reply_markup: sourceTypeKeyboard(),
        });
      } catch (err) {
        if (err instanceof LimitExceededError) {
          await ctx.reply(`⚠️ ${err.message}`);
        } else {
          await ctx.reply('Произошла ошибка при создании темы. Попробуйте позже.');
          console.error(err);
        }
        drafts.delete(telegramId);
      }
      return true;
    }

    case 'awaiting_source_value': {
      const user = await getUserByTelegramId(telegramId);
      if (!user) return true;

      try {
        const config =
          draft.sourceType === 'rss'
            ? { url: text.trim() }
            : { query: text.trim() };

        await addSourceToTopic(draft.topicId, user.id, draft.sourceType, config);

        drafts.set(telegramId, { step: 'awaiting_source_type', topicId: draft.topicId });
        await ctx.reply('Источник добавлен ✅ Хотите добавить ещё один?', {
          reply_markup: sourceTypeKeyboard(),
        });
      } catch (err) {
        if (err instanceof LimitExceededError) {
          await ctx.reply(`⚠️ ${err.message}`);
          drafts.delete(telegramId);
        } else {
          await ctx.reply('Не удалось добавить источник. Попробуйте ещё раз.');
          console.error(err);
        }
      }
      return true;
    }

    default:
      return false;
  }
}

export async function handleEntityTypeCallback(ctx: Context, entityType: EntityType) {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;
  const draft = drafts.get(telegramId);
  if (!draft || draft.step !== 'awaiting_entity_type') return;

  if (entityType === 'general') {
    drafts.set(telegramId, {
      step: 'awaiting_description',
      title: draft.title,
      entityType,
    });
    await ctx.reply('Опишите, что именно интересует в этой теме (для точной фильтрации новостей).');
  } else {
    drafts.set(telegramId, { step: 'awaiting_entity_name', title: draft.title, entityType });
    await ctx.reply(entityType === 'person' ? 'Введите имя человека:' : 'Введите название компании:');
  }
}

export async function handleSourceTypeCallback(ctx: Context, sourceType: SourceType | 'done') {
  const telegramId = ctx.from?.id;
  if (!telegramId) return;
  const draft = drafts.get(telegramId);
  if (!draft || draft.step !== 'awaiting_source_type') return;

  if (sourceType === 'done') {
    drafts.delete(telegramId);
    await ctx.reply('Готово! Тема настроена и активна. Дайджест будет приходить ежедневно. Список тем — /mytopics');
    return;
  }

  drafts.set(telegramId, { step: 'awaiting_source_value', topicId: draft.topicId, sourceType });

  const prompts: Record<SourceType, string> = {
    rss: 'Пришлите ссылку на RSS-фид:',
    news_api: 'Введите ключевые слова для поиска в новостях:',
    web_search: 'Введите поисковый запрос:',
    telegram_channel: 'Введите имя канала без @ (например: tengrinews_kz):',
    youtube: 'Введите ссылку на YouTube-канал:',
    reddit: 'Введите название сабреддита (например: r/Kazakhstan):',
  };
  await ctx.reply(prompts[sourceType]);
}
