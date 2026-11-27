import nodemailer from "nodemailer";
import type { SiteSettings } from "./site-settings";

export type LeadNotice = {
  name: string;
  phone: string;
  email?: string | null;
  company?: string | null;
  message?: string | null;
  property?: { code: string; title: string; url: string } | null;
  adminUrl: string;
};

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

function lines(n: LeadNotice): string[] {
  return [
    n.property ? `Объект: ${n.property.code} - ${n.property.title}` : "Общая заявка (без объекта)",
    `Имя: ${n.name}`,
    `Телефон: ${n.phone}`,
    n.company ? `Компания: ${n.company}` : "",
    n.email ? `Email: ${n.email}` : "",
    n.message ? `Комментарий: ${n.message}` : "",
  ].filter(Boolean);
}

async function sendTelegram(n: LeadNotice, chatId: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return;
  const text = [
    "<b>Новая заявка с сайта</b>",
    ...lines(n).map(esc),
    n.property ? `<a href="${n.property.url}">Открыть объект</a>` : "",
    `<a href="${n.adminUrl}">Заявки в личном кабинете</a>`,
  ]
    .filter(Boolean)
    .join("\n");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) console.error("[notify] telegram", res.status, await res.text());
}

async function sendEmail(n: LeadNotice, to: string) {
  const host = process.env.SMTP_HOST;
  if (!host || !to.trim()) return;
  const port = Number(process.env.SMTP_PORT ?? 465);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    to,
    subject: n.property ? `Заявка: ${n.property.code} - ${n.name}` : `Заявка с сайта - ${n.name}`,
    text: [...lines(n), "", n.property?.url ?? "", n.adminUrl].join("\n"),
  });
}

/** Шлёт уведомления во все настроенные каналы. Ошибки одного канала не мешают другим. */
export async function notifyLead(n: LeadNotice, settings: SiteSettings["notify"]) {
  const results = await Promise.allSettled([
    sendTelegram(n, settings.telegramChatId || process.env.TELEGRAM_CHAT_ID || ""),
    sendEmail(n, settings.emails || process.env.NOTIFY_EMAILS || ""),
  ]);
  for (const r of results) if (r.status === "rejected") console.error("[notify]", r.reason);
}

export async function sendTestTelegram(chatId: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, error: "Не задан TELEGRAM_BOT_TOKEN в переменных окружения" };
  if (!chatId) return { ok: false, error: "Укажите ID чата" };
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: "Проверка: уведомления о заявках настроены ✅" }),
  });
  if (res.ok) return { ok: true };
  const body = (await res.json().catch(() => ({}))) as { description?: string };
  return { ok: false, error: body.description ?? `HTTP ${res.status}` };
}
