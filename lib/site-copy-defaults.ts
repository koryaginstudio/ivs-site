// Тексты и кнопки страниц, которые правятся в админке «Разделы».
// Значения совпадают с текущим сайтом. Картинки, видео и состав карточек здесь не редактируются.

export type CopyField = {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
};

export type SiteBlock = {
  id: string;
  kind: string;
  title: string;
  fields: CopyField[];
};

export type SitePage = {
  id: string;
  title: string;
  href: string;
  blocks: SiteBlock[];
};

const field = (key: string, label: string, value: string, multiline = false): CopyField => ({
  key,
  label,
  value,
  multiline,
});

export const defaultSitePages: SitePage[] = [
  {
    id: "home",
    title: "Главная",
    href: "/",
    blocks: [
      {
        id: "hero",
        kind: "hero",
        title: "Первый экран",
        fields: [
          field("title", "Заголовок", "Полный комплекс ИТ-услуг"),
          field("accent", "Красная часть заголовка", "для бизнеса и госсектора"),
          field("text", "Описание", "Проектируем, строим и сопровождаем сети, ЦОД и информационные системы — от первого чертежа до сервиса. Индивидуальная сборка шкафов.", true),
          field("slogan", "Слоган у знака", "Создаём\nбудущее", true),
          field("primary", "Кнопка 1", "Все компетенции"),
          field("secondary", "Кнопка 2", "Реализованные проекты"),
        ],
      },
      {
        id: "industries",
        kind: "industries",
        title: "Отрасли",
        fields: [
          field("stat1Value", "Цифра 1", "1400+"),
          field("stat1Label", "Подпись 1", "крупных ИТ-проектов"),
          field("stat2Value", "Цифра 2", "200+"),
          field("stat2Label", "Подпись 2", "сертифицированных специалистов"),
          field("stat3Value", "Цифра 3", "1990"),
          field("stat3Label", "Подпись 3", "Год основания"),
          field("title", "Заголовок блока", "Отрасли"),
          field("button", "Кнопка", "Все проекты"),
        ],
      },
      {
        id: "about",
        kind: "about",
        title: "О компании",
        fields: [
          field("title", "Заголовок", "О компании"),
          field("text", "Текст", "Компания основана в 1990 году группой научных сотрудников НИИ. Сегодня ЗАО «ИВС-Сети» — многопрофильный системный интегратор: проектирует, строит и сопровождает ИТ-инфраструктуру, сети, ЦОД и информационные системы предприятий и государственных заказчиков.", true),
          field("num1Value", "Цифра 1", "1400+"),
          field("num1Label", "Подпись 1", "крупных ИТ-проектов"),
          field("num2Value", "Цифра 2", "6000"),
          field("num2Label", "Подпись 2", "заказчиков"),
          field("button", "Кнопка", "Подробнее о компании"),
        ],
      },
      {
        id: "services",
        kind: "services",
        title: "Компетенции",
        fields: [
          field("title", "Заголовок блока", "Компетенции"),
          field("button", "Кнопка", "Все компетенции"),
        ],
      },
      {
        id: "projects",
        kind: "projects",
        title: "Опыт",
        fields: [
          field("title", "Заголовок блока", "Опыт"),
          field("button", "Кнопка", "Все проекты"),
        ],
      },
      {
        id: "partners",
        kind: "partners",
        title: "Партнёры",
        fields: [
          field("title", "Заголовок блока", "Наши партнёры"),
          field("button", "Кнопка", "Все партнёры"),
        ],
      },
      {
        id: "news",
        kind: "news",
        title: "Новости и мероприятия",
        fields: [
          field("title", "Заголовок блока", "Новости и мероприятия"),
          field("button", "Кнопка", "Все материалы"),
        ],
      },
      {
        id: "reviews",
        kind: "reviews",
        title: "Отзывы",
        fields: [
          field("title", "Заголовок блока", "Отзывы клиентов"),
          field("button", "Кнопка", "Все отзывы"),
        ],
      },
      {
        id: "contacts",
        kind: "contacts",
        title: "Контакты",
        fields: [
          field("title", "Заголовок", "Как мы можем помочь вашему бизнесу?"),
          field("text", "Текст", "Позвоните или напишите — ответим на вопросы и подберём решение под вашу задачу.", true),
          field("button", "Кнопка", "Все контакты"),
        ],
      },
    ],
  },
  {
    id: "company",
    title: "О компании",
    href: "/company/",
    blocks: [
      {
        id: "intro",
        kind: "company-intro",
        title: "Вступление",
        fields: [
          field("lead", "Вводный текст", "Мы — многопрофильная компания. Готовы предоставить полный комплекс ИТ-услуг. Мы растём за счёт освоения передовых и востребованных технологий.", true),
          field("year", "Год основания", "1990"),
          field("yearLabel", "Подпись года", "год основания"),
          field("marketLabel", "Подпись срока", "на рынке ИТ"),
        ],
      },
      {
        id: "qualities",
        kind: "company-qualities",
        title: "Нам доверяют",
        fields: [
          field("intro", "Заголовок", "Нам доверяют решать задачи различной сложности, потому что ЗАО «ИВС-Сети»:", true),
          field("q1Title", "Карточка 1", "Профессиональная"),
          field("q1Fact", "Факт 1", "200+ сертифицированных специалистов"),
          field("q1Text", "Текст 1", "Сотрудники ЗАО «ИВС-Сети» эффективно и надёжно выполняют поставленные задачи в области информационных технологий.\n\nБолее 200 специалистов сертифицированы ведущими мировыми вендорами высокотехнологичного оборудования и программного обеспечения.", true),
          field("q2Title", "Карточка 2", "Клиентоориентированная"),
          field("q2Fact", "Факт 2", "Обслуживаем не только оборудование, но и процессы"),
          field("q2Text", "Текст 2", "В числе первых российских ИТ-компаний мы перешли от обслуживания оборудования к обслуживанию процессов, комплексной поддержке ИТ-инфраструктуры и прикладных программных систем, учитывая специфику предприятия клиента.\n\nШирокий спектр продуктов, услуг, технологий, идей компании открывает новые возможности для клиентов.", true),
          field("q3Title", "Карточка 3", "Лидирующая"),
          field("q3Fact", "Факт 3", "Проекты федерального масштаба"),
          field("q3Text", "Текст 3", "ЗАО «ИВС-Сети» занимает первые позиции в национальных рейтингах в сфере информационных технологий.\n\nНаша компания обладает опытом и возможностями реализации проектов федерального масштаба.", true),
          field("q4Title", "Карточка 4", "Инновационная"),
          field("q4Fact", "Факт 4", "Передовые технологии и новые направления"),
          field("q4Text", "Текст 4", "ЗАО «ИВС-Сети» постоянно открывает новые направления деятельности, осваивает передовые технологии, которые помогают заказчикам повышать эффективность и развиваться.\n\nЗалогом стабильности, эффективности и высокого качества нашей работы является наше стремление меняться вместе с изменением потребностей рынка.", true),
        ],
      },
    ],
  },
  {
    id: "projects",
    title: "Опыт",
    href: "/projects/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [
          field("title", "Заголовок", "Опыт"),
          field("text", "Текст", "Благодаря нашему опыту вы сократите бюджет на 10-30% по сравнению с разработчиками, которые будут разбираться на вашем проекте.", true),
        ],
      },
    ],
  },
  {
    id: "services",
    title: "Компетенции",
    href: "/services/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [
          field("ask", "Кнопка на карточке", "Задать вопрос"),
        ],
      },
    ],
  },
  {
    id: "news",
    title: "Новости и мероприятия",
    href: "/info/news/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Новости и мероприятия")],
      },
    ],
  },
  {
    id: "contacts-page",
    title: "Страница контактов",
    href: "/contacts/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Контакты")],
      },
      {
        id: "central",
        kind: "contacts-central",
        title: "Центральный офис",
        fields: [
          field("eyebrow", "Надпись", "Центральный офис"),
          field("phoneLabel", "Подпись телефона", "Справочная служба"),
          field("emailLabel", "Подпись почты", "E-mail"),
          field("button", "Кнопка", "Задать вопрос"),
        ],
      },
      {
        id: "offices",
        kind: "contacts-offices",
        title: "Подразделения",
        fields: [
          field("title", "Заголовок", "Наши подразделения"),
          field("text", "Текст", "Наша компания имеет широкую сеть региональных представительств и дилеров. Вы можете обратиться в ближайший к Вам офис для получения дополнительных консультаций.", true),
        ],
      },
    ],
  },
  {
    id: "search",
    title: "Поиск",
    href: "/search/",
    blocks: [
      {
        id: "head",
        kind: "search",
        title: "Поиск",
        fields: [
          field("title", "Заголовок", "Поиск по сайту"),
          field("placeholder", "Подсказка в поле", "Услуга, проект, новость, партнёр…"),
          field("button", "Кнопка", "Найти"),
          field("hint", "Текст до поиска", "Введите минимум две буквы - найду услуги, проекты, новости и страницы.", true),
        ],
      },
    ],
  },
  {
    id: "order",
    title: "Задать вопрос",
    href: "/order/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [
          field("title", "Заголовок", "Задать вопрос"),
          field("text", "Текст", "Оформите заявку на услугу, мы свяжемся с вами в ближайшее время и ответим на все интересующие вопросы. Можно и позвонить:", true),
        ],
      },
    ],
  },
  {
    id: "shared",
    title: "Общие блоки",
    href: "/",
    blocks: [
      {
        id: "footer",
        kind: "footer",
        title: "Подвал",
        fields: [
          field("tagline", "Слоган", "Создаём будущее с 1990 года"),
          field("sections", "Заголовок колонки", "Разделы"),
          field("experience", "Пункт «Опыт»", "Опыт"),
          field("news", "Пункт новостей", "Новости и мероприятия"),
          field("contacts", "Пункт контактов", "Контакты"),
          field("products", "Пункт продуктов", "Продукты Link для ВКС"),
          field("docs", "Заголовок документов", "Документы"),
        ],
      },
      {
        id: "cookie",
        kind: "cookie",
        title: "Плашка cookie",
        fields: [
          field("title", "Заголовок", "Файлы cookie - только с вашего согласия"),
          field("text", "Текст", "Сайт использует необходимые cookie для работы сайта. Аналитические, функциональные и рекламные cookie включатся только после вашего выбора.", true),
          field("more", "Ссылка", "Подробнее об использовании cookie"),
          field("necessary", "Кнопка 1", "Только необходимые"),
          field("all", "Кнопка 2", "Принять все"),
        ],
      },
    ],
  },
];

export function fieldValue(block: SiteBlock | undefined, key: string, fallback = "") {
  return block?.fields.find((item) => item.key === key)?.value ?? fallback;
}

export function findPage(pages: SitePage[], id: string) {
  return pages.find((page) => page.id === id);
}

export function findBlock(pages: SitePage[], pageId: string, blockId: string) {
  return findPage(pages, pageId)?.blocks.find((block) => block.id === blockId);
}
