import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type DB = PostgresJsDatabase<typeof schema>;

type Holder = { db?: DB };
const g = globalThis as unknown as { __rentDb?: Holder };
const holder: Holder = (g.__rentDb ??= {});

/**
 * Одна база на витрину и админку: Railway Postgres в проде.
 * Локально `pnpm dev` поднимает PGlite-сервер и сам передаёт DATABASE_URL обоим приложениям.
 */
export async function getDb(): Promise<DB> {
  if (holder.db) return holder.db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL не задан. Локально запускайте через `pnpm dev` из корня репозитория.");
  const local = /localhost|127\.0\.0\.1/.test(url);
  const client = postgres(url, {
    // PGlite-сервер мультиплексирует соединения в одно — локально хватит одного на процесс
    max: local ? 1 : 10,
    prepare: false,
    // PGlite-сервер в разработке не умеет SSL
    ssl: local ? false : undefined,
    // PGlite-сервер теряет неименованный statement, когда драйвер дозапрашивает типы (enum-параметры).
    // На настоящем Postgres это не нужно.
    fetch_types: !local,
    onnotice: () => {},
  });
  holder.db = drizzle(client, { schema });
  return holder.db;
}

export { schema };
