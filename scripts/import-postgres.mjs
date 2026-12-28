// Перенос выгрузки dumps/supabase в PostgreSQL и каталог файлов.
import { cp, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = fileURLToPath(new URL("../", import.meta.url));
const dumpDir = path.resolve(root, process.argv[2] || "dumps/supabase");
const databaseUrl = process.env.IVS_DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error("Задайте IVS_DATABASE_URL.");
  process.exit(1);
}

const dataRoot = process.env.IVS_DATA_DIR?.trim() || path.resolve(root, ".data");
if (process.env.IVS_DATA_DIR?.trim() && !path.isAbsolute(dataRoot)) {
  console.error("IVS_DATA_DIR должен быть абсолютным путём.");
  process.exit(1);
}

const schema = await readFile(path.join(root, "postgres/schema.sql"), "utf8");
const content = JSON.parse(await readFile(path.join(dumpDir, "content.json"), "utf8"));
const directory = JSON.parse(await readFile(path.join(dumpDir, "directory.json"), "utf8"));

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();
try {
  await client.query(schema);
  await client.query("update ivs_content set version = $1, data = $2::jsonb where id = 1", [
    Number(content.version ?? 0),
    JSON.stringify(content.data ?? {}),
  ]);
  await client.query("update ivs_admin_directory set version = $1, data = $2::jsonb where id = 1", [
    Number(directory.version ?? 0),
    JSON.stringify(directory.data ?? { users: [], sessions: [], attempts: {} }),
  ]);
} finally {
  await client.end();
}

await mkdir(path.join(dataRoot, "uploads"), { recursive: true });
await mkdir(path.join(dataRoot, "resumes"), { recursive: true });
await cp(path.join(dumpDir, "uploads"), path.join(dataRoot, "uploads"), { recursive: true, force: true });
try {
  await cp(path.join(dumpDir, "resumes"), path.join(dataRoot, "resumes"), { recursive: true, force: true });
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

console.log("Данные записаны в PostgreSQL.");
console.log("Файлы скопированы в", dataRoot);
