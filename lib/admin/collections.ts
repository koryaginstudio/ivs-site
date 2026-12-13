// Разделы админки: какие записи редактируются, какие у них поля и откуда берутся исходные данные.
// Форма, список и сохранение строятся по этому описанию — новый раздел добавляется здесь же.
import { baseNewsArticles } from "@/lib/news";
import { projectsSeed } from "@/lib/projects-seed";
import { competencyFilters, industryFilters, industryGroups } from "@/lib/project-filters";
import { baseReviews, baseVacancies } from "@/lib/company-content";
import { events as baseEvents, eventRegistrationEmails } from "@/components/events-data";
import { baseServiceGroups, baseProducts, basePartners, baseRequisiteRows, getServiceGroups, getServicePageEntries } from "@/lib/site-data";
import { SERVICE_GROUP_ICONS } from "@/components/direction-icons";

export type Option = { value: string; label: string };

/** Колонка повторяемой строки (услуги, реквизиты, программа…). list — значения по одному в строке. */
export type RowColumn = { key: string; label: string; type?: "text" | "textarea" | "list" | "select"; options?: Option[]; placeholder?: string; wide?: boolean };

export type Field =
  | { name: string; label: string; type: "text" | "textarea" | "html" | "url"; required?: boolean; hint?: string; wide?: boolean; placeholder?: string }
  | { name: string; label: string; type: "date"; required?: boolean; hint?: string }
  | { name: string; label: string; type: "number"; hint?: string; placeholder?: string }
  | { name: string; label: string; type: "checkbox"; hint?: string }
  | { name: string; label: string; type: "select"; options: Option[] | (() => Option[]); placeholder?: string; required?: boolean; hint?: string; onlyNew?: boolean }
  /** адрес страницы: латиница, цифры и дефис; показывается с префиксом раздела */
  | { name: string; label: string; type: "slug"; prefix: string; required?: boolean; hint?: string }
  | { name: string; label: string; type: "image"; folder: string; hint?: string; accept?: "image" | "video" | "document" }
  | { name: string; label: string; type: "gallery"; folder: string; hint?: string }
  | { name: string; label: string; type: "icon"; hint?: string }
  /** список строк: абзацы, адреса почты… */
  | { name: string; label: string; type: "list"; hint?: string; placeholder?: string; multiline?: boolean; addLabel?: string }
  /** список записей с несколькими полями */
  | { name: string; label: string; type: "rows"; columns: RowColumn[]; hint?: string; addLabel?: string };

export type Collection = {
  key: string;
  title: string;
  /** Подпись одной записи: «новость», «проект»… */
  noun: string;
  group: "Структура" | "Контент" | "Компания" | "Настройки";
  icon: string;
  /** singleton — одна запись (реквизиты, почта), список не нужен */
  kind: "list" | "singleton";
  idKey: string;
  /** из какого поля собирать адрес новой записи, если он не задан */
  slugFrom?: string;
  /** префикс для адреса: /services/ + slug + / */
  hrefPrefix?: string;
  columns: { key: string; label: string; type?: "image" | "date" | "count" }[];
  fields: Field[];
  base: () => unknown;
  /** раздел собирается из других данных: новые записи только через исходный раздел */
  derived?: boolean;
  /** где запись видна на сайте */
  publicUrl?: (item: Record<string, unknown>) => string | null;
  description: string;
};

// В админке — те же 5 групп, что на главной (письмо 10–11.12.2026). Детальные отрасли старого каталога остаются в данных.
const industryOptions = industryGroups.map((item) => ({ value: item.label, label: item.label }));
const competencyOptions = competencyFilters.map((item) => ({ value: String(item.id), label: item.label }));
const directionOptions = () => getServiceGroups().map((group) => ({ value: group.href, label: group.label }));

