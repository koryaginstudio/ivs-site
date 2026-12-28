import "server-only";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { postgresConfigured, readDirectoryRow, writeDirectoryRow } from "./postgres";

export type Account = { id: string; login: string; hash: string; owner: boolean; created: string };
type Session = { id: string; digest: string; until: number };
type Directory = {
  users: Account[];
  sessions: Session[];
  attempts: Record<string, number[]>;
  tempAdminDisabled?: boolean;
};
type Snapshot = { version: number; data: Directory };
export const SESSION_COOKIE = "ivs_session_v2";
export const SESSION_TTL = 12 * 3600;
const file = () => path.resolve(".data", "private", "accounts.json");
const url = () => process.env.IVS_SUPABASE_URL?.trim();
const key = () => process.env.IVS_SUPABASE_SECRET_KEY?.trim();
export const localSetup = () => !process.env.VERCEL && !postgresConfigured() && !url() && !key() && process.env.IVS_LOCAL_SETUP === "1";
// Временный вход admin/admin закрыт 21.12.2026. Дальше действует только пароль из карточки администратора.
export const tempAdminAccess = () => false;
export const tempAdminMatch = (login: string, password: string) =>
  tempAdminAccess() && login === "admin" && password === "admin";
export async function tempAdminOpen() {
  if (!tempAdminAccess()) return false;
  try {
    return !(await directory()).data.tempAdminDisabled;
  } catch {
    return false;
  }
}
const db = () => {
  if (!url() || !key()) throw new Error("Missing admin database");
  return createClient(url()!, key()!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(6000) }),
    },
  });
};
const empty = (): Snapshot => ({ version: 0, data: { users: [], sessions: [], attempts: {} } });

function localRead(): Snapshot {
  try {
    return JSON.parse(fs.readFileSync(file(), "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw err;
  }
}

export async function directory(): Promise<Snapshot> {
  if (localSetup()) return localRead();
  if (postgresConfigured()) {
    const row = await readDirectoryRow();
    if (!row) throw new Error("Admin storage unavailable");
    return { version: Number(row.version ?? 0), data: row.data as Directory };
  }
  const { data, error } = await db().from("ivs_admin_directory").select("version,data").eq("id", 1).single();
  if (error || !data) throw new Error("Admin storage unavailable");
  return data as Snapshot;
}

// Проверяем номер версии, чтобы два параллельных действия не затёрли друг друга.
async function commit({ version, data }: Snapshot) {
  const next = { version: version + 1, data };
  if (localSetup()) {
    fs.mkdirSync(path.dirname(file()), { recursive: true, mode: 0o700 });
    const lock = file() + ".lock";
    try {
      fs.mkdirSync(lock);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw e;
    }
    try {
      if (localRead().version !== version) return false;
      const tmp = file() + "." + randomUUID();
      fs.writeFileSync(tmp, JSON.stringify(next), { mode: 0o600, flag: "wx" });
      fs.renameSync(tmp, file());
      return true;
    } finally {
      fs.rmdirSync(lock);
    }
  }
  if (postgresConfigured()) return writeDirectoryRow(version, next.data, next.version);
  const result = await db()
    .from("ivs_admin_directory")
    .update(next)
    .eq("id", 1)
    .eq("version", version)
    .select("version");
  if (result.error) throw new Error("Admin write failed");
  return result.data.length === 1;
}

export async function change<T>(fn: (data: Directory) => T): Promise<T> {
  for (let n = 0; n < 6; n++) {
    const snapshot = await directory();
    snapshot.data.sessions = snapshot.data.sessions.filter((s) => s.until > Date.now());
    const result = fn(snapshot.data);
    if (await commit(snapshot)) return result;
    await new Promise((resolve) => setTimeout(resolve, 20 * (n + 1)));
  }
  throw new Error("Concurrent update");
}

export const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const current = (data: Directory, token: string) => {
  const session = data.sessions.find((s) => s.digest === digest(token) && s.until > Date.now());
  return session && data.users.find((u) => u.id === session.id);
};
export async function verifySession(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  try {
    return current((await directory()).data, token)?.login ?? null;
  } catch {
    return null;
  }
}

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, hash) =>
      err ? reject(err) : resolve(hash),
    ),
  );
export const validLogin = (name: string) => /^[a-z0-9][a-z0-9._-]{2,39}$/.test(name);
export const validPassword = (password: string) => password.trim().length >= 15 && password.length <= 128;
export async function account(login: string, password: string, owner = false): Promise<Account> {
  if (!validPassword(password) || !validLogin(login)) throw new Error("Invalid account");
  const salt = randomBytes(16).toString("hex");
  return {
    id: randomUUID(),
    login,
    owner,
    created: new Date().toISOString(),
    hash: salt + ":" + (await derive(password, salt)).toString("hex"),
  };
}
export async function matches(password: string, hash?: string) {
  const [salt, value] = hash?.split(":") ?? ["missing", "00".repeat(64)];
  return timingSafeEqual(await derive(password, salt), Buffer.from(value, "hex")) && !!hash;
}
export function issue(data: Directory, id: string) {
  const token = randomBytes(32).toString("hex");
  const other = data.sessions.filter((s) => s.id !== id);
  const recent = data.sessions.filter((s) => s.id === id).slice(-4);
  data.sessions = [...other, ...recent, { id, digest: digest(token), until: Date.now() + SESSION_TTL * 1000 }];
  return token;
}
export async function revoke(token: string) {
  await change((data) => {
    data.sessions = data.sessions.filter((s) => s.digest !== digest(token));
  });
}

export async function openTempAdminSession() {
  const bootstrap = randomBytes(24).toString("hex");
  const fresh = await account("admin", bootstrap, true);
  return change((data) => {
    if (data.tempAdminDisabled) return "";
    let found = data.users.find((user) => user.login === "admin");
    if (!found) {
      found = { ...fresh, owner: !data.users.some((user) => user.owner) };
      data.users.push(found);
    }
    resetAttempts(data, "admin");
    return issue(data, found.id);
  });
}

// Счётчики общие для всех экземпляров приложения. Попытка резервируется до проверки пароля.
export async function reserve(login: string) {
  return change((data) => {
    const now = Date.now();
    const names = [digest(login), "total"];
    for (const [k, v] of Object.entries(data.attempts)) {
      const kept = v.filter((t) => now - t < 5 * 60 * 1000);
      if (kept.length) data.attempts[k] = kept;
      else delete data.attempts[k];
    }
    if ((data.attempts[names[0]]?.length ?? 0) >= 5 || (data.attempts.total?.length ?? 0) >= 50) return false;
    for (const k of names) (data.attempts[k] ??= []).push(now);
    return true;
  });
}
export function resetAttempts(data: Directory, login: string) {
  delete data.attempts[digest(login)];
  data.attempts.total?.pop();
}
