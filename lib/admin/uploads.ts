// Локальное хранилище загрузок для админки.
// Сейчас файлы пишутся в public/uploads/… и отдаются сайтом как /uploads/….
// На серверах ИВС тот же контракт: диск рядом с приложением (или IVS_UPLOADS_DIR),
// без облака. Supabase / внешнее object storage сюда не подключаем — задел под их БД + локальные файлы.
import fs from "node:fs";
import path from "node:path";

import { storagePath } from "./storage-path";
import { randomUUID } from "node:crypto";

export const mediaTypes = new Map([
  [".jpg","image/jpeg"], [".jpeg","image/jpeg"], [".png","image/png"], [".webp","image/webp"],
  [".gif","image/gif"], [".avif","image/avif"], [".svg","image/svg+xml"], [".pdf","application/pdf"],
  [".mp4","video/mp4"], [".webm","video/webm"], [".mov","video/quicktime"], [".bmp","image/bmp"],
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

/** Каталог на диске. На сервере ИВС можно задать абсолютный путь через IVS_UPLOADS_DIR. */
export function uploadsRoot() {
  return storagePath("uploads");
}

/** Публичный URL от корня сайта. */
export function uploadsPublicUrl(folder: string, filename: string) {
  return `/uploads/${folder.replace(/^\/+|\/+$/g, "")}/${filename}`;
}

export function canWriteUploads(): boolean {
  try {
    const root = uploadsRoot();
    fs.mkdirSync(root, { recursive: true });
    fs.accessSync(root, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export async function saveUploadFile(file: File, folder: string): Promise<string> {
  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "misc";
  const ext = (path.extname(file.name) || ".bin").toLowerCase().replace(/[^.a-z0-9]/g, "");
  const base = fileSlug(path.basename(file.name, path.extname(file.name)));
  if (process.env.VERCEL || !mediaTypes.has(ext)) throw new Error("Недоступный формат или хранилище");
  const name = `${randomUUID()}-${base}${ext}`;
  const dir = path.join(uploadsRoot(), safeFolder);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, name);
  fs.writeFileSync(target, Buffer.from(await file.arrayBuffer()));
  return uploadsPublicUrl(safeFolder, name);
}
