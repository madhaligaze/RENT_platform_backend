// АВТОКОПИЯ из /shared основного репозитория - правьте там и запустите `pnpm sync:shared`.
/**
 * Договор API между бэкендом, витриной и админкой.
 * Источник истины - /shared в основном репозитории; копии в src/shared, admin/src/shared,
 * backend/src/shared создаёт `pnpm sync:shared`. Правьте только здесь.
 */

/* ---------- базовые типы ---------- */

/** Текст на трёх языках. RU обязателен, остальные откатываются на RU. */
export type I18nText = { ru: string; kz?: string; en?: string };

/** Поле характеристики в шаблоне типа помещения (настраивается в админке). */
export type SpecField = {
  key: string;
  label: I18nText;
  kind: "number" | "text" | "bool" | "select";
  unit?: string;
  options?: { value: string; label: I18nText }[];
  /** Показывать в карточке каталога (не только на странице объекта). */
  highlight?: boolean;
};

/** Свободная строка характеристик конкретного объекта. */
export type ExtraSpec = { label: I18nText; value: I18nText };

export type PropertyStatus = "available" | "reserved" | "rented" | "hidden";
export type PriceMode = "per_m2" | "total" | "on_request";
export type LeadStatus = "new" | "in_progress" | "done" | "spam";
export type UserRole = "owner" | "manager";
export type SpecValue = string | number | boolean;

/* ---------- публичное API (витрина) ---------- */

export type MediaView = {
  id: string;
  w: number;
  h: number;
  blur: string;
  tone: string;
  src: string;
  srcSet: string;
  alt: I18nText | null;
};

export type TypeView = {
  id: number;
  slug: string;
  name: I18nText;
  plural: I18nText;
  color: string;
  ink: string;
  specTemplate: SpecField[];
  cover: MediaView | null;
};

export type DistrictView = { id: number; city: I18nText; name: I18nText };

export type CardView = {
  id: string;
  slug: string;
  code: string;
  status: PropertyStatus;
  typeId: number;
  district: DistrictView | null;
  title: I18nText;
  summary: I18nText;
  address: I18nText;
  area: number;
  areaMin: number | null;
  floor: number | null;
  floorsTotal: number | null;
  ceilingHeight: number | null;
  priceMode: PriceMode;
  price: number | null;
  vatIncluded: boolean;
  availableFrom: string | null;
  featured: boolean;
  specs: Record<string, SpecValue>;
  lat: number | null;
  lng: number | null;
  photos: MediaView[];
};

export type PropertyView = CardView & {
  description: I18nText;
  extraSpecs: ExtraSpec[];
  utilitiesIncluded: boolean;
  amenities: I18nText[];
  plans: MediaView[];
  videoUrl: string | null;
  tourUrl: string | null;
  seoTitle: I18nText | null;
  seoDescription: I18nText | null;
  updatedAt: string;
};

/** Всё, что владелец меняет на сайте без программиста. */
export type SiteSettings = {
  brand: { name: string; tagline: I18nText };
  contacts: {
    phone: string;
    whatsapp: string;
    email: string;
    telegram: string;
    instagram: string;
    address: I18nText;
    hours: I18nText;
  };
  hero: {
    kicker: I18nText;
    title: I18nText;
    subtitle: I18nText;
    desktopMediaId: string | null;
    mobileMediaId: string | null;
  };
  home: {
    manifestoTitle: I18nText;
    manifestoText: I18nText;
    steps: { title: I18nText; text: I18nText }[];
    ctaTitle: I18nText;
    ctaText: I18nText;
  };
  seo: { title: I18nText; description: I18nText };
  notify: {
    /** Куда бот шлёт заявки: id чата или группы. Токен бота - в переменных окружения бэкенда. */
    telegramChatId: string;
    /** Адреса через запятую. */
    emails: string;
    whatsappTemplate: I18nText;
  };
};

/** GET /public/site */
export type PublicSite = SiteSettings & { heroMedia: { desktop: MediaView | null; mobile: MediaView | null } };
/** GET /public/taxonomy */
export type PublicTaxonomy = { types: TypeView[]; districts: DistrictView[] };

/** POST /public/leads */
export type LeadInput = {
  name: string;
  phone: string;
  email?: string;
  company?: string;
  message?: string;
  propertyId?: string;
  locale: string;
  page?: string;
};

/* ---------- API админки ---------- */

export type AdminUser = { id: string; name: string; email: string; role: UserRole };

