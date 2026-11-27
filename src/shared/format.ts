// АВТОКОПИЯ из /shared основного репозитория — правьте там и запустите `pnpm sync:shared`.
import type { Locale } from "./i18n";

/*
  Форматирование без Intl: ICU в Node и в браузерах расходится (особенно для kk-KZ),
  а один и тот же компонент рендерится и на сервере, и на клиенте — расхождение ломает гидрацию.
*/

const nbsp = " ";
const decimalSep: Record<Locale, string> = { ru: ",", kz: ",", en: "." };

export function formatNumber(value: number, locale: Locale, digits = 0): string {
  const factor = 10 ** digits;
  const rounded = Math.round(Math.abs(value) * factor) / factor;
  const [int, frac] = rounded.toFixed(digits).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, locale === "en" ? "," : nbsp);
  const fracClean = frac?.replace(/0+$/, "");
  return `${value < 0 ? "−" : ""}${grouped}${fracClean ? decimalSep[locale] + fracClean : ""}`;
}

export function formatArea(value: number, locale: Locale): string {
  return `${formatNumber(value, locale, 1)}${nbsp}м²`;
}

export function formatMoney(value: number, locale: Locale): string {
  return `${formatNumber(Math.round(value), locale)}${nbsp}₸`;
}

const months: Record<Locale, string[]> = {
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  kz: ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** Дата «2027-01-15» → «15 января 2027» / «2027 ж. 15 қаңтар» / «15 January 2027». */
export function formatDate(iso: string, locale: Locale): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const month = months[locale][m - 1];
  if (locale === "kz") return `${y}${nbsp}ж. ${d}${nbsp}${month}`;
  return `${d}${nbsp}${month} ${y}`;
}

export function slugify(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l",
    м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh",
    щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u",
    ү: "u", һ: "h", і: "i",
  };
  return input
    .toLowerCase()
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Телефон только цифрами для tel: и wa.me. */
export function phoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

/**
 * Дата и время по Алматы (UTC+5, единый пояс Казахстана с 2024 г.) без Intl —
 * одинаково на сервере и в браузере: «28.11, 14:05».
 */
export function formatDateTimeKz(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
