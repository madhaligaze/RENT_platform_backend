// АВТОКОПИЯ из /shared основного репозитория - правьте там и запустите `pnpm sync:shared`.
import { phoneDigits } from "./format";

export function telHref(phone: string): string {
  const d = phoneDigits(phone);
  return `tel:+${d}`;
}

export function whatsappHref(phone: string, text?: string): string {
  const d = phoneDigits(phone);
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Подставляет {code}, {title}, {url} в шаблон сообщения WhatsApp из настроек. */
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
