# Mebix Backend

REST API интернет-магазина мебели Mebix.

## Стек

- Node.js + TypeScript
- Express
- Prisma + PostgreSQL
- Zod, JWT (access + refresh)

## Порт

`4000`

## Переменные окружения

Файл `.env`:

| Переменная            | Описание                          |
| --------------------- | --------------------------------- |
| `DATABASE_URL`        | PostgreSQL connection string      |
| `PORT`                | Порт API                          |
| `JWT_ACCESS_SECRET`   | Секрет access-токена              |
| `JWT_REFRESH_SECRET`  | Секрет refresh-токена             |
| `JWT_ACCESS_EXPIRES`  | TTL access (например `15m`)       |
| `JWT_REFRESH_EXPIRES` | TTL refresh (например `7d`)       |
| `CORS_ORIGINS`        | Разрешённые origins через запятую |
| `UPLOAD_DIR`          | Папка загрузок                    |
| `RUN_SEED`            | `true` — сид при старте в Docker  |

В Docker хост БД — `postgres`. Для локального запуска вне compose замените на `localhost`.

## Локальный запуск

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

## Docker

Из корня workspace:

```bash
docker compose up -d --build backend
```

## Основные эндпоинты

- `GET /health`
- `POST /api/auth/login|refresh|logout`, `GET /api/auth/me`
- `GET /api/categories`, `/api/products`, `/api/filters`, `/api/search`
- `GET|POST|PATCH|DELETE /api/cart`
- `POST /api/orders`, `POST /api/contact`
- `GET|POST /api/constructor/...`
- Staff: `/api/cms/...`, `/api/crm/...`
