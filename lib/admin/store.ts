// Локальное хранилище админки: по JSON-файлу на раздел в .data/admin/ (папка не в git).
// Пока файла нет, сайт показывает данные из кода; после первого сохранения в админке —
// содержимое файла. На сервере Яковлева этот слой заменяется на БД с тем же интерфейсом.
import fs from "node:fs";
import path from "node:path";

import { storagePath } from "./storage-path";
const adminDir = () => storagePath("admin");
const file = (key: string) => path.join(adminDir(), `${key.replace(/[^a-z0-9-]/gi, "")}.json`);

export function readStore<T>(key: string, fallback: T): T {
  const target = file(key);
  try {
    return JSON.parse(fs.readFileSync(target, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return fallback;
  }
}

export function hasStore(key: string): boolean {
  return fs.existsSync(file(key));
}

export function writeStore(key: string, value: unknown) {
  if (process.env.VERCEL) throw new Error("Vercel: только просмотр");
  fs.mkdirSync(adminDir(), { recursive: true });
  const target = file(key);
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf8");
  fs.renameSync(tmp, target);
}

export function resetStore(key: string) {
  fs.rmSync(file(key), { force: true });
}