/** Строка объекта целиком (даты - ISO-строки). */
export type AdminProperty = {
  id: string;
  slug: string;
  code: string;
  status: PropertyStatus;
  typeId: number;
  districtId: number | null;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  address: I18nText;
  lat: number | null;
  lng: number | null;
  area: number;
  areaMin: number | null;
  floor: number | null;
  floorsTotal: number | null;
  ceilingHeight: number | null;
  priceMode: PriceMode;
  price: number | null;
  vatIncluded: boolean;
  utilitiesIncluded: boolean;
  availableFrom: string | null;
  specs: Record<string, SpecValue>;
  extraSpecs: ExtraSpec[];
  videoUrl: string | null;
  tourUrl: string | null;
  featured: boolean;
  sort: number;
  seoTitle: I18nText | null;
  seoDescription: I18nText | null;
  createdAt: string;
  updatedAt: string;
};

/** GET /admin/properties - строка списка. */
export type AdminPropertyRow = {
  id: string;
  code: string;
  slug: string;
  title: string;
  status: PropertyStatus;
  typeId: number;
  districtId: number | null;
  area: number;
  priceMode: PriceMode;
  price: number | null;
  featured: boolean;
  photoCount: number;
  cover: MediaView | null;
  updatedAt: string;
};

/** GET /admin/properties/:id */
export type AdminPropertyDetail = { property: AdminProperty; photos: MediaView[]; plans: MediaView[]; amenityIds: number[] };

/** POST /admin/properties, PUT /admin/properties/:id */
export type PropertyInput = {
  id?: string;
  slug?: string;
  status: PropertyStatus;
  typeId: number;
  districtId: number | null;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  address: I18nText;
  lat: number | null;
  lng: number | null;
  area: number;
  areaMin: number | null;
  floor: number | null;
  floorsTotal: number | null;
  ceilingHeight: number | null;
  priceMode: PriceMode;
  price: number | null;
  vatIncluded: boolean;
  utilitiesIncluded: boolean;
  availableFrom: string | null;
  specs: Record<string, SpecValue>;
  extraSpecs: ExtraSpec[];
  amenityIds: number[];
  videoUrl: string | null;
  tourUrl: string | null;
  featured: boolean;
  seoTitle: I18nText | null;
  seoDescription: I18nText | null;
};

export type AdminType = {
  id: number;
  slug: string;
  name: I18nText;
  plural: I18nText;
  color: string;
  ink: string;
  coverMediaId: string | null;
  cover: MediaView | null;
  specTemplate: SpecField[];
  sort: number;
};
export type AdminDistrict = { id: number; city: I18nText; name: I18nText; sort: number };
export type AdminAmenity = { id: number; name: I18nText; sort: number };
/** GET /admin/taxonomy */
export type AdminTaxonomy = { types: AdminType[]; districts: AdminDistrict[]; amenities: AdminAmenity[] };

export type TypeInput = {
  id?: number;
  slug?: string;
  name: I18nText;
  plural: I18nText;
  color: string;
  ink: string;
  coverMediaId: string | null;
  specTemplate: SpecField[];
};
export type DictRowInput = { id?: number; name: I18nText; city?: I18nText };

/** GET /admin/leads */
export type AdminLead = {
  id: string;
  propertyId: string | null;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  message: string | null;
  locale: string;
  status: LeadStatus;
  note: string | null;
  createdAt: string;
  property: { code: string; title: string; slug: string } | null;
};

/** GET /admin/site */
export type AdminSite = {
  site: SiteSettings;
  heroDesktop: MediaView | null;
  heroMobile: MediaView | null;
  telegramConfigured: boolean;
  smtpConfigured: boolean;
};

export type AdminUserRow = AdminUser & { createdAt: string };

/** POST /admin/media */
export type UploadResult = { items: MediaView[]; errors: string[] };

/** Ошибки API всегда приходят так. */
export type ApiError = { error: string };

/* ---------- общие вычисления ---------- */

/** Месячная стоимость всего помещения (для сортировки и показа «итого»). */
export function monthlyTotal(p: Pick<CardView, "priceMode" | "price" | "area">): number | null {
  if (p.price == null || p.priceMode === "on_request") return null;
  return p.priceMode === "per_m2" ? p.price * p.area : p.price;
}

export function pricePerM2(p: Pick<CardView, "priceMode" | "price" | "area">): number | null {
  if (p.price == null || p.priceMode === "on_request") return null;
  return p.priceMode === "per_m2" ? p.price : p.price / p.area;
}
