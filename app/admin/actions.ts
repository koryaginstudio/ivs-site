"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/guard";
import { findCollection } from "@/lib/admin/collections";
import { decodeId, encodeId, loadList, loadSingle, normalize, readFields, slugify, uniqueSlug, writeList, writeSingle, type Item } from "@/lib/admin/data";
import { readStore, writeStore, withStoreRequest, withStoreTransaction } from "@/lib/admin/store";
import { errorText, logServer } from "@/lib/admin/server-log";
import type { ServicePageEntry } from "@/lib/site-data";

const refreshSite = () => revalidatePath("/", "layout");

function writeErrorMessage(error: unknown) {
  const detail = error instanceof Error ? error.message : String(error ?? "");
  return detail
    ? `Не получилось сохранить запись (${detail}).`
    : "Не получилось сохранить запись. Проверьте подключение базы.";
}

async function tryWrite(write: () => Promise<void>): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await withStoreTransaction(write);
    return { ok: true };
  } catch (error) {
    logServer("error", "admin", "запись не удалась: " + errorText(error));
    return { ok: false, error: writeErrorMessage(error) };
  }
}

async function saveItemImpl(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col) redirect("/admin");
  const back = (query: string) => `/admin/${col.key}/${col.kind === "singleton" ? "edit" : String(form.get("__id") || "new")}?${query}`;

  const { values, error } = await readFields(col.fields, form);
  if (error) redirect(back(`error=${encodeURIComponent(error)}`));

  if (col.key === "service-pages") return saveServicePage(form, values, back);
  if (col.key === "news") return saveFeedItem(form, values, back);

  if (col.kind === "singleton") {
    const written = await tryWrite(async () => writeSingle(col, { ...(await loadSingle(col)), ...values }));
    if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
    refreshSite();
    const returnTo = String(form.get("__return") || "");
    redirect(returnTo.startsWith("/admin/") ? `${returnTo}?settings=1` : `/admin/${col.key}/edit?saved=1`);
  }

  const items = [...(col.key === "competencies" || col.key === "industries"
    ? await readStore<Item[]>(col.key, [])
    : await loadList(col))];
  const originalId = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  const index = originalId === null ? -1 : items.findIndex((item) => String(item[col.idKey]) === originalId);
  const merged = await normalize(col, { ...(index >= 0 ? items[index] : {}), ...values }, items);
  if (originalId === null && col.idKey === "slug") {
    merged.slug = uniqueSlug(String(merged.slug ?? ""), items.map((item) => String(item.slug)));
  }
  const id = String(merged[col.idKey]);
  if (items.some((item, i) => i !== index && String(item[col.idKey]) === id)) {
    redirect(back(`error=${encodeURIComponent("Запись с таким адресом уже есть — поменяйте адрес (slug).")}`));
  }
  if (index >= 0) items[index] = merged;
  else if (["events", "projects", "industries"].includes(col.key)) items.unshift(merged);
  else items.push(merged);
  const written = await tryWrite(async () => {
    await writeList(col, items);
    if (col.key === "competencies") await syncServicePagesFromGroups(items as Group[]);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  redirect(`/admin/${col.key}?saved=${encodeId(id)}`);
}

async function saveFeedItem(form: FormData, values: Item, back: (query: string) => string) {
  const col = findCollection("news")!;
  const kind = values.kind === "event" ? "event" : "news";
  const storeKey = kind === "event" ? "events" : "news";
  const otherKey = kind === "event" ? "news" : "events";
  const items = [...(await readStore<Item[]>(storeKey, []))];
  const otherItems = [...(await readStore<Item[]>(otherKey, []))];
  const originalId = form.get("__id") ? decodeId(String(form.get("__id"))) : null;
  const index = originalId === null ? -1 : items.findIndex((item) => String(item.slug) === originalId);
  const otherIndex = originalId === null ? -1 : otherItems.findIndex(item => String(item.slug) === originalId);
  const original = index >= 0 ? items[index] : otherIndex >= 0 ? otherItems[otherIndex] : {};
  if (originalId && index < 0 && otherIndex < 0) redirect(back(`error=${encodeURIComponent("Запись не найдена. Обновите список.")}`));
  const merged = await normalize(col, { ...original, ...values, kind }, items);
  if (originalId && (original.kind === "event" || storeKey === "events" || otherKey === "events" && otherIndex >= 0) && String(merged.slug) !== originalId) {
    redirect(back(`error=${encodeURIComponent("Адрес существующего мероприятия нельзя менять, чтобы не потерять связь с регистрациями.")}`));
  }
  if (kind === "event") {
    merged.date = merged.publishedAt || merged.date;
    merged.cover = merged.image || merged.cover || "/ivs-mark-backing.svg";
    if (!merged.category) merged.category = "";
    if (!merged.format) merged.format = "";
    if (!merged.partners) merged.partners = "";
    if (!merged.sourceUrl) merged.sourceUrl = "";
  }
  if (originalId === null) {
    const takenOnCreate = [
      ...items.map((item) => String(item.slug)),
      ...otherItems.map((item) => String(item.slug)),
    ];
    merged.slug = uniqueSlug(String(merged.slug ?? ""), takenOnCreate);
  }
  const id = String(merged.slug);
  const taken = items.some((item, i) => i !== index && String(item.slug) === id)
    || otherItems.some((item, i) => i !== otherIndex && String(item.slug) === id);
  if (taken) redirect(back(`error=${encodeURIComponent("Запись с таким адресом уже есть — поменяйте адрес (slug).")}`));
  const other = otherItems.filter((_, i) => i !== otherIndex);
  if (index >= 0) items[index] = merged;
  else items.unshift(merged);
  const written = await tryWrite(async () => {
    await writeStore(storeKey, items);
    await writeStore(otherKey, other);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  revalidatePath(`/info/events/${id}`);
  revalidatePath(`/info/news/${id}`);
  redirect(`/admin/news?saved=${encodeId(id)}`);
}

type Group = { label: string; href: string; items: { label: string; href: string }[] } & Item;

async function syncServicePagesFromGroups(groups: Group[]) {
  const pages = await readStore<ServicePageEntry[]>("service-pages", []);
  const byHref = new Map(pages.map((page) => [page.href, page]));
  for (const group of groups) {
    for (const link of [group, ...group.items]) {
      const href = link.href;
      if (!href || byHref.has(href)) continue;
      byHref.set(href, { href, title: link.label, text: "", photo: null });
    }
  }
  await writeStore("service-pages", [...byHref.values()]);
}

async function saveServicePage(form: FormData, values: Item, back: (query: string) => string) {
  const competencies = findCollection("competencies")!;
  const groups = (await loadList(competencies)) as Group[];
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
      if (values.groupHref && values.groupHref !== entry.href) {
        entry.items.splice(index, 1);
        groups.find((target) => target.href === values.groupHref)?.items.push(sub);
      } else entry.items[index] = sub;
      break;
    }
  }

  const pages = (await readStore<ServicePageEntry[]>("service-pages", [])).filter((page) => page.href !== href);
  pages.push({ href: href!, title, text: String(values.text ?? ""), photo: (values.photo as string) || null });
  const written = await tryWrite(async () => {
    await writeList(competencies, groups);
    await writeStore("service-pages", pages);
  });
  if (!written.ok) redirect(back(`error=${encodeURIComponent(written.error)}`));
  refreshSite();
  redirect(`/admin/service-pages?saved=${encodeId(href!)}`);
}

async function deleteItemImpl(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list") redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  if (col.key === "service-pages") {
    const competencies = findCollection("competencies")!;
    const groups = ((await loadList(competencies)) as Group[]).map((group) => ({ ...group, items: group.items.filter((sub) => sub.href !== id) }));
    const written = await tryWrite(async () => {
      await writeList(competencies, groups);
      await writeStore("service-pages", (await readStore<ServicePageEntry[]>("service-pages", [])).filter((page) => page.href !== id));
    });
    if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
    refreshSite();
    redirect(`/admin/${col.key}?deleted=1`);
  }
  if (col.key === "news") {
    const written = await tryWrite(async () => {
      await writeStore("news", (await readStore<Item[]>("news", [])).filter((item) => String(item.slug) !== id));
      await writeStore("events", (await readStore<Item[]>("events", [])).filter((item) => String(item.slug) !== id));
    });
    if (!written.ok) redirect(`/admin/news?error=${encodeURIComponent(written.error)}`);
    refreshSite();
    redirect("/admin/news?deleted=1");
  }
  const source = col.key === "competencies" || col.key === "industries"
    ? await readStore<Item[]>(col.key, [])
    : await loadList(col);
  const written = await tryWrite(async () => writeList(col, source.filter((item) => String(item[col.idKey]) !== id)));
  if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
  refreshSite();
  redirect(`/admin/${col.key}?deleted=1`);
}

