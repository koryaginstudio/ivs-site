import { agreementDoc, policyDoc } from "@/components/legal-data";

// Тексты и кнопки страниц, которые правятся в админке «Разделы».
// Значения совпадают с текущим сайтом. Картинки, видео и состав карточек здесь не редактируются.

export type CopyField = {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
};

export type SiteButtonIcon = "arrow" | "chevron" | "projects" | "phone" | "mail" | "none";
export type SiteButtonTone = "primary" | "secondary" | "link";

export type SiteButton = {
  id: string;
  label: string;
  href: string;
  icon: SiteButtonIcon;
  tone: SiteButtonTone;
  color: string;
};

export type SiteBlock = {
  id: string;
  kind: string;
  title: string;
  fields: CopyField[];
  hidden?: boolean;
  buttons?: SiteButton[];
};

export const BUTTON_ICONS: { id: SiteButtonIcon; label: string }[] = [
  { id: "arrow", label: "Стрелка" },
  { id: "chevron", label: "Уголок" },
  { id: "projects", label: "Проекты" },
  { id: "phone", label: "Телефон" },
  { id: "mail", label: "Почта" },
  { id: "none", label: "Без иконки" },
];

export const BUTTON_TONES: { id: SiteButtonTone; label: string }[] = [
  { id: "primary", label: "Красная" },
  { id: "secondary", label: "Светлая" },
  { id: "link", label: "Ссылка" },
];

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
          field("text", "Описание", "Проектируем, строим и сопровождаем сети, ЦОДы и информационные системы — от первого чертежа до обслуживания.", true),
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
          field("stat1Value", "Преимущество 1", "1400+"),
          field("stat1Label", "Подпись преимущества 1", "крупных ИТ-проектов"),
          field("stat2Value", "Преимущество 2", "200+"),
          field("stat2Label", "Подпись преимущества 2", "сертифицированных специалистов"),
          field("stat3Value", "Преимущество 3", "1990"),
          field("stat3Label", "Подпись преимущества 3", "Год основания"),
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
          field("industry", "Фильтр отрасли", "Отрасль"),
          field("allIndustries", "Все отрасли", "Все отрасли"),
          field("competency", "Фильтр компетенции", "Компетенция"),
          field("allCompetencies", "Все компетенции", "Все компетенции"),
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
          field("title", "Заголовок", "О компании"),
          field("lead", "Вводный текст", "Мы — многопрофильная компания. Готовы предоставить полный комплекс ИТ-услуг. Мы растём за счёт освоения передовых и востребованных технологий.", true),
          field("stat1Value", "Цифра 1", "1400+"),
          field("stat1Label", "Подпись 1", "крупных ИТ-проектов"),
          field("stat2Value", "Цифра 2", "6000"),
          field("stat2Label", "Подпись 2", "заказчиков"),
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
          field("industry", "Фильтр отрасли", "Отрасль"),
          field("allIndustries", "Все отрасли", "Все отрасли"),
          field("competency", "Фильтр компетенции", "Компетенция"),
          field("allCompetencies", "Все компетенции", "Все компетенции"),
          field("found", "Подпись «Найдено»", "Найдено:"),
          field("reset", "Кнопка сброса", "Сбросить фильтры"),
          field("emptyTitle", "Пустой каталог", "Проекты не найдены"),
          field("emptyText", "Текст пустого каталога", "Попробуйте изменить сочетание фильтров или посмотреть весь каталог.", true),
          field("showAll", "Кнопка пустого каталога", "Показать все проекты"),
          field("contacts", "Заголовок контактов", "Наши специалисты ответят на ваши вопросы"),
        ],
      },
      {
        id: "case",
        kind: "project-case",
        title: "Страница проекта",
        fields: [
          field("task", "Заголовок задачи", "Задача"),
          field("solution", "Заголовок решения", "Решение"),
          field("result", "Заголовок результата", "Результат"),
          field("empty", "Текст без описания", "Подробности проекта уточняйте у специалистов ЗАО «ИВС-Сети».", true),
          field("direction", "Подпись направления", "Направление"),
          field("industry", "Подпись отрасли", "Отрасль"),
          field("executor", "Подпись исполнителя", "Исполнитель"),
          field("executorName", "Исполнитель", "ЗАО «ИВС-Сети»"),
          field("discuss", "Кнопка", "Обсудить похожий проект"),
          field("back", "Кнопка назад", "← Все проекты"),
          field("more", "Заголовок других проектов", "Актуальные проекты"),
          field("contacts", "Заголовок контактов", "Наши специалисты ответят на ваши вопросы"),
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
          field("includes", "Заголовок состава", "Что входит в направление"),
          field("ctaTitle", "Заголовок заявки", "Обсудим вашу задачу"),
          field("ctaText", "Текст заявки", "Оставьте заявку — свяжемся в ближайшее время и ответим на вопросы.", true),
          field("ctaButton", "Кнопка заявки", "Задать вопрос"),
          field("other", "Заголовок других услуг", "Другие услуги направления"),
          field("fallback", "Текст без описания", "Услуга входит в направление «{направление}». Состав и сроки работ специалисты ЗАО «ИВС-Сети» подберут под вашу задачу — оставьте заявку или позвоните нам.", true),
          field("photo", "Подпись фото", "Фото направления"),
          field("back", "Кнопка назад", "← Назад к списку"),
          field("contacts", "Заголовок контактов", "Наши специалисты ответят на ваши вопросы"),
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
        fields: [
          field("title", "Заголовок", "Новости и мероприятия"),
          field("event", "Кнопка мероприятия", "Смотреть мероприятие"),
          field("article", "Кнопка материала", "Читать материал"),
          field("empty", "Пустая лента", "Публикации скоро появятся."),
        ],
      },
      {
        id: "article",
        kind: "news-article",
        title: "Страница материала",
        fields: [
          field("crumb", "Крошка ленты", "Новости"),
          field("material", "Крошка материала", "Материал"),
          field("back", "Кнопка назад", "Все новости и мероприятия"),
          field("prev", "Предыдущий материал", "Предыдущий материал"),
          field("next", "Следующий материал", "Следующий материал"),
        ],
      },
      {
        id: "event",
        kind: "event-page",
        title: "Страница мероприятия",
        fields: [
          field("crumb", "Крошка", "Мероприятия"),
          field("date", "Подпись даты", "Дата"),
          field("venue", "Подпись места", "Место"),
          field("format", "Подпись формата", "Формат"),
          field("access", "Подпись участия", "Участие"),
          field("free", "Участие", "Бесплатное"),
          field("about", "Заголовок описания", "О мероприятии"),
          field("past", "Заголовок прошедшего", "Как это было"),
          field("photos", "Заголовок фото", "Фотоотчёт"),
          field("program", "Заголовок программы", "Программа"),
          field("external", "Текст внешней страницы", "Программа и итоги мероприятия опубликованы на его странице.", true),
          field("externalLink", "Кнопка внешней страницы", "Страница мероприятия ↗"),
          field("address", "Подпись адреса", "Адрес"),
          field("partners", "Подпись партнёров", "Партнёры"),
          field("organizer", "Подпись организатора", "Организатор"),
          field("organizerName", "Организатор", "ЗАО «ИВС-Сети»"),
          field("nextTitle", "Заголовок следующего", "Хотите на следующее мероприятие?"),
          field("soonTitle", "Заголовок без даты", "Ближайшее мероприятие готовится"),
          field("pastText", "Текст после мероприятия", "Это мероприятие уже прошло. Оставьте контакты — пришлём приглашение и программу следующего, как только откроется регистрация.", true),
          field("nearest", "Подпись ближайшего", "Ближайшее:"),
          field("registration", "Заголовок регистрации", "Регистрация"),
          field("lastName", "Поле фамилии", "Фамилия"),
          field("firstName", "Поле имени", "Имя"),
          field("middleName", "Поле отчества", "Отчество"),
          field("phone", "Поле телефона", "Телефон"),
          field("email", "Поле почты", "E-mail"),
          field("company", "Поле компании", "Компания"),
          field("position", "Поле должности", "Должность"),
          field("comment", "Поле комментария", "Комментарий"),
          field("submit", "Кнопка регистрации", "Зарегистрироваться"),
          field("sending", "Кнопка отправки", "Отправляем…"),
          field("sent", "Текст после регистрации", "Регистрация принята. Мы свяжемся с вами по указанным контактам.", true),
          field("note", "Текст у кнопки", "Участие бесплатное. Нажимая кнопку, вы отправляете регистрацию организаторам.", true),
        ],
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
          field("empty", "Текст без результатов", "По запросу «{запрос}» ничего не нашлось. Попробуйте короче: «ЦОД», «безопасность», «1С», «сети».", true),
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
      {
        id: "form",
        kind: "order-form",
        title: "Форма заявки",
        fields: [
          field("project", "Подпись проекта", "Проект:"),
          field("service", "Поле услуги", "Услуга"),
          field("consult", "Вариант консультации", "Консультация по услугам"),
          field("name", "Поле имени", "Имя"),
          field("phone", "Поле телефона", "Телефон"),
          field("email", "Поле почты", "E-mail"),
          field("company", "Поле компании", "Компания"),
          field("comment", "Поле комментария", "Комментарий"),
          field("commentHint", "Подсказка комментария", "Коротко опишите задачу"),
          field("projectHint", "Подсказка про проект", "Интересует похожий проект: {проект}"),
          field("submit", "Кнопка", "Отправить заявку"),
          field("sending", "Кнопка отправки", "Отправляем…"),
          field("sent", "Текст после отправки", "Заявка отправлена. Мы свяжемся с вами в ближайшее время.", true),
          field("note", "Текст у кнопки", "Нажимая кнопку, вы отправляете заявку специалистам ЗАО «ИВС-Сети».", true),
          field("error", "Ошибка отправки", "Не получилось отправить заявку. Попробуйте ещё раз."),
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
          field("policy", "Политика", "Политика обработки персональных данных"),
          field("agreement", "Согласие", "Согласие на обработку персональных данных"),
          field("cookie", "Cookie", "Использование cookie"),
          field("requisites", "Реквизиты", "Реквизиты компании"),
          field("sout", "СОУТ", "Сведения о СОУТ"),
          field("top", "Кнопка наверх", "Наверх"),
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
      {
        id: "header",
        kind: "header",
        title: "Шапка",
        fields: [
          field("about", "Пункт «О нас»", "О нас"),
          field("company", "О компании", "О компании"),
          field("licenses", "Лицензии", "Лицензии"),
          field("partners", "Партнёры", "Партнёры"),
          field("reviews", "Отзывы", "Отзывы"),
          field("vacancy", "Вакансии", "Вакансии"),
          field("contacts", "Контакты", "Контакты"),
          field("requisites", "Реквизиты", "Реквизиты"),
          field("competencies", "Пункт «Компетенции»", "Компетенции"),
          field("experience", "Пункт «Опыт»", "Опыт"),
          field("news", "Пункт новостей", "Новости и мероприятия"),
          field("products", "Пункт «Продукты»", "Продукты"),
          field("search", "Подсказка поиска", "Поиск по сайту"),
          field("ask", "Кнопка в меню компетенций", "Задать вопрос"),
        ],
      },
    ],
  },
  {
    id: "partners",
    title: "Партнёры",
    href: "/company/partners/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [
          field("title", "Заголовок", "Партнёры"),
          field("text", "Текст", "Ведущие российские и мировые производители оборудования и программного обеспечения. Нажмите на логотип, чтобы узнать о партнёре подробнее.", true),
        ],
      },
      {
        id: "detail",
        kind: "partner-detail",
        title: "Страница партнёра",
        fields: [
          field("site", "Подпись сайта", "Официальный сайт:"),
          field("ask", "Кнопка", "Задать вопрос"),
          field("back", "Кнопка назад", "← Все партнёры"),
          field("fallback", "Текст без описания", "{партнёр} — партнёр ЗАО «ИВС-Сети»."),
        ],
      },
    ],
  },
  {
    id: "licenses",
    title: "Лицензии",
    href: "/company/licenses/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Лицензии")],
      },
      {
        id: "gallery",
        kind: "licenses",
        title: "Список лицензий",
        fields: [
          field("sout", "Заголовок СОУТ", "Специальная оценка условий труда"),
          field("pdf", "Кнопка PDF", "Сводная ведомость СОУТ, PDF ↗"),
          field("open", "Подпись PDF без скана", "Открыть PDF"),
        ],
      },
    ],
  },
  {
    id: "reviews",
    title: "Отзывы",
    href: "/company/reviews/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Отзывы")],
      },
    ],
  },
  {
    id: "vacancy",
    title: "Вакансии",
    href: "/company/vacancy/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Вакансии")],
      },
    ],
  },
  {
    id: "requisites",
    title: "Реквизиты",
    href: "/company/requisites/",
    blocks: [
      {
        id: "head",
        kind: "page-head",
        title: "Заголовок страницы",
        fields: [field("title", "Заголовок", "Реквизиты")],
      },
    ],
  },
  {
    id: "cookie-page",
    title: "Страница cookie",
    href: "/cookie/",
    blocks: [
      {
        id: "head",
        kind: "cookie-page",
        title: "Текст страницы",
        fields: [
          field("title", "Заголовок", "Использование cookie"),
          field("lead", "Подзаголовок", "Файлы cookie - только с вашего согласия."),
          field("text", "Текст", "Сайт использует необходимые cookie для работы сайта. Аналитические, функциональные и рекламные cookie включатся только после вашего выбора.", true),
          field("choice", "Текст выбора", "Выберите, какие категории можно использовать. Необходимые cookie всегда активны.", true),
          field("necessary", "Необходимые", "Необходимые"),
          field("necessaryText", "Текст необходимых", "Нужны для безопасности, авторизации, корзины и базовой работы сайта. Их нельзя отключить.", true),
          field("prefs", "Предпочтения", "Предпочтения"),
          field("prefsText", "Текст предпочтений", "Запоминают язык, регион и другие выбранные вами параметры интерфейса.", true),
          field("analytics", "Аналитика", "Аналитика"),
          field("analyticsText", "Текст аналитики", "Помогает понять, как посетители используют сайт, и улучшать его на основе статистики посещений.", true),
          field("marketing", "Маркетинг", "Маркетинг"),
          field("marketingText", "Текст маркетинга", "Используется для оценки рекламы и показа более релевантных предложений на других площадках.", true),
          field("always", "Плашка", "Всегда включены"),
          field("keep", "Срок выбора", "Ваш выбор сохраняется на 180 дней, после чего уведомление появится снова.", true),
          field("more", "Текст ссылок", "Подробнее об обработке данных:"),
          field("policy", "Политика", "Политика обработки персональных данных"),
          field("and", "Союз", "и"),
          field("agreement", "Согласие", "Согласие на обработку персональных данных"),
        ],
      },
    ],
  },
  {
    id: "policy",
    title: "Политика",
    href: "/policy/",
    blocks: [
      {
        id: "doc",
        kind: "legal",
        title: "Текст политики",
        fields: [
          field("title", "Заголовок", "Политика в отношении обработки персональных данных в ЗАО «ИВС‑Сети»"),
          field("note", "Пометка", policyDoc.approved),
          field("text", "Текст", policyDoc.lines.join("\n"), true),
          field("other", "Ссылка на согласие", "Согласие на обработку персональных данных"),
        ],
      },
    ],
  },
  {
    id: "agreement",
    title: "Согласие",
    href: "/agreement/",
    blocks: [
      {
        id: "doc",
        kind: "legal",
        title: "Текст согласия",
        fields: [
          field("title", "Заголовок", agreementDoc.title),
          field("text", "Текст", agreementDoc.lines.join("\n"), true),
          field("other", "Ссылка на политику", "Политика обработки персональных данных"),
        ],
      },
    ],
  },
  {
    id: "not-found",
    title: "Страница не найдена",
    href: "/",
    blocks: [
      {
        id: "head",
        kind: "not-found",
        title: "Текст страницы",
        fields: [
          field("title", "Заголовок", "Страница не найдена"),
          field("text", "Текст", "Проверьте адрес или найдите нужный раздел через поиск.", true),
          field("home", "Кнопка на главную", "На главную"),
          field("search", "Кнопка поиска", "Поиск по сайту"),
        ],
      },
    ],
  },
];

