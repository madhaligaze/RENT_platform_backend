# ORYN - бэкенд

API, который связывает витрину и админку. Единственный сервис с доступом к Postgres, Cloudflare R2, Telegram и почте.

**Стек:** Node 22, Fastify 5, Drizzle ORM, Postgres, sharp (обработка фото), jose (токены), zod.

> Разработка ведётся в основном репозитории [RENT_platform](https://github.com/madhaligaze/RENT_platform) (папка `backend/`) и публикуется сюда командой `pnpm publish:backend`. Правки, сделанные прямо здесь, при следующей публикации будут перезаписаны.

## Запуск

```bash
pnpm install
DATABASE_URL=postgres://… pnpm dev    # http://localhost:4000
```

Удобнее всё вместе из основного репозитория: `pnpm setup && pnpm dev` (поднимет и локальную базу).

При старте сервис сам: накатывает миграции из `drizzle/` → создаёт владельца из `ADMIN_EMAIL`/`ADMIN_PASSWORD` (если пользователей нет) → при `SEED_DEMO=1` заливает демо-объекты (фото из `seed/images/`).

## API

| | маршрут | кто вызывает |
|---|---|---|
| GET | `/health` | Railway (проверка живости) |
| GET | `/public/site`, `/public/taxonomy`, `/public/catalog`, `/public/properties/:slug` | витрина (заголовок `x-api-key`) |
| POST | `/public/leads` | витрина - заявки (5 в 10 минут с одного IP) |
| POST | `/admin/auth/login` | админка - вход, выдаёт токен |
| * | `/admin/*` | админка - `Authorization: Bearer <токен>` |

Типы запросов и ответов - `src/shared/contract.ts` (автокопия из основного репозитория).
После каждого изменения из админки бэкенд вызывает `POST {SITE_INTERNAL_URL}/api/revalidate`, и витрина сразу показывает новые данные.

## Railway

Сервис из этого репозитория, сборка по `Dockerfile`, проверка живости - `/health` (настройки хранятся в самом сервисе Railway, без `railway.json`).
Переменные - `.env.example`. В том же проекте Railway - сервис Postgres.

## Миграции

Схема - `src/db/schema.ts`. После изменения: `pnpm db:generate` → новый файл в `drizzle/` → применится при следующем запуске.
