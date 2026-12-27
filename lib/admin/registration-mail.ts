import "server-only";
import { getRegistrationEmails } from "@/lib/site-data";
import type { IvsEvent } from "@/components/events-data";
import type { EventRegistration } from "./submissions";
import { publicOrigin, sendMail } from "./mail";

// Registration is already committed; email failure never rolls back the registration.
export async function notifyRegistration(event: IvsEvent, registration: EventRegistration) {
  const recipients = [...new Set((await getRegistrationEmails(event)).map((email) => email.trim()).filter(Boolean))];
  if (!recipients.length) throw new Error("Не указаны адресаты регистрации");
  const path = "/admin/news/" + Buffer.from(event.slug, "utf8").toString("base64url") + "#registrations";
  const body = [
    "Поступила новая регистрация на мероприятие: " + event.title,
    "Дата регистрации: " + registration.createdAt,
    "Список участников и выгрузка Excel: " + publicOrigin() + path,
    "Персональные данные доступны только в административной панели.",
  ].join("\r\n");
  await sendMail({ to: recipients, subject: "Новая регистрация на мероприятие ИВС", text: body });
}