export function fieldValue(block: SiteBlock | undefined, key: string, fallback = "") {
  return block?.fields.find((item) => item.key === key)?.value ?? fallback;
}

const BUTTON_FIELD_KEYS = new Set(["primary", "secondary", "button", "home", "search"]);

export function buttonFieldKeys() {
  return BUTTON_FIELD_KEYS;
}

function makeButton(id: string, label: string, href: string, tone: SiteButtonTone, icon: SiteButtonIcon = "arrow"): SiteButton {
  return { id, label, href, icon, tone, color: "" };
}

export function defaultButtons(pageId: string, block: Pick<SiteBlock, "id" | "kind">): SiteButton[] {
  if (pageId === "home" && block.kind === "hero") {
    return [
      makeButton("primary", "Все компетенции", "/services/", "primary"),
      makeButton("secondary", "Реализованные проекты", "/projects/", "secondary", "projects"),
    ];
  }
  if (pageId === "home" && block.kind === "industries") return [makeButton("all", "Все проекты", "/projects/", "link")];
  if (pageId === "home" && block.kind === "about") return [makeButton("more", "Подробнее о компании", "/company/", "secondary")];
  if (pageId === "home" && block.kind === "services") return [makeButton("all", "Все компетенции", "/services/", "link")];
  if (pageId === "home" && block.kind === "projects") return [makeButton("all", "Все проекты", "/projects/", "link")];
  if (pageId === "home" && block.kind === "partners") return [makeButton("all", "Все партнёры", "/company/partners/", "link")];
  if (pageId === "home" && block.kind === "news") return [makeButton("all", "Все материалы", "/info/news/", "link")];
  if (pageId === "home" && block.kind === "reviews") return [makeButton("all", "Все отзывы", "/company/reviews/", "link")];
  if (pageId === "home" && block.kind === "contacts") return [makeButton("all", "Все контакты", "/contacts/", "primary")];
  if (pageId === "contacts-page" && block.id === "central") return [makeButton("ask", "Задать вопрос", "", "link")];
  if (pageId === "not-found" && block.id === "head") {
    return [
      makeButton("home", "На главную", "/", "primary"),
      makeButton("search", "Поиск по сайту", "/search/", "secondary"),
    ];
  }
  return [];
}

