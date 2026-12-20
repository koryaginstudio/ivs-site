"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { SESSION_COOKIE, SESSION_TTL, adminConfigured, adminTestMode, createSession } from "@/lib/admin/session";
import { requireAdmin } from "@/lib/admin/guard";
import { findCollection } from "@/lib/admin/collections";
import { decodeId, encodeId, loadList, loadSingle, normalize, readFields, slugify, writeList, writeSingle, type Item } from "@/lib/admin/data";
import { readStore, writeStore } from "@/lib/admin/store";
import type { ServicePageEntry } from "@/lib/site-data";

const same = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

// Простейшая защита от перебора: пауза после неверного пароля.
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function login(_: { error?: string; login?: string } | undefined, form: FormData): Promise<{ error?: string; login?: string }> {
  const user = String(form.get("login") ?? "").trim() || "test";
  const password = String(form.get("password") ?? "");
  // тестовый режим: подходит любой логин и пароль
  if (!adminTestMode()) {
    if (!adminConfigured()) return { error: "Вход не настроен: в .env.local нет ADMIN_LOGIN, ADMIN_PASSWORD и ADMIN_SECRET.", login: user };
  }
  if (!adminTestMode() && (!same(user, process.env.ADMIN_LOGIN!) || !same(password, process.env.ADMIN_PASSWORD!))) {
    await pause(800);
    return { error: "Неверный логин или пароль.", login: user };
  }
  (await cookies()).set(SESSION_COOKIE, await createSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// после любой правки — сбросить кэш страниц, чтобы сайт сразу показал изменения
const refreshSite = () => revalidatePath("/", "layout");

function writeErrorMessage(error: unknown) {
  const vercel = Boolean(process.env.VERCEL);
  const detail = error instanceof Error ? error.message : String(error ?? "");
  if (vercel) {
    return "На превью Vercel правки не сохраняются: там нет постоянного диска. Редактируйте локально или на сервере ИВС — там файлы пишутся рядом с сайтом.";
  }
  return detail
    ? `Не получилось сохранить запись (${detail}).`
    : "Не получилось сохранить запись. Проверьте права на папки .data/admin и public/uploads.";
}

/** Запись в хранилище; при ошибке диска — сообщение для формы вместо падения страницы. */
function tryWrite(write: () => void): { ok: true } | { ok: false; error: string } {
  try {
    write();
    return { ok: true };
  } catch (error) {
    console.error("[admin] запись не удалась:", error);
    return { ok: false, error: writeErrorMessage(error) };
  }
}

export async function saveItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col) redirect("/admin");
  const back = (query: string) => `/admin/${col.key}/${col.kind === "singleton" ? "edit" : String(form.get("__id") || "new")}?${query}`;

  const { values, error } = await readFields(col.fields, form);
  if (error) redirect(back(`error=${encodeURIComponent(error)}`));

  if (col.key === "service-pages") return saveServicePage(form, values, back);
  if (col.key === "news") return saveFeedItem(form, values, back);

  if (col.kind === "singleton") {
    const written = tryWrite(() => writeSingle(col, { ...loadSingle(col), ...values }));
    if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
    refreshSite();
    const returnTo = String(form.get("__return") || "");
    redirect(returnTo.startsWith("/admin/") ? `${returnTo}?settings=1` : `/admin/${col.key}/edit?saved=1`);
  }

  const items = col.key === "competencies" || col.key === "industries"
    ? readStore<Item[]>(col.key, col.base() as Item[])
    : loadList(col);
  const originalId = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  const index = originalId === null ? -1 : items.findIndex((item) => String(item[col.idKey]) === originalId);
  const merged = normalize(col, { ...(index >= 0 ? items[index] : {}), ...values }, items);
  const id = String(merged[col.idKey]);
  if (items.some((item, i) => i !== index && String(item[col.idKey]) === id)) {
    redirect(back(`error=${encodeURIComponent("Запись с таким адресом уже есть — поменяйте адрес (slug).")}`));
  }
  if (index >= 0) items[index] = merged;
  else if (["events", "projects", "industries"].includes(col.key)) items.unshift(merged);
  else items.push(merged);
  const written = tryWrite(() => {
    writeList(col, items);
    if (col.key === "competencies") syncServicePagesFromGroups(items as Group[]);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  redirect(`/admin/${col.key}?saved=${encodeId(id)}`);
}

/** Новости и мероприятия из одного раздела: пишем в нужное хранилище по типу. */
function saveFeedItem(form: FormData, values: Item, back: (query: string) => string) {
  const col = findCollection("news")!;
  const kind = values.kind === "event" ? "event" : "news";
  const storeKey = kind === "event" ? "events" : "news";
  const base = kind === "event" ? (findCollection("events")!.base() as Item[]) : (col.base() as Item[]);
  const items = readStore<Item[]>(storeKey, base);
  const originalId = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  const index = originalId === null ? -1 : items.findIndex((item) => String(item.slug) === originalId);
  const merged = normalize(col, { ...(index >= 0 ? items[index] : {}), ...values, kind }, items);
  if (kind === "event") {
    merged.date = merged.publishedAt || merged.date;
    merged.cover = merged.image || merged.cover || "/ivs-mark-backing.svg";
    if (!merged.category) merged.category = "";
    if (!merged.format) merged.format = "";
    if (!merged.partners) merged.partners = "";
    if (!merged.sourceUrl) merged.sourceUrl = "";
  }
  const id = String(merged.slug);
  if (items.some((item, i) => i !== index && String(item.slug) === id)) {
    redirect(back(`error=${encodeURIComponent("Запись с таким адресом уже есть — поменяйте адрес (slug).")}`));
  }
  // убрать из другого хранилища при смене типа
  const otherKey = kind === "event" ? "news" : "events";
  const other = readStore<Item[]>(otherKey, otherKey === "news" ? (col.base() as Item[]) : (findCollection("events")!.base() as Item[])).filter((item) => String(item.slug) !== id);
  if (index >= 0) items[index] = merged;
  else items.unshift(merged);
  const written = tryWrite(() => {
    writeStore(storeKey, items);
    writeStore(otherKey, other);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  redirect(`/admin/news?saved=${encodeId(id)}`);
}

type Group = { label: string; href: string; items: { label: string; href: string }[] } & Item;

/** После сохранения направлений — заготовки страниц услуг для новых href. */
function syncServicePagesFromGroups(groups: Group[]) {
  const pages = readStore<ServicePageEntry[]>("service-pages", []);
  const byHref = new Map(pages.map((page) => [page.href, page]));
  for (const group of groups) {
    for (const link of [group, ...group.items]) {
      const href = link.href;
      if (!href || byHref.has(href)) continue;
      byHref.set(href, { href, title: link.label, text: "", photo: null });
    }
  }
  writeStore("service-pages", [...byHref.values()]);
}

/** Страница услуги: текст и фото + сама услуга в «Компетенциях» (новая — добавляется в выбранное направление). */
async function saveServicePage(form: FormData, values: Item, back: (query: string) => string) {
  const competencies = findCollection("competencies")!;
  const groups = loadList(competencies) as Group[];
  const title = String(values.title ?? "").trim();
  const originalHref = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  let href = originalHref;

  if (!originalHref) {
    const group = groups.find((entry) => entry.href === values.groupHref);
    if (!group) redirect(back(`error=${encodeURIComponent("Выберите направление.")}`));
    href = `${group.href}${slugify(title)}/`;
    if (groups.some((entry) => entry.href === href || entry.items.some((sub) => sub.href === href))) {
      redirect(back(`error=${encodeURIComponent("Услуга с таким названием в этом направлении уже есть.")}`));
    }
    group.items = [...group.items, { label: title, href: href! }];
  } else {
    const group = groups.find((entry) => entry.href === originalHref);
    if (group) group.label = title;
    for (const entry of groups) {
      const index = entry.items.findIndex((sub) => sub.href === originalHref);
      if (index < 0) continue;
      const sub = { ...entry.items[index], label: title };
      // направление сменили — переносим услугу (адрес страницы сохраняется)
      if (values.groupHref && values.groupHref !== entry.href) {
        entry.items.splice(index, 1);
        groups.find((target) => target.href === values.groupHref)?.items.push(sub);
      } else entry.items[index] = sub;
      break;
    }
  }

  const pages = readStore<ServicePageEntry[]>("service-pages", []).filter((page) => page.href !== href);
  pages.push({ href: href!, title, text: String(values.text ?? ""), photo: (values.photo as string) || null });
  const written = tryWrite(() => {
    writeList(competencies, groups);
    writeStore("service-pages", pages);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  redirect(`/admin/service-pages?saved=${encodeId(href!)}`);
}

export async function deleteItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list") redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  if (col.key === "service-pages") {
    const competencies = findCollection("competencies")!;
    const groups = (loadList(competencies) as Group[]).map((group) => ({ ...group, items: group.items.filter((sub) => sub.href !== id) }));
    const written = tryWrite(() => {
      writeList(competencies, groups);
      writeStore("service-pages", readStore<ServicePageEntry[]>("service-pages", []).filter((page) => page.href !== id));
    });
    if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
    refreshSite();
    redirect(`/admin/${col.key}?deleted=1`);
  }
  if (col.key === "news") {
    const newsCol = findCollection("news")!;
    const eventsCol = findCollection("events")!;
    const written = tryWrite(() => {
      writeStore("news", readStore<Item[]>("news", newsCol.base() as Item[]).filter((item) => String(item.slug) !== id));
      writeStore("events", readStore<Item[]>("events", eventsCol.base() as Item[]).filter((item) => String(item.slug) !== id));
    });
    if (!written.ok) redirect(`/admin/news?error=${encodeURIComponent(written.error)}`);
    refreshSite();
    redirect("/admin/news?deleted=1");
  }
  const source = col.key === "competencies" || col.key === "industries"
    ? readStore<Item[]>(col.key, col.base() as Item[])
    : loadList(col);
  const written = tryWrite(() => writeList(col, source.filter((item) => String(item[col.idKey]) !== id)));
  if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
  refreshSite();
  redirect(`/admin/${col.key}?deleted=1`);
}

/** Копия записи: новость / мероприятие / проект и другие списки. */
export async function duplicateItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list" || col.derived) redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  const items = loadList(col);
  const source = items.find((item) => String(item[col.idKey]) === id);
  if (!source) redirect(`/admin/${col.key}?error=${encodeURIComponent("Запись для копирования не найдена.")}`);

  const copy: Item = { ...source };
  // новый уникальный id / slug
  if (col.idKey === "slug") {
    const base = slugify(String(copy.title ?? copy.label ?? copy.name ?? copy.slug ?? "kopiya"));
    let next = `${base}-kopiya`;
    let n = 2;
    while (items.some((item) => String(item.slug) === next)) {
      next = `${base}-kopiya-${n++}`;
    }
    copy.slug = next;
  } else if (col.idKey === "id") {
    copy.id = `${String(copy.id ?? col.noun)}-kopiya-${Date.now()}`;
  } else if (col.idKey === "href") {
    if (col.key === "competencies") delete copy.filterId;
    const href = String(copy.href ?? "/");
    copy.href = href.endsWith("/") ? `${href.slice(0, -1)}-kopiya/` : `${href}-kopiya`;
    if (typeof copy.label === "string") copy.label = `${copy.label} (копия)`;
  }

  if (typeof copy.title === "string") copy.title = `${copy.title} (копия)`;
  if (typeof copy.name === "string" && col.key === "partners") copy.name = `${copy.name} (копия)`;
  if ("sortOrder" in copy) copy.sortOrder = 1;
  if (col.key === "projects") copy.featured = false;

  const merged = normalize(col, copy, items);
  items.unshift(merged);
  const written = tryWrite(() => writeList(col, items));
  if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
  refreshSite();
  redirect(`/admin/${col.key}/${encodeId(String(merged[col.idKey]))}?saved=1`);
}

/** Новый порядок записей после перетаскивания в списке. */
export async function reorderItems(section: string, ids: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const col = findCollection(section);
  if (!col || col.kind !== "list" || col.derived) return { ok: false };
  const items = loadList(col);
  const byId = new Map(items.map((item) => [String(item[col.idKey]), item]));
  const ordered = ids.map((id) => byId.get(decodeId(id))).filter((item): item is Item => Boolean(item));
  const rest = items.filter((item) => !ordered.includes(item));
  const next = [...ordered, ...rest].map((item, index) => ("sortOrder" in item ? { ...item, sortOrder: index + 1 } : item));
  const written = tryWrite(() => writeList(col, next));
  if (!written.ok) return { ok: false, error: written.error };
  refreshSite();
  return { ok: true };
}
