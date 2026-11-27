import type { ExtraSpec, I18nText, SpecField } from "./schema";

const t = (ru: string, kz: string, en: string): I18nText => ({ ru, kz, en });
const yes = (ru: string, kz: string, en: string) => ({ value: ru.toLowerCase().replace(/\s+/g, "_"), label: t(ru, kz, en) });

export const seedTypes: {
  slug: string;
  name: I18nText;
  plural: I18nText;
  color: string;
  ink: string;
  cover: string;
  specTemplate: SpecField[];
}[] = [
  {
    slug: "office",
    name: t("Офис", "Кеңсе", "Office"),
    plural: t("Офисы", "Кеңселер", "Offices"),
    color: "#3355ff",
    ink: "#ffffff",
    cover: "cat-office",
    specTemplate: [
      {
        key: "class",
        label: t("Класс здания", "Ғимарат класы", "Building class"),
        kind: "select",
        options: [yes("A", "A", "A"), yes("B+", "B+", "B+"), yes("B", "B", "B"), yes("C", "C", "C")],
        highlight: true,
      },
      {
        key: "layout",
        label: t("Планировка", "Жоспарлау", "Layout"),
        kind: "select",
        options: [
          yes("Open space", "Open space", "Open space"),
          yes("Кабинетная", "Кабинеттік", "Cellular"),
          yes("Смешанная", "Аралас", "Mixed"),
        ],
        highlight: true,
      },
      {
        key: "finish",
        label: t("Отделка", "Әрлеу", "Fit-out"),
        kind: "select",
        options: [
          yes("С ремонтом", "Жөнделген", "Fitted"),
          yes("White box", "White box", "White box"),
          yes("Shell & core", "Shell & core", "Shell & core"),
        ],
      },
      { key: "workplaces", label: t("Рабочих мест", "Жұмыс орны", "Workstations"), kind: "number" },
      { key: "parking", label: t("Парковочных мест", "Тұрақ орындары", "Parking spaces"), kind: "number" },
      { key: "ac", label: t("Кондиционирование", "Кондиционер", "Air conditioning"), kind: "bool" },
    ],
  },
  {
    slug: "warehouse",
    name: t("Склад", "Қойма", "Warehouse"),
    plural: t("Склады", "Қоймалар", "Warehouses"),
    color: "#ff6a13",
    ink: "#141414",
    cover: "cat-warehouse",
    specTemplate: [
      {
        key: "class",
        label: t("Класс склада", "Қойма класы", "Warehouse class"),
        kind: "select",
        options: [yes("A", "A", "A"), yes("B", "B", "B"), yes("C", "C", "C")],
        highlight: true,
      },
      { key: "heating", label: t("Отопление", "Жылыту", "Heating"), kind: "bool", highlight: true },
      { key: "gates", label: t("Ворота", "Қақпалар", "Dock doors"), kind: "number", unit: "шт" },
      { key: "ramp", label: t("Пандус", "Пандус", "Loading ramp"), kind: "bool" },
      { key: "floorLoad", label: t("Нагрузка на пол", "Еденге жүктеме", "Floor load"), kind: "number", unit: "т/м²" },
      { key: "power", label: t("Электромощность", "Электр қуаты", "Power"), kind: "number", unit: "кВт" },
    ],
  },
  {
    slug: "retail",
    name: t("Торговое помещение", "Сауда үй-жайы", "Retail unit"),
    plural: t("Торговые помещения", "Сауда үй-жайлары", "Retail"),
    color: "#c6f432",
    ink: "#141414",
    cover: "cat-retail",
    specTemplate: [
      {
        key: "line",
        label: t("Линия домов", "Үйлер желісі", "Street position"),
        kind: "select",
        options: [yes("Первая линия", "Бірінші желі", "Front line"), yes("Вторая линия", "Екінші желі", "Second line")],
        highlight: true,
      },
      {
        key: "entrance",
        label: t("Вход", "Кіреберіс", "Entrance"),
        kind: "select",
        options: [yes("Отдельный с улицы", "Көшеден бөлек", "Separate, from street"), yes("Из лобби", "Лоббиден", "Via lobby")],
        highlight: true,
      },
      { key: "windows", label: t("Витринные окна", "Витрина терезелері", "Shop windows"), kind: "number", unit: "м" },
      { key: "power", label: t("Электромощность", "Электр қуаты", "Power"), kind: "number", unit: "кВт" },
    ],
  },
  {
    slug: "industrial",
    name: t("Производственное помещение", "Өндірістік үй-жай", "Industrial unit"),
    plural: t("Производство", "Өндіріс", "Industrial"),
    color: "#00a3c4",
    ink: "#ffffff",
    cover: "cat-industrial",
    specTemplate: [
      { key: "crane", label: t("Кран-балка", "Көпір кран", "Overhead crane"), kind: "number", unit: "т", highlight: true },
      { key: "power", label: t("Электромощность", "Электр қуаты", "Power"), kind: "number", unit: "кВт", highlight: true },
      { key: "gates", label: t("Ворота", "Қақпалар", "Gates"), kind: "number", unit: "шт" },
      { key: "heating", label: t("Отопление", "Жылыту", "Heating"), kind: "bool" },
      { key: "gas", label: t("Газ", "Газ", "Gas supply"), kind: "bool" },
    ],
  },
];

