import type { FastifyInstance, FastifyRequest } from "fastify";
import { asc, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db";
import { env } from "../env";
import { mediaBaseUrl } from "../lib/storage";
import { toMediaView } from "../lib/media";
import { defaultSiteSettings, mergeSettings } from "../lib/site-settings";
import { notifyLead } from "../lib/notify";
import { HttpError, notFound } from "../lib/http";
import { isLocale, tr } from "../shared/i18n";
import type { CardView, DistrictView, MediaView, PropertyView, PublicSite, PublicTaxonomy, TypeView } from "../shared/contract";

type Row = typeof schema.properties.$inferSelect;

/* ---------- загрузчики ---------- */

export async function loadSite(): Promise<PublicSite> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "site")).limit(1);
  const site = mergeSettings(defaultSiteSettings, row?.value);
  const ids = [site.hero.desktopMediaId, site.hero.mobileMediaId].filter(Boolean) as string[];
  const rows = ids.length ? await db.select().from(schema.media).where(inArray(schema.media.id, ids)) : [];
  const base = mediaBaseUrl();
  const find = (id: string | null) => {
    const m = rows.find((r) => r.id === id);
    return m ? toMediaView(m, base) : null;
  };
  // Настройки уведомлений - внутренняя информация, витрине нужен только шаблон WhatsApp.
  return {
    ...site,
    notify: { telegramChatId: "", emails: "", whatsappTemplate: site.notify.whatsappTemplate },
    heroMedia: { desktop: find(site.hero.desktopMediaId), mobile: find(site.hero.mobileMediaId) },
  };
}

export async function loadTaxonomy(): Promise<PublicTaxonomy> {
  const db = await getDb();
  const types = await db.select().from(schema.propertyTypes).orderBy(asc(schema.propertyTypes.sort));
  const coverIds = types.map((t) => t.coverMediaId).filter(Boolean) as string[];
  const covers = coverIds.length ? await db.select().from(schema.media).where(inArray(schema.media.id, coverIds)) : [];
  const districts = await db.select().from(schema.districts).orderBy(asc(schema.districts.sort));
  const base = mediaBaseUrl();
  return {
    types: types.map((t): TypeView => {
      const cover = covers.find((c) => c.id === t.coverMediaId);
      return {
        id: t.id,
        slug: t.slug,
        name: t.name,
        plural: t.plural,
        color: t.color,
        ink: t.ink,
        specTemplate: t.specTemplate,
        cover: cover ? toMediaView(cover, base) : null,
      };
    }),
    districts: districts.map((d) => ({ id: d.id, city: d.city, name: d.name })),
  };
}

function toCard(p: Row, districts: DistrictView[], photos: MediaView[]): CardView {
  return {
    id: p.id,
    slug: p.slug,
    code: p.code,
    status: p.status,
    typeId: p.typeId,
    district: districts.find((d) => d.id === p.districtId) ?? null,
    title: p.title,
    summary: p.summary,
    address: p.address,
    area: p.area,
    areaMin: p.areaMin,
    floor: p.floor,
    floorsTotal: p.floorsTotal,
    ceilingHeight: p.ceilingHeight,
    priceMode: p.priceMode,
    price: p.price,
    vatIncluded: p.vatIncluded,
    availableFrom: p.availableFrom,
    featured: p.featured,
    specs: p.specs,
    lat: p.lat,
    lng: p.lng,
    photos,
  };
}

export async function loadCatalog(): Promise<CardView[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.properties)
    .where(ne(schema.properties.status, "hidden"))
    .orderBy(desc(schema.properties.featured), asc(schema.properties.sort), desc(schema.properties.createdAt));
  if (!rows.length) return [];
  const photos = await db
    .select()
    .from(schema.media)
    .where(inArray(schema.media.propertyId, rows.map((r) => r.id)))
    .orderBy(asc(schema.media.sort));
  const { districts } = await loadTaxonomy();
  const base = mediaBaseUrl();
  return rows.map((r) =>
    toCard(
      r,
      districts,
      photos
        .filter((m) => m.propertyId === r.id && m.kind === "photo")
        .slice(0, 5)
        .map((m) => toMediaView(m, base)),
    ),
  );
}

