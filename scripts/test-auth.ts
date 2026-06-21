import { createHmac, createHash } from 'crypto';
import 'dotenv/config';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const BASE_URL = `http://localhost:${process.env.API_PORT ?? 3000}`;

// Тестовые данные — имитируем ответ Telegram Login Widget
const authData = {
  id: 123456789,
  first_name: 'Test',
  username: 'testuser',
  auth_date: Math.floor(Date.now() / 1000),
};

// Считаем hash по алгоритму Telegram
function makeHash(data: Record<string, string | number>) {
  const checkString = Object.entries(data)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = createHash('sha256').update(BOT_TOKEN).digest();
  return createHmac('sha256', secretKey).update(checkString).digest('hex');
}

const hash = makeHash(authData);
const payload = { ...authData, hash };

console.log('📤 POST /api/auth/telegram');
console.log('Payload:', JSON.stringify(payload, null, 2));

// 1. Логинимся
const loginRes = await fetch(`${BASE_URL}/api/auth/telegram`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

const loginBody = await loginRes.json();
console.log(`\nСтатус: ${loginRes.status}`);
console.log('Ответ:', JSON.stringify(loginBody, null, 2));

const cookie = loginRes.headers.get('set-cookie');
console.log('Cookie:', cookie ? '✅ получен' : '❌ не получен');

if (!cookie) process.exit(1);

// Извлекаем значение cookie для следующего запроса
const sessionCookie = cookie.split(';')[0];

// 2. Проверяем GET /api/me
console.log('\n📤 GET /api/me');
const meRes = await fetch(`${BASE_URL}/api/me`, {
  headers: { Cookie: sessionCookie },
});

const meBody = await meRes.json();
console.log(`Статус: ${meRes.status}`);
console.log('Ответ:', JSON.stringify(meBody, null, 2));

// 3. Проверяем что без cookie — 401
console.log('\n📤 GET /api/me (без cookie)');
const meUnauth = await fetch(`${BASE_URL}/api/me`);
console.log(`Статус: ${meUnauth.status} (ожидаем 401)`);

console.log('\n✅ Тест завершён');
