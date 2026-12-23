// Загрузки админки. Файлы хранятся в бакете ivs-media в Supabase и отдаются по публичной ссылке.
import "server-only";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { supabaseAdmin, supabaseConfigured, supabaseUrl } from "./supabase";

import { mediaSpec, type UploadKind } from "./media-policy";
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

export function canWriteUploads(): boolean {
  return supabaseConfigured();
}

function uploadSpec(name: string, size: number, folder: string, kind?: UploadKind) {
  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "misc";
  const { ext, contentType } = mediaSpec(name, size, kind);
  const base = fileSlug(path.basename(name, path.extname(name)));
  const objectPath = `${safeFolder}/${randomUUID()}-${base}${ext}`;
  return { objectPath, contentType, publicUrl: `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${objectPath}` };
}

export async function createUploadLink(name: string, size: number, folder: string, kind: UploadKind) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const spec = uploadSpec(name, size, folder, kind);
  const { data, error } = await supabaseAdmin().storage.from(BUCKET).createSignedUploadUrl(spec.objectPath, { upsert: false });
  if (error || !data?.signedUrl) {
    console.error("[uploads] Не удалось создать ссылку", error?.message);
    throw new Error("Хранилище недоступно. Проверьте подключение и лимиты.");
  }
  return { uploadUrl: data.signedUrl, publicUrl: spec.publicUrl, contentType: spec.contentType };
}

export async function saveUploadFile(file: File, folder: string): Promise<string> {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const spec = uploadSpec(file.name, file.size, folder);
  const bytes = Buffer.from(await file.arrayBuffer());
  const upload = await supabaseAdmin().storage.from(BUCKET).upload(spec.objectPath, bytes, {
    contentType: spec.contentType,
    upsert: false,
  });
  if (upload.error) {
    console.error("[uploads]", upload.error.message);
    throw new Error("Не получилось сохранить файл в хранилище. Проверьте размер и подключение.");
  }
  return spec.publicUrl;
}
