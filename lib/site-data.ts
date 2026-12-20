// Данные сайта с учётом правок из админки. Только для серверных компонентов:
// читает локальное хранилище .data/admin (lib/admin/store). Клиентские компоненты
// получают эти данные пропсами от серверных страниц.
import { nav as baseNav, requisites as baseRequisites, partnerLogos as baseLogos, partnerPages as basePages, partnerHref, type NavGroup, type NavItem, type NavLink, type DirectionIcon } from "@/components/ivs-content";
import { events as baseEvents, eventRegistrationEmails as baseEmails, type IvsEvent } from "@/components/events-data";
import { SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import { servicePages, type ServiceBlock } from "@/components/service-pages-data";
import { industryGroups as baseIndustryGroups, type IndustryGroup } from "@/lib/project-filters";
import { readStore } from "@/lib/admin/store";

// ---------- Компетенции и услуги ----------
export type ServiceGroup = NavGroup & { filterId?: number; icon: DirectionIcon; video?: string; poster?: string };

// Связи старого каталога сохраняем по адресу направления, независимо от порядка и названия.
const oldIds = new Map<string, number>([
  ["kompleksnye-proekty-stroitelstva", 421], ["razrabotka-i-vnedrenie-po", 426],
  ["it-infrastruktura-i-bazovyy-servis", 418], ["informatsionnaya-bezopasnost", 416],
  ["telekommunikatsionnye-sistemy-i-seti", 415], ["inzhenernye-sistemy-zdaniy-i-sooruzheniy", 422],
  ["tekhnicheskaya-podderzhka-i-servis-vychislitelnoy-i-orgtekhniki", 425], ["postavka-oborudovaniya-i-po", 420],
]);
export function filterIdFor(href: string) {
  const slug = href.replace(/^\/services\//, "").replace(/\/$/, "");
  let hash = 0;
  for (const ch of slug) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return oldIds.get(slug) ?? 10000 + hash;
}
export function getCompetencyFilters() {
  return getServiceGroups().map(({ href, label, filterId }) => ({ id: filterId ?? filterIdFor(href), label }));
}

const baseMega = baseNav.find((item) => item.kind === "mega");
export const baseServiceGroups: ServiceGroup[] = (baseMega?.kind === "mega" ? baseMega.groups : []).map((group, index) => ({
  ...group,
  icon: SERVICE_GROUP_ICONS[index] ?? "box",
}));
export const getServiceGroups = (): ServiceGroup[] => readStore("competencies", baseServiceGroups);

// ---------- Страницы направлений и услуг (текст и фото) ----------
// Текст в админке — простая разметка: «## » подзаголовок, «- » пункт списка, «1. » нумерованный пункт,
// абзацы — через пустую строку.
export type ServicePageEntry = { href: string; title: string; text: string; photo?: string | null; group?: string; groupHref?: string; isGroup?: boolean };

export function blocksToText(blocks: ServiceBlock[]): string {
  return blocks
    .map((block, index) => {
      const prev = blocks[index - 1];
      const sep = index === 0 ? "" : block.type === prev?.type && (block.type === "ul" || block.type === "ol") ? "\n" : "\n\n";
      const line = block.type === "h" ? `## ${block.text}` : block.type === "ul" ? `- ${block.text}` : block.type === "ol" ? `1. ${block.text}` : block.text;
      return sep + line;
    })
    .join("");
}

export function textToBlocks(text: string): ServiceBlock[] {
  const blocks: ServiceBlock[] = [];
  for (const chunk of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    let paragraph: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
      paragraph = [];
    };
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("## ")) { flush(); blocks.push({ type: "h", text: line.slice(3).trim() }); }
      else if (/^[-•]\s+/.test(line)) { flush(); blocks.push({ type: "ul", text: line.replace(/^[-•]\s+/, "") }); }
      else if (/^\d+[.)]\s+/.test(line)) { flush(); blocks.push({ type: "ol", text: line.replace(/^\d+[.)]\s+/, "") }); }
      else paragraph.push(line);
    }
    flush();
  }
  return blocks;
}

/** Все направления и услуги из «Компетенций» + сохранённые тексты и фото. */
export function getServicePageEntries(): ServicePageEntry[] {
  const stored = readStore<ServicePageEntry[]>("service-pages", []);
  return getServiceGroups().flatMap((group) =>
    [group, ...group.items].map((link) => {
      const isGroup = link === group;
      const meta = { title: link.label, group: isGroup ? "Страница направления" : group.label, groupHref: group.href, isGroup };
      const saved = stored.find((entry) => entry.href === link.href);
      return saved
        ? { ...saved, ...meta }
        : { href: link.href, text: blocksToText(servicePages[link.href] ?? []), photo: null, ...meta };
    }),
  );
}

