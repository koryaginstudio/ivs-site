import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { storagePath } from "@/lib/admin/storage-path";
import { filesOnDisk } from "@/lib/admin/backend";
import { supabaseAdmin, supabaseConfigured } from "@/lib/admin/supabase";

export type ImageSize = { width: number; height: number };

function pngSize(buf: Buffer): ImageSize | null {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(buf: Buffer): ImageSize | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) return null;
    const marker = buf[offset + 1];
    const length = buf.readUInt16BE(offset + 2);
    if (length < 2) return null;
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function webpSize(buf: Buffer): ImageSize | null {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (kind === "VP8 " && buf.length >= 30) return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8L" && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

export function imageSizeFromBuffer(buf: Buffer): ImageSize | null {
  return pngSize(buf) ?? jpegSize(buf) ?? webpSize(buf);
}

async function readUpload(src: string): Promise<Buffer | null> {
  const match = src.match(/^\/uploads\/([a-z0-9_-]+)\/([a-z0-9._-]+)$/i);
  if (!match) return null;
  const [, folder, filename] = match;
  try {
    return await readFile(path.join(storagePath("uploads"), folder, filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (filesOnDisk() || !supabaseConfigured()) return null;
  const downloaded = await supabaseAdmin().storage.from("ivs-media").download(`${folder}/${filename}`);
  if (downloaded.error || !downloaded.data) return null;
  return Buffer.from(await downloaded.data.arrayBuffer());
}

export async function readImageSize(src: string | null | undefined): Promise<ImageSize | null> {
  if (!src) return null;
  try {
    const buf = src.startsWith("/uploads/") ? await readUpload(src) : src.startsWith("/") ? await readFile(path.join(process.cwd(), "public", src)) : null;
    return buf ? imageSizeFromBuffer(buf) : null;
  } catch {
    return null;
  }
}

export function isNarrowImage(size: ImageSize | null) {
  return Boolean(size && size.width > 0 && size.height > 0 && size.width / size.height < 1.45);
}
