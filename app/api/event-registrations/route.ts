import { saveEventRegistration, submissionsReady } from "@/lib/admin/submissions";

import { findEventBySlug } from "@/lib/site-data";
import { notifyRegistration } from "@/lib/admin/registration-mail";
import { errorText, logServer } from "@/lib/admin/server-log";

const digits = (value: string) => value.replace(/\D/g, "");

export async function POST(request: Request) {
  if (!submissionsReady()) {
    return Response.json({ ok: false, error: "Не получилось сохранить регистрацию. Попробуйте позже или позвоните нам." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Некорректные данные формы." }, { status: 400 });
  }
  if (String(body.website ?? "").trim()) return Response.json({ ok: true });
  const lastName = String(body.lastName ?? "").trim();
  const firstName = String(body.firstName ?? "").trim();
  const middleName = String(body.middleName ?? "").trim();
  const name = [lastName, firstName, middleName].filter(Boolean).join(" ");
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim();
  const company = String(body.company ?? "").trim();
  const position = String(body.position ?? "").trim();
  const eventSlug = String(body.eventSlug ?? "").trim();

  if (!lastName || !firstName || digits(phone).length !== 11 || !email || !company || !position || !eventSlug) {
    return Response.json({ ok: false, error: "Заполните обязательные поля регистрации." }, { status: 400 });
  }
  if (!body.consent) {
    return Response.json({ ok: false, error: "Нужно согласие на обработку персональных данных." }, { status: 400 });
  }
  try {
    const event = await findEventBySlug(eventSlug);
    if (!event) return Response.json({ ok: false, error: "Мероприятие не найдено." }, { status: 404 });
    const registration = await saveEventRegistration({
      eventSlug,
      eventTitle: event.title,
      name,
      lastName,
      firstName,
      middleName,
      phone,
      email,
      company,
      position,
      comment: String(body.comment ?? ""),
    });
    try { await notifyRegistration(event, registration); }
    catch (error) { logServer("error", "registrations", "уведомление не отправлено: " + errorText(error)); }
  } catch (error) {
    logServer("error", "registrations", "запись не сохранилась: " + errorText(error));
    return Response.json({ ok: false, error: "Не получилось сохранить регистрацию. Попробуйте позже или позвоните нам." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