export function hasButtonEditor(pageId: string, block: Pick<SiteBlock, "id" | "kind">) {
  return defaultButtons(pageId, block).length > 0;
}

function cleanIcon(value: unknown): SiteButtonIcon {
  return BUTTON_ICONS.some((item) => item.id === value) ? value as SiteButtonIcon : "arrow";
}

function cleanTone(value: unknown): SiteButtonTone {
  return BUTTON_TONES.some((item) => item.id === value) ? value as SiteButtonTone : "primary";
}

export function cleanButton(raw: Partial<SiteButton> | null | undefined, fallbackId: string): SiteButton {
  const color = typeof raw?.color === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : "";
  return {
    id: typeof raw?.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 40) : fallbackId,
    label: typeof raw?.label === "string" ? raw.label.slice(0, 80) : "",
    href: typeof raw?.href === "string" ? raw.href.trim().slice(0, 300) : "",
    icon: cleanIcon(raw?.icon),
    tone: cleanTone(raw?.tone),
    color,
  };
}

export function safeHref(href: string, fallback = "/") {
  const value = href.trim();
  if (!value) return fallback;
  if (/^(javascript|data|vbscript):/i.test(value)) return fallback;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (value.startsWith("/") || value.startsWith("#") || value.startsWith("?")) return value;
  return fallback;
}

