// Чтение и запись разделов админки поверх локального хранилища.
import fs from "node:fs";
import path from "node:path";
import { readStore, writeStore, hasStore } from "./store";
import { industryFilters } from "@/lib/project-filters";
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

/** Значения полей формы → объект записи. Ошибка — строкой для показа над формой. */
export async function readFields(fields: Field[], form: FormData): Promise<{ values: Item; error?: string }> {
  const values: Item = {};
  for (const field of fields) {
    const raw = text(form, field.name);
    switch (field.type) {
      case "number":
        values[field.name] = raw === "" ? 0 : Number(raw);
        break;
      case "checkbox":
        values[field.name] = form.get(field.name) === "on";
        break;
      case "lines":
        values[field.name] = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        break;
      case "pairs":
        values[field.name] = raw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [left, ...rest] = line.split("|");
            return { [field.keys[0]]: left.trim(), [field.keys[1]]: rest.join("|").trim() };
          });
        break;
      case "json":
        if (!raw) {
          values[field.name] = [];
          break;
        }
        try {
          values[field.name] = JSON.parse(raw);
        } catch {
          return { values, error: `Поле «${field.label}»: не получается прочитать список. Проверьте кавычки и скобки.` };
        }
        break;
      case "image": {
        const file = form.get(`${field.name}__file`);
        if (file instanceof File && file.size > 0) {
          try {
            values[field.name] = await saveUpload(file, field.folder);
          } catch {
            return { values, error: `Поле «${field.label}»: файл не загрузился — на этой копии сайта запись файлов недоступна. Укажите путь к файлу вручную.` };
          }
        } else values[field.name] = raw || null;
        break;
      }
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
    out.items = ((out.items as { label: string; href: string }[]) ?? []).map((sub) => ({
      label: sub.label,
      href: sub.href || `${out.href}${slugify(sub.label)}/`,
    }));
    if (!out.icon) out.icon = "box";
    if (!out.video) delete out.video;
    if (!out.poster) delete out.poster;
  }
  if (col.key === "projects") {
    out.industryId = industryFilters.find((option) => option.label === out.industry)?.id ?? null;
    out.competencyIds = (out.competencyIds as number[]) ?? [];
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
