// Разделы админки: какие записи редактируются, какие у них поля и откуда берутся исходные данные.
import { baseNewsArticles } from "@/lib/news";
import { projectsSeed } from "@/lib/projects-seed";
import { industryGroups } from "@/lib/project-filters";
import { baseReviews, baseVacancies } from "@/lib/company-content";
import { licenses as licenseSeed, soutPdf as soutPdfSeed } from "@/components/licenses-data";
import { events as baseEvents } from "@/components/events-data";
import { getCompetencyFilters, baseServiceGroups, baseProducts, basePartners, baseRequisiteRows, getServiceGroups, getServicePageEntries, getIndustryGroups, getRegistrationEmails } from "@/lib/site-data";
import { ICON_PACK } from "@/components/direction-icons";

export type Option = { value: string; label: string };

export type RowColumn = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "list" | "select" | "view-mode";
  options?: Option[];
  placeholder?: string;
  wide?: boolean;
};

type FieldBase = { name: string; label: string; hint?: string; wide?: boolean; when?: { name: string; equals: string } };

export type Field =
  | (FieldBase & { type: "text" | "textarea" | "html" | "url"; required?: boolean; placeholder?: string })
  | (FieldBase & { type: "date"; required?: boolean })
  | (FieldBase & { type: "number"; placeholder?: string })
  | (FieldBase & { type: "checkbox" })
  | (FieldBase & { type: "select"; options: Option[] | (() => Option[] | Promise<Option[]>); placeholder?: string; required?: boolean; onlyNew?: boolean })
  | (FieldBase & { type: "slug"; prefix: string; required?: boolean })
  | (FieldBase & { type: "image"; folder: string; accept?: "image" | "video" | "document" })
  | (FieldBase & { type: "gallery"; folder: string })
  | (FieldBase & { type: "icon" })
  | (FieldBase & { type: "industry-icon" })
  | (FieldBase & { type: "multiselect"; options: Option[] | (() => Option[] | Promise<Option[]>) })
  | (FieldBase & { type: "emails"; options: Option[] | (() => Option[] | Promise<Option[]>) })
  | (FieldBase & { type: "view-mode" })
  | (FieldBase & { type: "list"; placeholder?: string; multiline?: boolean; addLabel?: string })
  | (FieldBase & { type: "rows"; columns: RowColumn[]; addLabel?: string });

export type Collection = {
  key: string;
  title: string;
  noun: string;
  group: "Структура" | "Контент" | "Компания" | "Настройки";
  icon: string;
  kind: "list" | "singleton";
  idKey: string;
  slugFrom?: string;
  hrefPrefix?: string;
  columns: { key: string; label: string; type?: "image" | "date" | "count" }[];
  fields: Field[];
  base: () => unknown;
  derived?: boolean;
  /** скрыть из бокового меню (остаётся доступным по прямой ссылке / редиректу) */
  hidden?: boolean;
  publicUrl?: (item: Record<string, unknown>) => string | null;
  description: string;
};

const industryOptions = async () => (await getIndustryGroups()).map((item) => ({ value: item.label, label: item.label }));
const competencyOptions = async () => (await getCompetencyFilters()).map((item) => ({ value: String(item.id), label: item.label }));
const directionOptions = async () => (await getServiceGroups()).map((group) => ({ value: group.href, label: group.label }));
const emailOptions = async () => (await getRegistrationEmails()).map((email) => ({ value: email, label: email }));

