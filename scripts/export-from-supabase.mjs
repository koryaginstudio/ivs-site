// Выгрузка текущих данных Supabase для переноса на PostgreSQL ИВС.
// Ключи не печатает. Результат кладёт в dumps/supabase, этот каталог в git не попадает.
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = path.resolve(root, process.argv[2] || "dumps/supabase");
const url = process.env.IVS_SUPABASE_URL?.trim();
const key = process.env.IVS_SUPABASE_SECRET_KEY?.trim();
if (!url || !key) {
  console.error("Задайте IVS_SUPABASE_URL и IVS_SUPABASE_SECRET_KEY.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function rewrite(value) {
  if (typeof value === "string") {
    const marker = "/storage/v1/object/public/ivs-media/";
    const index = value.indexOf(marker);
    if (index >= 0) return "/uploads/" + value.slice(index + marker.length);
    return value;
  }
  if (Array.isArray(value)) return value.map(rewrite);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, rewrite(item)]));
  }
  return value;
}

async function listAll(bucket, prefix = "") {
  const items = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 100, offset });
    if (error) throw new Error("Не удалось прочитать хранилище " + bucket + ": " + error.message);
    if (!data?.length) break;
    for (const item of data) {
      const next = prefix ? prefix + "/" + item.name : item.name;
      if (item.id) items.push(next);
      else items.push(...await listAll(bucket, next));
    }
    if (data.length < 100) break;
    offset += data.length;
  }
  return items;
}

async function downloadBucket(bucket, dest) {
  const files = await listAll(bucket);
  for (const objectPath of files) {
    const { data, error } = await db.storage.from(bucket).download(objectPath);
    if (error || !data) throw new Error("Не скачался файл " + bucket + "/" + objectPath);
    const target = path.join(dest, objectPath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(await data.arrayBuffer()));
  }
  return files.length;
}

const content = await db.from("ivs_content").select("version,data").eq("id", 1).maybeSingle();
if (content.error || !content.data) {
  console.error("Не удалось прочитать ivs_content.");
  process.exit(1);
}
const directory = await db.from("ivs_admin_directory").select("version,data").eq("id", 1).maybeSingle();
if (directory.error || !directory.data) {
  console.error("Не удалось прочитать ivs_admin_directory.");
  process.exit(1);
}

const directoryData = directory.data.data && typeof directory.data.data === "object" ? directory.data.data : {};
await mkdir(path.join(outDir, "uploads"), { recursive: true });
await mkdir(path.join(outDir, "resumes"), { recursive: true });
await writeFile(path.join(outDir, "content.json"), JSON.stringify({
  version: content.data.version ?? 0,
  data: rewrite(content.data.data ?? {}),
}, null, 2));
await writeFile(path.join(outDir, "directory.json"), JSON.stringify({
  version: directory.data.version ?? 0,
  data: {
    users: Array.isArray(directoryData.users) ? directoryData.users : [],
    sessions: [],
    attempts: {},
  },
}, null, 2));

const mediaCount = await downloadBucket("ivs-media", path.join(outDir, "uploads"));
let resumeCount = 0;
try {
  resumeCount = await downloadBucket("ivs-resumes", path.join(outDir, "resumes"));
} catch (error) {
  console.log("Бакет резюме пуст или ещё не создан.");
}

console.log("Выгрузка готова:", outDir);
console.log("Файлов ivs-media:", mediaCount);
console.log("Файлов резюме:", resumeCount);
