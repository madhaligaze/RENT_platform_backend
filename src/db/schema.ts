import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
  date,
  index,
} from "drizzle-orm/pg-core";

import type { ExtraSpec, I18nText, SpecField } from "../shared/contract";

export type { ExtraSpec, I18nText, SpecField };

export const userRole = pgEnum("user_role", ["owner", "manager"]);
export const propertyStatus = pgEnum("property_status", ["available", "reserved", "rented", "hidden"]);
export const priceMode = pgEnum("price_mode", ["per_m2", "total", "on_request"]);
export const leadStatus = pgEnum("lead_status", ["new", "in_progress", "done", "spam"]);
export const mediaKind = pgEnum("media_kind", ["photo", "plan", "asset"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("manager"),
  /** Увеличивается при смене пароля — старые сессии становятся недействительны. */
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const propertyTypes = pgTable("property_types", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<I18nText>().notNull(),
  /** Множественное число для заголовков разделов: «Офисы», «Склады». */
  plural: jsonb("plural").$type<I18nText>().notNull(),
  color: text("color").notNull().default("#3355ff"),
  /** Цвет текста поверх цвета категории (тёмный или светлый). */
  ink: text("ink").notNull().default("#ffffff"),
  coverMediaId: uuid("cover_media_id"),
  specTemplate: jsonb("spec_template").$type<SpecField[]>().notNull().default([]),
  sort: integer("sort").notNull().default(0),
});

export const districts = pgTable("districts", {
  id: serial("id").primaryKey(),
  city: jsonb("city").$type<I18nText>().notNull(),
  name: jsonb("name").$type<I18nText>().notNull(),
  sort: integer("sort").notNull().default(0),
});

export const amenities = pgTable("amenities", {
  id: serial("id").primaryKey(),
  name: jsonb("name").$type<I18nText>().notNull(),
  sort: integer("sort").notNull().default(0),
});

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    /** Короткий код для звонков и заявок: «OF-014». */
    code: text("code").notNull().unique(),
    status: propertyStatus("status").notNull().default("available"),
    typeId: integer("type_id")
      .notNull()
      .references(() => propertyTypes.id, { onDelete: "restrict" }),
    districtId: integer("district_id").references(() => districts.id, { onDelete: "set null" }),

    title: jsonb("title").$type<I18nText>().notNull(),
    summary: jsonb("summary").$type<I18nText>().notNull().default({ ru: "" }),
    description: jsonb("description").$type<I18nText>().notNull().default({ ru: "" }),
    address: jsonb("address").$type<I18nText>().notNull().default({ ru: "" }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),

    area: doublePrecision("area").notNull(),
    /** Если помещение делится — минимальная площадь блока. */
    areaMin: doublePrecision("area_min"),
    floor: integer("floor"),
    floorsTotal: integer("floors_total"),
    ceilingHeight: doublePrecision("ceiling_height"),

    priceMode: priceMode("price_mode").notNull().default("per_m2"),
    /** Цена в тенге в месяц: за м² или за всё помещение (см. priceMode). */
    price: doublePrecision("price"),
    vatIncluded: boolean("vat_included").notNull().default(true),
    utilitiesIncluded: boolean("utilities_included").notNull().default(false),
    availableFrom: date("available_from"),

    specs: jsonb("specs").$type<Record<string, string | number | boolean>>().notNull().default({}),
    extraSpecs: jsonb("extra_specs").$type<ExtraSpec[]>().notNull().default([]),

    videoUrl: text("video_url"),
    tourUrl: text("tour_url"),
    featured: boolean("featured").notNull().default(false),
    sort: integer("sort").notNull().default(0),

    seoTitle: jsonb("seo_title").$type<I18nText>(),
    seoDescription: jsonb("seo_description").$type<I18nText>(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("properties_status_idx").on(t.status), index("properties_type_idx").on(t.typeId)],
);

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: integer("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.amenityId] })],
);

export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "cascade" }),
    kind: mediaKind("kind").notNull().default("photo"),
    /** Префикс в хранилище; варианты лежат как `${key}/${width}.webp`. */
    key: text("key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /** Ширины, которые реально сгенерированы (не больше оригинала). */
    variants: jsonb("variants").$type<number[]>().notNull(),
    /** Крошечное превью для размытой подложки, data:URL. */
    blur: text("blur").notNull(),
    /** Средний цвет — подложка до загрузки. */
    tone: text("tone").notNull().default("#999999"),
    alt: jsonb("alt").$type<I18nText>(),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_property_idx").on(t.propertyId)],
);

export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  company: text("company"),
  message: text("message"),
  locale: text("locale").notNull().default("ru"),
  status: leadStatus("status").notNull().default("new"),
  note: text("note"),
  meta: jsonb("meta").$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Настройки и тексты сайта: ключ → JSON. Схемы значений — в src/lib/settings.ts. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Property = typeof properties.$inferSelect;
export type PropertyType = typeof propertyTypes.$inferSelect;
export type District = typeof districts.$inferSelect;
export type Amenity = typeof amenities.$inferSelect;
export type Media = typeof media.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type User = typeof users.$inferSelect;
