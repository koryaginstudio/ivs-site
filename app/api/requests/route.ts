import { saveOrderRequest, submissionsReady } from "@/lib/admin/submissions";
import { notifyOrderRequest } from "@/lib/admin/notify";
import { errorText, logServer } from "@/lib/admin/server-log";

const digits = (value: string) => value.replace(/\D/g, "");

export async function POST(request: Request) {
  if (!submissionsReady()) {
    return Response.json({ ok: false, error: "Не получилось сохранить заявку. Попробуйте позже или позвоните нам." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Некорректные данные формы." }, { status: 400 });
  }
  if (String(body.website ?? "").trim()) return Response.json({ ok: true });
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  if (!name || digits(phone).length !== 11) {
    return Response.json({ ok: false, error: "Укажите имя и телефон полностью." }, { status: 400 });
  }
  if (!body.consent) {
    return Response.json({ ok: false, error: "Нужно согласие на обработку персональных данных." }, { status: 400 });
  }
  try {
    const saved = await saveOrderRequest({
      name,
      phone,
      email: String(body.email ?? ""),
      company: String(body.company ?? ""),
      comment: String(body.comment ?? ""),
      service: String(body.service ?? ""),
      project: String(body.project ?? ""),
    });
    try { await notifyOrderRequest(saved); }
    catch (error) { logServer("error", "requests", "уведомление не отправлено: " + errorText(error)); }
  } catch (error) {
    logServer("error", "requests", "заявка не сохранилась: " + errorText(error));
    return Response.json({ ok: false, error: "Не получилось сохранить заявку. Попробуйте позже или позвоните нам." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
