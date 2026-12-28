import { readStore, writeStore } from "./store";
import { industryFilters } from "@/lib/project-filters";
import { filterIdFor, getIndustryGroups, getServicePageEntries } from "@/lib/site-data";
import { getLicenses, getSoutPdf } from "@/lib/company-content";
import { saveUploadFile } from "./uploads";
import { stripPresentation } from "@/lib/rich-text";
import type { Collection, Field } from "./collections";

export type Item = Record<string, unknown>;

async function loadFeed(): Promise<Item[]> {
  const news: Item[] = (await readStore<Item[]>("news", [])).map((item) => ({
    ...item,
    kind: (item.kind as string) || "news",
    publishedAt: item.publishedAt ?? item.date,
    image: item.image ?? item.cover ?? null,
  }));
  const newsSlugs = new Set(news.map((item) => String(item.slug)));
  const fromEvents: Item[] = (await readStore<Item[]>("events", []))
    .filter((event) => !newsSlugs.has(String(event.slug)))
    .map((event) => ({
      ...event,
      kind: "event",
      publishedAt: event.date,
      image: event.cover ?? null,
      aboutHtml: Array.isArray(event.about)
        ? (event.about as string[]).map((p) => `<p>${p}</p>`).join("")
        : String(event.aboutHtml ?? ""),
    }));
  return [...news, ...fromEvents].sort((a, b) => (String(b.publishedAt ?? "") > String(a.publishedAt ?? "") ? 1 : -1));
}

export const loadList = async (col: Collection): Promise<Item[]> => {
  if (col.key === "news") return loadFeed();
  if (col.key === "licenses") return (await getLicenses()) as unknown as Item[];
  if (col.derived) return (await getServicePageEntries()) as unknown as Item[];
  return readStore<Item[]>(col.key, []);
};
export const loadSingle = async (col: Collection): Promise<Item> => {
  if (col.key === "license-docs") return { soutPdf: await getSoutPdf() };
  return readStore<Item>(col.key, col.key === "requisites" ? { rows: [] } : { emails: [] });
};

