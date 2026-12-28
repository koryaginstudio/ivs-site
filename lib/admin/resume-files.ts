import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { contentConfigured, filesOnDisk } from "./backend";
import { storagePath } from "./storage-path";
import { supabaseAdmin, supabaseConfigured } from "./supabase";

const BUCKET = "ivs-resumes";
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = new Map([
  [".pdf", "application/pdf"],
  [".doc", "application/msword"],
  [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
]);

export function resumeAccept() {
  return [...TYPES.keys()].join(",");
}

function extension(name: string) {
  return name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
}

function looksLike(ext: string, bytes: Buffer) {
  if (ext === ".pdf") return bytes.subarray(0, 5).toString() === "%PDF-";
  if (ext === ".doc") return bytes.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (ext === ".docx") return bytes[0] === 0x50 && bytes[1] === 0x4b;
  return false;
}

function localResumePath(objectPath: string) {
  if (!/^[a-z0-9-]+\.(?:pdf|doc|docx)$/i.test(objectPath)) throw new Error("Файл не найден");
  return path.join(storagePath("resumes"), objectPath);
}

async function ensureBucket() {
  const storage = supabaseAdmin().storage;
  const existing = await storage.getBucket(BUCKET);
  if (existing.data) return;
  const created = await storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX_BYTES });
  if (created.error && !/already exists/i.test(created.error.message)) {
    throw new Error("Не получилось подготовить хранилище резюме");
  }
}

export async function saveResumeFile(file: File) {
  if (!contentConfigured()) throw new Error("База не подключена");
  const ext = extension(file.name);
  const contentType = TYPES.get(ext);
  if (!contentType) throw new Error("Прикрепите резюме в формате PDF, DOC или DOCX.");
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > MAX_BYTES) throw new Error("Файл резюме должен быть до 10 МБ.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!looksLike(ext, bytes)) throw new Error("Файл не похож на резюме. Прикрепите PDF, DOC или DOCX.");
  const objectPath = randomUUID() + ext;
  if (filesOnDisk()) {
    fs.writeFileSync(localResumePath(objectPath), bytes);
    return { objectPath, contentType, fileName: file.name.slice(0, 160), bytes };
  }
  if (!supabaseConfigured()) throw new Error("Не получилось сохранить файл резюме.");
  await ensureBucket();
  const uploaded = await supabaseAdmin().storage.from(BUCKET).upload(objectPath, bytes, { contentType, upsert: false });
  if (uploaded.error) throw new Error("Не получилось сохранить файл резюме.");
  return { objectPath, contentType, fileName: file.name.slice(0, 160), bytes };
}

export async function readResumeFile(objectPath: string) {
  if (!/^[a-z0-9-]+\.(?:pdf|doc|docx)$/i.test(objectPath)) throw new Error("Файл не найден");
  if (filesOnDisk()) {
    const file = localResumePath(objectPath);
    if (!fs.existsSync(file)) throw new Error("Файл не найден");
    return fs.readFileSync(file);
  }
  const downloaded = await supabaseAdmin().storage.from(BUCKET).download(objectPath);
  if (downloaded.error || !downloaded.data) throw new Error("Файл не найден");
  return Buffer.from(await downloaded.data.arrayBuffer());
}

export async function deleteResumeFile(objectPath: string) {
  if (!/^[a-z0-9-]+\.(?:pdf|doc|docx)$/i.test(objectPath)) return;
  if (filesOnDisk()) {
    fs.rmSync(localResumePath(objectPath), { force: true });
    return;
  }
  await supabaseAdmin().storage.from(BUCKET).remove([objectPath]);
}
