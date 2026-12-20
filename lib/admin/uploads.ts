// Загрузки админки. Файлы хранятся в бакете ivs-media в Supabase и отдаются по публичной ссылке.
import "server-only";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { supabaseAdmin, supabaseConfigured, supabaseUrl } from "./supabase";

export const mediaTypes = new Map([
  [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".png", "image/png"], [".webp", "image/webp"],
  [".gif", "image/gif"], [".avif", "image/avif"], [".svg", "image/svg+xml"], [".pdf", "application/pdf"],
  [".mp4", "video/mp4"], [".webm", "video/webm"], [".mov", "video/quicktime"], [".bmp", "image/bmp"],
]);

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

function fileSlug(text: string) {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file";
}

const BUCKET = "ivs-media";

export function canWriteUploads(): boolean {
  return supabaseConfigured();
}

export async function saveUploadFile(file: File, folder: string): Promise<string> {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "misc";
  const ext = (path.extname(file.name) || ".bin").toLowerCase().replace(/[^.a-z0-9]/g, "");
  if (!mediaTypes.has(ext)) throw new Error("Недоступный формат файла");
  const base = fileSlug(path.basename(file.name, path.extname(file.name)));
  const name = `${randomUUID()}-${base}${ext}`;
  const objectPath = `${safeFolder}/${name}`;
  const db = supabaseAdmin();
  const bytes = Buffer.from(await file.arrayBuffer());
  const upload = await db.storage.from(BUCKET).upload(objectPath, bytes, {
    contentType: mediaTypes.get(ext),
    upsert: false,
  });
  if (upload.error) throw new Error("Не получилось сохранить файл в Supabase");
  return `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${objectPath}`;
}
