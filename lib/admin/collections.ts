// Разделы админки: какие записи редактируются, какие у них поля и откуда берутся исходные данные.
// Форма, список и сохранение строятся по этому описанию — новый раздел добавляется здесь же.
import { baseNewsArticles } from "@/lib/news";
import { projectsSeed } from "@/lib/projects-seed";
import { industryFilters } from "@/lib/project-filters";
import { baseReviews, baseVacancies } from "@/lib/company-content";
import { events as baseEvents, eventRegistrationEmails } from "@/components/events-data";
import { baseServiceGroups, baseProducts, basePartners, baseRequisiteRows, getServicePageEntries } from "@/lib/site-data";
import { SERVICE_GROUP_ICONS } from "@/components/direction-icons";

export type Field =
  | { name: string; label: string; type: "text" | "textarea" | "html" | "date" | "url"; required?: boolean; hint?: string; wide?: boolean }
  | { name: string; label: string; type: "number"; hint?: string }
  | { name: string; label: string; type: "checkbox"; hint?: string }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; hint?: string }
  | { name: string; label: string; type: "image"; folder: string; hint?: string }
  | { name: string; label: string; type: "icon"; hint?: string }
  | { name: string; label: string; type: "lines"; hint?: string }
  // строки «левая часть | правая часть» → массив объектов с ключами keys[0], keys[1]
  | { name: string; label: string; type: "pairs"; keys: [string, string]; hint?: string }
  | { name: string; label: string; type: "json"; hint?: string };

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