const almaty = t("Алматы", "Алматы", "Almaty");
export const seedDistricts: { city: I18nText; name: I18nText }[] = [
  { city: almaty, name: t("Медеуский", "Медеу", "Medeu") },
  { city: almaty, name: t("Бостандыкский", "Бостандық", "Bostandyk") },
  { city: almaty, name: t("Алмалинский", "Алмалы", "Almaly") },
  { city: almaty, name: t("Ауэзовский", "Әуезов", "Auezov") },
  { city: almaty, name: t("Алатауский", "Алатау", "Alatau") },
  { city: almaty, name: t("Турксибский", "Түрксіб", "Turksib") },
  { city: almaty, name: t("Жетысуский", "Жетісу", "Zhetysu") },
  { city: almaty, name: t("Наурызбайский", "Наурызбай", "Nauryzbay") },
];

export const seedAmenities: I18nText[] = [
  t("Парковка", "Тұрақ", "Parking"),
  t("Охрана 24/7", "Күзет 24/7", "24/7 security"),
  t("Доступ 24/7", "Қолжетімділік 24/7", "24/7 access"),
  t("Лифт", "Лифт", "Elevator"),
  t("Кондиционирование", "Кондиционер", "Air conditioning"),
  t("Оптоволоконный интернет", "Оптикалық интернет", "Fibre internet"),
  t("Кухня и зона отдыха", "Ас үй және демалыс аймағы", "Kitchen & lounge"),
  t("Отдельный вход", "Бөлек кіреберіс", "Private entrance"),
  t("Видеонаблюдение", "Бейнебақылау", "CCTV"),
  t("Погрузочная зона", "Тиеу аймағы", "Loading area"),
  t("Конференц-зал", "Конференц-зал", "Meeting room"),
  t("Кафе в здании", "Ғимаратта кафе", "Café in the building"),
];

export type SeedProperty = {
  code: string;
  slug: string;
  type: string;
  district: number;
  status: "available" | "reserved" | "rented";
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  address: I18nText;
  lat: number;
  lng: number;
  area: number;
  areaMin?: number;
  floor?: number;
  floorsTotal?: number;
  ceilingHeight?: number;
  priceMode: "per_m2" | "total" | "on_request";
  price?: number;
  utilitiesIncluded?: boolean;
  availableFrom?: string;
  featured?: boolean;
  specs: Record<string, string | number | boolean>;
  extraSpecs?: ExtraSpec[];
  amenities: number[];
  photos: string;
};

