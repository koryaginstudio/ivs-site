import { currentAdmin } from "@/lib/admin/guard";
import { filesOnDisk } from "@/lib/admin/backend";
import { saveLocalUpload, saveRemoteUpload } from "@/lib/admin/uploads";
import { errorText, logServer } from "@/lib/admin/server-log";

export async function PUT(request: Request) {
  if (!await currentAdmin()) return Response.json({ error: "Войдите в административную панель" }, { status: 401 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    if (origin && new URL(origin).host !== host && new URL(origin).host !== new URL(request.url).host) {
      return Response.json({ error: "Недопустимый источник" }, { status: 403 });
    }
    const objectPath = new URL(request.url).searchParams.get("path") || "";
    const bytes = Buffer.from(await request.arrayBuffer());
    const contentType = request.headers.get("content-type") || "";
    if (filesOnDisk()) await saveLocalUpload(objectPath, bytes, contentType);
    else await saveRemoteUpload(objectPath, bytes, contentType);
    return Response.json({ ok: true });
  } catch (error) {
    logServer("error", "uploads", "загрузка не удалась: " + errorText(error));
    return Response.json({ error: error instanceof Error ? error.message : "Ошибка загрузки" }, { status: 400 });
  }
}
