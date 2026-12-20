import fs from "node:fs";
import path from "node:path";

export function storagePath(section: "admin" | "uploads") {
  const root = process.env.IVS_DATA_DIR?.trim();
  if (root) {
    if (!path.isAbsolute(root)) throw new Error("IVS_DATA_DIR должен быть абсолютным путём");
    const directory = path.join(root, section);
    if (!fs.statSync(directory).isDirectory()) throw new Error("Проверьте подключение IVS_DATA_DIR");
    return directory;
  }
  if (section === "uploads") return path.resolve(process.env.IVS_UPLOADS_DIR?.trim() || "public/uploads");
  return path.resolve(".data/admin");
}