const industryOptions = industryFilters.map((item) => ({ value: item.label, label: item.label }));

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
      { key: "icon", label: "" },
      { key: "label", label: "Направление" },
      { key: "items", label: "Услуг", type: "count" },
    ],
    fields: [
      { name: "label", label: "Название направления", type: "text", required: true },
      { name: "href", label: "Адрес страницы", type: "text", hint: "Например /services/razrabotka-po/. Пусто — соберётся из названия." },
      { name: "icon", label: "Иконка", type: "icon", hint: "Линейные иконки ИВС, цвет — фирменный красный." },
      { name: "items", label: "Услуги направления", type: "pairs", keys: ["label", "href"], hint: "По одной в строке: «Название услуги | /services/…/». Ссылку можно не писать — соберётся из названия." },
      { name: "video", label: "Видео на главной (webm/mp4)", type: "image", folder: "services", hint: "Пусто — остаётся текущий ролик." },
      { name: "poster", label: "Кадр-заставка видео", type: "image", folder: "services" },
    ],
    base: () => baseServiceGroups,
    publicUrl: (item) => String(item.href || ""),
  },
  {
    key: "service-pages",
    title: "Страницы услуг",
    noun: "страницу",
    group: "Структура",
    icon: "doc",
    kind: "list",
    idKey: "href",
    derived: true,
    description: "Текст и фото страниц направлений и услуг. Список строится из «Компетенций»: новая услуга появляется здесь сама.",
    columns: [
      { key: "photo", label: "", type: "image" },
      { key: "title", label: "Страница" },
      { key: "href", label: "Адрес" },
    ],
    fields: [
      { name: "photo", label: "Фото (слева, 1/3 ширины)", type: "image", folder: "services", hint: "Пусто — аккуратная заглушка." },
      { name: "text", label: "Текст страницы", type: "html", wide: true, hint: "Абзацы через пустую строку. «## » — подзаголовок, «- » — пункт списка, «1. » — нумерованный пункт." },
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
      { name: "href", label: "Ссылка", type: "url", required: true, hint: "Внешний сайт продукта или страница на этом сайте." },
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
      { key: "image", label: "", type: "image" },
      { key: "title", label: "Проект" },
      { key: "industry", label: "Отрасль" },
      { key: "year", label: "Год" },
    ],
    fields: [
      { name: "title", label: "Название проекта", type: "text", required: true, wide: true },
      { name: "slug", label: "Адрес (slug)", type: "text", hint: "Пусто — соберётся из названия." },
      { name: "industry", label: "Отрасль", type: "select", options: industryOptions },
      { name: "year", label: "Год", type: "number", hint: "0 — год не показывать." },
      { name: "image", label: "Обложка", type: "image", folder: "projects" },
      { name: "description", label: "Описание кейса", type: "textarea", wide: true, hint: "Задача, решение, результат — абзацы через пустую строку." },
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
      { key: "image", label: "", type: "image" },
      { key: "title", label: "Заголовок" },
      { key: "publishedAt", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "slug", label: "Адрес (slug)", type: "text", hint: "Пусто — соберётся из заголовка." },
      { name: "publishedAt", label: "Дата публикации", type: "date", required: true },
      { name: "kind", label: "Тип", type: "select", options: [{ value: "news", label: "Новость" }, { value: "event", label: "Мероприятие" }] },
      { name: "image", label: "Обложка", type: "image", folder: "news" },
      { name: "excerpt", label: "Анонс", type: "textarea", wide: true },
      { name: "contentHtml", label: "Текст публикации", type: "html", wide: true, hint: "Абзацы через пустую строку. Можно вставлять HTML." },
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
      { key: "cover", label: "", type: "image" },
      { key: "title", label: "Мероприятие" },
      { key: "date", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "subtitle", label: "Подзаголовок", type: "text", wide: true },
      { name: "slug", label: "Адрес (slug)", type: "text", hint: "Пусто — соберётся из заголовка." },
      { name: "date", label: "Дата", type: "date", required: true },
      { name: "format", label: "Формат", type: "text", hint: "Например: Конференция для ИТ-руководителей" },
      { name: "category", label: "Категория", type: "text" },
      { name: "venue", label: "Место", type: "text" },
      { name: "address", label: "Адрес", type: "text" },
      { name: "partners", label: "Партнёры", type: "text" },
      { name: "cover", label: "Обложка", type: "image", folder: "events" },
      { name: "about", label: "Описание", type: "lines", hint: "Каждый абзац — с новой строки." },
      { name: "program", label: "Программа", type: "json", hint: "Список пунктов: [{\"time\":\"10:00\",\"title\":\"…\",\"speakers\":[\"…\"]}]" },
      { name: "photos", label: "Фотоотчёт", type: "lines", hint: "Пути к фото, по одному в строке." },
      { name: "externalUrl", label: "Свой сайт мероприятия", type: "url", hint: "Если заполнено, карточка ведёт туда." },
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
    slugFrom: "name",
    description: "Логотипы на главной и в /company/partners/. Сортировка по алфавиту — автоматически.",
    columns: [
      { key: "logo", label: "", type: "image" },
      { key: "name", label: "Партнёр" },
      { key: "site", label: "Сайт" },
    ],
    fields: [
      { name: "name", label: "Название", type: "text", required: true },
      { name: "slug", label: "Адрес (slug)", type: "text", hint: "Пусто — соберётся из названия." },
      { name: "logo", label: "Логотип", type: "image", folder: "partners", hint: "SVG или PNG на прозрачном фоне." },
      { name: "compact", label: "Квадратный логотип (уменьшить)", type: "checkbox" },
      { name: "site", label: "Официальный сайт", type: "url" },
      { name: "blocks", label: "Текст страницы партнёра", type: "lines", hint: "Каждый абзац — с новой строки." },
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
      { key: "logo", label: "", type: "image" },
      { key: "organization", label: "Организация" },
      { key: "author", label: "Автор" },
    ],
    fields: [
      { name: "organization", label: "Организация", type: "text", required: true, wide: true },
      { name: "author", label: "Автор", type: "text" },
      { name: "role", label: "Должность", type: "text" },
      { name: "text", label: "Текст отзыва", type: "textarea", wide: true },
      { name: "logo", label: "Логотип организации", type: "image", folder: "reviews", hint: "Нет логотипа — покажется нейтральная иконка." },
      { name: "documentUrl", label: "Скан письма", type: "image", folder: "reviews" },
      { name: "sortOrder", label: "Порядок", type: "number" },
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
      { name: "city", label: "Город", type: "text" },
      { name: "phone", label: "Телефон HR", type: "text" },
      { name: "email", label: "E-mail HR", type: "text" },
      { name: "facts", label: "Условия", type: "pairs", keys: ["label", "value"], hint: "«Опыт | 1–3 года», «Занятость | полная»…" },
      { name: "summary", label: "Коротко о вакансии", type: "lines" },
      { name: "sections", label: "Разделы (обязанности, требования…)", type: "json", hint: "[{\"title\":\"Обязанности\",\"items\":[\"…\"],\"view\":\"list\"}]" },
      { name: "sortOrder", label: "Порядок", type: "number" },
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
    description: "Карточка предприятия на /company/requisites/.",
    columns: [],
    fields: [{ name: "rows", label: "Строки карточки", type: "pairs", keys: ["label", "value"], hint: "«ИНН | 5902138574» — по одной строке." }],
    base: () => ({ rows: baseRequisiteRows }),
    publicUrl: () => "/company/requisites/",
  },
  {
    key: "registration-emails",
    title: "Почта для заявок",
    noun: "адреса",
    group: "Настройки",
    icon: "mail",
    kind: "singleton",
    idKey: "",
    description: "Куда приходят заявки с форм мероприятий. Сейчас — Ирина Барская и общий ящик.",
    columns: [],
    fields: [{ name: "emails", label: "Адреса", type: "lines", hint: "По одному в строке." }],
    base: () => ({ emails: eventRegistrationEmails }),
  },
];

export const findCollection = (key: string) => collections.find((item) => item.key === key);
export const ICON_CHOICES = SERVICE_GROUP_ICONS;