export function buttonsOf(pageId: string, block: SiteBlock | undefined): SiteButton[] {
  if (!block) return [];
  if (Array.isArray(block.buttons)) {
    return block.buttons.map((item, index) => {
      const button = cleanButton(item, `button-${index + 1}`);
      if (pageId === "home" && block.kind === "hero" && button.id === "secondary" && button.icon === "arrow") return { ...button, icon: "projects" };
      return button;
    });
  }
  const defaults = defaultButtons(pageId, block);
  return defaults.map((item) => {
    if (item.id === "primary") return { ...item, label: fieldValue(block, "primary", item.label) };
    if (item.id === "secondary") return { ...item, label: fieldValue(block, "secondary", item.label) };
    if (item.id === "home") return { ...item, label: fieldValue(block, "home", item.label) };
    if (item.id === "search") return { ...item, label: fieldValue(block, "search", item.label) };
    if (defaults.length === 1) return { ...item, label: fieldValue(block, "button", item.label) };
    return item;
  });
}

export function findPage(pages: SitePage[], id: string) {
  return pages.find((page) => page.id === id);
}

export function findBlock(pages: SitePage[], pageId: string, blockId: string) {
  return findPage(pages, pageId)?.blocks.find((block) => block.id === blockId);
}

export function textLines(value: string) {
  return value.split(/\n/).map((line) => line.trimEnd()).filter((line) => line.length > 0);
}