export function getServicePage(href: string): { blocks: ServiceBlock[] | null; html: string | null; photo: string | null } {
  const entry = readStore<ServicePageEntry[]>("service-pages", []).find((item) => item.href === href);
  if (!entry) return { blocks: servicePages[href] ?? null, html: null, photo: null };
  const raw = entry.text ?? "";
  // HTML из редактора — как есть; старая разметка ## / - → блоки
  if (/<\w+/.test(raw)) {
    return { blocks: null, html: raw.trim() || null, photo: entry.photo ?? null };
  }
  const blocks = textToBlocks(raw);
  return { blocks: blocks.length ? blocks : null, html: null, photo: entry.photo ?? null };
}

// ---------- Отрасли (группы на главной и в фильтре) ----------
export const getIndustryGroups = (): IndustryGroup[] => {
  const stored = readStore<IndustryGroup[]>("industries", baseIndustryGroups);
  return stored.map((item) => ({
    ...item,
    industryIds: Array.isArray(item.industryIds) ? item.industryIds : [],
  }));
};

// ---------- Продукты в шапке ----------
const baseProductsMenu = baseNav.find((item) => item.kind === "menu" && item.label === "Продукты");
export const baseProducts: NavLink[] = baseProductsMenu?.kind === "menu" ? baseProductsMenu.items : [];
export const getProducts = (): NavLink[] => readStore("products", baseProducts);

/** Меню шапки и подвала: компетенции и продукты — из админки, остальное — из кода. */
export function getNav(): NavItem[] {
  const groups = getServiceGroups();
  const products = getProducts();
  return baseNav
    .map((item): NavItem => {
      if (item.kind === "mega") return { ...item, groups };
      if (item.kind === "menu" && item.label === "Продукты") {
        return { ...item, href: products[0]?.href ?? item.href, items: products };
      }
      return item;
    })
    .filter((item) => !(item.kind === "menu" && item.label === "Продукты" && item.items.length === 0));
}

// ---------- Партнёры ----------
export type PartnerEntry = { slug: string; name: string; logo: string; site: string | null; blocks: string[]; compact?: boolean };

export const basePartners: PartnerEntry[] = [
  ...baseLogos.map((logo) => {
    const page = basePages.find((item) => item.name === logo.name);
    return { slug: page?.slug ?? "", name: logo.name, logo: logo.logo, site: page?.site ?? null, blocks: page?.blocks ?? [], ...(logo.compact ? { compact: true } : {}) };
  }),
  ...basePages
    .filter((page) => !baseLogos.some((logo) => logo.name === page.name))
    .map((page) => ({ slug: page.slug, name: page.name, logo: "", site: page.site, blocks: page.blocks })),
].filter((item) => item.slug);

const collator = new Intl.Collator("ru", { sensitivity: "base", numeric: true });
// Сначала кириллица (А–Я), затем латиница (A–Z) — как просил заказчик 24.11.2026; новые партнёры встают по алфавиту сами.
const alphabet = (name: string) => (/[А-Яа-яЁё]/.test(name.replace(/^[^A-Za-zА-Яа-яЁё]+/, "")[0] ?? "") ? 0 : 1);
export const sortPartners = <T extends { name: string }>(items: T[]) =>
  [...items].sort((a, b) => alphabet(a.name) - alphabet(b.name) || collator.compare(a.name, b.name));

export const getPartners = () => sortPartners(readStore("partners", basePartners));
export const getPartnerLogos = () =>
  getPartners()
    .filter((item) => item.logo)
    .map((item) => ({ name: item.name, logo: item.logo, compact: item.compact, href: partnerHref(item.slug) }));

// ---------- Реквизиты ----------
export type RequisiteRow = { label: string; value: string };
export const baseRequisiteRows: RequisiteRow[] = baseRequisites.rows;
export const getRequisiteRows = (): RequisiteRow[] => readStore("requisites", { rows: baseRequisiteRows }).rows;

// ---------- Мероприятия ----------
export const getEvents = (): IvsEvent[] => readStore("events", baseEvents);
export const findEventBySlug = (slug: string) => getEvents().find((event) => event.slug === slug && !event.externalUrl);

/** Куда уходят заявки на мероприятия (Ирина Барская и общий ящик). */
export const getRegistrationEmails = (event?: { registrationEmails?: string[] } | null): string[] =>
  event?.registrationEmails?.length ? event.registrationEmails : readStore("registration-emails", { emails: baseEmails }).emails;
