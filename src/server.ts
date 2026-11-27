import { buildApp } from "./app";
import { bootstrap } from "./db/bootstrap";
import { env } from "./env";

/** Старт: миграции и наполнение → HTTP-сервер. */
async function main() {
  await bootstrap();
  const app = await buildApp();
  await app.listen({ port: env.port, host: env.host });
  console.log(`[backend] API на http://${env.host === "::" ? "localhost" : env.host}:${env.port}`);

  const stop = async () => {
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((e) => {
  console.error("[backend] не удалось запуститься:", e);
  process.exit(1);
});
