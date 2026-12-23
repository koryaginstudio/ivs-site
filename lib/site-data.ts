import { eventFromRecord } from "./event-record";
// Данные сайта из админки. Только для серверных компонентов.
// Контент читается из Supabase. Без базы разделы пустые, снимков из кода нет.
import { nav as baseNav, requisites as baseRequisites, partnerLogos as baseLogos, partnerPages as basePages, partnerHref, type NavGroup, type NavItem, type NavLink, type DirectionIcon } from "@/components/ivs-content";
import { events as baseEvents, eventRegistrationEmails as baseEmails, type IvsEvent } from "@/components/events-data";
import { SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import type { ServiceBlock } from "@/components/service-pages-data";
import { industryGroups as baseIndustryGroups, type IndustryGroup } from "@/lib/project-filters";
import { readStore } from "@/lib/admin/store";
import { isLegacyLink } from "@/lib/legacy-links";

// ---------- Компетенции и услуги ----------
export type ServiceGroup = NavGroup & { filterId?: number; icon: DirectionIcon; video?: string; poster?: string };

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
export async function getCompetencyFilters() {
  return (await getServiceGroups()).map(({ href, label, filterId }) => ({ id: filterId ?? filterIdFor(href), label }));
}

const baseMega = baseNav.find((item) => item.kind === "mega");
export const baseServiceGroups: ServiceGroup[] = (baseMega?.kind === "mega" ? baseMega.groups : []).map((group, index) => ({
  ...group,
  icon: SERVICE_GROUP_ICONS[index] ?? "box",
}));
export const getServiceGroups = (): Promise<ServiceGroup[]> => readStore("competencies", []);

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

export async function getServicePageEntries(): Promise<ServicePageEntry[]> {
  const stored = await readStore<ServicePageEntry[]>("service-pages", []);
  return (await getServiceGroups()).flatMap((group) =>
    [group, ...group.items].map((link) => {
      const isGroup = link === group;
      const meta = { title: link.label, group: isGroup ? "Страница направления" : group.label, groupHref: group.href, isGroup };
      const saved = stored.find((entry) => entry.href === link.href);
      return saved ? { ...saved, ...meta } : { href: link.href, text: "", photo: null, ...meta };
    }),
  );
}

export async function getServicePage(href: string): Promise<{ blocks: ServiceBlock[] | null; html: string | null; photo: string | null }> {
  const entry = (await readStore<ServicePageEntry[]>("service-pages", [])).find((item) => item.href === href);
  if (!entry) return { blocks: null, html: null, photo: null };
  const raw = entry.text ?? "";
  if (/<\w+/.test(raw)) {
    return { blocks: null, html: raw.trim() || null, photo: entry.photo ?? null };
  }
  const blocks = textToBlocks(raw);
  return { blocks: blocks.length ? blocks : null, html: null, photo: entry.photo ?? null };
}

export const getIndustryGroups = async (): Promise<IndustryGroup[]> => {
  const stored = await readStore<IndustryGroup[]>("industries", []);
  return stored.map((item) => ({
    ...item,
    industryIds: Array.isArray(item.industryIds) ? item.industryIds : [],
  }));
};

const baseProductsMenu = baseNav.find((item) => item.kind === "menu" && item.label === "Продукты");
export const baseProducts: NavLink[] = baseProductsMenu?.kind === "menu" ? baseProductsMenu.items : [];
export const getProducts = (): Promise<NavLink[]> => readStore("products", []);

export async function getNav(): Promise<NavItem[]> {
  const groups = await getServiceGroups();
  const products = await getProducts();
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
const alphabet = (name: string) => (/[А-Яа-яЁё]/.test(name.replace(/^[^A-Za-zА-Яа-яЁё]+/, "")[0] ?? "") ? 0 : 1);
export const sortPartners = <T extends { name: string }>(items: T[]) =>
  [...items].sort((a, b) => alphabet(a.name) - alphabet(b.name) || collator.compare(a.name, b.name));

export const getPartners = async () => sortPartners(await readStore<PartnerEntry[]>("partners", []));
export const getPartnerLogos = async () =>
  (await getPartners())
    .filter((item) => item.logo)
    .map((item) => ({ name: item.name, logo: item.logo, compact: item.compact, href: partnerHref(item.slug) }));

export type RequisiteRow = { label: string; value: string };
export const baseRequisiteRows: RequisiteRow[] = baseRequisites.rows;
export const getRequisiteRows = async (): Promise<RequisiteRow[]> => (await readStore("requisites", { rows: [] as RequisiteRow[] })).rows;

export const getEvents = async (): Promise<IvsEvent[]> => {
  const [stored, feed] = await Promise.all([
    readStore<Record<string, unknown>[]>("events", []),
    readStore<Record<string, unknown>[]>("news", []),
  ]);
  const items = [...stored, ...feed.filter(item => item.kind === "event")];
  const seen = new Set<string>();
  return items.map(eventFromRecord).filter(item => {
    if (!item.slug || seen.has(item.slug)) return false;
    seen.add(item.slug);
    return true;
  }).map(item => ({ ...item, sourceUrl: isLegacyLink(item.sourceUrl) ? "" : item.sourceUrl, externalUrl: isLegacyLink(item.externalUrl) ? undefined : item.externalUrl }));
};
export const findEventBySlug = async (slug: string) => (await getEvents()).find((event) => event.slug === slug);

export const getRegistrationEmails = async (event?: { registrationEmails?: string[] } | null): Promise<string[]> =>
  event?.registrationEmails?.length ? event.registrationEmails : (await readStore("registration-emails", { emails: [] as string[] })).emails;

export { baseEvents, baseEmails, baseIndustryGroups };
