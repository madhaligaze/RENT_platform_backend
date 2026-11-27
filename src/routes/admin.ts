import type { FastifyInstance, FastifyRequest } from "fastify";
import { and, asc, count, desc, eq, inArray, like, max, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema, type DB } from "../db";
import { checkPassword, hashPassword, issueToken, requireOwner, requireUser, TOKEN_TTL_SECONDS } from "../lib/auth";
import { badRequest, HttpError, notFound } from "../lib/http";
import { processAndStore } from "../lib/images";
import { toMediaView } from "../lib/media";
import { refreshSite } from "../lib/revalidate";
import { defaultSiteSettings, mergeSettings } from "../lib/site-settings";
import { mediaBaseUrl, storage } from "../lib/storage";
import { sendTestTelegram } from "../lib/notify";
import { slugify } from "../shared/format";
import { TAGS } from "../shared/tags";
import type {
  AdminLead,
  AdminProperty,
  AdminPropertyDetail,
  AdminPropertyRow,
  AdminSite,
  AdminTaxonomy,
  AdminUser,
  AdminUserRow,
  MediaView,
  SiteSettings,
  UploadResult,
} from "../shared/contract";

/* ---------- валидация ---------- */

const I18n = z.object({ ru: z.string().max(10000), kz: z.string().max(10000).optional(), en: z.string().max(10000).optional() });
const I18nReq = I18n.extend({ ru: z.string().trim().min(1, "Заполните текст на русском").max(10000) });

function parse<T extends z.ZodType>(s: T, data: unknown): z.infer<T> {
  const r = s.safeParse(data);
  if (!r.success) throw badRequest(r.error.issues[0]?.message ?? "Проверьте поля");
  return r.data;
}

const SpecValue = z.union([z.string().max(500), z.number(), z.boolean()]);
const optUrl = z.string().url().max(500).nullable().or(z.literal("").transform(() => null));

const PropertyBody = z.object({
  slug: z.string().trim().max(100).optional(),
  status: z.enum(["available", "reserved", "rented", "hidden"]),
  typeId: z.number().int().positive("Выберите тип помещения"),
  districtId: z.number().int().positive().nullable(),
  title: I18nReq,
  summary: I18n,
  description: I18n,
  address: I18n,
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  area: z.number().positive("Укажите площадь"),
  areaMin: z.number().positive().nullable(),
  floor: z.number().int().nullable(),
  floorsTotal: z.number().int().positive().nullable(),
  ceilingHeight: z.number().positive().nullable(),
  priceMode: z.enum(["per_m2", "total", "on_request"]),
  price: z.number().nonnegative().nullable(),
  vatIncluded: z.boolean(),
  utilitiesIncluded: z.boolean(),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  specs: z.record(z.string(), SpecValue),
  extraSpecs: z.array(z.object({ label: I18n, value: I18n })).max(40),
  amenityIds: z.array(z.number().int()).max(100),
  videoUrl: optUrl,
  tourUrl: optUrl,
  featured: z.boolean(),
  seoTitle: I18n.nullable(),
  seoDescription: I18n.nullable(),
});

const SpecFieldBody = z.object({
  key: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "Ключ поля: латиница и цифры"),
  label: I18nReq,
  kind: z.enum(["number", "text", "bool", "select"]),
  unit: z.string().max(20).optional(),
  options: z.array(z.object({ value: z.string().min(1).max(80), label: I18nReq })).optional(),
  highlight: z.boolean().optional(),
});

const TypeBody = z.object({
  slug: z.string().trim().max(40).optional(),
  name: I18nReq,
  plural: I18nReq,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  ink: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  coverMediaId: z.string().uuid().nullable(),
  specTemplate: z.array(SpecFieldBody).max(40),
});

const DictRows = z.array(z.object({ id: z.number().int().optional(), name: I18nReq, city: I18n.optional() })).max(300);

/* ---------- вспомогательное ---------- */

const codePrefix: Record<string, string> = { office: "OF", warehouse: "WH", retail: "RT", industrial: "PR" };

