import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(1, 'TELEGRAM_BOT_TOKEN не задан'),
  ANTHROPIC_API_KEY: z.string().min(1, 'ANTHROPIC_API_KEY не задан'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL не задан'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET должен быть не менее 16 символов'),
  NEWS_API_KEY: z.string().optional(),
  DEFAULT_TIMEZONE: z.string().default('Asia/Almaty'),
  API_PORT: z.coerce.number().default(3000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Ошибка конфигурации окружения:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
