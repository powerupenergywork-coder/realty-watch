import { createHmac, createHash } from 'crypto';
import 'dotenv/config';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const BASE = `http://localhost:${process.env.API_PORT ?? 3000}`;

function makeHash(data: Record<string, string | number>) {
  const checkString = Object.entries(data)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secretKey = createHash('sha256').update(BOT_TOKEN).digest();
  return createHmac('sha256', secretKey).update(checkString).digest('hex');
}

// Логинимся
const authData = { id: 123456789, first_name: 'Test', username: 'testuser', auth_date: Math.floor(Date.now() / 1000) };
const loginRes = await fetch(`${BASE}/api/auth/telegram`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ ...authData, hash: makeHash(authData) }),
});
const cookie = loginRes.headers.get('set-cookie')!.split(';')[0];
const headers = { 'Content-Type': 'application/json', Cookie: cookie };

function print(label: string, status: number, body: unknown) {
  const ok = status < 400 ? '✅' : '❌';
  console.log(`\n${ok} ${label} — ${status}`);
  console.log(JSON.stringify(body, null, 2));
}

// 1. Список тем (пустой или нет)
const r1 = await fetch(`${BASE}/api/topics`, { headers });
print('GET /api/topics', r1.status, await r1.json());

// 2. Создать тему
const r2 = await fetch(`${BASE}/api/topics`, {
  method: 'POST', headers,
  body: JSON.stringify({ title: 'Недвижимость Алматы', entityType: 'general', description: 'Цены, новые ЖК, застройщики' }),
});
const topic = await r2.json();
print('POST /api/topics', r2.status, topic);
const topicId = topic.id;

// 3. Добавить источник
const r3 = await fetch(`${BASE}/api/topics/${topicId}/sources`, {
  method: 'POST', headers,
  body: JSON.stringify({ type: 'news_api', config: { query: 'недвижимость Алматы' } }),
});
print(`POST /api/topics/${topicId}/sources`, r3.status, await r3.json());

// 4. Список тем — теперь с источником
const r4 = await fetch(`${BASE}/api/topics`, { headers });
print('GET /api/topics (после добавления)', r4.status, await r4.json());

// 5. Пауза
const r5 = await fetch(`${BASE}/api/topics/${topicId}`, {
  method: 'PATCH', headers,
  body: JSON.stringify({ status: 'paused' }),
});
print(`PATCH /api/topics/${topicId} (пауза)`, r5.status, await r5.json());

// 6. История дайджестов (пустая)
const r6 = await fetch(`${BASE}/api/topics/${topicId}/digests`, { headers });
print(`GET /api/topics/${topicId}/digests`, r6.status, await r6.json());

// 7. Удалить тему
const r7 = await fetch(`${BASE}/api/topics/${topicId}`, { method: 'DELETE', headers });
print(`DELETE /api/topics/${topicId}`, r7.status, await r7.json());

// 8. Убеждаемся что тема удалена
const r8 = await fetch(`${BASE}/api/topics`, { headers });
print('GET /api/topics (после удаления)', r8.status, await r8.json());

console.log('\n✅ CRUD тест завершён');
