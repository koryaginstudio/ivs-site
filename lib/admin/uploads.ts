// Локальное хранилище загрузок для админки.
// Сейчас файлы пишутся в public/uploads/… и отдаются сайтом как /uploads/….
// На серверах ИВС тот же контракт: диск рядом с приложением (или IVS_UPLOADS_DIR),
// без облака. Supabase / внешнее object storage сюда не подключаем — задел под их БД + локальные файлы.
import fs from "node:fs";
import path from "node:path";

const DEFAULT_DIR = path.join(process.cwd(), "public", "uploads");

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
  const custom = process.env.IVS_UPLOADS_DIR?.trim();
  return custom ? path.resolve(custom) : DEFAULT_DIR;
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
  const name = `${Date.now()}-${base}${ext}`;
  const dir = path.join(uploadsRoot(), safeFolder);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, name);
  fs.writeFileSync(target, Buffer.from(await file.arrayBuffer()));
  return uploadsPublicUrl(safeFolder, name);
}
