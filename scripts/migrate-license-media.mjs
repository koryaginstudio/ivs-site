// Migrate only legacy license files. Idempotent; no credentials are printed.
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const auto = process.argv.includes("--production-build");
if (auto && process.env.VERCEL_ENV !== "production") process.exit(0);
const url = process.env.IVS_SUPABASE_URL?.trim();
const key = process.env.IVS_SUPABASE_SECRET_KEY?.trim();
if (!url || !key) {
  if (auto) process.exit(0);
  throw new Error("Укажите IVS_SUPABASE_URL и IVS_SUPABASE_SECRET_KEY");
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = db.storage.from("ivs-media");
const uploaded = new Map();
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function migrate(path) {
  if (typeof path !== "string" || !/^\/licenses\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|pdf)$/i.test(path)) return path;
  if (uploaded.has(path)) return uploaded.get(path);
  const name = path.split("/").pop();
  const bytes = await readFile(fileURLToPath(new URL("../public/licenses/" + name, import.meta.url)));
  const digest = hash(bytes);
  const object = "licenses/" + digest.slice(0, 20) + "-" + name;
  const contentType = /\.pdf$/i.test(name) ? "application/pdf" : /\.png$/i.test(name) ? "image/png" : "image/jpeg";
  const { error } = await bucket.upload(object, bytes, { contentType, upsert: false });
  if (error) {
    const existing = await bucket.download(object);
    if (existing.error || !existing.data || hash(Buffer.from(await existing.data.arrayBuffer())) !== digest) {
      throw new Error("Не удалось перенести " + name);
    }
  }
  const link = bucket.getPublicUrl(object).data.publicUrl;
  uploaded.set(path, link);
  return link;
}
for (let attempt = 0; attempt < 5; attempt++) {
  const { data: row, error } = await db.from("ivs_content").select("version,data").eq("id",1).maybeSingle();
  if (error || !row) throw new Error("Не удалось прочитать ivs_content");
  const source = row.data;
  if (!source || !Array.isArray(source.licenses)) throw new Error("Раздел лицензий отсутствует");
  const next = { ...source, licenses: await Promise.all(source.licenses.map(async item => ({
    ...item, image: await migrate(item.image), thumb: await migrate(item.thumb),
  }))) };
  if (source["license-docs"] && typeof source["license-docs"] === "object") next["license-docs"] = {
    ...source["license-docs"], soutPdf: await migrate(source["license-docs"].soutPdf),
  };
  if (JSON.stringify(source) === JSON.stringify(next)) {
    console.log("[licenses] Локальных ссылок для переноса нет.");
    process.exit(0);
  }
  const result = await db.from("ivs_content").update({ data: next, version: Number(row.version)+1 })
    .eq("id",1).eq("version",row.version).select("version");
  if (result.error) throw new Error("Не удалось сохранить миграцию лицензий");
  if (result.data?.length) {
    console.log("[licenses] Перенесено файлов: " + uploaded.size);
    process.exit(0);
  }
}
throw new Error("Конфликт версии при переносе лицензий; повторите миграцию.");
