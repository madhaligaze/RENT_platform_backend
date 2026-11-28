import type { SiteSettings } from "../shared/contract";

export type { SiteSettings };

export const defaultSiteSettings: SiteSettings = {
  brand: {
    name: "ORYN",
    tagline: {
      ru: "Коммерческая недвижимость в аренду",
      kz: "Жалға берілетін коммерциялық жылжымайтын мүлік",
      en: "Commercial space for lease",
    },
  },
  contacts: {
    phone: "+7 700 000 00 00",
    whatsapp: "+7 700 000 00 00",
    email: "hello@example.kz",
    telegram: "",
    instagram: "",
    address: { ru: "Алматы, пр. Аль-Фараби, 77", kz: "Алматы, Әл-Фараби даңғ., 77", en: "77 Al-Farabi Ave, Almaty" },
    hours: { ru: "Пн–Пт, 9:00–19:00", kz: "Дс–Жм, 9:00–19:00", en: "Mon–Fri, 9:00–19:00" },
  },
  hero: {
    kicker: { ru: "Аренда напрямую от собственника", kz: "Меншік иесінен тікелей жалға", en: "Leased directly by the owner" },
    title: {
      ru: "Офисы, склады и торговые помещения в Алматы",
      kz: "Алматыдағы кеңселер, қоймалар және сауда үй-жайлары",
      en: "Offices, warehouses and retail space in Almaty",
    },
    subtitle: {
      ru: "Цены без комиссии, статус обновляется в тот же час, когда помещение занимают. Показываем объект в день обращения.",
      kz: "Бағалар комиссиясыз, үй-жай жалға берілген сағатта мәртебесі жаңарады. Нысанды өтініш күні көрсетеміз.",
      en: "No commission. Availability updates within the hour a space is taken. Viewings the same day.",
    },
    desktopMediaId: null,
    mobileMediaId: null,
  },
  home: {
    manifestoTitle: {
      ru: "Без посредников, комиссий и устаревших объявлений",
      kz: "Делдалсыз, комиссиясыз және ескірген хабарландыруларсыз",
      en: "No brokers, no fees, no stale listings",
    },
    manifestoText: {
      ru: "Мы сами владеем и обслуживаем каждый объект. Статус на сайте меняется в тот же час, когда помещение занимают, поэтому вы видите только то, что действительно свободно.",
      kz: "Әр нысанды өзіміз иеленеміз және қызмет көрсетеміз. Үй-жай бос емес болған сағатта сайттағы мәртебе өзгереді, сондықтан сіз тек шын мәнінде бос орындарды көресіз.",
      en: "We own and operate every property ourselves. Status on the site changes within the hour a space is taken, so you only see what is actually available.",
    },
    steps: [
      {
        title: { ru: "Выберите помещение", kz: "Үй-жайды таңдаңыз", en: "Pick a space" },
        text: {
          ru: "Фильтр по типу, площади и району. Все параметры и фото собраны на странице объекта.",
          kz: "Түрі, ауданы және аудан бойынша сүзгі. Барлық параметрлер мен фотолар нысан бетінде.",
          en: "Filter by type, size and district. Every spec and photo is on the property page.",
        },
      },
      {
        title: { ru: "Оставьте заявку", kz: "Өтінім қалдырыңыз", en: "Send a request" },
        text: {
          ru: "Форма, WhatsApp или звонок. Ответим в течение 15 минут в рабочее время.",
          kz: "Форма, WhatsApp немесе қоңырау. Жұмыс уақытында 15 минут ішінде жауап береміз.",
          en: "Form, WhatsApp or a call. We reply within 15 minutes during business hours.",
        },
      },
      {
        title: { ru: "Посмотрите вживую", kz: "Өз көзіңізбен көріңіз", en: "View it in person" },
        text: {
          ru: "Покажем объект в удобное время, обсудим планировку и условия.",
          kz: "Нысанды ыңғайлы уақытта көрсетіп, жоспарлау мен шарттарды талқылаймыз.",
          en: "We show the property at a time that suits you and discuss layout and terms.",
        },
      },
      {
        title: { ru: "Заезжайте", kz: "Кіріңіз", en: "Move in" },
        text: {
          ru: "Договор напрямую с собственником. Ключи отдаём в день подписания.",
          kz: "Меншік иесімен тікелей шарт. Кілттерді қол қойылған күні береміз.",
          en: "A direct contract with the owner. Keys on the day of signing.",
        },
      },
    ],
    ctaTitle: { ru: "Не нашли подходящее?", kz: "Қажетті таппадыңыз ба?", en: "Nothing quite right?" },
    ctaText: {
      ru: "Опишите задачу, и мы подберём вариант из объектов, которые ещё не опубликованы.",
      kz: "Міндетті сипаттаңыз, біз әлі жарияланбаған нысандардан нұсқа таңдаймыз.",
      en: "Tell us what you need and we will match you with spaces that are not published yet.",
    },
  },
  seo: {
    title: {
      ru: "Аренда офисов, складов и торговых помещений в Алматы",
      kz: "Алматыда кеңселер, қоймалар және сауда үй-жайларын жалға алу",
      en: "Offices, warehouses and retail space for lease in Almaty",
    },
    description: {
      ru: "Коммерческая недвижимость напрямую от собственника: актуальная доступность, фото, планировки и цены.",
      kz: "Меншік иесінен тікелей коммерциялық жылжымайтын мүлік: нақты бос орындар, фото, жоспарлар мен бағалар.",
      en: "Commercial property direct from the owner: live availability, photos, floor plans and prices.",
    },
  },
  notify: {
    telegramChatId: "",
    emails: "",
    whatsappTemplate: {
      ru: "Здравствуйте! Интересует помещение «{title}» ({code}).",
      kz: "Сәлеметсіз бе! «{title}» ({code}) үй-жайы қызықтырады.",
      en: "Hello! I'm interested in {title} ({code}).",
    },
  },
};

type Plain = Record<string, unknown>;

/** Глубокое слияние с дефолтами: новые поля настроек появляются без миграции данных. */
export function mergeSettings<T>(defaults: T, stored: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(stored) ? stored : defaults) as T;
  if (defaults && typeof defaults === "object") {
    const out: Plain = { ...(defaults as Plain) };
    const src = (stored && typeof stored === "object" ? stored : {}) as Plain;
    for (const k of Object.keys(out)) {
      if (k in src) out[k] = mergeSettings(out[k], src[k]);
    }
    return out as T;
  }
  return (stored === undefined ? defaults : stored) as T;
}
