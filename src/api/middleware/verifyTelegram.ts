import { createHmac, createHash, timingSafeEqual } from 'crypto';
import { env } from '../../config/env.js';

export type TelegramAuthData = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

/**
 * Проверяет подпись данных от Telegram Login Widget.
 * Алгоритм: https://core.telegram.org/widgets/login#checking-authorization
 */
export function verifyTelegramAuth(data: TelegramAuthData): boolean {
  const { hash, ...fields } = data;

  // Строка для проверки: поля отсортированы по алфавиту, каждое "key=value", через \n
  const checkString = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  // Секретный ключ = SHA256 от bot token
  const secretKey = createHash('sha256').update(env.TELEGRAM_BOT_TOKEN).digest();

  const expectedHash = createHmac('sha256', secretKey).update(checkString).digest('hex');

  // timingSafeEqual защищает от timing-атак
  return timingSafeEqual(Buffer.from(expectedHash), Buffer.from(hash));
}

/**
 * Проверяет, что данные не устарели (по умолчанию — не старше 1 часа).
 */
export function isTelegramAuthFresh(authDate: number, maxAgeSeconds = 3600): boolean {
  return Date.now() / 1000 - authDate < maxAgeSeconds;
}
