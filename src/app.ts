import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { mkdirSync } from "node:fs";
import { env } from "./env";
import { HttpError } from "./lib/http";
import { localUploadsDir, r2Configured } from "./lib/storage";
import { getDb } from "./db";
import { sql } from "drizzle-orm";
import { publicRoutes } from "./routes/public";
import { adminRoutes } from "./routes/admin";

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.isProd ? "info" : "warn" },
    // За прокси Railway: реальный IP клиента - из X-Forwarded-For.
    trustProxy: true,
    bodyLimit: 4 * 1024 * 1024,
  });

  // Браузер в API не ходит (витрина и админка вызывают его со своих серверов); CORS - только для своих доменов.
  await app.register(cors, { origin: [env.siteUrl, env.adminUrl], credentials: false });
  await app.register(rateLimit, { global: false });
  await app.register(multipart, { limits: { fileSize: 25 * 1024 * 1024, files: 30 } });

  // Без R2 (локальная разработка) фото отдаёт сам бэкенд.
  if (!r2Configured()) {
    mkdirSync(localUploadsDir(), { recursive: true });
    await app.register(fastifyStatic, {
      root: localUploadsDir(),
      prefix: "/media/",
      immutable: true,
      maxAge: "365d",
    });
  }

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ error: err.message });
    const e = err as { statusCode?: number; message?: string };
    if (e.statusCode && e.statusCode < 500) return reply.status(e.statusCode).send({ error: e.message ?? "Ошибка запроса" });
    req.log.error(err);
    return reply.status(500).send({ error: "Внутренняя ошибка сервера" });
  });

  app.get("/health", async () => {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return { ok: true };
  });

  await app.register(publicRoutes, { prefix: "/public" });
  await app.register(adminRoutes, { prefix: "/admin" });
  return app;
}
