# База данных форума

Документация к части проекта, отвечающей за базу данных.

## Структура

| Путь | Назначение |
|---|---|
| `db/pool.js` | Пул подключений к PostgreSQL |
| `db/sql/01-schema.sql` | Создание таблиц, ключей и ограничений |
| `db/sql/02-functions.sql` | Функции и триггеры |
| `db/sql/03-views.sql` | Представления (views) |
| `db/sql/04-seed.sql` | Начальные данные (роли, категории и т.п.) |
| `db/scripts/create-db.js` | Создание базы данных |
| `db/scripts/migrate.js` | Применение SQL-миграций |
| `db/scripts/seed.js` | Наполнение тестовыми данными |
| `db/scripts/smoke-test.js` | Быстрая проверка подключения и таблиц |
| `db/utils/runSqlFile.js` | Утилита запуска SQL-файла |
| `db/forum_db.drawio` | ER-диаграмма (draw.io) |

## Основные таблицы

- `users` — пользователи
- `roles` — роли (администратор, модератор, пользователь)
- `categories` — категории (разделы форума)
- `forums` — подразделы внутри категорий
- `topics` — темы
- `posts` — сообщения
- `tags` — теги
- `topic_tags` — связь тем и тегов (M:N)
- `likes` — лайки сообщений
- `attachments` — вложения к сообщениям
- `private_messages` — личные сообщения

## Ключевые связи

- `roles` 1 → N `users`
- `categories` 1 → N `forums`
- `forums` 1 → N `topics`
- `users` 1 → N `topics`
- `topics` 1 → N `posts`
- `users` 1 → N `posts`
- `posts` 1 → N `attachments`
- `posts` 1 → N `likes`
- `topics` M → N `tags` (через `topic_tags`)
- `users` 1 → N `private_messages` (отправитель и получатель)

## Запуск

Перед запуском скопируйте `.env.example` в `.env` и укажите параметры подключения к PostgreSQL.

```bash
# Создать базу данных (один раз)
node db/scripts/create-db.js

# Применить миграции
npm run db:migrate

# Наполнить тестовыми данными
npm run db:seed

# Сбросить (migrate + seed заново)
npm run db:reset

# Проверка
npm run db:test
```