async function duplicateItemImpl(form: FormData) {
  await requireAdmin();
  const col = findCollection(String(form.get("__section")));
  if (!col || col.kind !== "list" || col.derived) redirect("/admin");
  const id = decodeId(String(form.get("__id")));
  const items = col.key === "news"
    ? [
        ...(await readStore<Item[]>("news", [])).map((item) => ({ ...item, kind: item.kind || "news" })),
        ...(await readStore<Item[]>("events", [])).map((item) => ({ ...item, kind: "event" })),
      ]
    : await loadList(col);
  const source = items.find((item) => String(item[col.idKey]) === id);
  if (!source) redirect(`/admin/${col.key}?error=${encodeURIComponent("Запись для копирования не найдена.")}`);

  const copy: Item = { ...source };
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

  const merged = await normalize(col, copy, items);
  const written = await tryWrite(async () => {
    if (col.key === "news") {
      const storeKey = merged.kind === "event" ? "events" : "news";
      const stored = [...(await readStore<Item[]>(storeKey, []))];
      stored.unshift(merged);
      await writeStore(storeKey, stored);
      return;
    }
    const next = [...items];
    next.unshift(merged);
    await writeList(col, next);
  });
  if (!written.ok) redirect(`/admin/${col.key}?error=${encodeURIComponent(written.error)}`);
  refreshSite();
  redirect(`/admin/${col.key}/${encodeId(String(merged[col.idKey]))}?saved=1`);
}

