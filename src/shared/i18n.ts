// АВТОКОПИЯ из /shared основного репозитория — правьте там и запустите `pnpm sync:shared`.
import type { I18nText } from "./contract";

export const locales = ["ru", "kz", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ru";

/** Код для <html lang> и hreflang: казахский по ISO — kk. */
export const htmlLang: Record<Locale, string> = { ru: "ru", kz: "kk", en: "en" };
export const localeLabel: Record<Locale, string> = { ru: "Рус", kz: "Қаз", en: "Eng" };
export const intlLocale: Record<Locale, string> = { ru: "ru-RU", kz: "kk-KZ", en: "en-US" };

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Текст объекта на нужном языке с откатом на русский. */
export function tr(text: I18nText | null | undefined, locale: Locale): string {
  if (!text) return "";
  const v = text[locale];
  return (v && v.trim()) || text.ru || "";
}

export function emptyI18n(): I18nText {
  return { ru: "", kz: "", en: "" };
}
