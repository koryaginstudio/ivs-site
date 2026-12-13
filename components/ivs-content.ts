// Наполнение — с текущего сайта ivs-corp.ru (меню, слайды, направления). Меняется дизайн, не контент.

import { partnerLogos as rawPartnerLogos } from "./partners-data";
import { partnerPages, type PartnerPage } from "./partner-pages-data";
import type { PartnerLogo } from "./partners-data";

export const phone = { label: "+7 (342) 238-52-00", href: "tel:+73422385200", city: "Пермь" };

export type NavLink = { label: string; href: string; external?: boolean };
export type NavGroup = { label: string; href: string; items: NavLink[] };
export type NavItem =
  | { kind: "link"; label: string; href: string }
  | { kind: "menu"; label: string; href: string; items: NavLink[] }
  | { kind: "mega"; label: string; href: string; groups: NavGroup[] };

const S = "/services/";

export const nav: NavItem[] = [
  {
    kind: "menu",
    label: "О нас", // по просьбе заказчика 25.11.2026 вместо «Компания»
    href: "/company/",
    items: [
      { label: "О компании", href: "/company/" },
      { label: "Лицензии", href: "/company/licenses/" },
      { label: "Партнёры", href: "/company/partners/" },
      { label: "Отзывы", href: "/company/reviews/" },
      { label: "Вакансии", href: "/company/vacancy/" },
      { label: "Контакты", href: "/contacts/" }, // из верхнего меню → в «О нас» (письмо 10–11.12.2026)
      { label: "Реквизиты", href: "/company/requisites/" },
    ],
  },
  {
    kind: "mega",
    label: "Компетенции", // по просьбе заказчика 25.11.2026 вместо «Услуги»
    href: S,
    groups: [
      {
        label: "Комплексные проекты строительства",
        href: S + "kompleksnye-proekty-stroitelstva/",
        items: [
          { label: "ЦОД и коммутационные центры", href: S + "kompleksnye-proekty-stroitelstva/tsod-i-kommutatsionnye-tsentry/" },
          { label: "Комплексные системы безопасности", href: S + "kompleksnye-proekty-stroitelstva/kompleksnye-sistemy-bezopasnosti/" },
          { label: "Услуги генерального подрядчика", href: S + "kompleksnye-proekty-stroitelstva/uslugi-generalnogo-podryadchika/" },
        ],
      },
      {
        label: "Разработка и внедрение ПО",
        href: S + "razrabotka-i-vnedrenie-po/",
        items: [
          { label: "Разработка заказного ПО", href: S + "razrabotka-i-vnedrenie-po/razrabotka-zakaznogo-po/" },
          { label: "Автоматизация бизнес-процессов и документооборота", href: S + "razrabotka-i-vnedrenie-po/avtomatizatsiya-biznes-protsessov-i-dokumentooborota/" },
          { label: "Техническая поддержка и сопровождение пользователей корпоративных информационных систем", href: S + "razrabotka-i-vnedrenie-po/tekhnicheskaya-podderzhka-i-soprovozhdenie-polzovateley-korporativnykh-informatsionnykh-sistem/" },
          { label: "Внедрение решений на базе продуктов 1С", href: S + "razrabotka-i-vnedrenie-po/vnedrenie-resheniy-na-baze-produktov-1s/" },
        ],
      },
      {
        label: "ИТ-инфраструктура и базовый сервис",
        href: S + "it-infrastruktura-i-bazovyy-servis/",
        items: [
          { label: "Проектирование, создание и запуск вычислительной инфраструктуры заказчика", href: S + "it-infrastruktura-i-bazovyy-servis/proektirovanie-sozdanie-i-zapusk-vychislitelnoy-infrastruktury-zakazchika/" },
          { label: "Организация базовых ИТ-сервисов (электронная почта, интернет, ЛВС, сервис печати), в том числе на российском ПО", href: S + "it-infrastruktura-i-bazovyy-servis/organizatsiya-bazovykh-it-servisov-elektronnaya-pochta-internet-lvs-servis-pechati/" },
          { label: "Обслуживание рабочих мест и периферии", href: S + "it-infrastruktura-i-bazovyy-servis/obsluzhivanie-rabochikh-mest-i-periferii/" },
        ],
      },
      {
        label: "Информационная безопасность", // состав пунктов - письмо заказчика 26.11.2026
        href: S + "informatsionnaya-bezopasnost/",
        items: [
          { label: "Аудит информационной безопасности вычислительной инфраструктуры", href: S + "informatsionnaya-bezopasnost/audit-informatsionnoy-bezopasnosti-vychislitelnoy-infrastruktury-new/" },
          { label: "Проектирование и внедрение системы защиты информации", href: S + "informatsionnaya-bezopasnost/proektirovanie-i-vnedrenie-sistemy-zashchity-informatsii/" },
          { label: "Защита критической информационной инфраструктуры", href: S + "informatsionnaya-bezopasnost/zashchita-kriticheskoy-informatsionnoy-infrastruktury/" },
          { label: "Защита персональных данных", href: S + "informatsionnaya-bezopasnost/zashchita-personalnykh-dannykh/" },
          { label: "Поставка, установка, настройка, администрирование средств обеспечения информационной безопасности", href: S + "informatsionnaya-bezopasnost/postavka-ustanovka-nastroyka-administrirovanie-sredstv-obespecheniya-informatsionnoy-bezopasnosti/" },
          // Были на старом сайте и выпали при переносе (09.12.2026)
          { label: "Kaspersky Unified Monitoring and Analysis Platform", href: S + "informatsionnaya-bezopasnost/kaspersky-unified-monitoring-and-analysis-platform/" },
          { label: "Kaspersky Industrial CyberSecurity", href: S + "informatsionnaya-bezopasnost/kaspersky-industrial-cybersecurity/" },
        ],
      },
      {
        label: "Телекоммуникационные системы и сети",
        href: S + "telekommunikatsionnye-sistemy-i-seti/",
        items: [
          { label: "Корпоративные сети передачи данных, беспроводные сети и ВОЛС", href: S + "telekommunikatsionnye-sistemy-i-seti/korporativnye-seti-peredachi-dannykh-besprovodnye-seti-i-vols/" },
          { label: "Учрежденческие автоматические станции телефонной связи", href: S + "telekommunikatsionnye-sistemy-i-seti/uchrezhdencheskie-avtomaticheskie-stantsii-telefonnoy-svyazi/" },
          { label: "Системы цифровой радиосвязи", href: S + "telekommunikatsionnye-sistemy-i-seti/sistemy-tsifrovoy-radiosvyazi/" },
        ],
      },
      {
        label: "Инженерные системы зданий и сооружений",
        href: S + "inzhenernye-sistemy-zdaniy-i-sooruzheniy/",
        items: [
          { label: "Пожарно-охранная сигнализация (объектовые и периметральные системы защиты)", href: S + "inzhenernye-sistemy-zdaniy-i-sooruzheniy/pozharno-okhrannaya-signalizatsiya-obektovye-i-perimetralnye-sistemy-zashchity/" },
          { label: "Системы промышленной громкоговорящей связи и оповещения", href: S + "inzhenernye-sistemy-zdaniy-i-sooruzheniy/sistemy-promyshlennoy-gromkogovoryashchey-svyazi-i-opoveshcheniya/" },
        ],
      },
      {
        label: "Техническая поддержка оргтехники и оборудования",
        href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/",
        items: [
          { label: "Обеспечение бесперебойной работы парка печатного оборудования", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/obespechenie-bespereboynoy-raboty-parka-pechatnogo-oborudovaniya/" },
          { label: "Оптимизация затрат на печать и системы управления печатью", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/optimizatsiya-zatrat-na-pechat-i-sistemy-upravleniya-pechatyu/" },
          { label: "Обеспечение бесперебойного гарантированного электропитания", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/obespechenie-bespereboynogo-garantirovannogo-elektropitaniya/" },
          { label: "Обеспечение микроклимата критически важных объектов", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/obespechenie-mikroklimata-kriticheski-vazhnykh-obektov/" },
          { label: "Гарантийный и послегарантийный ремонт вычислительного и периферийного оборудования (авторизованный сервисный центр)", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/garantiynyy-i-poslegarantiynyy-remont-vychislitelnogo-i-periferiynogo-oborudovaniya-avtorizovannyy-s/" },
          { label: "Поставка запасных частей и расходных материалов", href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/postavka-zapasnykh-chastey-i-raskhodnykh-materialov/" },
        ],
      },
      {
        label: "Поставка оборудования и ПО",
        href: S + "postavka-oborudovaniya-i-po/",
        items: [
          { label: "Поставка заказного оборудования", href: S + "postavka-oborudovaniya-i-po/postavka-zakaznogo-oborudovaniya/" },
          { label: "Консультирование по лицензионным политикам производителей", href: S + "postavka-oborudovaniya-i-po/konsultirovanie-po-litsenzionnym-politikam-proizvoditeley/" },
        ],
      },
    ],
  },
  { kind: "link", label: "Опыт", href: "/projects/" }, // «Каталог проектов» → «Опыт», 24.11.2026
  { kind: "link", label: "Новости и мероприятия", href: "/info/news/" }, // объединены в одну ленту (письмо 10–11.12.2026)
  {
    kind: "menu",
    label: "Продукты",
    href: "https://link-services-ivs.tilda.ws/",
    items: [{ label: "Link для ВКС", href: "https://link-services-ivs.tilda.ws/", external: true }],
  },
];

// Слайды главного экрана — как в слайдере ivs-corp.ru.
// Слайды главного экрана — как в слайдере ivs-corp.ru.
// text собран из меню «Услуги» на ivs-corp.ru (без новых фактов).
// image — 3D-иконка справа (PNG/WebP с прозрачностью в /public/hero); нет — показывается плейсхолдер.
export type Slide = { title: string; text: string; href: string; image?: string };

export const slides: Slide[] = [
  {
    title: "Комплексные проекты строительства",
    text: "ЦОД и коммутационные центры, комплексные системы безопасности — в том числе в роли генерального подрядчика.",
    href: S + "kompleksnye-proekty-stroitelstva/",
    image: "/hero/construction.webp",
  },
  {
    title: "Проектирование в области телекоммуника\u00ADционных систем", // мягкий перенос: дефис только если слово не влезает
    text: "Корпоративные сети передачи данных, беспроводные сети и ВОЛС, станции телефонной связи и цифровая радиосвязь.",
    href: S + "telekommunikatsionnye-sistemy-i-seti/",
    image: "/hero/telecom.webp",
  },
  {
    title: "Информационная безопасность",
    text: "Аудит, проектирование и внедрение систем защиты информации, защита критической инфраструктуры и персональных данных.",
    href: S + "informatsionnaya-bezopasnost/",
    image: "/hero/security.webp",
  },
];

// Направления — блок «системность» на ivs-corp.ru (подпункты оттуда же).
export type DirectionIcon =
  | "network" | "code" | "building" | "box" | "server" | "support" | "shield" | "bolt"
  | "clipboard" | "users" | "radar" | "cloud" | "database" | "wifi" | "phone" | "printer"
  | "camera" | "lock" | "key" | "monitor" | "cpu" | "cable" | "fire" | "map-pin"
  | "settings" | "chart" | "wrench" | "hard-drive" | "globe" | "layers" | "briefcase" | "file";
export type Direction = { label: string; href: string; icon: DirectionIcon; items: string[] };

export const directions: Direction[] = [
  {
    label: "Сети и средства связи",
    href: S + "telekommunikatsionnye-sistemy-i-seti/",
    icon: "network",
    items: [
      "Локальные вычислительные сети",
      "Сети передачи данных",
      "Беспроводные сети",
      "Станции телефонной связи",
      "Системы цифровой радиосвязи",
      "Системы коллективного приёма телевидения",
    ],
  },
  {
    label: "Разработка и внедрение информационных систем",
    href: S + "razrabotka-i-vnedrenie-po/",
    icon: "code",
    items: [
      "Заказная разработка ПО",
      "Автоматизация бизнес-процессов и документооборота",
      "Внедрение решений на базе продуктов 1С",
      "Интеграция информационных систем",
      "Поддержка и сопровождение информационных систем",
    ],
  },
  {
    label: "ИТ-инфраструктура",
    href: S + "it-infrastruktura-i-bazovyy-servis/",
    icon: "server",
    items: ["Проектирование, комплектация и запуск", "Техническая поддержка", "Консультационная поддержка"],
  },
  {
    label: "Поставка оборудования и ПО",
    href: S + "postavka-oborudovaniya-i-po/",
    icon: "box",
    items: ["Поставка заказного оборудования", "Консультирование по лицензионным политикам производителей"],
  },
  {
    label: "Техническая поддержка и сервис",
    href: S + "tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki/",
    icon: "support",
    items: ["Комплексный сервис организаций", "Поставка запасных частей и расходных материалов", "Гарантийный и послегарантийный ремонт"],
  },
  {
    label: "Комплексные решения. Системы инженерного обеспечения",
    href: S + "inzhenernye-sistemy-zdaniy-i-sooruzheniy/",
    icon: "building",
    items: [
      "Комплексные системы безопасности",
      "Системы оповещения и громкоговорящей связи",
      "ЦОД и коммутационные центры",
      "Услуги генерального подряда",
    ],
  },
];


// Вариант 2: один продающий экран вместо слайдера. Формулировки собраны из текстов ivs-corp.ru
// («полный комплекс ИТ-услуг», 1400+ проектов, 200+ сертифицированных специалистов, основание — 1990).
export const heroV2 = {
  title: "Полный комплекс ИТ-услуг",
  accent: "для бизнеса и госсектора", // выделяется красным
  text: "Проектируем, строим и сопровождаем сети, ЦОД и информационные системы — от первого чертежа до сервиса. Индивидуальная сборка шкафов.",
};

export const stats = [
  { value: "1400+", label: "крупных ИТ-проектов" },
  { value: "200+", label: "сертифицированных специалистов" },
  { value: `${new Date().getFullYear() - 1990} лет`, label: "на рынке ИТ — с 1990 года" },
];

// ================= Главная: блоки ниже hero =================
// Фактура — с ivs-corp.ru (проекты, цифры, контакты, реквизиты) и iteventpermkrai.tilda.ws (мероприятия).

export const about = {
  title: "О компании",
  text: "Компания основана в 1990 году группой научных сотрудников НИИ. Сегодня ЗАО «ИВС-Сети» — многопрофильный системный интегратор: проектирует, строит и сопровождает ИТ-инфраструктуру, сети, ЦОД и информационные системы предприятий и государственных заказчиков.",
  href: "/company/",
  // Число сотрудников убрано по просьбе заказчика 24.11.2026. Проекты — как на главной старого сайта.
  numbers: [
    { value: "1400+", label: "крупных ИТ-проектов" },
    { value: "6000", label: "заказчиков" },
  ],
  video: "/about/about-ivs-2025.mp4",
  poster: "/about/about-ivs-2025.jpg",
};

// Страница «О компании» — текст раздела ivs-corp.ru/company/ без изменений.
export const aboutPage = {
  lead: "Мы — многопрофильная компания. Готовы предоставить полный комплекс ИТ-услуг. Мы растём за счёт освоения передовых и востребованных технологий.",
  founded: { year: "1990", label: "год основания" },
  intro: "Нам доверяют решать задачи различной сложности, потому что ЗАО «ИВС-Сети»:",
  qualities: [
    {
      title: "Профессиональная",
      icon: "certificate",
      fact: "200+ сертифицированных специалистов",
      text: [
        "Сотрудники ЗАО «ИВС-Сети» эффективно и надёжно выполняют поставленные задачи в области информационных технологий.",
        "Более 200 специалистов сертифицированы ведущими мировыми вендорами высокотехнологичного оборудования и программного обеспечения.",
      ],
    },
    {
      title: "Клиентоориентированная",
      icon: "handshake",
      fact: "Обслуживаем не только оборудование, но и процессы",
      text: [
        "В числе первых российских ИТ-компаний мы перешли от обслуживания оборудования к обслуживанию процессов, комплексной поддержке ИТ-инфраструктуры и прикладных программных систем, учитывая специфику предприятия клиента.",
        "Широкий спектр продуктов, услуг, технологий, идей компании открывает новые возможности для клиентов.",
      ],
    },
    {
      title: "Лидирующая",
      icon: "trophy",
      fact: "Проекты федерального масштаба",
      text: [
        "ЗАО «ИВС-Сети» занимает первые позиции в национальных рейтингах в сфере информационных технологий.",
        "Наша компания обладает опытом и возможностями реализации проектов федерального масштаба.",
      ],
    },
    {
      title: "Инновационная",
      icon: "spark",
      fact: "Передовые технологии и новые направления",
      text: [
        // оба абзаца — с ivs-corp.ru/company/; слоган «бизнес будет жить…» сюда не переносим (убран из outro)
        "ЗАО «ИВС-Сети» постоянно открывает новые направления деятельности, осваивает передовые технологии, которые помогают заказчикам повышать эффективность и развиваться.",
        "Залогом стабильности, эффективности и высокого качества нашей работы является наше стремление меняться вместе с изменением потребностей рынка.",
      ],
    },
  ],
  // Красный блок с цитатой убран по письму заказчика 10–11.12.2026
};

// Проекты - данные переехали в слой lib/projects (Supabase + локальный снапшот lib/projects-seed.ts).
export const projectsCatalogHref = "/projects/";

// Новости/мероприятия - данные переехали в слой lib/news (Supabase + локальный снапшот lib/news-seed.ts).
export const newsHref = "/info/news/";

// Партнёры - все 61 вендор с официальной страницы ИВС, по алфавиту: сначала А–Я, затем A–Z
// (просьба заказчика 24.11.2026). Данные и размер логотипов - scripts/sync-partners.py,
// тексты страниц партнёров - scripts/sync-partner-pages.py.
export type { PartnerPage } from "./partner-pages-data";
export type Partner = PartnerLogo & { href?: string };

export const partnersHref = "/company/partners/";
export const partnerHref = (slug: string) => `${partnersHref}${slug}/`;

const partnerSortKey = (name: string) => {
  const first = name.replace(/^[^A-Za-zА-Яа-яЁё]+/, "")[0] ?? "";
  // 0 - кириллица (А–Я), 1 - латиница (A–Z). «1С» идёт с кириллицей.
  return /[А-Яа-яЁё]/.test(first) ? 0 : 1;
};
const collator = new Intl.Collator("ru", { sensitivity: "base", numeric: true });

// Официальные сайты вендоров, у которых на старом сайте не было своей страницы или ссылки (09.12.2026).
// null — сайт не удалось подтвердить, ссылка не ставится.
const partnerExtras: Record<string, { slug: string; site: string | null }> = {
  "Microsoft": { slug: "microsoft", site: "https://www.microsoft.com/ru-ru/" },
  "Acer": { slug: "acer", site: "https://www.acer.com/ru-ru" },
  "Adobe": { slug: "adobe", site: "https://www.adobe.com/" },
  "Лаборатория Касперского": { slug: "kaspersky", site: "https://www.kaspersky.ru/" },
  "1С": { slug: "1c", site: "https://1c.ru/" },
  "Dr.Web": { slug: "drweb", site: "https://www.drweb.ru/" },
  "D-Link": { slug: "d-link", site: "https://www.dlink.ru/" },
  "Код безопасности": { slug: "kod-bezopasnosti", site: "https://www.securitycode.ru/" },
  "ELTEX": { slug: "eltex", site: "https://eltex-co.ru/" },
  "АйТек ПРО": { slug: "aytek-pro", site: null },
  "AlterOS": { slug: "alteros", site: "https://www.alter-os.ru/" },
  "Dahua": { slug: "dahua", site: "https://www.dahuasecurity.com/ru" },
  "IEK (ITK)": { slug: "iek", site: "https://www.iek.ru/" },
  "Industronic": { slug: "industronic", site: "https://www.industronic.com/" },
  "ИНФОТЕКС": { slug: "infotecs", site: "https://infotecs.ru/" },
  "LTV/LPA": { slug: "ltv-lpa", site: "https://ltv-cctv.ru/" },
  "Macroscop": { slug: "macroscop", site: "https://macroscop.com/" },
  "QNAP": { slug: "qnap", site: "https://www.qnap.com/ru-ru" },
  "VEEAM": { slug: "veeam", site: "https://www.veeam.com/ru" },
  "VMware": { slug: "vmware", site: "https://www.vmware.com/" },
  "ZyXEL": { slug: "zyxel", site: "https://www.zyxel.com/ru/ru" },
};
const partnerSiteFixes: Record<string, string> = {
  "АСКОН": "https://ascon.ru/",
  "CommuniGate Systems": "https://communigatepro.ru/",
  "Content AI": "https://contentai.ru/",
  "ИНФЕРИТ": "https://inferit.com/",
  "InfoWatch": "https://www.infowatch.ru/",
  "Positive Technologies": "https://www.ptsecurity.com/ru-ru/",
  "RuSiem": "https://rusiem.com/",
};
const allPartnerPages: PartnerPage[] = [
  ...partnerPages.map((page) => ({ ...page, site: page.site ?? partnerSiteFixes[page.name] ?? null })),
  ...rawPartnerLogos
    .filter((logo) => !partnerPages.some((page) => page.name === logo.name) && partnerExtras[logo.name])
    .map((logo) => ({ slug: partnerExtras[logo.name].slug, name: logo.name, site: partnerExtras[logo.name].site, blocks: [] })),
];

// Все логотипы кликабельны: у каждого вендора есть страница на сайте.
export const partnerLogos: Partner[] = [...rawPartnerLogos]
  .sort((a, b) => partnerSortKey(a.name) - partnerSortKey(b.name) || collator.compare(a.name, b.name))
  .map((partner) => {
    const page = allPartnerPages.find((item) => item.name === partner.name);
    return page ? { ...partner, href: partnerHref(page.slug) } : partner;
  });

export { allPartnerPages as partnerPages };
export type { PartnerLogo };

// Контакты — с ivs-corp.ru/contacts/.
export const contacts = {
  phone,
  email: "info@ivs-corp.ru",
  address: "Пермь, ул. Тимирязева, 24",
  offices: [
    { city: "Пермь", detail: "ул. Тимирязева, 24", tel: "+7 (342) 238-52-00", mail: "info@ivs-corp.ru" },
    { city: "Березники", detail: "ул. Юбилейная, 46", tel: "+7 (3424) 260-409", mail: "info@ivs-corp.ru" },
    { city: "Киров", detail: "Октябрьский пр-т, 104, офис 227/2", tel: "+7 (8332) 41-96-03", mail: "info@ivs-corp.ru" },
  ],
  href: "/contacts/",
};

// Реквизиты — с iteventpermkrai.tilda.ws и футера ivs-corp.ru.
export const requisites = {
  name: "ЗАО «ИВС-Сети»",
  inn: "5902138574",
  kpp: "590201001",
  href: "/company/requisites/",
  // Карточка предприятия — как на ivs-corp.ru/company/requisites/ (+ ИНН/КПП из футера старого сайта)
  // Компактная карточка: без 2-й строки (сокр. наименование/форма) и КПП → ОГРН (письмо 10–11.12.2026)
  rows: [
    { label: "Название", value: "ЗАО «ИВС-Сети»" },
    { label: "Полное наименование", value: "Закрытое акционерное общество «ИВС-Сети»" },
    { label: "ИНН", value: "5902138574" },
    { label: "ОГРН", value: "1025900507676" },
    { label: "Юридический адрес", value: "614990, г. Пермь, ул. Луначарского, д. 3а" },
    { label: "Почтовый адрес", value: "614007, г. Пермь, ул. Тимирязева, д. 24" },
    { label: "Телефон", value: "+7 (342) 238-52-00", href: "tel:+73422385200" },
    { label: "E-mail", value: "info@ivs-corp.ru", href: "mailto:info@ivs-corp.ru" },
  ] as { label: string; value: string; href?: string }[],
};

// Документы для форм (те же ссылки, что в футере).
export const legal = {
  policy: "/policy/",
  agreement: "/agreement/",
};

// «Задать вопрос» ведёт на форму заявки с выбранной услугой.
export const orderHref = (service?: string) => "/order/" + (service ? "?service=" + encodeURIComponent(service) : "");
