import "server-only";
import { readStore } from "@/lib/admin/store";
import {
  buttonsOf,
  defaultSitePages,
  findBlock,
  findPage,
  hasButtonEditor,
  type SiteBlock,
  type SitePage,
} from "@/lib/site-copy-defaults";

export type { SiteBlock, SitePage };

const STAT_KEYS = ["stat1Value", "stat1Label", "stat2Value", "stat2Label", "stat3Value", "stat3Label"] as const;

function mergeBlock(pageId: string, base: SiteBlock, saved?: SiteBlock): SiteBlock {
  if (!saved) {
    return hasButtonEditor(pageId, base) ? { ...base, buttons: buttonsOf(pageId, base) } : base;
  }
  const savedFields = new Map(saved.fields.map((item) => [item.key, item.value]));
  const merged: SiteBlock = {
    ...base,
    title: saved.title || base.title,
    hidden: pageId === "home" ? Boolean(saved.hidden) : undefined,
    fields: base.fields.map((item) => {
      const savedValue = savedFields.has(item.key) ? String(savedFields.get(item.key) ?? "") : item.value;
      const oldHero = "Проектируем, строим и сопровождаем сети, ЦОД и информационные системы — от первого чертежа до сервиса. Индивидуальная сборка шкафов.";
      const oldPolicy = "5.1. В соответствии с целями обработки персональных данных, Оператором осуществляется обработка персональных данных, отнесенных к иной категории персональных данных, – фамилия, имя, отчество, номер телефона, адрес электронной почты, наименование компании, должность и текст обращения.";
      const newPolicy = "5.1. В соответствии с целями обработки персональных данных, Оператором осуществляется обработка персональных данных, отнесенных к иной категории персональных данных, – фамилия, имя, отчество, номер телефона, адрес электронной почты, наименование компании, должность, текст обращения, название вакансии и файл резюме.";
      const oldPurpose = "Обработка персональных данных осуществляется с целью оказания услуг, анализа заявок и осуществления коммуникаций с пользователями сайта (субъектами персональных данных), включая информирование о новых продуктах, актуальных предложениях и мероприятиях.";
      const newPurpose = "Обработка персональных данных осуществляется с целью оказания услуг, анализа заявок, рассмотрения откликов на вакансии и осуществления коммуникаций с пользователями сайта (субъектами персональных данных), включая информирование о новых продуктах, актуальных предложениях и мероприятиях.";
      const oldAgreement = "Согласие дается на обработку следующих персональных данных: фамилия, имя, отчество, номер телефона, адрес электронной почты, наименование компании, должность и текст обращения.";
      const newAgreement = "Согласие дается на обработку следующих персональных данных: фамилия, имя, отчество, номер телефона, адрес электронной почты, наименование компании, должность, текст обращения, название вакансии и файл резюме.";
      let value = pageId === "home" && base.kind === "hero" && item.key === "text" && savedValue === oldHero ? item.value : savedValue;
      if (item.key === "text" && (pageId === "policy" || pageId === "agreement")) {
        value = value.replace(oldPolicy, newPolicy).replace(oldPurpose, newPurpose).replace(oldAgreement, newAgreement);
      }
      return { ...item, value };
    }),
  };
  if (hasButtonEditor(pageId, base)) merged.buttons = buttonsOf(pageId, { ...merged, buttons: saved.buttons });
  return merged;
}

function migrateHomeStats(blocks: SiteBlock[], stored: SiteBlock[]) {
  const about = blocks.find((block) => block.id === "about");
  const savedAbout = stored.find((block) => block.id === "about");
  const savedIndustries = stored.find((block) => block.id === "industries");
  if (!about || !savedIndustries) return blocks;
  const aboutHasStats = STAT_KEYS.some((key) => savedAbout?.fields.some((item) => item.key === key));
  if (aboutHasStats) return blocks;
  const fromIndustries = new Map(savedIndustries.fields.map((item) => [item.key, item.value]));
  if (!STAT_KEYS.some((key) => fromIndustries.has(key))) return blocks;
  return blocks.map((block) => block.id !== "about" ? block : {
    ...block,
    fields: block.fields.map((item) => fromIndustries.has(item.key) ? { ...item, value: String(fromIndustries.get(item.key) ?? "") } : item),
  });
}

export function mergeSitePages(saved: SitePage[] | null | undefined): SitePage[] {
  const savedPages = new Map((saved ?? []).map((page) => [page.id, page]));
  return defaultSitePages.map((page) => {
    const stored = savedPages.get(page.id);
    if (!stored) {
      return {
        ...page,
        blocks: page.blocks.map((block) => hasButtonEditor(page.id, block) ? { ...block, buttons: buttonsOf(page.id, block) } : block),
      };
    }
    const defaults = new Map(page.blocks.map((block) => [block.id, block]));
    const ordered: SiteBlock[] = [];
    for (const block of stored.blocks ?? []) {
      const base = defaults.get(block.id);
      if (base) {
        ordered.push(mergeBlock(page.id, base, block));
        defaults.delete(block.id);
      } else if (block.kind === "pending") {
        ordered.push({
          id: block.id,
          kind: "pending",
          title: block.title || "Новый блок",
          hidden: page.id === "home" ? Boolean(block.hidden) : undefined,
          fields: block.fields?.length ? block.fields : [{ key: "text", label: "Текст", value: "Разработка в процессе", multiline: true }],
        });
      }
    }
    ordered.push(...[...defaults.values()].map((block) => mergeBlock(page.id, block)));
    return { ...page, blocks: page.id === "home" ? migrateHomeStats(ordered, stored.blocks ?? []) : ordered };
  });
}

export async function getSitePages(): Promise<SitePage[]> {
  const saved = await readStore<SitePage[] | null>("site-blocks", null);
  return mergeSitePages(saved);
}

export async function getSitePage(id: string) {
  return findPage(await getSitePages(), id);
}

export async function copyOf(pageId: string, blockId: string, key: string, fallback = "") {
  const block = findBlock(await getSitePages(), pageId, blockId);
  return block?.fields.find((item) => item.key === key)?.value ?? fallback;
}
