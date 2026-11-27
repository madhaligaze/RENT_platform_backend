# Бэкенд ORYN (репозиторий RENT_platform_backend). При старте: миграции → владелец → (SEED_DEMO=1) демо → API.
FROM node:22-slim AS base
RUN corepack enable && corepack prepare pnpm@12.3.4 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM node:22-slim AS run
WORKDIR /app
# :: — слушаем и IPv6: витрина и админка ходят по внутренней сети Railway
ENV NODE_ENV=production PORT=4000 HOST=::
RUN groupadd -r app && useradd -r -g app app && mkdir -p /app/.data && chown app:app /app/.data
COPY --from=prod-deps --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/dist ./dist
COPY --chown=app:app package.json ./
COPY --chown=app:app drizzle ./drizzle
COPY --chown=app:app seed ./seed
USER app
EXPOSE 4000
CMD ["node", "--enable-source-maps", "dist/server.js"]