async function reorderItemsImpl(section: string, ids: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const col = findCollection(section);
  if (!col || col.kind !== "list" || col.derived) return { ok: false };
  if (col.key === "news") {
    const news = await readStore<Item[]>("news", []);
    const events = await readStore<Item[]>("events", []);
    const order = ids.map((id) => decodeId(id));
    const newsBySlug = new Map(news.map((item) => [String(item.slug), item]));
    const eventsBySlug = new Map(events.map((item) => [String(item.slug), item]));
    const nextNews = [
      ...order.map((slug) => newsBySlug.get(slug)).filter((item): item is Item => Boolean(item)),
      ...news.filter((item) => !order.includes(String(item.slug))),
    ];
    const nextEvents = [
      ...order.map((slug) => eventsBySlug.get(slug)).filter((item): item is Item => Boolean(item)),
      ...events.filter((item) => !order.includes(String(item.slug))),
    ];
    const written = await tryWrite(async () => {
      await writeStore("news", nextNews);
      await writeStore("events", nextEvents);
    });
    if (!written.ok) return { ok: false, error: written.error };
    refreshSite();
    return { ok: true };
  }
  const items = await loadList(col);
  const byId = new Map(items.map((item) => [String(item[col.idKey]), item]));
  const ordered = ids.map((id) => byId.get(decodeId(id))).filter((item): item is Item => Boolean(item));
  const rest = items.filter((item) => !ordered.includes(item));
  const next = [...ordered, ...rest].map((item, index) => ("sortOrder" in item ? { ...item, sortOrder: index + 1 } : item));
  const written = await tryWrite(async () => writeList(col, next));
  if (!written.ok) return { ok: false, error: written.error };
  refreshSite();
  return { ok: true };
}