/** Перед передачей полей в клиентские компоненты — развернуть options-функции в массивы. */
export async function resolveFields(fields: Field[]): Promise<Field[]> {
  return Promise.all(fields.map(async (field) => {
    if (!("options" in field) || typeof field.options !== "function") return field;
    return { ...field, options: await field.options() } as Field;
  }));
}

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
      { name: "icon", label: "Иконка направления", type: "icon" },
      {
        name: "items",
        label: "Услуги направления",
        type: "rows",
        addLabel: "Добавить услугу",
        hint: "Каждая услуга получает свою страницу. Текст и фото — в «Страницы услуг».",
        columns: [{ key: "label", label: "Название услуги", placeholder: "Например: Аудит информационной безопасности", wide: true }],
      },
      { name: "video", label: "Видео на главной", type: "image", folder: "services", accept: "video", hint: "Короткий ролик webm или mp4." },
      { name: "poster", label: "Кадр-заставка видео", type: "image", folder: "services" },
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
      { name: "groupHref", label: "Направление", type: "select", options: directionOptions, placeholder: "Выберите направление", required: true },
      { name: "title", label: "Название услуги", type: "text", required: true },
      { name: "photo", label: "Фото страницы", type: "image", folder: "services" },
      { name: "text", label: "Текст страницы", type: "html", wide: true },
    ],
    base: () => getServicePageEntries(),
    publicUrl: (item) => String(item.href || ""),
  },
  {
    key: "industries",
    title: "Отрасли",
    noun: "отрасль",
    group: "Структура",
    icon: "layers",
    kind: "list",
    idKey: "slug",
    slugFrom: "label",
    description: "Группы отраслей на главной и в фильтре «Опыт». Иконки — 3D-набор ИВС.",
    columns: [
      { key: "icon", label: "Иконка" },
      { key: "label", label: "Отрасль" },
    ],
    fields: [
      { name: "label", label: "Название", type: "text", required: true, wide: true },
      { name: "icon", label: "3D-иконка", type: "industry-icon", wide: true },
      { name: "slug", label: "Адрес в фильтре", type: "slug", prefix: "/projects/?industries=", hint: "Пусто — соберётся из названия." },
    ],
    base: () => industryGroups,
    publicUrl: (item) => `/projects/?industries=${item.slug}`,
  },
  {
    key: "products",
    title: "Продукты в шапке",
    noun: "продукт",
    group: "Структура",
    icon: "box",
    kind: "list",
    idKey: "href",
    description: "Пункты меню «Продукты». Если продуктов нет, пункт меню скрывается.",
    columns: [
      { key: "label", label: "Название" },
      { key: "href", label: "Ссылка" },
    ],
    fields: [
      { name: "label", label: "Название в меню", type: "text", required: true },
      { name: "href", label: "Ссылка", type: "url", required: true, placeholder: "https://…" },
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
    description: "Кейсы для блока «Опыт» на главной и каталога /projects/.",
    columns: [
      { key: "image", label: "Фото", type: "image" },
      { key: "title", label: "Проект" },
      { key: "industry", label: "Отрасль" },
    ],
    fields: [
      { name: "title", label: "Название проекта", type: "text", required: true, wide: true },
      { name: "industry", label: "Отрасль", type: "select", options: industryOptions, placeholder: "Выберите отрасль" },
      { name: "featured", label: "Избранный — показывать на главной первым", type: "checkbox", wide: true },
      { name: "year", label: "Год", type: "number", placeholder: "2026" },
      { name: "image", label: "Обложка проекта", type: "image", folder: "projects" },
      { name: "photos", label: "Дополнительные фото", type: "gallery", folder: "projects", wide: true, hint: "Несколько кадров в карточке проекта. Можно выбрать сразу несколько файлов." },
      { name: "description", label: "Задача", type: "html", wide: true },
      { name: "solution", label: "Решение", type: "html", wide: true },
      { name: "result", label: "Результат", type: "html", wide: true },
      { name: "competencyIds", label: "Компетенции", type: "multiselect", options: competencyOptions, wide: true },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/projects/", hint: "Соберётся из названия. Если такой адрес уже есть, добавится номер." },
    ],
    base: () => projectsSeed,
    publicUrl: (item) => `/projects/${item.slug}/`,
  },
  {
    key: "news",
    title: "Новости и мероприятия",
    noun: "материал",
    group: "Контент",
    icon: "news",
    kind: "list",
    idKey: "slug",
    slugFrom: "title",
    description: "Единый раздел: новости и мероприятия. Тип выбирается в карточке.",
    columns: [
      { key: "image", label: "Фото", type: "image" },
      { key: "kind", label: "Тип" },
      { key: "title", label: "Заголовок" },
      { key: "publishedAt", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "kind", label: "Тип", type: "select", options: [{ value: "news", label: "Новость" }, { value: "event", label: "Мероприятие" }], placeholder: "Выберите тип", required: true },
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "publishedAt", label: "Дата", type: "date", required: true },
      { name: "subtitle", label: "Подзаголовок", type: "text", wide: true, when: { name: "kind", equals: "event" } },
      { name: "category", label: "Категория", type: "text", placeholder: "Информационная безопасность", when: { name: "kind", equals: "event" } },
      { name: "format", label: "Формат", type: "text", wide: true, placeholder: "Конференция для ИТ-руководителей", when: { name: "kind", equals: "event" } },
      { name: "venue", label: "Место", type: "text", placeholder: "Отель «Хилтон»", when: { name: "kind", equals: "event" } },
      { name: "address", label: "Адрес", type: "text", placeholder: "Пермь, ул. …", when: { name: "kind", equals: "event" } },
      { name: "partners", label: "Партнёры", type: "text", wide: true, when: { name: "kind", equals: "event" } },
      { name: "image", label: "Обложка", type: "image", folder: "news" },
      { name: "photos", label: "Фото в материале", type: "gallery", folder: "news", wide: true, hint: "Галерея внутри новости или мероприятия. Нажмите блок и выберите несколько файлов сразу." },
      { name: "excerpt", label: "Анонс", type: "textarea", wide: true, when: { name: "kind", equals: "news" } },
      { name: "contentHtml", label: "Текст", type: "html", wide: true, when: { name: "kind", equals: "news" } },
      { name: "aboutHtml", label: "Описание", type: "html", wide: true, when: { name: "kind", equals: "event" } },
      {
        name: "program",
        label: "Программа",
        type: "rows",
        addLabel: "Добавить пункт",
        when: { name: "kind", equals: "event" },
        columns: [
          { key: "time", label: "Время", placeholder: "10:00" },
          { key: "title", label: "Тема", placeholder: "Регистрация, кофе", wide: true },
          { key: "speakers", label: "Спикеры", type: "list", placeholder: "Имя, должность — по одному в строке", wide: true },
        ],
      },
      { name: "registrationEmails", label: "Почта для заявок", type: "emails", options: emailOptions, when: { name: "kind", equals: "event" } },
      { name: "externalUrl", label: "Свой сайт мероприятия", type: "url", placeholder: "https://…", when: { name: "kind", equals: "event" } },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/info/news/", hint: "Соберётся из заголовка. Если такой адрес уже есть, добавится номер." },
    ],
    base: () => baseNewsArticles,
    publicUrl: (item) => (item.kind === "event" ? `/info/events/${item.slug}/` : `/info/news/${item.slug}/`),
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
    hidden: true,
    description: "Хранится отдельно; в меню объединён с новостями.",
    columns: [
      { key: "cover", label: "Фото", type: "image" },
      { key: "title", label: "Мероприятие" },
      { key: "date", label: "Дата", type: "date" },
    ],
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true, wide: true },
      { name: "date", label: "Дата", type: "date", required: true },
      { name: "cover", label: "Обложка", type: "image", folder: "events" },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/info/events/" },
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
    description: "Логотипы на главной и в /company/partners/.",
    columns: [
      { key: "logo", label: "Логотип", type: "image" },
      { key: "name", label: "Партнёр" },
      { key: "site", label: "Сайт" },
    ],
    fields: [
      { name: "name", label: "Название", type: "text", required: true },
      { name: "site", label: "Официальный сайт", type: "url", placeholder: "https://…" },
      { name: "slug", label: "Адрес страницы", type: "slug", prefix: "/company/partners/", required: true, hint: "Соберётся из названия. Если такой адрес уже есть, добавится номер." },
      { name: "logo", label: "Логотип", type: "image", folder: "partners" },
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
      { name: "text", label: "Текст отзыва", type: "html", wide: true },
      { name: "logo", label: "Логотип организации", type: "image", folder: "reviews" },
      { name: "documentUrl", label: "Скан письма", type: "image", folder: "reviews", accept: "document" },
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
        hint: "Обязанности, требования, условия, навыки — каждый блок отдельно.",
        columns: [
          { key: "title", label: "Название раздела", placeholder: "Обязанности", wide: true },
          {
            key: "view",
            label: "Как показать",
            type: "view-mode",
          },
          { key: "items", label: "Пункты", type: "list", placeholder: "По одному пункту в строке", wide: true },
        ],
      },
    ],
    base: () => baseVacancies,
    publicUrl: () => "/company/vacancies/",
  },
  {
    key: "licenses",
    title: "Лицензии",
    noun: "лицензию",
    group: "Компания",
    icon: "doc",
    kind: "list",
    idKey: "id",
    slugFrom: "title",
    description: "Сканы на /company/licenses/. Можно добавить лицензию, заменить файл или убрать карточку.",
    columns: [
      { key: "image", label: "Скан", type: "image" },
      { key: "title", label: "Название" },
      { key: "group", label: "Раздел" },
    ],
    fields: [
      { name: "title", label: "Название", type: "text", required: true, wide: true },
      { name: "group", label: "Раздел", type: "select", required: true, options: [{ value: "licenses", label: "Лицензии" }, { value: "sout", label: "Специальная оценка условий труда" }], placeholder: "Выберите раздел" },
      { name: "image", label: "Скан", type: "image", folder: "licenses", accept: "document", hint: "JPG, PNG или PDF. Если файла нет, на сайте будет пустой лист." },
    ],
    base: () => licenseSeed,
    publicUrl: (item) => `/company/licenses/${encodeURIComponent(String(item.id))}/`,
  },
  {
    key: "license-docs",
    title: "PDF СОУТ",
    noun: "документ",
    group: "Компания",
    icon: "doc",
    kind: "singleton",
    idKey: "",
    description: "Сводная ведомость СОУТ на странице лицензий.",
    columns: [],
    fields: [
      { name: "soutPdf", label: "Сводная ведомость СОУТ", type: "image", folder: "licenses", accept: "document", hint: "Обычно PDF. Файл открывается по ссылке под карточками СОУТ." },
    ],
    base: () => ({ soutPdf: soutPdfSeed }),
    publicUrl: () => "/company/licenses/",
  },
  {
    key: "requisites",
    title: "Реквизиты",
    noun: "реквизиты",
    group: "Компания",
    icon: "doc",
    kind: "singleton",
    idKey: "",
    description: "Реквизиты на /company/requisites/. Можно менять названия строк и значения.",
    columns: [],
    fields: [
      {
        name: "rows",
        label: "Реквизиты",
        type: "rows",
        addLabel: "Добавить строку",
        columns: [
          { key: "label", label: "Название", placeholder: "Полное наименование" },
          { key: "value", label: "Значение", placeholder: "Закрытое акционерное общество «ИВС-Сети»", wide: true },
        ],
      },
    ],
    base: () => ({ rows: baseRequisiteRows }),
    publicUrl: () => "/company/requisites/",
  },
];

export const registrationEmailsSetting: Collection = {
  key: "registration-emails",
  title: "Почта для заявок",
  noun: "адреса",
  group: "Настройки",
  icon: "mail",
  kind: "singleton",
  idKey: "",
  description: "Адреса по умолчанию для форм мероприятий.",
  columns: [],
  fields: [{ name: "emails", label: "Адреса", type: "emails", options: emailOptions }],
  base: () => ({ emails: [] }),
  publicUrl: () => "/info/events/",
};

export const findCollection = (key: string) => [...collections, registrationEmailsSetting].find((item) => item.key === key);
export const ICON_CHOICES = ICON_PACK;
