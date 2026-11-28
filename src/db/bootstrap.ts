import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { count, eq, sql } from "drizzle-orm";
import { migrationsDir, seedDir } from "../lib/paths";
import { env } from "../env";
import sharp from "sharp";
import { hash } from "@node-rs/argon2";
import { getDb, schema, type DB } from "./index";
import { seedAmenities, seedDistricts, seedProperties, seedTypes } from "./seed-data";
import { processAndStore } from "../lib/images";
import { defaultSiteSettings } from "../lib/site-settings";

const log = (...a: unknown[]) => console.log("[bootstrap]", ...a);

/** База может подниматься дольше приложения (Railway, локальный PGlite-сервер) - ждём до 60 с. */
async function waitForDb(db: DB) {
  for (let i = 0; ; i++) {
    try {
      await db.execute(sql`select 1`);
      return;
    } catch (e) {
      if (i >= 30) throw e;
      if (i === 0) log("жду базу данных…");
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function migrateDb(db: DB) {
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  await migrate(db, { migrationsFolder: migrationsDir() });
}

async function ensureOwner(db: DB) {
  const [{ n }] = await db.select({ n: count() }).from(schema.users);
  if (n > 0) return;
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    if (process.env.NODE_ENV === "production") {
      log("ВНИМАНИЕ: нет пользователей и не заданы ADMIN_EMAIL / ADMIN_PASSWORD: вход в личный кабинет невозможен");
      return;
    }
    // вход для разработки и демонстрации; на проде владельца задают ADMIN_EMAIL / ADMIN_PASSWORD
    email = "admin";
    password = "admin";
  }
  await db.insert(schema.users).values({
    email: email.toLowerCase(),
    name: "Владелец",
    role: "owner",
    passwordHash: await hash(password),
  });
  log(`создан владелец ${email}${process.env.ADMIN_PASSWORD ? "" : " / пароль admin (только для разработки)"}`);
}

/** Фото для наполнения: сначала ваши генерации в seed/images, затем временные в seed/stock, иначе - заглушка. */
async function seedImage(name: string, color: string, label: string): Promise<Buffer> {
  for (const dir of ["images", "stock"]) {
    for (const ext of ["jpg", "jpeg", "png", "webp"]) {
      const file = seedDir(dir, `${name}.${ext}`);
      if (existsSync(file)) return readFile(file);
    }
  }
  return sharp(placeholderSvg(color, label, name)).jpeg({ quality: 88 }).toBuffer();
}

/**
 * Заглушка до реальных фото: тёмная «сцена» с градиентом цвета категории,
 * перспективная сетка как на архитектурной визуализации и подпись объекта.
 */
function placeholderSvg(color: string, label: string, seed: string): Buffer {
  const tall = seed.includes("mobile");
  const W = tall ? 1200 : 2000;
  const H = tall ? 2000 : 1300;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const vx = W * (0.3 + (h % 40) / 100);
  const vy = H * (0.42 + ((h >> 3) % 16) / 100);
  const rays = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21;
    const x = -W * 0.2 + t * W * 1.4;
    return `<line x1="${vx}" y1="${vy}" x2="${x}" y2="${H}"/><line x1="${vx}" y1="${vy}" x2="${x}" y2="0"/>`;
  }).join("");
  const floors = Array.from({ length: 9 }, (_, i) => {
    const k = Math.pow((i + 1) / 9, 1.8);
    const y1 = vy + (H - vy) * k;
    const y2 = vy - vy * k;
    return `<line x1="0" y1="${y1}" x2="${W}" y2="${y1}"/><line x1="0" y1="${y2}" x2="${W}" y2="${y2}"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="g" cx="${vx / W}" cy="${vy / H}" r="0.9">
        <stop offset="0" stop-color="${color}" stop-opacity="0.95"/>
        <stop offset="0.55" stop-color="${color}" stop-opacity="0.25"/>
        <stop offset="1" stop-color="#0d0d0c" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="#0d0d0c"/>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <g stroke="#ffffff" stroke-opacity="0.16" stroke-width="2">${rays}${floors}</g>
    <rect x="${vx - W * 0.06}" y="${vy - H * 0.09}" width="${W * 0.12}" height="${H * 0.18}" fill="#fff" fill-opacity="0.85"/>
    <text x="${W * 0.04}" y="${H - H * 0.05}" font-family="monospace" font-size="${Math.round(W / 34)}" fill="#fff" fill-opacity="0.7" letter-spacing="4">${label.toUpperCase()}</text>
  </svg>`;
  return Buffer.from(svg);
}

/** Схематичная планировка в стиле архитектурного чертежа. */
function planSvg(area: number, rooms: number, code: string): Buffer {
  const W = 1600;
  const H = 1100;
  const pad = 120;
  const w = W - pad * 2;
  const h = H - pad * 2 - 80;
  const cols = Math.max(1, Math.ceil(rooms / 2));
  const parts: string[] = [];
  for (let i = 1; i < cols; i++) {
    const x = pad + (w / cols) * i;
    parts.push(`<line x1="${x}" y1="${pad}" x2="${x}" y2="${pad + h * 0.55}" />`);
  }
  if (rooms > 1) parts.push(`<line x1="${pad}" y1="${pad + h * 0.55}" x2="${pad + w * 0.72}" y2="${pad + h * 0.55}" />`);
  const doors = Array.from({ length: cols }, (_, i) => {
    const x = pad + (w / cols) * i + 40;
    return `<path d="M${x} ${pad + h * 0.55} a60 60 0 0 1 60 -60" stroke-width="2" />`;
  }).join("");
  const windows = Array.from({ length: 8 }, (_, i) => {
    const x = pad + 60 + i * ((w - 120) / 8);
    return `<rect x="${x}" y="${pad - 6}" width="${(w - 120) / 8 - 30}" height="12" fill="#e7e6e2" stroke-width="2"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#e7e6e2"/>
  <g fill="none" stroke="#161615" stroke-width="10" stroke-linecap="square">
    <rect x="${pad}" y="${pad}" width="${w}" height="${h}" />
  </g>
  <g fill="none" stroke="#161615" stroke-width="5">${parts.join("")}${doors}</g>
  <g stroke="#161615">${windows}</g>
  <g font-family="monospace" fill="#161615">
    <text x="${pad}" y="${H - 70}" font-size="30">${code}   ${area} m²</text>
    <text x="${W - pad}" y="${H - 70}" font-size="30" text-anchor="end">PLAN 1:200</text>
    <line x1="${pad}" y1="${pad + h + 40}" x2="${pad + w}" y2="${pad + h + 40}" stroke="#161615" stroke-width="2"/>
    <text x="${pad + w / 2}" y="${pad + h + 30}" font-size="26" text-anchor="middle">${Math.round(Math.sqrt(area * 1.6))} m</text>
  </g></svg>`;
  return Buffer.from(svg);
}

async function addMedia(
  db: DB,
  input: Buffer,
  opts: { propertyId?: string; kind?: "photo" | "plan" | "asset"; sort?: number },
) {
  const img = await processAndStore(input);
  const [row] = await db
    .insert(schema.media)
    .values({
      propertyId: opts.propertyId ?? null,
      kind: opts.kind ?? "photo",
      key: img.key,
      width: img.width,
      height: img.height,
      variants: img.variants,
      blur: img.blur,
      tone: img.tone,
      sort: opts.sort ?? 0,
    })
    .returning({ id: schema.media.id });
  return row.id;
}

async function seedDemo(db: DB) {
  log("наполняю демо-данными…");
  const typeIds: Record<string, number> = {};
  for (const [i, ty] of seedTypes.entries()) {
    const cover = await addMedia(db, await seedImage(ty.cover, ty.color, ty.plural.ru), { kind: "asset" });
    const [row] = await db
      .insert(schema.propertyTypes)
      .values({
        slug: ty.slug,
        name: ty.name,
        plural: ty.plural,
        color: ty.color,
        ink: ty.ink,
        specTemplate: ty.specTemplate,
        coverMediaId: cover,
        sort: i,
      })
      .returning({ id: schema.propertyTypes.id });
    typeIds[ty.slug] = row.id;
  }
  const districtIds = await db
    .insert(schema.districts)
    .values(seedDistricts.map((d, i) => ({ ...d, sort: i })))
    .returning({ id: schema.districts.id });
  const amenityIds = await db
    .insert(schema.amenities)
    .values(seedAmenities.map((name, i) => ({ name, sort: i })))
    .returning({ id: schema.amenities.id });

  for (const [i, p] of seedProperties.entries()) {
    const ty = seedTypes.find((x) => x.slug === p.type)!;
    const [row] = await db
      .insert(schema.properties)
      .values({
        slug: p.slug,
        code: p.code,
        status: p.status,
        typeId: typeIds[p.type],
        districtId: districtIds[p.district - 1]?.id ?? null,
        title: p.title,
        summary: p.summary,
        description: p.description,
        address: p.address,
        lat: p.lat,
        lng: p.lng,
        area: p.area,
        areaMin: p.areaMin ?? null,
        floor: p.floor ?? null,
        floorsTotal: p.floorsTotal ?? null,
        ceilingHeight: p.ceilingHeight ?? null,
        priceMode: p.priceMode,
        price: p.price ?? null,
        utilitiesIncluded: p.utilitiesIncluded ?? false,
        availableFrom: p.availableFrom ?? null,
        featured: p.featured ?? false,
        specs: p.specs,
        extraSpecs: p.extraSpecs ?? [],
        sort: i,
      })
      .returning({ id: schema.properties.id });
    for (const [j, suffix] of ["a", "b", "c"].entries()) {
      const buf = await seedImage(`${p.photos}-${suffix}`, ty.color, `${p.code}   ${suffix}`);
      await addMedia(db, buf, { propertyId: row.id, sort: j });
    }
    if (p.type === "office" || p.type === "warehouse") {
      const rooms = p.type === "office" ? Number(p.specs.workplaces ?? 8) > 10 ? 2 : 4 : 2;
      await addMedia(db, planSvg(p.area, rooms, p.code), { propertyId: row.id, kind: "plan", sort: 100 });
    }
    if (p.amenities.length) {
      await db.insert(schema.propertyAmenities).values(
        p.amenities.map((a) => ({ propertyId: row.id, amenityId: amenityIds[a - 1].id })),
      );
    }
  }

  const heroDesktop = await addMedia(db, await seedImage("hero-desktop", "#3355ff", "ORYN"), { kind: "asset" });
  const heroMobile = await addMedia(db, await seedImage("hero-mobile", "#3355ff", "ORYN"), { kind: "asset" });
  await db
    .insert(schema.settings)
    .values({
      key: "site",
      value: { ...defaultSiteSettings, hero: { ...defaultSiteSettings.hero, desktopMediaId: heroDesktop, mobileMediaId: heroMobile } },
    })
    .onConflictDoNothing();
  log("демо-данные готовы");
}

let started: Promise<void> | null = null;

/**
 * Миграции, владелец и демо-наполнение. Выполняется при старте бэкенда - единственного сервиса с доступом к БД.
 */
export function bootstrap(): Promise<void> {
  started ??= (async () => {
    const db = await getDb();
    await waitForDb(db);
    await migrateDb(db);
    await ensureOwner(db);
    if (env.seedDemo) {
      const [{ n }] = await db.select({ n: count() }).from(schema.propertyTypes);
      if (n === 0) await seedDemo(db);
    }
    const [site] = await db.select().from(schema.settings).where(eq(schema.settings.key, "site"));
    if (!site) await db.insert(schema.settings).values({ key: "site", value: defaultSiteSettings });
  })();
  return started;
}
