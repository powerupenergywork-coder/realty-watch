# Локальный запуск realty-watch — пошагово

Это нужно выполнить **на твоей машине** (не у меня в песочнице — у меня нет
сети до Telegram и Docker недоступен). Дальше — copy-paste команды.

## Шаг 0: Проверь, что установлено
```bash
node --version   # нужен v18+, у нас тестировалось на v22
docker --version # для локального Postgres
```
Если Docker не установлен — поставь Docker Desktop: https://www.docker.com/products/docker-desktop/
Если Node не установлен — https://nodejs.org (LTS-версия)

## Шаг 1: Получи токен Telegram-бота
1. Открой Telegram, найди **@BotFather**
2. Отправь `/newbot`
3. Дай боту имя (любое) и username (должен заканчиваться на `bot`, например `my_realty_watch_bot`)
4. BotFather пришлёт токен вида `123456789:AAH...` — сохрани его, понадобится в `.env`

## Шаг 2: Получи Anthropic API ключ
1. Зайди на https://console.anthropic.com/settings/keys
2. Создай ключ, сохрани (показывается один раз)

## Шаг 3: Подними Postgres локально
```bash
docker run --name realty-watch-db \
  -e POSTGRES_USER=realty \
  -e POSTGRES_PASSWORD=realty_dev_pass \
  -e POSTGRES_DB=realty_watch \
  -p 5432:5432 \
  -d postgres:16
```
Проверь, что контейнер поднялся:
```bash
docker ps
```
Должна быть строка с `realty-watch-db` и статусом `Up`.

## Шаг 4: Распакуй проект и поставь зависимости
Скопируй папку проекта (я пришлю архивом) к себе, затем:
```bash
cd realty-watch
npm install
```

## Шаг 5: Настрой .env
```bash
cp .env.example .env
```
Открой `.env` и заполни:
```
TELEGRAM_BOT_TOKEN=<токен из шага 1>
ANTHROPIC_API_KEY=<ключ из шага 2>
DATABASE_URL=postgresql://realty:realty_dev_pass@localhost:5432/realty_watch
NEWS_API_KEY=
DEFAULT_TIMEZONE=Asia/Almaty
```
(`NEWS_API_KEY` пока можно оставить пустым — он понадобится на следующем шаге для коллекторов)

## Шаг 6: Примени миграции к БД
```bash
npm run db:migrate
```
Ожидаемый вывод:
```
🔄 Применяю миграции...
✅ Миграции применены
```

Проверить, что таблицы создались, можно через Drizzle Studio:
```bash
npm run db:studio
```
Откроется веб-интерфейс (обычно на https://local.drizzle.studio) — должны быть видны 6 таблиц: users, topics, sources, digest_runs, sent_items, subscriptions.

## Шаг 7: Запусти бота
```bash
npm run dev:bot
```
Ожидаемый вывод:
```
🤖 Бот запущен
```

## Шаг 8: Протестируй в Telegram
1. Найди своего бота в Telegram по username, который задал в BotFather
2. Отправь `/start` — должен прийти приветственный текст
3. Отправь `/addtopic` — пройди диалог:
   - название темы → "Недвижимость Казахстан"
   - тип → "Общая тема"
   - описание → "цены, новые ЖК" (или "пропустить")
   - выбери источник, например "Веб-поиск" → введи запрос
   - нажми "Готово, сохранить тему"
4. Отправь `/mytopics` — должна показаться созданная тема с кнопками

## Если что-то не работает

**Бот не отвечает вообще:**
- Проверь, что процесс `npm run dev:bot` не упал с ошибкой в терминале
- Проверь токен — он должен быть скопирован полностью, без пробелов

**Ошибка подключения к БД:**
- `docker ps` — проверь, что контейнер запущен
- Проверь, что `DATABASE_URL` в `.env` совпадает с настройками контейнера

**Ошибка `TELEGRAM_BOT_TOKEN не задан` при старте:**
- Значит `.env` не подхватился или не заполнен — проверь, что файл называется именно `.env`, а не `.env.example`

## Остановить и почистить, когда закончишь тест
```bash
docker stop realty-watch-db
docker rm realty-watch-db
```