export const seedProperties: SeedProperty[] = [
  {
    code: "OF-101",
    slug: "ofis-182-m2-al-farabi",
    type: "office",
    district: 1,
    status: "available",
    featured: true,
    title: t("Офис 182 м² с видом на горы", "Тауға қарайтын 182 м² кеңсе", "182 m² office with mountain views"),
    summary: t(
      "Open space на 7 этаже бизнес-центра класса A, панорамные окна на юг.",
      "A класты бизнес-орталықтың 7-қабатындағы open space, оңтүстікке қарайтын панорамалық терезелер.",
      "Open-plan floor on level 7 of a class A business centre, panoramic south-facing windows.",
    ),
    description: t(
      "Светлое помещение свободной планировки на седьмом этаже. Окна от пола до потолка выходят на юг: весь день естественный свет и вид на Заилийский Алатау.\n\nОтделка готова к заезду: бетонный потолок, инженерные сети открытого типа, кондиционирование. В здании есть лобби с ресепшен, кафе, подземный паркинг и конференц-залы с почасовой арендой.",
      "Жетінші қабаттағы еркін жоспарлы жарық үй-жай. Едене дейінгі терезелер оңтүстікке қарайды: күні бойы табиғи жарық және Іле Алатауының көрінісі.\n\nӘрлеу кіруге дайын: бетон төбе, ашық инженерлік желілер, кондиционер. Ғимаратта ресепшені бар лобби, кафе, жерасты тұрағы және сағаттық жалға берілетін конференц-залдар бар.",
      "A bright open-plan space on the seventh floor. Floor-to-ceiling windows face south, with natural light all day and a view of the Trans-Ili Alatau.\n\nReady to move in: exposed concrete ceiling, open services, air conditioning. The building has a staffed lobby, a café, underground parking and meeting rooms available by the hour.",
    ),
    address: t("пр. Аль-Фараби, 17", "Әл-Фараби даңғ., 17", "17 Al-Farabi Ave"),
    lat: 43.2187,
    lng: 76.9287,
    area: 182,
    floor: 7,
    floorsTotal: 12,
    ceilingHeight: 3.4,
    priceMode: "per_m2",
    price: 9500,
    specs: { class: "a", layout: "open_space", finish: "с_ремонтом", workplaces: 22, parking: 4, ac: true },
    amenities: [1, 2, 3, 4, 5, 6, 7, 11, 12],
    photos: "obj-01",
  },
  {
    code: "OF-102",
    slug: "ofis-64-m2-tole-bi",
    type: "office",
    district: 3,
    status: "available",
    title: t("Офис 64 м², три кабинета", "64 м² кеңсе, үш кабинет", "64 m² office, three rooms"),
    summary: t(
      "Кабинетная планировка в центре: переговорная и два рабочих кабинета.",
      "Орталықтағы кабинеттік жоспарлау: келіссөз бөлмесі және екі жұмыс кабинеті.",
      "Cellular layout in the centre: a meeting room and two private offices.",
    ),
    description: t(
      "Компактный офис для команды до 8 человек. Три помещения со стеклянными перегородками, своя мини-кухня, санузел на этаже.\n\nДо метро «Жибек Жолы» 6 минут пешком.",
      "8 адамға дейінгі командаға арналған шағын кеңсе. Шыны қалқалары бар үш бөлме, жеке мини-ас үй, қабатта санитарлық тора.\n\n«Жібек Жолы» метросына дейін жаяу 6 минут.",
      "A compact office for a team of up to eight. Three glass-walled rooms, a private kitchenette, washrooms on the floor.\n\nSix minutes' walk to Zhibek Zholy metro station.",
    ),
    address: t("ул. Толе би, 59", "Төле би к-сі, 59", "59 Tole Bi St"),
    lat: 43.256,
    lng: 76.932,
    area: 64,
    floor: 3,
    floorsTotal: 6,
    ceilingHeight: 3,
    priceMode: "per_m2",
    price: 7000,
    specs: { class: "b+", layout: "кабинетная", finish: "с_ремонтом", workplaces: 8, parking: 1, ac: true },
    amenities: [1, 2, 4, 5, 6, 9],
    photos: "obj-02",
  },
  {
    code: "WH-201",
    slug: "sklad-klassa-a-2400-m2",
    type: "warehouse",
    district: 6,
    status: "available",
    featured: true,
    title: t("Склад класса A, 2 400 м²", "A класты қойма, 2 400 м²", "Class A warehouse, 2,400 m²"),
    summary: t(
      "12 м под фермой, 6 доков с гидравлическими пандусами, выезд на ВОАД.",
      "Ферма астында 12 м, гидравликалық пандустары бар 6 док, ҮАЖ-ға шығу.",
      "12 m clear height, 6 docks with hydraulic levellers, direct access to the ring road.",
    ),
    description: t(
      "Современный логистический комплекс на Илийском тракте. Антипылевой пол с нагрузкой 6 т/м², спринклерное пожаротушение, круглосуточная охрана и контроль въезда.\n\nПомещение делится на блоки от 600 м². Офисные антресоли и бытовые помещения входят в состав.",
      "Іле трактісіндегі заманауи логистикалық кешен. Жүктемесі 6 т/м² шаңға қарсы еден, спринклерлік өрт сөндіру, тәулік бойы күзет және кіруді бақылау.\n\nҮй-жай 600 м²-ден бастап блоктарға бөлінеді. Кеңселік антресольдер мен тұрмыстық бөлмелер құрамына кіреді.",
      "A modern logistics complex on the Ili highway. Dust-free floor rated to 6 t/m², sprinkler system, 24/7 guarding and gate control.\n\nDivisible into units from 600 m². Office mezzanines and staff facilities included.",
    ),
    address: t("Илийский тракт, 37", "Іле трактісі, 37", "37 Ili Highway"),
    lat: 43.355,
    lng: 76.955,
    area: 2400,
    areaMin: 600,
    ceilingHeight: 12,
    priceMode: "per_m2",
    price: 3200,
    specs: { class: "a", heating: true, gates: 6, ramp: true, floorLoad: 6, power: 400 },
    amenities: [1, 2, 3, 9, 10],
    photos: "obj-03",
  },
  {
    code: "WH-202",
    slug: "teplyy-sklad-620-m2",
    type: "warehouse",
    district: 5,
    status: "reserved",
    title: t("Тёплый склад 620 м²", "Жылы қойма 620 м²", "Heated warehouse, 620 m²"),
    summary: t(
      "Отапливаемый склад с офисным блоком и воротами в уровень земли.",
      "Кеңселік блогы және жер деңгейіндегі қақпасы бар жылытылатын қойма.",
      "Heated warehouse with an office block and grade-level doors.",
    ),
    description: t(
      "Склад класса B в черте города. Высота 7 м, двое секционных ворот, офисный блок 40 м² с отдельным входом.\n\nПодходит под e-commerce, сервисный центр или склад запчастей.",
      "Қала шегіндегі B класты қойма. Биіктігі 7 м, екі секциялық қақпа, бөлек кіреберісі бар 40 м² кеңселік блок.\n\nE-commerce, сервистік орталық немесе қосалқы бөлшектер қоймасына жарайды.",
      "Class B warehouse within city limits. 7 m height, two sectional doors, a 40 m² office block with its own entrance.\n\nSuits e-commerce, a service centre or a spare-parts store.",
    ),
    address: t("ул. Бекмаханова, 93", "Бекмаханов к-сі, 93", "93 Bekmakhanov St"),
    lat: 43.302,
    lng: 76.873,
    area: 620,
    ceilingHeight: 7,
    priceMode: "per_m2",
    price: 2600,
    availableFrom: "2027-01-15",
    specs: { class: "b", heating: true, gates: 2, ramp: false, floorLoad: 3, power: 120 },
    amenities: [1, 2, 8, 9, 10],
    photos: "obj-04",
  },
  {
    code: "RT-301",
    slug: "street-retail-118-m2-dostyk",
    type: "retail",
    district: 1,
    status: "available",
    featured: true,
    title: t("Street retail 118 м² на Достыка", "Достық даңғылында 118 м² street retail", "118 m² street retail on Dostyk"),
    summary: t(
      "Первая линия, угловое помещение, 14 метров витрин.",
      "Бірінші желі, бұрыштағы үй-жай, 14 метр витрина.",
      "Front line, corner unit, 14 metres of shop windows.",
    ),
    description: t(
      "Угловое помещение на первом этаже с отдельным входом с проспекта. Высокий пешеходный трафик, рядом кофейни и бутики.\n\nПодходит под шоурум, кофейню, салон или представительство бренда.",
      "Даңғылдан бөлек кіреберісі бар бірінші қабаттағы бұрыштық үй-жай. Жаяу жүргіншілер ағыны жоғары, жанында кофеханалар мен бутиктер.\n\nШоурум, кофехана, салон немесе бренд өкілдігіне жарайды.",
      "A ground-floor corner unit with its own entrance from the avenue. Heavy footfall, cafés and boutiques nearby.\n\nSuits a showroom, café, salon or brand flagship.",
    ),
    address: t("пр. Достык, 105", "Достық даңғ., 105", "105 Dostyk Ave"),
    lat: 43.229,
    lng: 76.958,
    area: 118,
    floor: 1,
    floorsTotal: 5,
    ceilingHeight: 4.2,
    priceMode: "per_m2",
    price: 12000,
    specs: { line: "первая_линия", entrance: "отдельный_с_улицы", windows: 14, power: 40 },
    amenities: [5, 6, 8, 9],
    photos: "obj-05",
  },
  {
    code: "PR-401",
    slug: "proizvodstvennyy-tseh-900-m2",
    type: "industrial",
    district: 7,
    status: "available",
    title: t("Производственный цех 900 м²", "Өндірістік цех 900 м²", "Production hall, 900 m²"),
    summary: t(
      "Кран-балка 5 т, 250 кВт, газ, отдельная огороженная территория.",
      "Көпір кран 5 т, 250 кВт, газ, бөлек қоршалған аумақ.",
      "5 t overhead crane, 250 kW, gas, a separate fenced yard.",
    ),
    description: t(
      "Капитальный цех с кирпичными стенами и металлическими фермами. Чистый пол, высокие окна, кран-балка 5 т по всему пролёту.\n\nТерритория 0,3 га с площадкой для фур и бытовым корпусом.",
      "Кірпіш қабырғалары мен металл фермалары бар күрделі цех. Таза еден, биік терезелер, бүкіл аралық бойынша 5 т көпір кран.\n\nФураларға арналған алаңы және тұрмыстық корпусы бар 0,3 га аумақ.",
      "A solid production hall with brick walls and steel trusses. Clean floor, tall windows, a 5 t overhead crane across the full span.\n\n0.3 ha yard with truck apron and a staff building.",
    ),
    address: t("ул. Рыскулова, 61", "Рысқұлов к-сі, 61", "61 Ryskulov St"),
    lat: 43.293,
    lng: 76.922,
    area: 900,
    ceilingHeight: 9,
    priceMode: "total",
    price: 2250000,
    specs: { crane: 5, power: 250, gates: 2, heating: true, gas: true },
    amenities: [1, 2, 8, 9, 10],
    photos: "obj-06",
  },
  {
    code: "OF-103",
    slug: "loft-shourum-310-m2",
    type: "office",
    district: 3,
    status: "available",
    featured: true,
    title: t("Лофт-шоурум 310 м²", "Лофт-шоурум 310 м²", "Loft showroom, 310 m²"),
    summary: t(
      "Двухсветное пространство с антресолью в бывшем фабричном корпусе.",
      "Бұрынғы фабрика корпусындағы антресолі бар екі биіктіктегі кеңістік.",
      "Double-height space with a mezzanine in a former factory building.",
    ),
    description: t(
      "Кирпичные стены, стальные колонны и арочные окна высотой 4 метра. Антресоль 60 м² подойдёт под переговорные или студию.\n\nОтлично подходит под шоурум, креативное агентство или флагманский офис.",
      "Кірпіш қабырғалар, болат бағаналар және биіктігі 4 метр аркалы терезелер. 60 м² антресоль келіссөз бөлмелері немесе студия үшін.\n\nШоурум, креативті агенттік немесе флагмандық кеңсеге тамаша.",
      "Brick walls, steel columns and 4-metre arched windows. A 60 m² mezzanine for meeting rooms or a studio.\n\nIdeal for a showroom, creative agency or flagship office.",
    ),
    address: t("ул. Гоголя, 39", "Гоголь к-сі, 39", "39 Gogol St"),
    lat: 43.261,
    lng: 76.944,
    area: 310,
    floor: 1,
    floorsTotal: 2,
    ceilingHeight: 6.5,
    priceMode: "per_m2",
    price: 6500,
    specs: { class: "b+", layout: "смешанная", finish: "white_box", workplaces: 30, parking: 6, ac: false },
    amenities: [1, 2, 3, 6, 7, 8, 11],
    photos: "obj-07",
  },
  {
    code: "OF-104",
    slug: "mini-ofis-36-m2",
    type: "office",
    district: 2,
    status: "rented",
    title: t("Мини-офис 36 м²", "Шағын кеңсе 36 м²", "Small office, 36 m²"),
    summary: t(
      "Готовый офис на 4 места в бизнес-центре с общей лаунж-зоной.",
      "Ортақ лаунж аймағы бар бизнес-орталықтағы 4 орындық дайын кеңсе.",
      "Ready office for four in a business centre with a shared lounge.",
    ),
    description: t(
      "Меблированный офис с окном во двор. Включены коммунальные услуги, уборка и интернет.",
      "Ауламен қарайтын терезесі бар жиһазды кеңсе. Коммуналдық қызметтер, тазалау және интернет кіреді.",
      "A furnished office overlooking the courtyard. Utilities, cleaning and internet included.",
    ),
    address: t("ул. Тимирязева, 42", "Тимирязев к-сі, 42", "42 Timiryazev St"),
    lat: 43.226,
    lng: 76.902,
    area: 36,
    floor: 4,
    floorsTotal: 9,
    ceilingHeight: 3,
    priceMode: "total",
    price: 250000,
    utilitiesIncluded: true,
    specs: { class: "b", layout: "кабинетная", finish: "с_ремонтом", workplaces: 4, parking: 0, ac: true },
    amenities: [2, 4, 5, 6, 7, 12],
    photos: "obj-08",
  },
];
