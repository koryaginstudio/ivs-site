import { getVacancies } from "@/lib/company-content";
import { notifyResume } from "@/lib/admin/notify";
import { deleteResumeFile, saveResumeFile } from "@/lib/admin/resume-files";
import { saveResumeApplication, submissionsReady } from "@/lib/admin/submissions";
import { errorText, logServer } from "@/lib/admin/server-log";

const digits = (value: string) => value.replace(/\D/g, "");
const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export const maxDuration = 30;

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host || new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!submissionsReady()) {
    return Response.json({ ok: false, error: "Не получилось отправить резюме. Попробуйте позже или позвоните нам." }, { status: 503 });
  }
  if (!sameOrigin(request)) return Response.json({ ok: false, error: "Недопустимый источник." }, { status: 403 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "Некорректные данные формы." }, { status: 400 });
  }
  if (String(form.get("website") ?? "").trim()) return Response.json({ ok: true });
  const vacancyId = String(form.get("vacancyId") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const comment = String(form.get("comment") ?? "").trim();
  const file = form.get("file");
  if (!vacancyId || !name || digits(phone).length !== 11 || !emailAddress.test(email)) {
    return Response.json({ ok: false, error: "Укажите имя, телефон и электронную почту." }, { status: 400 });
  }
  if (form.get("consent") !== "on" && form.get("consent") !== "true") {
    return Response.json({ ok: false, error: "Нужно согласие на обработку персональных данных." }, { status: 400 });
  }
  if (!(file instanceof File) || !file.size) {
    return Response.json({ ok: false, error: "Прикрепите файл резюме." }, { status: 400 });
  }
  try {
    const vacancy = (await getVacancies()).find((item) => item.id === vacancyId);
    if (!vacancy) return Response.json({ ok: false, error: "Вакансия не найдена." }, { status: 404 });
    const stored = await saveResumeFile(file);
    try {
      const saved = await saveResumeApplication({
        vacancyId: vacancy.id,
        vacancyTitle: vacancy.title,
        vacancyEmail: vacancy.email,
        name,
        phone,
        email,
        comment,
        fileName: stored.fileName,
        filePath: stored.objectPath,
        contentType: stored.contentType,
      });
      try {
        await notifyResume(saved, { filename: stored.fileName, contentType: stored.contentType, bytes: stored.bytes });
      } catch (error) {
        logServer("error", "resumes", "уведомление не отправлено: " + errorText(error));
      }
    } catch (error) {
      await deleteResumeFile(stored.objectPath).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    logServer("error", "resumes", "отклик не сохранился: " + errorText(error));
    if (/PDF|DOC|10 МБ|резюме/.test(message)) return Response.json({ ok: false, error: message }, { status: 400 });
    return Response.json({ ok: false, error: "Не получилось отправить резюме. Попробуйте позже или позвоните нам." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
