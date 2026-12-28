import { currentAdmin } from "@/lib/admin/guard";
import { saveLocalUpload } from "@/lib/admin/uploads";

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
    await saveLocalUpload(objectPath, bytes, request.headers.get("content-type") || "");
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Ошибка загрузки" }, { status: 400 });
  }
}
