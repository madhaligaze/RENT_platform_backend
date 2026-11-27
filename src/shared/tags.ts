// АВТОКОПИЯ из /shared основного репозитория - правьте там и запустите `pnpm sync:shared`.
/** Теги кэша витрины. Админка после изменений просит витрину сбросить нужные теги. */
export const TAGS = { site: "site", catalog: "catalog", taxonomy: "taxonomy" } as const;
export type CacheTag = (typeof TAGS)[keyof typeof TAGS];