async function deleteRegistrationImpl(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug") ?? "");
  const id = String(form.get("id") ?? "");
  const back = String(form.get("back") ?? "/admin/news");
  if (!slug || !id) redirect(back);
  const { deleteEventRegistration } = await import("@/lib/admin/submissions");
  const written = await tryWrite(async () => deleteEventRegistration(id, slug));
  if (!written.ok) redirect(`${back}?error=${encodeURIComponent(written.error)}`);
  redirect(`${back}?saved=1`);
}

async function saveSitePageImpl(pageId: string, blocks: { id: string; kind: string; title: string; fields: { key: string; label: string; value: string; multiline?: boolean }[]; hidden?: boolean; buttons?: import("@/lib/site-copy-defaults").SiteButton[] }[]) {
  await requireAdmin();
  const { getSitePages } = await import("@/lib/site-copy");
  const { cleanButton, hasButtonEditor } = await import("@/lib/site-copy-defaults");
  const pages = await getSitePages();
  if (!pages.some((page) => page.id === pageId)) return { ok: false, error: "Такой страницы нет." };
  const clean = blocks.map((block) => ({
    id: block.id,
    kind: block.kind,
    title: block.title,
    fields: block.fields,
    hidden: pageId === "home" ? Boolean(block.hidden) : undefined,
    buttons: hasButtonEditor(pageId, block) && Array.isArray(block.buttons)
      ? block.buttons.slice(0, 8).map((item, index) => cleanButton(item, `button-${index + 1}`))
      : undefined,
  }));
  const next = pages.map((page) => (page.id === pageId ? { ...page, blocks: clean } : page));
  const written = await tryWrite(async () => writeStore("site-blocks", next));
  if (!written.ok) return written;
  refreshSite();
  return { ok: true as const };
}

async function saveContactsImpl(form: FormData) {
  await requireAdmin();
  const { defaultContacts, phoneHref } = await import("@/lib/site-contacts");
  const base = defaultContacts();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const address = String(form.get("address") ?? "").trim();
  if (!phone || !email || !address) redirect("/admin/contacts?error=" + encodeURIComponent("Заполните телефон, почту и адрес."));
  const count = Number(form.get("officeCount") ?? 0);
  const offices = Array.from({ length: count }, (_, index) => {
    const fallback = base.offices[index];
    const city = String(form.get(`city-${index}`) ?? "").trim();
    const officeAddress = String(form.get(`address-${index}`) ?? "").trim();
    const officePhone = String(form.get(`phone-${index}`) ?? "").trim();
    const emails = String(form.get(`emails-${index}`) ?? "").split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
    const lat = Number(form.get(`lat-${index}`) ?? fallback?.coordinates[0] ?? 0);
    const lon = Number(form.get(`lon-${index}`) ?? fallback?.coordinates[1] ?? 0);
    const servicePhone = String(form.get(`servicePhone-${index}`) ?? "").trim();
    return {
      city,
      address: officeAddress,
      phone: officePhone,
      phoneHref: phoneHref(officePhone),
      emails,
      coordinates: [lat, lon] as [number, number],
      service: servicePhone
        ? {
            label: String(form.get(`serviceLabel-${index}`) ?? "Сервисный центр").trim() || "Сервисный центр",
            email: String(form.get(`serviceEmail-${index}`) ?? "").trim(),
            phone: servicePhone,
            phoneHref: phoneHref(servicePhone),
          }
        : undefined,
    };
  }).filter((office) => office.city && office.address && office.phone);
  const written = await tryWrite(async () => writeStore("contacts", {
    phone,
    phoneHref: phoneHref(phone),
    email,
    address,
    offices: offices.length ? offices : base.offices,
  }));
  if (!written.ok) redirect("/admin/contacts?error=" + encodeURIComponent(written.error));
  refreshSite();
  redirect("/admin/contacts?saved=1");
}

