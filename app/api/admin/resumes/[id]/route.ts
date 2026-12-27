import { currentAdmin } from "@/lib/admin/guard";
import { readResumeFile } from "@/lib/admin/resume-files";
import { findResumeApplication } from "@/lib/admin/submissions";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return new Response("Нужна авторизация", { status: 401 });
  const { id } = await context.params;
  const item = await findResumeApplication(id);
  if (!item) return new Response("Файл не найден", { status: 404 });
  try {
    const bytes = await readResumeFile(item.filePath);
    const filename = item.fileName.replace(/["\r\n]/g, "") || "resume";
    return new Response(bytes, {
      headers: {
        "Content-Type": item.contentType || "application/octet-stream",
        "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(filename),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Файл не найден", { status: 404 });
  }
}