export const collections: Collection[] = [
  {
    key: "competencies",
    title: "Компетенции и услуги",
    noun: "направление",
    group: "Структура",
    icon: "layers",
    kind: "list",
    idKey: "href",
    slugFrom: "label",
    hrefPrefix: "/services/",
    description: "Направления в меню «Компетенции», на главной и на /services/. Внутри — услуги со своими страницами.",
    columns: [
      { key: "icon", label: "Иконка" },
      { key: "label", label: "Направление" },
      { key: "items", label: "Услуг", type: "count" },
    ],
    fields: [
      { name: "label", label: "Название направления", type: "text", required: true, wide: true },
      { name: "icon", label: "Иконка направления", type: "icon", hint: "Линейные иконки ИВС, цвет — фирменный красный." },
      {
        name: "items",
        label: "Услуги направления",
        type: "rows",
        addLabel: "Добавить услугу",
        hint: "Каждая услуга получает свою страницу. Текст и фото страницы — в разделе «Страницы услуг». Порядок меняется перетаскиванием.",
        columns: [{ key: "label", label: "Название услуги", placeholder: "Например: Аудит информационной безопасности", wide: true }],
      },
      { name: "video", label: "Видео на главной", type: "image", folder: "services", accept: "video", hint: "Короткий ролик webm или mp4. Пусто — остаётся текущий." },
      { name: "poster", label: "Кадр-заставка видео", type: "image", folder: "services", hint: "Показывается, пока видео загружается." },
    ],
    base: () => baseServiceGroups,
    publicUrl: (item) => String(item.href || ""),
  },
  {
    key: "service-pages",
    title: "Страницы услуг",
    noun: "страницу услуги",
    group: "Структура",
    icon: "doc",
    kind: "list",
    idKey: "href",
    derived: true,
    description: "Текст и фото страниц направлений и услуг. Новая страница сразу добавляет услугу в выбранное направление.",
    columns: [
      { key: "photo", label: "Фото", type: "image" },
      { key: "title", label: "Страница" },
      { key: "group", label: "Направление" },
    ],
    fields: [
      { name: "groupHref", label: "Направление", type: "select", options: directionOptions, placeholder: "Выберите направление", required: true, hint: "В меню «Компетенции» услуга появится внутри этого направления." },
      { name: "title", label: "Название услуги", type: "text", required: true },
      { name: "photo", label: "Фото страницы", type: "image", folder: "services", hint: "Слева, на треть ширины. Пусто — заглушка. На Vercel файлы не сохраняются — правьте локально (npm run local)." },
      { name: "text", label: "Текст страницы", type: "html", wide: true, hint: "Абзацы — через пустую строку. «## » в начале строки — подзаголовок, «- » — пункт списка." },
    ],
    base: () => getServicePageEntries(),
    publicUrl: (item) => String(item.href || ""),
  },
  {
    key: "products",
    title: "Продукты в шапке",
    noun: "продукт",
    group: "Структура",
    icon: "box",
    kind: "list",
    idKey: "href",
    description: "Пункты меню «Продукты» — например, Link для ВКС. Если продуктов нет, пункт меню скрывается.",
    columns: [
      { key: "label", label: "Название" },
      { key: "href", label: "Ссылка" },
    ],
    fields: [
      { name: "label", label: "Название в меню", type: "text", required: true },
      { name: "href", label: "Ссылка", type: "url", required: true, placeholder: "https://…", hint: "Сайт продукта или страница на этом сайте." },
      { name: "external", label: "Открывать в новой вкладке", type: "checkbox" },
    ],
    base: () => baseProducts,
    publicUrl: (item) => String(item.href || ""),
  },
  {
    key: "projects",
    title: "Опыт (проекты)",
    noun: "проект",
    group: "Контент",
    icon: "briefcase",
    kind: "list",
    idKey: "slug",
    slugFrom: "title",
    description: "Кейсы для блока «Опыт» на главной и каталога /projects/. Отрасль определяет фильтр.",
    columns: [
      { key: "image", label: "Фото", type: "image" },
      { key: "title", label: "Проект" },
      { key: "industry", label: "Отрасль" },
    ],
    fields: [
      { name: "title", label: "Название проекта", type: "text", required: true, wide: true },
      { name: "industry", label: "Отрасль", type: "select", options: industryOptions, placeholder: "Выберите отрасль", hint: "Пять групп, как на главной." },
      { name: "featured", label: "Избранный — показывать на главной", type: "checkbox", hint: "На главной в «Опыте» видны только избранные." },
      { name: "year", label: "Год", type: "number", placeholder: "2026", hint: "На сайте год сейчас не показывается." },
      { name: "image", label: "Фото проекта", type: "image", folder: "projects" },
      { name: "description", label: "Задача", type: "textarea", wide: true },
      { name: "solution", label: "Решение", type: "textarea", wide: true },
      { name: "result", label: "Результат", type: "textarea", wide: true },
      { name: "competencyIds", label: "Компетенции (id через запятую)", type: "text", wide: true, hint: competencyOptions.map((o) => `${o.value} — ${o.label}`).join("; "), placeholder: "421, 415" },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/projects/", hint: "Пусто — соберётся из названия." },
    ],
    base: () => projectsSeed,
    publicUrl: (item) => `/projects/${item.slug}/`,
  },
  {
    key: "news",
    title: "Новости",
    noun: "новость",
    group: "Контент",
    icon: "news",
    kind: "list",
    idKey: "slug",
    slugFrom: "title",
    description: "Публикации на главной и в /info/news/. В списках видны материалы за последний год.",
    columns: [
      { key: "image", label: "Фото", type: "image" },
      { key: "title", label: "Заголовок" },
      { key: "publishedAt", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "publishedAt", label: "Дата публикации", type: "date", required: true },
      { name: "kind", label: "Тип", type: "select", options: [{ value: "news", label: "Новость" }, { value: "event", label: "Мероприятие" }], placeholder: "Выберите тип" },
      { name: "image", label: "Обложка", type: "image", folder: "news" },
      { name: "excerpt", label: "Анонс", type: "textarea", wide: true, hint: "Пара предложений для карточки. Пусто — возьмётся начало текста." },
      { name: "contentHtml", label: "Текст публикации", type: "html", wide: true, hint: "Абзацы — через пустую строку." },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/info/news/", hint: "Пусто — соберётся из заголовка." },
    ],
    base: () => baseNewsArticles,
    publicUrl: (item) => `/info/news/${item.slug}/`,
  },
  {
    key: "events",
    title: "Мероприятия",
    noun: "мероприятие",
    group: "Контент",
    icon: "calendar",
    kind: "list",
    idKey: "slug",
    slugFrom: "title",
    description: "Анонсы и архив /info/events/. Будущие мероприятия показывают форму регистрации.",
    columns: [
      { key: "cover", label: "Фото", type: "image" },
      { key: "title", label: "Мероприятие" },
      { key: "date", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "subtitle", label: "Подзаголовок", type: "text", wide: true },
      { name: "date", label: "Дата", type: "date", required: true },
      { name: "category", label: "Категория", type: "text", placeholder: "Информационная безопасность" },
      { name: "format", label: "Формат", type: "text", wide: true, placeholder: "Конференция для ИТ-руководителей и специалистов" },
      { name: "venue", label: "Место", type: "text", placeholder: "Отель «Хилтон»" },
      { name: "address", label: "Адрес", type: "text", placeholder: "Пермь, ул. …" },
      { name: "partners", label: "Партнёры", type: "text", wide: true },
      { name: "cover", label: "Обложка", type: "image", folder: "events", hint: "Главное фото карточки. Сохраняется в /uploads/events/ — на Vercel загрузка не пишется на диск, правьте локально (npm run local)." },
      { name: "about", label: "Описание", type: "list", multiline: true, addLabel: "Добавить абзац", placeholder: "Абзац описания" },
      {
        name: "program",
        label: "Программа",
        type: "rows",
        addLabel: "Добавить пункт программы",
        columns: [
          { key: "time", label: "Время", placeholder: "10:00" },
          { key: "title", label: "Тема", placeholder: "Регистрация, кофе", wide: true },
          { key: "speakers", label: "Спикеры", type: "list", placeholder: "Имя, должность — по одному в строке", wide: true },
        ],
      },
      { name: "photos", label: "Фотоотчёт «Как это было»", type: "gallery", folder: "events" },
      { name: "registrationEmails", label: "Куда приходят заявки на это мероприятие", type: "list", addLabel: "Добавить адрес", placeholder: "name@ivs-corp.ru", hint: "Пусто — на адреса по умолчанию (настраиваются над списком мероприятий)." },
      { name: "externalUrl", label: "Свой сайт мероприятия", type: "url", placeholder: "https://…", hint: "Если заполнено, карточка ведёт на этот сайт." },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/info/events/", hint: "Пусто — соберётся из заголовка." },
    ],
    base: () => baseEvents,
    publicUrl: (item) => (item.externalUrl ? String(item.externalUrl) : `/info/events/${item.slug}/`),
  },
  {
    key: "partners",
    title: "Партнёры",
    noun: "партнёра",
    group: "Компания",
    icon: "handshake",
    kind: "list",
    idKey: "slug",
    description: "Логотипы на главной и в /company/partners/. Сортировка по алфавиту — автоматически.",
    columns: [
      { key: "logo", label: "Логотип", type: "image" },
      { key: "name", label: "Партнёр" },
      { key: "site", label: "Сайт" },
    ],
    fields: [
      { name: "name", label: "Название", type: "text", required: true },
      { name: "site", label: "Официальный сайт", type: "url", placeholder: "https://…" },
      { name: "slug", label: "Адрес страницы партнёра на нашем сайте", type: "slug", prefix: "/company/partners/", required: true, hint: "Латиницей, маленькими буквами, через дефис — например kaspersky или positive-technologies." },
      { name: "logo", label: "Логотип", type: "image", folder: "partners", hint: "SVG или PNG на прозрачном фоне." },
      { name: "blocks", label: "Текст страницы партнёра", type: "list", multiline: true, addLabel: "Добавить абзац", placeholder: "Абзац текста" },
    ],
    base: () => basePartners,
    publicUrl: (item) => `/company/partners/${item.slug}/`,
  },
  {
    key: "reviews",
    title: "Отзывы",
    noun: "отзыв",
    group: "Компания",
    icon: "quote",
    kind: "list",
    idKey: "id",
    description: "Благодарственные письма на главной и в /company/reviews/.",
    columns: [
      { key: "logo", label: "Логотип", type: "image" },
      { key: "organization", label: "Организация" },
      { key: "author", label: "Автор" },
    ],
    fields: [
      { name: "organization", label: "Организация", type: "text", required: true, wide: true },
      { name: "author", label: "Автор", type: "text" },
      { name: "role", label: "Должность", type: "text" },
      { name: "text", label: "Текст отзыва", type: "textarea", wide: true },
      { name: "logo", label: "Логотип организации", type: "image", folder: "reviews", hint: "Нет логотипа — покажется нейтральная иконка." },
      { name: "documentUrl", label: "Скан письма", type: "image", folder: "reviews", accept: "document", hint: "Картинка или PDF." },
    ],
    base: () => baseReviews,
    publicUrl: () => "/company/reviews/",
  },
  {
    key: "vacancies",
    title: "Вакансии",
    noun: "вакансию",
    group: "Компания",
    icon: "user",
    kind: "list",
    idKey: "id",
    description: "Карточки в /company/vacancies/.",
    columns: [
      { key: "title", label: "Вакансия" },
      { key: "city", label: "Город" },
    ],
    fields: [
      { name: "title", label: "Должность", type: "text", required: true, wide: true },
      { name: "city", label: "Город", type: "text", placeholder: "Пермь" },
      { name: "phone", label: "Телефон HR", type: "text", placeholder: "+7 (342) …" },
      { name: "email", label: "E-mail HR", type: "text", placeholder: "hr@ivs-corp.ru" },
      {
        name: "facts",
        label: "Условия (плашки сверху)",
        type: "rows",
        addLabel: "Добавить условие",
        columns: [
          { key: "label", label: "Что", placeholder: "Опыт" },
          { key: "value", label: "Значение", placeholder: "1–3 года", wide: true },
        ],
      },
      { name: "summary", label: "Коротко о вакансии", type: "list", multiline: true, addLabel: "Добавить абзац", placeholder: "Абзац" },
      {
        name: "sections",
        label: "Разделы вакансии",
        type: "rows",
        addLabel: "Добавить раздел",
        hint: "Обязанности, требования, условия, ключевые навыки — каждый раздел отдельной карточкой.",
        columns: [
          { key: "title", label: "Название раздела", placeholder: "Обязанности", wide: true },
          { key: "view", label: "Вид", type: "select", options: [{ value: "list", label: "Список" }, { value: "cards", label: "Плитки" }, { value: "tags", label: "Метки" }] },
          { key: "items", label: "Пункты", type: "list", placeholder: "По одному пункту в строке", wide: true },
        ],
      },
    ],
    base: () => baseVacancies,
    publicUrl: () => "/company/vacancies/",
  },
  {
    key: "requisites",
    title: "Реквизиты",
    noun: "реквизиты",
    group: "Компания",
    icon: "doc",
    kind: "singleton",
    idKey: "",
    description: "Карточка предприятия на /company/requisites/. Названия строк тоже можно менять.",
    columns: [],
    fields: [
      {
        name: "rows",
        label: "Карточка предприятия",
        type: "rows",
        addLabel: "Добавить реквизит",
        columns: [
          { key: "label", label: "Реквизит", placeholder: "Полное наименование" },
          { key: "value", label: "Значение", placeholder: "Закрытое акционерное общество «ИВС-Сети»", wide: true },
        ],
      },
    ],
    base: () => ({ rows: baseRequisiteRows }),
    publicUrl: () => "/company/requisites/",
  },
];

/** Настройка «почта по умолчанию» — редактируется на странице мероприятий, в меню не выводится. */
export const registrationEmailsSetting: Collection = {
  key: "registration-emails",
  title: "Почта для заявок",
  noun: "адреса",
  group: "Настройки",
  icon: "mail",
  kind: "singleton",
  idKey: "",
  description: "Куда приходят заявки с форм мероприятий, если у мероприятия не указана своя почта.",
  columns: [],
  fields: [{ name: "emails", label: "Адреса по умолчанию", type: "list", addLabel: "Добавить адрес", placeholder: "name@ivs-corp.ru" }],
  base: () => ({ emails: eventRegistrationEmails }),
  publicUrl: () => "/info/events/",
};

export const findCollection = (key: string) => [...collections, registrationEmailsSetting].find((item) => item.key === key);
export const ICON_CHOICES = SERVICE_GROUP_ICONS;
