import { saveEventRegistration, submissionsReady } from "@/lib/admin/submissions";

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
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim();
  const company = String(body.company ?? "").trim();
  const position = String(body.position ?? "").trim();
  const eventSlug = String(body.eventSlug ?? "").trim();
  const eventTitle = String(body.eventTitle ?? "").trim();
  if (!name || digits(phone).length !== 11 || !email || !company || !position || !eventSlug) {
    return Response.json({ ok: false, error: "Заполните обязательные поля регистрации." }, { status: 400 });
  }
  if (!body.consent) {
    return Response.json({ ok: false, error: "Нужно согласие на обработку персональных данных." }, { status: 400 });
  }
  try {
    await saveEventRegistration({
      eventSlug,
      eventTitle: eventTitle || eventSlug,
      name,
      phone,
      email,
      company,
      position,
      comment: String(body.comment ?? ""),
    });
  } catch (error) {
    console.error("[registrations] запись не сохранилась:", error);
    return Response.json({ ok: false, error: "Не получилось сохранить регистрацию. Попробуйте позже или позвоните нам." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
