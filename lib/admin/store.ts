// Контент админки хранится в Supabase, в одной строке таблицы ivs_content.
// Без подключения сайт и админка показывают пустые разделы: локальных снимков из кода больше нет.
import "server-only";
import { cache } from "react";
import { supabaseAdmin, supabaseConfigured } from "./supabase";

type Content = Record<string, unknown>;
type Snapshot = { version: number; data: Content; exists: boolean };

const empty = (): Snapshot => ({ version: 0, data: {}, exists: false });
const requestState = cache(() => ({ current: null as Snapshot | null }));

async function loadSnapshot(): Promise<Snapshot> {
  const state = requestState();
  if (state.current) return state.current;
  if (!supabaseConfigured()) {
    state.current = empty();
    return state.current;
  }
  const { data, error } = await supabaseAdmin().from("ivs_content").select("version,data").eq("id", 1).maybeSingle();
  if (error || !data) {
    if (error) console.error("[content] Supabase недоступен:", error.message);
    state.current = empty();
    return state.current;
  }
  const payload = data.data;
  state.current = {
    version: Number(data.version ?? 0),
    data: payload && typeof payload === "object" && !Array.isArray(payload) ? (payload as Content) : {},
    exists: true,
  };
  return state.current;
}

async function saveSnapshot(next: { version: number; data: Content }) {
  const db = supabaseAdmin();
  const snapshot = await loadSnapshot();
  const result = snapshot.exists
    ? await db.from("ivs_content").update(next).eq("id", 1).eq("version", snapshot.version).select("version")
    : await db.from("ivs_content").insert({ id: 1, ...next }).select("version");
  if (result.error) throw new Error("Не получилось сохранить контент в Supabase");
  if (!result.data?.length) return false;
  requestState().current = { ...next, exists: true };
  return true;
}

export async function contentConnected(): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const { error } = await supabaseAdmin().from("ivs_content").select("id").eq("id", 1).maybeSingle();
  return !error;
}

export async function hasStoreKey(key: string): Promise<boolean> {
  const snapshot = await loadSnapshot();
  return Object.prototype.hasOwnProperty.call(snapshot.data, key);
}

export async function readStore<T>(key: string, fallback: T): Promise<T> {
  const snapshot = await loadSnapshot();
  return Object.prototype.hasOwnProperty.call(snapshot.data, key) ? (snapshot.data[key] as T) : fallback;
}

export async function writeStore(key: string, value: unknown) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  for (let attempt = 0; attempt < 6; attempt++) {
    const snapshot = await loadSnapshot();
    const next = { version: snapshot.version + 1, data: { ...snapshot.data, [key]: value } };
    if (await saveSnapshot(next)) return;
    requestState().current = null;
    await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
  }
  throw new Error("Контент сейчас сохраняет другой редактор. Повторите действие.");
}

export async function resetStore(key: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  for (let attempt = 0; attempt < 6; attempt++) {
    const snapshot = await loadSnapshot();
    if (!Object.prototype.hasOwnProperty.call(snapshot.data, key)) return;
    const data = { ...snapshot.data };
    delete data[key];
    if (await saveSnapshot({ version: snapshot.version + 1, data })) return;
    requestState().current = null;
    await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
  }
  throw new Error("Контент сейчас сохраняет другой редактор. Повторите действие.");
}
