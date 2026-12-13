// Чтение и запись разделов админки поверх локального хранилища.
import fs from "node:fs";
import path from "node:path";
import { readStore, writeStore, hasStore } from "./store";
import { industryFilters, industryGroups } from "@/lib/project-filters";
import type { Collection, Field } from "./collections";

export type Item = Record<string, unknown>;

export const loadList = (col: Collection): Item[] =>
  col.derived ? (col.base() as Item[]) : readStore<Item[]>(col.key, col.base() as Item[]);
export const loadSingle = (col: Collection): Item => readStore<Item>(col.key, col.base() as Item);
export const isEdited = (col: Collection) => hasStore(col.key);

// id записи в адресе админки: base64url, чтобы ссылки вида /services/x/ не ломали маршрут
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

async function saveUpload(file: File, folder: string) {
  const ext = (path.extname(file.name) || ".bin").toLowerCase().replace(/[^.a-z0-9]/g, "");
  const name = `${Date.now()}-${slugify(path.basename(file.name, path.extname(file.name)))}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${folder}/${name}`;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

const parseJson = <T,>(raw: string, fallback: T): T => {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const UPLOAD_ERROR = "файл не загрузился — на этой копии сайта запись файлов недоступна";

/** Значения полей формы → объект записи. Ошибка — строкой для показа над формой. */
export async function readFields(fields: Field[], form: FormData): Promise<{ values: Item; error?: string }> {
  const values: Item = {};
  for (const field of fields) {
    const raw = text(form, field.name);
    if (!form.has(field.name) && field.type !== "checkbox") continue; // поле не показано в форме (например, только для новых)
    switch (field.type) {
      case "number":
        values[field.name] = raw === "" ? 0 : Number(raw.replace(/\D/g, "")) || 0;
        break;
      case "checkbox":
        values[field.name] = form.get(field.name) === "on";
        break;
      case "list":
        values[field.name] = parseJson<string[]>(raw, []).filter(Boolean);
        break;
      case "rows":
        values[field.name] = parseJson<Item[]>(raw, []);
        break;
      case "gallery": {
        const kept = parseJson<string[]>(raw, []);
        const files = form.getAll(`${field.name}__files`).filter((file): file is File => file instanceof File && file.size > 0);
        try {
          for (const file of files) kept.push(await saveUpload(file, field.folder));
        } catch {
          return { values, error: `Поле «${field.label}»: ${UPLOAD_ERROR}.` };
        }
        values[field.name] = kept;
        break;
      }
      case "image": {
        const file = form.get(`${field.name}__file`);
        if (file instanceof File && file.size > 0) {
          try {
            values[field.name] = await saveUpload(file, field.folder);
          } catch {
            return { values, error: `Поле «${field.label}»: ${UPLOAD_ERROR}.` };
          }
        } else values[field.name] = raw || null;
        break;
      }
      case "slug":
        if (field.required && !raw) return { values, error: `Заполните поле «${field.label}».` };
        if (raw && !/^[a-z0-9-]+$/.test(raw)) return { values, error: `«${field.label}»: только латинские буквы, цифры и дефис.` };
        values[field.name] = raw;
        break;
      default:
        if ("required" in field && field.required && !raw) return { values, error: `Заполните поле «${field.label}».` };
        values[field.name] = raw;
    }
  }
  return { values };
}

/** Доводка записи под формат сайта: адреса, отрасль, id. */
export function normalize(col: Collection, item: Item, existing: Item[]): Item {
  const out = { ...item };
  if (col.slugFrom && col.idKey === "slug" && !out.slug) out.slug = slugify(String(out[col.slugFrom] ?? ""));
  if (col.key === "competencies") {
    const href = String(out.href || "") || `/services/${slugify(String(out.label ?? ""))}/`;
    out.href = href.endsWith("/") ? href : `${href}/`;
    out.items = ((out.items as { label: string; href?: string }[]) ?? []).filter((sub) => sub.label).map((sub) => ({
      label: sub.label,
      href: sub.href || `${out.href}${slugify(sub.label)}/`,
    }));
    if (!out.icon) out.icon = "box";
    if (!out.video) delete out.video;
    if (!out.poster) delete out.poster;
  }
  if (col.key === "projects") {
    const group = industryGroups.find((item) => item.label === out.industry);
    // отрасль может быть группой (новая админка) или старой детальной меткой
    out.industryId =
      group?.industryIds[0] ??
      industryFilters.find((option) => option.label === out.industry)?.id ??
      null;
    const rawIds = out.competencyIds;
    if (typeof rawIds === "string") {
      out.competencyIds = rawIds.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    } else {
      out.competencyIds = (rawIds as number[]) ?? [];
    }
    out.featured = Boolean(out.featured);
    out.solution = (out.solution as string) || null;
    out.result = (out.result as string) || null;
    out.sourceUrl = (out.sourceUrl as string) ?? "";
  }
  if (col.key === "news") {
    out.sourceUrl = (out.sourceUrl as string) ?? "";
    const html = String(out.contentHtml ?? "");
    // простой текст без тегов → абзацы
    if (html && !/<\w+/.test(html)) out.contentHtml = html.split(/\n\s*\n/).map((p) => `<p>${p.trim().replace(/\n/g, "<br>")}</p>`).join("");
    if (!out.excerpt) out.excerpt = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220);
  }
  if (col.key === "events") {
    out.sourceUrl = (out.sourceUrl as string) ?? "";
    for (const key of ["subtitle", "venue", "address", "externalUrl"]) if (!out[key]) delete out[key];
    for (const key of ["about", "program", "photos", "registrationEmails"]) if (Array.isArray(out[key]) && !(out[key] as unknown[]).length) delete out[key];
    // пустая обложка → заглушка; загруженный /uploads/… не трогаем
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
  return out;
}

export function writeList(col: Collection, items: Item[]) {
  writeStore(col.key, items);
}
export function writeSingle(col: Collection, item: Item) {
  writeStore(col.key, item);
}