export const encodeId = (id: string) => Buffer.from(id, "utf8").toString("base64url");
export const decodeId = (value: string) => Buffer.from(value, "base64url").toString("utf8");

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};
export function slugify(text: string) {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || `item-${Date.now()}`;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

const parseJson = <T,>(raw: string, fallback: T): T => {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const UPLOAD_ERROR = "файл не загрузился — проверьте формат файла и хранилище";

export async function readFields(fields: Field[], form: FormData): Promise<{ values: Item; error?: string }> {
  const values: Item = {};
  for (const field of fields) {
    const raw = text(form, field.name);
    if (!form.has(field.name) && field.type !== "checkbox") continue;
    switch (field.type) {
      case "number":
        values[field.name] = raw === "" ? 0 : Number(raw.replace(/\D/g, "")) || 0;
        break;
      case "checkbox":
        values[field.name] = form.get(field.name) === "on";
        break;
      case "list":
      case "multiselect":
      case "emails":
        values[field.name] = parseJson<string[]>(raw, []).filter(Boolean);
        break;
      case "rows":
        values[field.name] = parseJson<Item[]>(raw, []);
        break;
      case "view-mode":
        values[field.name] = raw || "list";
        break;
      case "industry-icon":
        values[field.name] = raw || "engineering";
        break;
      case "gallery": {
        const kept = parseJson<string[]>(raw, []);
        const files = form.getAll(`${field.name}__files`).filter((file): file is File => file instanceof File && file.size > 0);
        try {
          for (const file of files) kept.push(await saveUploadFile(file, field.folder));
        } catch (error) {
          return { values, error: `Поле «${field.label}»: ${error instanceof Error ? error.message : UPLOAD_ERROR}.` };
        }
        values[field.name] = kept;
        break;
      }
      case "image": {
        const file = form.get(`${field.name}__file`);
        if (file instanceof File && file.size > 0) {
          try {
            values[field.name] = await saveUploadFile(file, field.folder);
          } catch (error) {
            return { values, error: `Поле «${field.label}»: ${error instanceof Error ? error.message : UPLOAD_ERROR}.` };
          }
        } else values[field.name] = raw || null;
        break;
      }
      case "slug":
        if (field.required && !raw) return { values, error: `Заполните поле «${field.label}».` };
        if (raw && !/^[a-z0-9-]+$/.test(raw)) return { values, error: `«${field.label}»: только латинские буквы, цифры и дефис.` };
        values[field.name] = raw;
        break;
      case "html":
        if ("required" in field && field.required && !raw) return { values, error: `Заполните поле «${field.label}».` };
        values[field.name] = stripPresentation(raw);
        break;
      default:
        if ("required" in field && field.required && !raw) return { values, error: `Заполните поле «${field.label}».` };
        values[field.name] = raw;
    }
  }
  return { values };
}

export async function normalize(col: Collection, item: Item, existing: Item[]): Promise<Item> {
  const out = { ...item };
  if (col.slugFrom && col.idKey === "slug" && !out.slug) out.slug = slugify(String(out[col.slugFrom] ?? ""));
  if (col.key === "competencies") {
    const href = String(out.href || "") || `/services/${slugify(String(out.label ?? ""))}/`;
    out.href = href.endsWith("/") ? href : `${href}/`;
    out.filterId ??= filterIdFor(String(out.href));
    out.items = ((out.items as { label: string; href?: string }[]) ?? []).filter((sub) => sub.label).map((sub) => ({
      label: sub.label,
      href: sub.href || `${out.href}${slugify(sub.label)}/`,
    }));
    if (!out.icon) out.icon = "box";
    if (!out.video) delete out.video;
    if (!out.poster) delete out.poster;
  }
  if (col.key === "projects") {
    const groups = await getIndustryGroups();
    const group = groups.find((item) => item.label === out.industry);
    out.industryId =
      group?.industryIds[0] ??
      industryFilters.find((option) => option.label === out.industry)?.id ??
      null;
    const rawIds = out.competencyIds;
    if (Array.isArray(rawIds)) {
      out.competencyIds = rawIds.map(Number).filter((n) => Number.isFinite(n) && n > 0);
    } else if (typeof rawIds === "string") {
      out.competencyIds = rawIds.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    } else {
      out.competencyIds = [];
    }
    out.featured = Boolean(out.featured);
    out.solution = (out.solution as string) || null;
    out.result = (out.result as string) || null;
    out.sourceUrl = (out.sourceUrl as string) ?? "";
    out.photos = Array.isArray(out.photos) ? (out.photos as string[]).filter(Boolean) : [];
    if (!(out.photos as string[]).length) delete out.photos;
  }
  if (col.key === "industries") {
    if (!out.slug) out.slug = slugify(String(out.label ?? ""));
    if (!out.icon) out.icon = "engineering";
    if (!Array.isArray(out.industryIds)) out.industryIds = [];
  }
  if (col.key === "news") {
    out.kind = out.kind === "event" ? "event" : "news";
    out.sourceUrl = (out.sourceUrl as string) ?? "";
    if (out.kind === "event") {
      out.date = out.publishedAt || out.date;
      out.cover = out.image || out.cover || "/ivs-mark-backing.svg";
      const aboutHtml = String(out.aboutHtml ?? "");
      if (Object.prototype.hasOwnProperty.call(out, "aboutHtml")) {
        out.about = aboutHtml
          .replace(/<\/p>/gi, "\n")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<[^>]+>/g, " ")
          .split(/\n/)
          .map((line) => line.replace(/\s+/g, " ").trim())
          .filter((line, index, lines) => line || (index > 0 && index < lines.length - 1 && lines[index - 1]));
      }
      if (!out.externalUrl) delete out.externalUrl;
      if (Array.isArray(out.registrationEmails) && !(out.registrationEmails as string[]).length) delete out.registrationEmails;
    } else {
      const html = String(out.contentHtml ?? "");
      if (html && !/<\w+/.test(html)) out.contentHtml = html.split(/\n\s*\n/).map((p) => `<p>${p.trim().replace(/\n/g, "<br>")}</p>`).join("");
      if (!out.excerpt) out.excerpt = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220);
    }
    out.photos = Array.isArray(out.photos) ? (out.photos as string[]).filter(Boolean) : [];
    if (!(out.photos as string[]).length) delete out.photos;
  }
  if (col.key === "events") {
    out.sourceUrl = (out.sourceUrl as string) ?? "";
    for (const key of ["subtitle", "venue", "address", "externalUrl"]) if (!out[key]) delete out[key];
    for (const key of ["about", "program", "photos", "registrationEmails"]) if (Array.isArray(out[key]) && !(out[key] as unknown[]).length) delete out[key];
    if (!out.cover) out.cover = "/ivs-mark-backing.svg";
  }
  if (col.key === "partners") {
    if (!out.site) out.site = null;
    if (!out.compact) delete out.compact;
  }
  if (col.key === "reviews") {
    if (!out.id) out.id = `review-${Date.now()}`;
    if (!out.mark) out.mark = String(out.organization ?? "").replace(/[«»"]/g, "").slice(0, 1).toUpperCase();
    if (!out.sortOrder) out.sortOrder = existing.length + 1;
  }
  if (col.key === "vacancies") {
    if (!out.id) out.id = `vacancy-${Date.now()}`;
    if (!out.sortOrder) out.sortOrder = existing.length + 1;
  }
  if (col.key === "licenses") {
    if (!out.id) out.id = slugify(String(out.title ?? "")) || `license-${Date.now()}`;
    out.group = out.group === "sout" ? "sout" : "licenses";
    const image = typeof out.image === "string" && out.image ? out.image : null;
    out.image = image;
    out.thumb = image && !/\.pdf(\?|$)/i.test(image) ? image : null;
  }
  return out;
}

export async function writeList(col: Collection, items: Item[]) {
  await writeStore(col.key, items);
}
export async function writeSingle(col: Collection, item: Item) {
  await writeStore(col.key, item);
}
