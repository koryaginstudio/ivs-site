import fs from "node:fs";
import path from "node:path";
import { filesOnDisk } from "./backend";

export function storagePath(section: "admin" | "uploads" | "resumes") {
  const root = process.env.IVS_DATA_DIR?.trim();
  if (root) {
    if (!path.isAbsolute(root)) throw new Error("IVS_DATA_DIR должен быть абсолютным путём");
    const directory = path.join(root, section);
    fs.mkdirSync(directory, { recursive: true });
    return directory;
  }
  if (section === "uploads" && !filesOnDisk()) return path.resolve(process.env.IVS_UPLOADS_DIR?.trim() || "public/uploads");
  const directory = path.resolve(".data", section === "admin" ? "admin" : section);
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}
