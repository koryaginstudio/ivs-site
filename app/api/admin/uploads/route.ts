import { currentAdmin } from "@/lib/admin/guard";
import { createUploadLink } from "@/lib/admin/uploads";
import { type UploadKind } from "@/lib/admin/media-policy";

export async function POST(request: Request) {
  if (!await currentAdmin()) return Response.json({ error: "Войдите в административную панель" }, { status: 401 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    if (origin && new URL(origin).host !== host && new URL(origin).host !== new URL(request.url).host) return Response.json({ error: "Недопустимый источник" }, { status: 403 });
    const data = await request.json();
    const kind = data.kind as UploadKind;
    if (!["image", "video", "document"].includes(kind) || typeof data.name !== "string" || typeof data.folder !== "string" || !/^[a-z0-9_-]{1,60}$/i.test(data.folder)) {
      return Response.json({ error: "Некорректные данные файла" }, { status: 400 });
    }
    const link = await createUploadLink(data.name, Number(data.size), data.folder, kind);
    return Response.json(link);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Ошибка загрузки" }, { status: 400 });
  }
}
