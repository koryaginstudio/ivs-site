import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadsRoot, mediaTypes } from "@/lib/admin/uploads";

// Файлы, добавленные после next build, отсутствуют в списке статических ресурсов.
export async function GET(_: Request, { params }: RouteContext<"/uploads/[folder]/[filename]">) {
  const { folder, filename } = await params;
  const type = mediaTypes.get(path.extname(filename).toLowerCase());
  if (!type || !/^[a-z0-9_-]+$/i.test(folder) || !/^[a-z0-9_-]+\.[a-z0-9]+$/i.test(filename))
    return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(uploadsRoot(), folder, filename));
    return new Response(new Uint8Array(data), { headers: {
      "Content-Type": type, "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "public, max-age=86400",
    } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response(null, { status: 404 });
    throw error;
  }
}
