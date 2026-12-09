"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { SESSION_COOKIE, SESSION_TTL, adminConfigured, createSession } from "@/lib/admin/session";
import { requireAdmin } from "@/lib/admin/guard";
import { findCollection } from "@/lib/admin/collections";
import { decodeId, encodeId, loadList, loadSingle, normalize, readFields, writeList, writeSingle } from "@/lib/admin/data";
import { resetStore } from "@/lib/admin/store";

const same = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

// Простейшая защита от перебора: пауза после неверного пароля.
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function login(_: { error?: string; login?: string } | undefined, form: FormData): Promise<{ error?: string; login?: string }> {
  if (!adminConfigured()) return { error: "Вход не настроен: в .env.local нет ADMIN_LOGIN, ADMIN_PASSWORD и ADMIN_SECRET." };
  const user = String(form.get("login") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!same(user, process.env.ADMIN_LOGIN!) || !same(password, process.env.ADMIN_PASSWORD!)) {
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

export async function saveItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col) redirect("/admin");
  const back = (query: string) => `/admin/${col.key}/${col.kind === "singleton" ? "edit" : String(form.get("__id") || "new")}?${query}`;

  const { values, error } = await readFields(col.fields, form);
  if (error) redirect(back(`error=${encodeURIComponent(error)}`));

  if (col.kind === "singleton") {
    writeSingle(col, { ...loadSingle(col), ...values });
    refreshSite();
    redirect(`/admin/${col.key}/edit?saved=1`);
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
  writeList(col, items);
  refreshSite();
  redirect(`/admin/${col.key}?saved=${encodeId(id)}`);
}

export async function deleteItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list") redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  writeList(col, loadList(col).filter((item) => String(item[col.idKey]) !== id));
  refreshSite();
  redirect(`/admin/${col.key}?deleted=1`);
}

export async function moveItem(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list") redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  const step = form.get("dir") === "up" ? -1 : 1;
  const items = loadList(col);
  const index = items.findIndex((item) => String(item[col.idKey]) === id);
  const target = index + step;
  if (index >= 0 && target >= 0 && target < items.length) {
    [items[index], items[target]] = [items[target], items[index]];
    writeList(col, items);
    refreshSite();
  }
  redirect(`/admin/${col.key}`);
}

/** Вернуть раздел к исходным данным из кода (удаляет локальные правки раздела). */
export async function resetSection(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col) redirect("/admin");
  resetStore(col.key);
  refreshSite();
  redirect(`/admin/${col.key}?reset=1`);
}
