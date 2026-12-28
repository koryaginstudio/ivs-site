import { readFile } from "node:fs/promises";
import path from "node:path";
import { mediaTypes } from "@/lib/admin/uploads";
import { storagePath } from "@/lib/admin/storage-path";
import { filesOnDisk } from "@/lib/admin/backend";
import { supabaseAdmin, supabaseConfigured } from "@/lib/admin/supabase";

export async function GET(_: Request, { params }: RouteContext<"/uploads/[folder]/[filename]">) {
  const { folder, filename } = await params;
  const type = mediaTypes.get(path.extname(filename).toLowerCase());
  if (!type || !/^[a-z0-9_-]+$/i.test(folder) || !/^[a-z0-9_-]+\.[a-z0-9]+$/i.test(filename))
    return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(storagePath("uploads"), folder, filename));
    return new Response(new Uint8Array(data), { headers: {
      "Content-Type": type, "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "public, max-age=86400",
    } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (filesOnDisk() || !supabaseConfigured()) return new Response(null, { status: 404 });
  const downloaded = await supabaseAdmin().storage.from("ivs-media").download(`${folder}/${filename}`);
  if (downloaded.error || !downloaded.data) return new Response(null, { status: 404 });
  return new Response(downloaded.data, { headers: {
    "Content-Type": type, "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "Cache-Control": "public, max-age=86400",
  } });
}
