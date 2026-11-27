import path from "node:path";

/** Все пути считаются от рабочей папки бэкенда (корень репозитория RENT_platform_backend). */
const base = () => process.cwd();

/** Локальные фото, когда R2 не настроен (только разработка). */
export const dataDir = (...p: string[]) => path.join(process.env.DATA_DIR ?? path.join(base(), ".data"), ...p);

export const migrationsDir = () => process.env.MIGRATIONS_DIR ?? path.join(base(), "drizzle");

export const seedDir = (...p: string[]) => path.join(base(), "seed", ...p);
