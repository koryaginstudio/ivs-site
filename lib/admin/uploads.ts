// Загрузки админки. При PostgreSQL файлы пишутся на диск, иначе в бакет ivs-media.
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { contentConfigured, filesOnDisk } from "./backend";
import { mediaSpec, mediaTypes, type UploadKind } from "./media-policy";
import { storagePath } from "./storage-path";
import { supabaseAdmin, supabaseConfigured, supabaseUrl } from "./supabase";
import { logServer } from "./server-log";
export { mediaTypes } from "./media-policy";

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
const LOCAL_PATH = /^[a-z0-9_-]+\/[a-z0-9._-]+\.[a-z0-9]+$/i;

export function canWriteUploads(): boolean {
  return contentConfigured();
}

function uploadSpec(name: string, size: number, folder: string, kind?: UploadKind) {
  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "misc";
  const { ext, contentType } = mediaSpec(name, size, kind);
  const base = fileSlug(path.basename(name, path.extname(name)));
  const objectPath = `${safeFolder}/${randomUUID()}-${base}${ext}`;
  const publicUrl = filesOnDisk()
    ? `/uploads/${objectPath}`
    : `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${objectPath}`;
  return { objectPath, contentType, publicUrl };
}

function localFilePath(objectPath: string) {
  if (!LOCAL_PATH.test(objectPath)) throw new Error("Некорректный путь файла");
  const [folder, filename] = objectPath.split("/");
  return path.join(storagePath("uploads"), folder, filename);
}

export async function saveLocalUpload(objectPath: string, bytes: Buffer, contentType: string) {
  if (!filesOnDisk()) throw new Error("Локальное хранилище выключено");
  if (!bytes.length) throw new Error("Пустой файл");
  const ext = path.extname(objectPath).toLowerCase();
  if (!mediaTypes.has(ext)) throw new Error("Недопустимый формат файла");
  if (contentType && mediaTypes.get(ext) && contentType !== mediaTypes.get(ext) && contentType !== "application/octet-stream") {
    // Браузер иногда шлёт общий тип, сам файл проверяем по расширению.
  }
  const target = localFilePath(objectPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
}

export function readLocalUpload(folder: string, filename: string) {
  const file = path.join(storagePath("uploads"), folder, filename);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file);
}

export async function createUploadLink(name: string, size: number, folder: string, kind: UploadKind) {
  if (!contentConfigured()) throw new Error("База не подключена");
  const spec = uploadSpec(name, size, folder, kind);
  if (filesOnDisk()) {
    return {
      uploadUrl: `/api/admin/uploads/file?path=${encodeURIComponent(spec.objectPath)}`,
      publicUrl: spec.publicUrl,
      contentType: spec.contentType,
    };
  }
  if (!supabaseConfigured()) throw new Error("Хранилище недоступно. Проверьте подключение и лимиты.");
  // Файл принимает тот же маршрут, что и локальный диск: браузер не ходит напрямую в Supabase.
  return {
    uploadUrl: `/api/admin/uploads/file?path=${encodeURIComponent(spec.objectPath)}`,
    publicUrl: spec.publicUrl,
    contentType: spec.contentType,
  };
}

export async function saveRemoteUpload(objectPath: string, bytes: Buffer, contentType: string) {
  if (!supabaseConfigured()) throw new Error("Хранилище недоступно. Проверьте подключение и лимиты.");
  if (!LOCAL_PATH.test(objectPath)) throw new Error("Некорректный путь файла");
  if (!bytes.length) throw new Error("Пустой файл");
  const upload = await supabaseAdmin().storage.from(BUCKET).upload(objectPath, bytes, {
    contentType: contentType || "application/octet-stream",
    upsert: false,
  });
  if (upload.error) {
    logServer("error", "uploads", upload.error.message);
    throw new Error("Не получилось сохранить файл в хранилище. Проверьте размер и подключение.");
  }
}

export async function saveUploadFile(file: File, folder: string): Promise<string> {
  if (!contentConfigured()) throw new Error("База не подключена");
  const spec = uploadSpec(file.name, file.size, folder);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (filesOnDisk()) {
    await saveLocalUpload(spec.objectPath, bytes, spec.contentType);
    return spec.publicUrl;
  }
  const upload = await supabaseAdmin().storage.from(BUCKET).upload(spec.objectPath, bytes, {
    contentType: spec.contentType,
    upsert: false,
  });
  if (upload.error) {
    logServer("error", "uploads", upload.error.message);
    throw new Error("Не получилось сохранить файл в хранилище. Проверьте размер и подключение.");
  }
  return spec.publicUrl;
}
