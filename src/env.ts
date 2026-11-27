/** Настройки бэкенда из переменных окружения (список — в .env.example). */

const isProd = process.env.NODE_ENV === "production";

function required(name: string, devFallback: string): string {
  const v = process.env[name];
  if (v) return v;
  if (isProd) throw new Error(`Переменная окружения ${name} обязательна в продакшене`);
  return devFallback;
}

const trim = (u: string) => u.replace(/\/$/, "");

export const env = {
  isProd,
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? (isProd ? "::" : "127.0.0.1"),
  databaseUrl: required("DATABASE_URL", ""),
  /** Публичный адрес самого бэкенда — для ссылок на фото, когда R2 не настроен. */
  publicUrl: trim(process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 4000}`),
  /** Витрина: публичный адрес (ссылки в уведомлениях) и внутренний (вебхук сброса кэша). */
  siteUrl: trim(process.env.SITE_URL ?? "http://localhost:3000"),
  siteInternalUrl: trim(process.env.SITE_INTERNAL_URL || process.env.SITE_URL || "http://localhost:3000"),
  adminUrl: trim(process.env.ADMIN_URL ?? "http://localhost:3001"),
  revalidateSecret: required("REVALIDATE_SECRET", "dev-revalidate-secret"),
  jwtSecret: required("JWT_SECRET", "dev-only-jwt-secret-change-me-dev-only-jwt-secret"),
  /** Ключ, с которым витрина ходит в /public. Пусто — публичное API открыто (локально). */
  publicApiKey: process.env.PUBLIC_API_KEY ?? "",
  seedDemo: process.env.SEED_DEMO === "1" || (!isProd && process.env.SEED_DEMO !== "0"),
};
