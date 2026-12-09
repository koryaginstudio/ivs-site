// Подписанная cookie-сессия админки (HMAC-SHA256 через Web Crypto — работает и в proxy, и на сервере).
export const SESSION_COOKIE = "ivs_admin";
export const SESSION_TTL = 60 * 60 * 12; // 12 часов, потом вход заново

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// ТЕСТОВЫЙ РЕЖИМ (по просьбе Антона 09.12.2026): пока входит кто угодно с любым логином и паролем.
// Строгая проверка включается переменной ADMIN_STRICT=1 вместе с ADMIN_LOGIN, ADMIN_PASSWORD, ADMIN_SECRET.
export const adminTestMode = () => process.env.ADMIN_STRICT !== "1";

// В тестовом режиме без .env.local подпись делается запасным ключом — чтобы вход работал на любой копии сайта.
function secret() {
  return process.env.ADMIN_SECRET || (adminTestMode() ? "ivs-admin-test-mode-only" : "");
}

async function sign(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

export async function createSession(login: string) {
  const payload = b64url(enc.encode(JSON.stringify({ u: login, exp: Math.floor(Date.now() / 1000) + SESSION_TTL })));
  return `${payload}.${await sign(payload)}`;
}

export async function verifySession(token: string | undefined | null): Promise<string | null> {
  if (!token || !secret()) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = await sign(payload);
  if (expected.length !== signature.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.u === "string" && json.exp > Date.now() / 1000 ? json.u : null;
  } catch {
    return null;
  }
}

/** Админка настроена, если в окружении заданы логин, пароль и секрет подписи. */
export const adminConfigured = () => Boolean(process.env.ADMIN_LOGIN && process.env.ADMIN_PASSWORD && process.env.ADMIN_SECRET);
