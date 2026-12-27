// Explicit, idempotent release migration. Run before switching the domain. No credentials printed.
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const url = process.env.IVS_SUPABASE_URL?.trim();
const key = process.env.IVS_SUPABASE_SECRET_KEY?.trim();
if (!url || !key) {
  throw new Error("Укажите IVS_SUPABASE_URL и IVS_SUPABASE_SECRET_KEY");
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = db.storage.from("ivs-media");
const uploaded = new Map();
const legacy = value => { try { const u=new URL(value); return /^https?:$/.test(u.protocol)&&/^(www\.)?ivs-corp\.ru$/i.test(u.hostname); }catch{return false;} };
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function migrate(path) {
  if(typeof path!=="string")return path;
  const local=/^\/licenses\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|pdf)$/i.test(path);
  const remote=legacy(path);
  if(!local&&!remote)return path;
  if(uploaded.has(path))return uploaded.get(path);
  const name=local?path.split("/").pop():decodeURIComponent(new URL(path).pathname.split("/").pop());
  if(!/\.(?:jpg|jpeg|png|pdf)$/i.test(name))throw new Error("Неизвестный формат документа: "+name);
  let bytes;
  if(local)bytes=await readFile(fileURLToPath(new URL("../public/licenses/"+name,import.meta.url)));
  else {
    const u=new URL(path);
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
  const result = await db.from("ivs_content").update({ data: next, version: Number(row.version)+1 })
    .eq("id",1).eq("version",row.version).select("version");
  if (result.error) throw new Error("Не удалось сохранить миграцию лицензий");
  if (result.data?.length) {
    console.log("[licenses] Обработано файлов: " + uploaded.size);
    process.exit(0);
  }
}
throw new Error("Конфликт версии при переносе лицензий; повторите миграцию.");
