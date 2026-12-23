export const mediaTypes = new Map([
  [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".jfif", "image/jpeg"], [".png", "image/png"],
  [".webp", "image/webp"], [".gif", "image/gif"], [".avif", "image/avif"], [".svg", "image/svg+xml"],
  [".pdf", "application/pdf"], [".mp4", "video/mp4"], [".webm", "video/webm"], [".mov", "video/quicktime"], [".bmp", "image/bmp"],
]);
export type UploadKind = "image" | "video" | "document";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const uploadAccept = (kind: UploadKind) => [...mediaTypes].filter(([,mime]) => kind === "video" ? mime.startsWith("video/") : kind === "document" ? mime.startsWith("image/") || mime === "application/pdf" : mime.startsWith("image/")).map(([ext]) => ext).join(",");
export function mediaSpec(name: string, size: number, kind?: UploadKind) {
  const ext = name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  const contentType = mediaTypes.get(ext);
  if (!contentType || (kind && !uploadAccept(kind).split(",").includes(ext))) throw new Error("Недопустимый формат: " + name);
  if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES) throw new Error("Файл должен быть от 1 байта до 50 МБ: " + name);
  return { ext: ext === ".jfif" ? ".jpg" : ext, contentType };
}
