import "server-only";
import { readStore } from "@/lib/admin/store";
import {
  defaultSitePages,
  findBlock,
  findPage,
  type SiteBlock,
  type SitePage,
} from "@/lib/site-copy-defaults";

export type { SiteBlock, SitePage };

function mergeBlock(base: SiteBlock, saved?: SiteBlock): SiteBlock {
  if (!saved) return base;
  const savedFields = new Map(saved.fields.map((item) => [item.key, item.value]));
  return {
    ...base,
    title: saved.title || base.title,
    fields: base.fields.map((item) => ({
      ...item,
      value: savedFields.has(item.key) ? String(savedFields.get(item.key) ?? "") : item.value,
    })),
  };
}

export function mergeSitePages(saved: SitePage[] | null | undefined): SitePage[] {
  const savedPages = new Map((saved ?? []).map((page) => [page.id, page]));
  return defaultSitePages.map((page) => {
    const stored = savedPages.get(page.id);
    if (!stored) return page;
    const defaults = new Map(page.blocks.map((block) => [block.id, block]));
    const ordered: SiteBlock[] = [];
    for (const block of stored.blocks ?? []) {
      const base = defaults.get(block.id);
      if (base) {
        ordered.push(mergeBlock(base, block));
        defaults.delete(block.id);
      } else if (block.kind === "pending") {
        ordered.push({
          id: block.id,
          kind: "pending",
          title: block.title || "Новый блок",
          fields: block.fields?.length ? block.fields : [{ key: "text", label: "Текст", value: "Разработка в процессе", multiline: true }],
        });
      }
    }
    ordered.push(...defaults.values());
    return { ...page, blocks: ordered };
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