async function deleteOrderRequestImpl(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const back = "/admin/requests";
  if (!id) redirect(back);
  const { deleteOrderRequest: remove } = await import("@/lib/admin/submissions");
  const written = await tryWrite(async () => remove(id));
  if (!written.ok) redirect(`${back}?error=${encodeURIComponent(written.error)}`);
  redirect(`${back}?saved=1`);
}

async function deleteResumeImpl(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const back = "/admin/resumes";
  if (!id) redirect(back);
  const { deleteResumeApplication, findResumeApplication } = await import("@/lib/admin/submissions");
  const { deleteResumeFile } = await import("@/lib/admin/resume-files");
  const written = await tryWrite(async () => {
    const item = await findResumeApplication(id);
    if (item) await deleteResumeFile(item.filePath);
    await deleteResumeApplication(id);
  });
  if (!written.ok) redirect(`${back}?error=${encodeURIComponent(written.error)}`);
  redirect(`${back}?saved=1`);
}

async function saveMailSettingsImpl(form: FormData) {
  await requireAdmin();
  const { parseEmails } = await import("@/lib/admin/notify");
  const written = await tryWrite(async () => {
    await writeStore("request-emails", { emails: parseEmails(String(form.get("requestEmails") ?? "")) });
    await writeStore("resume-emails", { emails: parseEmails(String(form.get("resumeEmails") ?? "")) });
    await writeStore("registration-emails", { emails: parseEmails(String(form.get("registrationEmails") ?? "")) });
  });
  if (!written.ok) redirect("/admin/mail?error=" + encodeURIComponent(written.error));
  redirect("/admin/mail?saved=1");
}

async function sendMailCheckImpl(_form: FormData) {
  await requireAdmin();
  const { mailStatus } = await import("@/lib/admin/mail");
  const { sendTestMail } = await import("@/lib/admin/notify");
  if (!mailStatus().ready) redirect("/admin/mail?error=" + encodeURIComponent("Сначала пропишите почту на сервере и перезапустите сайт."));
  try {
    await sendTestMail();
  } catch (error) {
    logServer("error", "mail", "проверочное письмо не отправлено: " + errorText(error));
    const { mailErrorMessage } = await import("@/lib/admin/mail");
    redirect("/admin/mail?error=" + encodeURIComponent(mailErrorMessage(error)));
  }
  redirect("/admin/mail?checked=1");
}

export async function saveItem(...args: Parameters<typeof saveItemImpl>) { return withStoreRequest(() => saveItemImpl(...args)); }
export async function deleteItem(...args: Parameters<typeof deleteItemImpl>) { return withStoreRequest(() => deleteItemImpl(...args)); }
export async function duplicateItem(...args: Parameters<typeof duplicateItemImpl>) { return withStoreRequest(() => duplicateItemImpl(...args)); }
export async function reorderItems(...args: Parameters<typeof reorderItemsImpl>) { return withStoreRequest(() => reorderItemsImpl(...args)); }
export async function deleteRegistration(...args: Parameters<typeof deleteRegistrationImpl>) { return withStoreRequest(() => deleteRegistrationImpl(...args)); }
export async function saveSitePage(...args: Parameters<typeof saveSitePageImpl>) { return withStoreRequest(() => saveSitePageImpl(...args)); }
export async function saveContacts(...args: Parameters<typeof saveContactsImpl>) { return withStoreRequest(() => saveContactsImpl(...args)); }
export async function deleteOrderRequest(...args: Parameters<typeof deleteOrderRequestImpl>) { return withStoreRequest(() => deleteOrderRequestImpl(...args)); }
export async function deleteResume(...args: Parameters<typeof deleteResumeImpl>) { return withStoreRequest(() => deleteResumeImpl(...args)); }
export async function saveMailSettings(...args: Parameters<typeof saveMailSettingsImpl>) { return withStoreRequest(() => saveMailSettingsImpl(...args)); }
export async function sendMailCheck(...args: Parameters<typeof sendMailCheckImpl>) { return withStoreRequest(() => sendMailCheckImpl(...args)); }