export async function loadProperty(slug: string): Promise<PropertyView | null> {
  const db = await getDb();
  const [p] = await db.select().from(schema.properties).where(eq(schema.properties.slug, slug)).limit(1);
  if (!p || p.status === "hidden") return null;
  const media = await db.select().from(schema.media).where(eq(schema.media.propertyId, p.id)).orderBy(asc(schema.media.sort));
  const amen = await db
    .select({ name: schema.amenities.name })
    .from(schema.propertyAmenities)
    .innerJoin(schema.amenities, eq(schema.amenities.id, schema.propertyAmenities.amenityId))
    .where(eq(schema.propertyAmenities.propertyId, p.id))
    .orderBy(asc(schema.amenities.sort));
  const { districts } = await loadTaxonomy();
  const base = mediaBaseUrl();
  const photos = media.filter((m) => m.kind === "photo").map((m) => toMediaView(m, base));
  return {
    ...toCard(p, districts, photos),
    description: p.description,
    extraSpecs: p.extraSpecs,
    utilitiesIncluded: p.utilitiesIncluded,
    amenities: amen.map((a) => a.name),
    plans: media.filter((m) => m.kind === "plan").map((m) => toMediaView(m, base)),
    videoUrl: p.videoUrl,
    tourUrl: p.tourUrl,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    updatedAt: p.updatedAt.toISOString(),
  };
}

/* ---------- заявки ---------- */

const LeadBody = z.object({
  name: z.string().trim().min(2, "name").max(120),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v.replace(/\D/g, "").length >= 10, "phone"),
  email: z.string().trim().max(160).email().optional().or(z.literal("")),
  company: z.string().trim().max(160).optional(),
  message: z.string().trim().max(2000).optional(),
  propertyId: z.string().uuid().optional().or(z.literal("")),
  locale: z.string().max(4),
  page: z.string().max(300).optional(),
});

/** IP посетителя: витрина передаёт его в x-client-ip (вызов идёт с её сервера). */
const clientIp = (req: FastifyRequest) =>
  (env.publicApiKey && String(req.headers["x-client-ip"] ?? "")) || req.ip;

/* ---------- маршруты ---------- */

export async function publicRoutes(app: FastifyInstance) {
  // Витрина ходит с ключом; без ключа в продакшене публичное API закрыто.
  app.addHook("onRequest", async (req) => {
    if (env.publicApiKey && req.headers["x-api-key"] !== env.publicApiKey) throw new HttpError(401, "Нужен ключ API");
  });

  app.get("/site", async () => loadSite());
  app.get("/taxonomy", async () => loadTaxonomy());
  app.get("/catalog", async () => loadCatalog());
  app.get<{ Params: { slug: string } }>("/properties/:slug", async (req) => {
    const p = await loadProperty(req.params.slug);
    if (!p) throw notFound("Объект не найден");
    return p;
  });

  app.post(
    "/leads",
    { config: { rateLimit: { max: 5, timeWindow: "10 minutes", keyGenerator: clientIp } } },
    async (req, reply) => {
      const parsed = LeadBody.safeParse(req.body);
      if (!parsed.success) {
        const fields: Record<string, string> = {};
        for (const i of parsed.error.issues) {
          const k = String(i.path[0]);
          if (k === "name" || k === "phone") fields[k] = i.message === "phone" ? "phone" : "required";
        }
        return reply.status(400).send({ error: "Проверьте поля", fields });
      }
      const input = parsed.data;
      const db = await getDb();
      let property: { id: string; code: string; title: string; slug: string } | null = null;
      if (input.propertyId) {
        const [p] = await db
          .select({ id: schema.properties.id, code: schema.properties.code, title: schema.properties.title, slug: schema.properties.slug })
          .from(schema.properties)
          .where(eq(schema.properties.id, input.propertyId))
          .limit(1);
        if (p) property = { id: p.id, code: p.code, slug: p.slug, title: tr(p.title, "ru") };
      }
      await db.insert(schema.leads).values({
        propertyId: property?.id ?? null,
        name: input.name,
        phone: input.phone,
        email: input.email || null,
        company: input.company || null,
        message: input.message || null,
        locale: isLocale(input.locale) ? input.locale : "ru",
        meta: { page: input.page ?? "", ua: String(req.headers["x-client-ua"] ?? "").slice(0, 200) },
      });
      reply.status(201).send({ ok: true });

      // Уведомления - после ответа: форма не ждёт Telegram и почту.
      const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "site")).limit(1);
      const settings = mergeSettings(defaultSiteSettings, row?.value);
      notifyLead(
        {
          name: input.name,
          phone: input.phone,
          email: input.email,
          company: input.company,
          message: input.message,
          property: property ? { code: property.code, title: property.title, url: `${env.siteUrl}/ru/objects/${property.slug}` } : null,
          adminUrl: `${env.adminUrl}/leads`,
        },
        settings.notify,
      ).catch((e) => req.log.error(e, "notify"));
    },
  );
}
