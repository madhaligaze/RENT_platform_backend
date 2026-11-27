import { env } from "../env";
import type { CacheTag } from "../shared/tags";

/**
 * Витрина кэширует данные API. После изменений из админки просим её сбросить кэш по тегам.
 * Если витрина недоступна, она обновится сама в течение нескольких минут (страховочный cacheLife).
 */
export async function refreshSite(...tags: CacheTag[]) {
  try {
    const res = await fetch(`${env.siteInternalUrl}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.revalidateSecret}` },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn("[revalidate] витрина ответила", res.status);
  } catch (e) {
    console.warn("[revalidate] витрина недоступна:", e instanceof Error ? e.message : e);
  }
}