async function nextCode(db: DB, typeSlug: string) {
  const prefix = codePrefix[typeSlug] ?? (slugify(typeSlug).slice(0, 2).toUpperCase() || "OB");
  const rows = await db.select({ code: schema.properties.code }).from(schema.properties).where(like(schema.properties.code, `${prefix}-%`));
  const top = rows.reduce((m, r) => Math.max(m, parseInt(r.code.split("-")[1] ?? "0", 10) || 0), 100);
  return `${prefix}-${top + 1}`;
}

function toAdminProperty(p: typeof schema.properties.$inferSelect): AdminProperty {
  return { ...p, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() };
}

const uuid = (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
};

declare module "fastify" {
  interface FastifyRequest {
    user: AdminUser;
  }
}

/* ---------- маршруты ---------- */

export async function adminRoutes(app: FastifyInstance) {
  app.decorateRequest("user", null as unknown as AdminUser);

  /* вход - без токена, с ограничением частоты */
  app.post("/auth/login", { config: { rateLimit: { max: 10, timeWindow: "5 minutes" } } }, async (req) => {
    const { email, password } = parse(z.object({ email: z.string().trim().toLowerCase(), password: z.string() }), req.body);
    const db = await getDb();
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (!user || !(await checkPassword(user.passwordHash, password))) {
      await new Promise((r) => setTimeout(r, 600));
      throw new HttpError(401, "Неверный email или пароль");
    }
    return {
      token: await issueToken(user),
      maxAge: TOKEN_TTL_SECONDS,
      user: { id: user.id, name: user.name, email: user.email, role: user.role } satisfies AdminUser,
    };
  });

  /* всё остальное - только с токеном */
  app.register(async (priv) => {
    priv.addHook("onRequest", async (req: FastifyRequest) => {
      req.user = await requireUser(req);
    });

    priv.get("/me", async (req) => req.user);

    /* ----- сводка ----- */
    priv.get("/counters", async () => {
      const db = await getDb();
      const [{ n }] = await db.select({ n: count() }).from(schema.leads).where(eq(schema.leads.status, "new"));
      return { newLeads: n };
    });

    /* ----- объекты ----- */
    priv.get("/properties", async (): Promise<AdminPropertyRow[]> => {
      const db = await getDb();
      const rows = await db.select().from(schema.properties).orderBy(asc(schema.properties.sort), desc(schema.properties.createdAt));
      const ids = rows.map((r) => r.id);
      const media = ids.length
        ? await db.select().from(schema.media).where(inArray(schema.media.propertyId, ids)).orderBy(asc(schema.media.sort))
        : [];
      const base = mediaBaseUrl();
      return rows.map((r) => {
        const photos = media.filter((m) => m.propertyId === r.id && m.kind === "photo");
        return {
          id: r.id,
          code: r.code,
          slug: r.slug,
          title: r.title.ru,
          status: r.status,
          typeId: r.typeId,
          districtId: r.districtId,
          area: r.area,
          priceMode: r.priceMode,
          price: r.price,
          featured: r.featured,
          photoCount: photos.length,
          cover: photos[0] ? toMediaView(photos[0], base) : null,
          updatedAt: r.updatedAt.toISOString(),
        };
      });
    });

    priv.get<{ Params: { id: string } }>("/properties/:id", async (req): Promise<AdminPropertyDetail> => {
      const id = uuid(req.params.id);
      const db = await getDb();
      const [p] = await db.select().from(schema.properties).where(eq(schema.properties.id, id)).limit(1);
      if (!p) throw notFound("Объект не найден");
      const [media, amen] = await Promise.all([
        db.select().from(schema.media).where(eq(schema.media.propertyId, id)).orderBy(asc(schema.media.sort)),
        db.select({ id: schema.propertyAmenities.amenityId }).from(schema.propertyAmenities).where(eq(schema.propertyAmenities.propertyId, id)),
      ]);
      const base = mediaBaseUrl();
      return {
        property: toAdminProperty(p),
        photos: media.filter((m) => m.kind === "photo").map((m) => toMediaView(m, base)),
        plans: media.filter((m) => m.kind === "plan").map((m) => toMediaView(m, base)),
        amenityIds: amen.map((a) => a.id),
      };
    });

    const saveProperty = async (id: string | undefined, body: unknown) => {
      const input = parse(PropertyBody, body);
      const db = await getDb();
      const [type] = await db.select().from(schema.propertyTypes).where(eq(schema.propertyTypes.id, input.typeId)).limit(1);
      if (!type) throw badRequest("Тип помещения не найден");

      let slug = slugify(input.slug || input.title.ru) || "obekt";
      const taken = await db
        .select({ id: schema.properties.id })
        .from(schema.properties)
        .where(id ? and(eq(schema.properties.slug, slug), ne(schema.properties.id, id)) : eq(schema.properties.slug, slug))
        .limit(1);

      const values = {
        status: input.status,
        typeId: input.typeId,
        districtId: input.districtId,
        title: input.title,
        summary: input.summary,
        description: input.description,
        address: input.address,
        lat: input.lat,
        lng: input.lng,
        area: input.area,
        areaMin: input.areaMin,
        floor: input.floor,
        floorsTotal: input.floorsTotal,
        ceilingHeight: input.ceilingHeight,
        priceMode: input.priceMode,
        price: input.priceMode === "on_request" ? null : input.price,
        vatIncluded: input.vatIncluded,
        utilitiesIncluded: input.utilitiesIncluded,
        availableFrom: input.availableFrom,
        specs: input.specs,
        extraSpecs: input.extraSpecs.filter((e) => e.label.ru.trim()),
        videoUrl: input.videoUrl ?? null,
        tourUrl: input.tourUrl ?? null,
        featured: input.featured,
        seoTitle: input.seoTitle?.ru ? input.seoTitle : null,
        seoDescription: input.seoDescription?.ru ? input.seoDescription : null,
      };

      let code: string;
      if (id) {
        const [existing] = await db.select({ code: schema.properties.code }).from(schema.properties).where(eq(schema.properties.id, id)).limit(1);
        if (!existing) throw notFound("Объект не найден");
        code = existing.code;
        if (taken.length) slug = `${slug}-${code.toLowerCase()}`;
        await db.update(schema.properties).set({ ...values, slug, updatedAt: sql`now()` }).where(eq(schema.properties.id, id));
      } else {
        code = await nextCode(db, type.slug);
        if (taken.length) slug = `${slug}-${code.toLowerCase()}`;
        const [row] = await db.insert(schema.properties).values({ ...values, slug, code }).returning({ id: schema.properties.id });
        id = row.id;
      }
      await db.delete(schema.propertyAmenities).where(eq(schema.propertyAmenities.propertyId, id));
      if (input.amenityIds.length) {
        await db.insert(schema.propertyAmenities).values(input.amenityIds.map((amenityId) => ({ propertyId: id!, amenityId })));
      }
      await refreshSite(TAGS.catalog);
      return { id, slug, code };
    };

    priv.post("/properties", async (req, reply) => reply.status(201).send(await saveProperty(undefined, req.body)));
    priv.put<{ Params: { id: string } }>("/properties/:id", async (req) => saveProperty(uuid(req.params.id), req.body));

    priv.patch<{ Params: { id: string } }>("/properties/:id", async (req) => {
      const id = uuid(req.params.id);
      const patch = parse(
        z.object({ status: z.enum(["available", "reserved", "rented", "hidden"]).optional(), featured: z.boolean().optional() }),
        req.body,
      );
      const db = await getDb();
      await db
        .update(schema.properties)
        .set({ ...patch, ...(patch.status ? { updatedAt: sql`now()` } : {}) })
        .where(eq(schema.properties.id, id));
      await refreshSite(TAGS.catalog);
      return { ok: true };
    });

    priv.delete<{ Params: { id: string } }>("/properties/:id", async (req) => {
      const id = uuid(req.params.id);
      const db = await getDb();
      const files = await db.select({ key: schema.media.key }).from(schema.media).where(eq(schema.media.propertyId, id));
      await db.delete(schema.properties).where(eq(schema.properties.id, id));
      await Promise.allSettled(files.map((f) => storage().removePrefix(`${f.key}/`)));
      await refreshSite(TAGS.catalog);
      return { ok: true };
    });

    /* ----- медиа ----- */
    priv.post("/media", async (req): Promise<UploadResult> => {
      let propertyId: string | null = null;
      let kind: "photo" | "plan" | "asset" = "photo";
      const buffers: { name: string; data: Buffer }[] = [];
      const errors: string[] = [];
      for await (const part of req.parts()) {
        if (part.type === "file") {
          try {
            buffers.push({ name: part.filename, data: await part.toBuffer() });
          } catch {
            errors.push(`${part.filename}: больше 25 МБ`);
          }
        } else if (part.fieldname === "propertyId" && part.value) {
          propertyId = uuid(String(part.value));
        } else if (part.fieldname === "kind") {
          const k = String(part.value);
          if (k !== "photo" && k !== "plan" && k !== "asset") throw badRequest("kind");
          kind = k;
        }
      }
      if (!buffers.length && !errors.length) throw badRequest("Нет файлов");

      const db = await getDb();
      let sort = 0;
      if (propertyId) {
        const [row] = await db.select({ m: max(schema.media.sort) }).from(schema.media).where(eq(schema.media.propertyId, propertyId));
        sort = (row?.m ?? -1) + 1 + (kind === "plan" ? 100 : 0);
      }
      const base = mediaBaseUrl();
      const items: MediaView[] = [];
      for (const f of buffers) {
        try {
          const img = await processAndStore(f.data);
          const [row] = await db
            .insert(schema.media)
            .values({
              propertyId,
              kind,
              key: img.key,
              width: img.width,
              height: img.height,
              variants: img.variants,
              blur: img.blur,
              tone: img.tone,
              sort: sort++,
            })
            .returning();
          items.push(toMediaView(row, base));
        } catch (e) {
          req.log.error(e, "upload");
          errors.push(`${f.name}: не удалось обработать`);
        }
      }
      if (propertyId && items.length) await refreshSite(TAGS.catalog);
      return { items, errors };
    });

    priv.put("/media/order", async (req) => {
      const { ids } = parse(z.object({ ids: z.array(z.string().uuid()).max(200) }), req.body);
      const db = await getDb();
      await Promise.all(ids.map((id, i) => db.update(schema.media).set({ sort: i }).where(eq(schema.media.id, id))));
      await refreshSite(TAGS.catalog);
      return { ok: true };
    });

    priv.delete<{ Params: { id: string } }>("/media/:id", async (req) => {
      const db = await getDb();
      const [m] = await db.delete(schema.media).where(eq(schema.media.id, uuid(req.params.id))).returning({ key: schema.media.key });
      if (m) await storage().removePrefix(`${m.key}/`).catch(() => {});
      await refreshSite(TAGS.catalog, TAGS.taxonomy, TAGS.site);
      return { ok: true };
    });

    /* ----- справочники ----- */
    priv.get("/taxonomy", async (): Promise<AdminTaxonomy> => {
      const db = await getDb();
      const [types, districts, amenities] = await Promise.all([
        db.select().from(schema.propertyTypes).orderBy(asc(schema.propertyTypes.sort)),
        db.select().from(schema.districts).orderBy(asc(schema.districts.sort)),
        db.select().from(schema.amenities).orderBy(asc(schema.amenities.sort)),
      ]);
      const coverIds = types.map((t) => t.coverMediaId).filter(Boolean) as string[];
      const covers = coverIds.length ? await db.select().from(schema.media).where(inArray(schema.media.id, coverIds)) : [];
      const base = mediaBaseUrl();
      return {
        types: types.map((t) => {
          const c = covers.find((m) => m.id === t.coverMediaId);
          return { ...t, cover: c ? toMediaView(c, base) : null };
        }),
        districts,
        amenities,
      };
    });

    const saveType = async (id: number | undefined, body: unknown) => {
      const input = parse(TypeBody, body);
      const keys = input.specTemplate.map((f) => f.key);
      if (new Set(keys).size !== keys.length) throw badRequest("Ключи характеристик повторяются");
      const db = await getDb();
      const values = {
        name: input.name,
        plural: input.plural,
        color: input.color,
        ink: input.ink,
        coverMediaId: input.coverMediaId,
        specTemplate: input.specTemplate,
      };
      if (id) {
        await db.update(schema.propertyTypes).set(values).where(eq(schema.propertyTypes.id, id));
      } else {
        const slug = slugify(input.slug || input.name.en || input.name.ru) || `type-${Date.now()}`;
        const [{ n }] = await db.select({ n: count() }).from(schema.propertyTypes);
        const [row] = await db.insert(schema.propertyTypes).values({ ...values, slug, sort: n }).returning({ id: schema.propertyTypes.id });
        id = row.id;
      }
      await refreshSite(TAGS.taxonomy, TAGS.catalog);
      return { id };
    };
    priv.post("/types", async (req, reply) => reply.status(201).send(await saveType(undefined, req.body)));
    priv.put<{ Params: { id: string } }>("/types/:id", async (req) => saveType(Number(req.params.id), req.body));
    priv.delete<{ Params: { id: string } }>("/types/:id", async (req) => {
      const id = Number(req.params.id);
      const db = await getDb();
      const [{ n }] = await db.select({ n: count() }).from(schema.properties).where(eq(schema.properties.typeId, id));
      if (n > 0) throw badRequest(`Сначала перенесите или удалите объекты этого типа (${n})`);
      await db.delete(schema.propertyTypes).where(eq(schema.propertyTypes.id, id));
      await refreshSite(TAGS.taxonomy);
      return { ok: true };
    });
    priv.put("/types/order", async (req) => {
      const { ids } = parse(z.object({ ids: z.array(z.number().int()).max(100) }), req.body);
      const db = await getDb();
      await Promise.all(ids.map((id, i) => db.update(schema.propertyTypes).set({ sort: i }).where(eq(schema.propertyTypes.id, id))));
      await refreshSite(TAGS.taxonomy, TAGS.catalog);
      return { ok: true };
    });

    priv.put("/districts", async (req) => {
      const list = parse(DictRows, req.body);
      const db = await getDb();
      const existing = await db.select({ id: schema.districts.id }).from(schema.districts);
      const keep = new Set(list.filter((r) => r.id).map((r) => r.id!));
      const gone = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
      if (gone.length) await db.delete(schema.districts).where(inArray(schema.districts.id, gone));
      for (const [i, r] of list.entries()) {
        const values = { name: r.name, city: r.city?.ru ? r.city : { ru: "Алматы", kz: "Алматы", en: "Almaty" }, sort: i };
        if (r.id) await db.update(schema.districts).set(values).where(eq(schema.districts.id, r.id));
        else await db.insert(schema.districts).values(values);
      }
      await refreshSite(TAGS.taxonomy, TAGS.catalog);
      return { ok: true };
    });

    priv.put("/amenities", async (req) => {
      const list = parse(DictRows, req.body);
      const db = await getDb();
      const existing = await db.select({ id: schema.amenities.id }).from(schema.amenities);
      const keep = new Set(list.filter((r) => r.id).map((r) => r.id!));
      const gone = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
      if (gone.length) await db.delete(schema.amenities).where(inArray(schema.amenities.id, gone));
      for (const [i, r] of list.entries()) {
        if (r.id) await db.update(schema.amenities).set({ name: r.name, sort: i }).where(eq(schema.amenities.id, r.id));
        else await db.insert(schema.amenities).values({ name: r.name, sort: i });
      }
      await refreshSite(TAGS.catalog);
      return { ok: true };
    });

    /* ----- контент сайта ----- */
    priv.get("/site", async (): Promise<AdminSite> => {
      const db = await getDb();
      const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "site")).limit(1);
      const site = mergeSettings(defaultSiteSettings, row?.value);
      const ids = [site.hero.desktopMediaId, site.hero.mobileMediaId].filter(Boolean) as string[];
      const media = ids.length ? await db.select().from(schema.media).where(inArray(schema.media.id, ids)) : [];
      const base = mediaBaseUrl();
      const view = (id: string | null) => {
        const m = media.find((x) => x.id === id);
        return m ? toMediaView(m, base) : null;
      };
      return {
        site,
        heroDesktop: view(site.hero.desktopMediaId),
        heroMobile: view(site.hero.mobileMediaId),
        telegramConfigured: !!process.env.TELEGRAM_BOT_TOKEN,
        smtpConfigured: !!process.env.SMTP_HOST,
      };
    });

    priv.put("/site", async (req) => {
      const merged = mergeSettings(defaultSiteSettings, req.body as SiteSettings);
      if (!merged.brand.name.trim()) throw badRequest("Укажите название бренда");
      const db = await getDb();
      await db
        .insert(schema.settings)
        .values({ key: "site", value: merged })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: merged, updatedAt: sql`now()` } });
      await refreshSite(TAGS.site);
      return { ok: true };
    });

    priv.post("/notify/test-telegram", async (req) => {
      const { chatId } = parse(z.object({ chatId: z.string().trim().min(1, "Укажите ID чата") }), req.body);
      const r = await sendTestTelegram(chatId);
      if (!r.ok) throw badRequest(r.error ?? "Не удалось отправить");
      return { ok: true };
    });

    /* ----- заявки ----- */
    priv.get("/leads", async (): Promise<AdminLead[]> => {
      const db = await getDb();
      const rows = await db
        .select({ lead: schema.leads, code: schema.properties.code, title: schema.properties.title, slug: schema.properties.slug })
        .from(schema.leads)
        .leftJoin(schema.properties, eq(schema.properties.id, schema.leads.propertyId))
        .orderBy(desc(schema.leads.createdAt))
        .limit(500);
      return rows.map((r) => ({
        id: r.lead.id,
        propertyId: r.lead.propertyId,
        name: r.lead.name,
        phone: r.lead.phone,
        email: r.lead.email,
        company: r.lead.company,
        message: r.lead.message,
        locale: r.lead.locale,
        status: r.lead.status,
        note: r.lead.note,
        createdAt: r.lead.createdAt.toISOString(),
        property: r.code ? { code: r.code, title: r.title!.ru, slug: r.slug! } : null,
      }));
    });

    priv.patch<{ Params: { id: string } }>("/leads/:id", async (req) => {
      const p = parse(
        z.object({ status: z.enum(["new", "in_progress", "done", "spam"]).optional(), note: z.string().max(4000).optional() }),
        req.body,
      );
      const db = await getDb();
      await db.update(schema.leads).set(p).where(eq(schema.leads.id, uuid(req.params.id)));
      return { ok: true };
    });

    priv.delete<{ Params: { id: string } }>("/leads/:id", async (req) => {
      const db = await getDb();
      await db.delete(schema.leads).where(eq(schema.leads.id, uuid(req.params.id)));
      return { ok: true };
    });

    /* ----- пользователи ----- */
    priv.get("/users", async (): Promise<AdminUserRow[]> => {
      const db = await getDb();
      const users = await db
        .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role, createdAt: schema.users.createdAt })
        .from(schema.users)
        .orderBy(asc(schema.users.createdAt));
      return users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }));
    });

    priv.post("/users", async (req, reply) => {
      requireOwner(req.user);
      const p = parse(
        z.object({
          email: z.string().trim().toLowerCase().email("Неверный email"),
          name: z.string().trim().min(1, "Укажите имя").max(80),
          password: z.string().min(8, "Пароль должен быть не короче 8 символов").max(200),
          role: z.enum(["owner", "manager"]),
        }),
        req.body,
      );
      const db = await getDb();
      const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, p.email)).limit(1);
      if (exists) throw badRequest("Пользователь с таким email уже есть");
      await db.insert(schema.users).values({ email: p.email, name: p.name, role: p.role, passwordHash: await hashPassword(p.password) });
      return reply.status(201).send({ ok: true });
    });

    priv.delete<{ Params: { id: string } }>("/users/:id", async (req) => {
      requireOwner(req.user);
      const id = uuid(req.params.id);
      if (req.user.id === id) throw badRequest("Нельзя удалить самого себя");
      const db = await getDb();
      await db.delete(schema.users).where(eq(schema.users.id, id));
      return { ok: true };
    });

    priv.post("/auth/password", async (req) => {
      const p = parse(z.object({ current: z.string(), next: z.string().min(8, "Новый пароль должен быть не короче 8 символов").max(200) }), req.body);
      const db = await getDb();
      const [user] = await db.select().from(schema.users).where(eq(schema.users.id, req.user.id)).limit(1);
      if (!user || !(await checkPassword(user.passwordHash, p.current))) throw badRequest("Текущий пароль неверный");
      const [updated] = await db
        .update(schema.users)
        .set({ passwordHash: await hashPassword(p.next), sessionVersion: user.sessionVersion + 1 })
        .where(eq(schema.users.id, user.id))
        .returning();
      // Остальные устройства разлогинятся; этому - новый токен.
      return { token: await issueToken(updated), maxAge: TOKEN_TTL_SECONDS };
    });
  });
}
