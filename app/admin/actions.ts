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

const WRITE_ERROR = "Не получилось сохранить: на этой копии сайта запись файлов недоступна. Админка пока работает при запуске сайта на компьютере (npm run local).";

/** Запись в хранилище; если диск недоступен — понятная ошибка вместо падения страницы. */
function tryWrite(write: () => void): boolean {
  try {
    write();
    return true;
  } catch (error) {
    console.error("[admin] запись не удалась:", error);
    return false;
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

  if (col.kind === "singleton") {
    if (!tryWrite(() => writeSingle(col, { ...loadSingle(col), ...values }))) redirect(back(`error=${encodeURIComponent(WRITE_ERROR)}`));
    refreshSite();
    const returnTo = String(form.get("__return") || "");
    redirect(returnTo.startsWith("/admin/") ? `${returnTo}?settings=1` : `/admin/${col.key}/edit?saved=1`);
  }

  const items = loadList(col);
  const originalId = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  const index = originalId === null ? -1 : items.findIndex((item) => String(item[col.idKey]) === originalId);
  const merged = normalize(col, { ...(index >= 0 ? items[index] : {}), ...values }, items);
  const id = String(merged[col.idKey]);
  if (items.some((item, i) => i !== index && String(item[col.idKey]) === id)) {
    redirect(back(`error=${encodeURIComponent("Запись с таким адресом уже есть — поменяйте адрес (slug).")}`));
  }
  if (index >= 0) items[index] = merged;
  else if (["news", "events", "projects"].includes(col.key)) items.unshift(merged);
  else items.push(merged);
  if (!tryWrite(() => writeList(col, items))) redirect(back(`error=${encodeURIComponent(WRITE_ERROR)}`));
  refreshSite();
  redirect(`/admin/${col.key}?saved=${encodeId(id)}`);
}

type Group = { label: string; href: string; items: { label: string; href: string }[] } & Item;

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
  const ok = tryWrite(() => {
    writeList(competencies, groups);
    writeStore("service-pages", pages);
  });
  if (!ok) redirect(back(`error=${encodeURIComponent(WRITE_ERROR)}`));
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
    const ok = tryWrite(() => {
      writeList(competencies, groups);
      writeStore("service-pages", readStore<ServicePageEntry[]>("service-pages", []).filter((page) => page.href !== id));
    });
    if (!ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(WRITE_ERROR)}`);
    refreshSite();
    redirect(`/admin/${col.key}?deleted=1`);
  }
  if (!tryWrite(() => writeList(col, loadList(col).filter((item) => String(item[col.idKey]) !== id)))) {
    redirect(`/admin/${col.key}?error=${encodeURIComponent(WRITE_ERROR)}`);
  }
  refreshSite();
  redirect(`/admin/${col.key}?deleted=1`);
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
  if (!tryWrite(() => writeList(col, next))) return { ok: false, error: WRITE_ERROR };
  refreshSite();
  return { ok: true };
}
