import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type ServerLogLevel = "info" | "warn" | "error";
export type ServerLogEntry = {
  at: string;
  level: ServerLogLevel;
  source: string;
  message: string;
};

export const SERVER_LOG_LIMIT = 200;

const SECRET_ENV = [
  "IVS_SMTP_PASS",
  "IVS_DATABASE_URL",
  "IVS_SUPABASE_SECRET_KEY",
  "IVS_INITIAL_PASSWORD",
];

function unwrapEnv(value: string) {
  let text = value.replace(/^\uFEFF/, "").trim();
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
      text = text.slice(1, -1).trim();
    }
  }
  return text;
}

function logDirectory() {
  const root = process.env.IVS_DATA_DIR?.trim();
  if (root) {
    if (!path.isAbsolute(root)) throw new Error("IVS_DATA_DIR должен быть абсолютным путём");
    return path.join(root, "admin");
  }
  return path.resolve(".data", "admin");
}

export function serverLogFile() {
  return path.join(logDirectory(), "server-log.json");
}

export function redactSecrets(text: string) {
  let out = String(text ?? "");
  for (const name of SECRET_ENV) {
    const value = unwrapEnv(process.env[name] ?? "");
    if (value.length >= 3) out = out.split(value).join("***");
  }
  out = out.replace(/AUTH PLAIN\s+\S+/gi, "AUTH PLAIN ***");
  out = out.replace(/\b(password|passwd|secret|token|authorization)\s*[:=]\s*\S+/gi, "$1=***");
  return out;
}

export function errorText(error: unknown) {
  if (error instanceof Error) {
    const code = "code" in error && typeof error.code === "string" ? error.code + " " : "";
    return redactSecrets((code + (error.message || error.name)).replace(/\s+/g, " ").trim());
  }
  return redactSecrets(String(error ?? "").replace(/\s+/g, " ").trim());
}

function readEntries(): ServerLogEntry[] {
  try {
    const raw = JSON.parse(fs.readFileSync(serverLogFile(), "utf8")) as { entries?: ServerLogEntry[] } | ServerLogEntry[];
    const list = Array.isArray(raw) ? raw : raw.entries;
    return Array.isArray(list) ? list.filter((item) => item && typeof item.message === "string") : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    return [];
  }
}

function writeEntries(entries: ServerLogEntry[]) {
  const directory = logDirectory();
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const file = serverLogFile();
  const tmp = file + "." + randomUUID();
  fs.writeFileSync(tmp, JSON.stringify({ entries }), { encoding: "utf8", mode: 0o600 });
  try {
    fs.renameSync(tmp, file);
  } catch {
    fs.copyFileSync(tmp, file);
    fs.unlinkSync(tmp);
  }
}

function withLogLock(fn: () => void) {
  const directory = logDirectory();
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const lock = path.join(directory, "server-log.lock");
  const started = Date.now();
  while (true) {
    try {
      fs.mkdirSync(lock);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (Date.now() - started > 1500) break;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
  try {
    fn();
  } finally {
    try { fs.rmdirSync(lock); } catch { /* lock could already be gone */ }
  }
}

export function readServerLog(): ServerLogEntry[] {
  try {
    return readEntries().slice().reverse();
  } catch {
    return [];
  }
}

export function logServer(level: ServerLogLevel, source: string, message: string) {
  const text = redactSecrets(String(message ?? "").replace(/\s+/g, " ").trim()).slice(0, 2000);
  if (!text) return;
  const line = `[${source}] ${text}`;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
  try {
    withLogLock(() => {
      const next = [...readEntries(), { at: new Date().toISOString(), level, source, message: text }];
      writeEntries(next.slice(-SERVER_LOG_LIMIT));
    });
  } catch (error) {
    console.error("[log] не удалось записать журнал:", errorText(error));
  }
}
