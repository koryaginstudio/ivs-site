// Explicit, idempotent release migration. Run before switching the domain. No credentials printed.
import { createClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const databaseUrl = process.env.IVS_DATABASE_URL?.trim();
const url = process.env.IVS_SUPABASE_URL?.trim();
const key = process.env.IVS_SUPABASE_SECRET_KEY?.trim();
if (!databaseUrl && (!url || !key)) {
  throw new Error("Укажите IVS_DATABASE_URL или ключи Supabase");
}
const db = databaseUrl ? null : createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = db?.storage.from("ivs-media");
const dataRoot = process.env.IVS_DATA_DIR?.trim() || fileURLToPath(new URL("../.data", import.meta.url));
if (databaseUrl && process.env.IVS_DATA_DIR?.trim() && !path.isAbsolute(dataRoot)) {
  throw new Error("IVS_DATA_DIR должен быть абсолютным путём");
}
const uploaded = new Map();
const legacy = value => { try { const u=new URL(value); return /^https?:$/.test(u.protocol)&&/^(www\.)?ivs-corp\.ru$/i.test(u.hostname); }catch{return false;} };
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function storeFile(object, bytes, contentType) {
  if (databaseUrl) {
    const [folder, filename] = object.split("/");
    const directory = path.join(dataRoot, "uploads", folder);
    await mkdir(directory, { recursive: true });
    const target = path.join(directory, filename);
    try {
      const existing = await readFile(target);
      if (hash(existing) !== hash(bytes)) throw new Error("Не удалось перенести " + filename);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await writeFile(target, bytes);
    }
    return "/uploads/" + object;
  }
  const { error } = await bucket.upload(object, bytes, { contentType, upsert: false });
  if (error) {
    const existing = await bucket.download(object);
    if (existing.error || !existing.data || hash(Buffer.from(await existing.data.arrayBuffer())) !== hash(bytes)) {
      throw new Error("Не удалось перенести " + object.split("/").pop());
    }
  }
  return bucket.getPublicUrl(object).data.publicUrl;
}

async function migrate(pathValue) {
  if(typeof pathValue!=="string")return pathValue;
  const local=/^\/licenses\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|pdf)$/i.test(pathValue);
  const remote=legacy(pathValue);
  if(!local&&!remote)return pathValue;
  if(uploaded.has(pathValue))return uploaded.get(pathValue);
  const name=local?pathValue.split("/").pop():decodeURIComponent(new URL(pathValue).pathname.split("/").pop());
  if(!/\.(?:jpg|jpeg|png|pdf)$/i.test(name))throw new Error("Неизвестный формат документа: "+name);
  let bytes;
  if(local)bytes=await readFile(fileURLToPath(new URL("../public/licenses/"+name,import.meta.url)));
  else {
    const u=new URL(pathValue);
    if(u.protocol!=="https:"||!u.pathname.startsWith("/upload/")||u.username||u.password||u.port)throw new Error("Недопустимый адрес старого документа");
    const result=await fetch(u,{redirect:"error",signal:AbortSignal.timeout(20000),headers:{"user-agent":"Mozilla/5.0"}});
    if(!result.ok)throw new Error("Не скачался старый документ: "+name+" ("+result.status+")");
    if(Number(result.headers.get("content-length"))>20*1024*1024)throw new Error("Документ превышает 20 МБ: "+name);
    const reader=result.body.getReader();
    const chunks=[];let total=0;
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>20*1024*1024){await reader.cancel();throw new Error("Документ превышает 20 МБ: "+name);}chunks.push(value);}
    bytes=Buffer.concat(chunks);
  }
  const valid=/\.pdf$/i.test(name)?bytes.subarray(0,5).toString()==="%PDF-":/\.png$/i.test(name)?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes[0]===255&&bytes[1]===216;
  if(!valid)throw new Error("Файл не соответствует формату: "+name);
  const digest = hash(bytes);
  const object = (remote ? "reviews/" : "licenses/") + digest.slice(0, 32) + "." + name.split(".").pop().toLowerCase();
  const contentType = /\.pdf$/i.test(name) ? "application/pdf" : /\.png$/i.test(name) ? "image/png" : "image/jpeg";
  const link = await storeFile(object, bytes, contentType);
  uploaded.set(pathValue, link);
  return link;
}

async function readRow() {
  if (databaseUrl) {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      const result = await client.query("select version, data from ivs_content where id = 1");
      return result.rows[0] ?? null;
    } finally {
      await client.end();
    }
  }
  const { data: row, error } = await db.from("ivs_content").select("version,data").eq("id",1).maybeSingle();
  if (error || !row) throw new Error("Не удалось прочитать ivs_content");
  return row;
}

async function writeRow(version, next) {
  if (databaseUrl) {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      const result = await client.query(
        "update ivs_content set data = $1::jsonb, version = $2 where id = 1 and version = $3 returning version",
        [JSON.stringify(next), Number(version) + 1, version],
      );
      return result.rowCount === 1;
    } finally {
      await client.end();
    }
  }
  const result = await db.from("ivs_content").update({ data: next, version: Number(version)+1 })
    .eq("id",1).eq("version",version).select("version");
  if (result.error) throw new Error("Не удалось сохранить миграцию лицензий");
  return Boolean(result.data?.length);
}

for (let attempt = 0; attempt < 5; attempt++) {
  const row = await readRow();
  if (!row) throw new Error("Не удалось прочитать ivs_content");
  const source = row.data;
  if (!source || !Array.isArray(source.licenses)) throw new Error("Раздел лицензий отсутствует");
  const next = { ...source, licenses: await Promise.all(source.licenses.map(async item => ({
    ...item, image: await migrate(item.image), thumb: await migrate(item.thumb),
  }))) };
  if (source["license-docs"] && typeof source["license-docs"] === "object") next["license-docs"] = {
    ...source["license-docs"], soutPdf: await migrate(source["license-docs"].soutPdf),
  };
  for(const section of ["news","projects","events"]){
    if(Array.isArray(source[section]))next[section]=source[section].map(item=>({...item, ...(legacy(item.sourceUrl)?{sourceUrl:""}:{}), ...(legacy(item.externalUrl)?{externalUrl:""}:{})}));
  }
  if(Array.isArray(source.reviews)){
    next.reviews=[];
    for(const item of source.reviews)next.reviews.push({...item,documentUrl:legacy(item.documentUrl)?await migrate(item.documentUrl):item.documentUrl});
  }
  if (JSON.stringify(source) === JSON.stringify(next)) {
    console.log("[licenses] Устаревших ссылок для переноса нет.");
    process.exit(0);
  }
  if (await writeRow(row.version, next)) {
    console.log("[licenses] Обработано файлов: " + uploaded.size);
    process.exit(0);
  }
}
throw new Error("Конфликт версии при переносе лицензий; повторите миграцию.");
