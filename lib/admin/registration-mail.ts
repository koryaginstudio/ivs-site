import "server-only";
import { spawn } from "node:child_process";
import { getRegistrationEmails } from "@/lib/site-data";
import type { IvsEvent } from "@/components/events-data";
import type { EventRegistration } from "./submissions";

const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

// Optional local sendmail-compatible relay. No credentials in the client or repository.
// Registration is already committed; email failure never rolls back the registration.
export async function notifyRegistration(event: IvsEvent, registration: EventRegistration) {
  const executable = process.env.IVS_SENDMAIL_PATH?.trim();
  const from = process.env.IVS_REGISTRATION_FROM?.trim();
  if (!executable || !from) return;
  if (!executable.startsWith("/") || !emailAddress.test(from)) throw new Error("Некорректная настройка почтового транспорта");
  const recipients = [...new Set((await getRegistrationEmails(event)).map(email => email.trim()).filter(email => emailAddress.test(email)))];
  if (!recipients.length) throw new Error("Не указаны адресаты регистрации");
  const subject = "=?UTF-8?B?" + Buffer.from("Новая регистрация на мероприятие ИВС").toString("base64") + "?=";
  const path = "/admin/news/" + Buffer.from(event.slug, "utf8").toString("base64url") + "#registrations";
  const origin = process.env.IVS_PUBLIC_ORIGIN?.trim().replace(/\/$/, "") || "";
  const body = [
    "Поступила новая регистрация на мероприятие: " + event.title,
    "Дата регистрации: " + registration.createdAt,
    "Список участников и выгрузка Excel: " + origin + path,
    "Персональные данные доступны только в административной панели.",
  ].join("\r\n");
  const message = ["From: " + from, "To: " + recipients.join(", "), "Subject: " + subject, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", Buffer.from(body).toString("base64").match(/.{1,76}/g)?.join("\r\n") || "", ""].join("\r\n");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, ["-t", "-oi"], { stdio: ["pipe", "ignore", "ignore"] });
    const timer = setTimeout(() => { child.kill(); reject(new Error("Почтовый сервер не ответил")); }, 8000);
    child.once("error", err => { clearTimeout(timer); reject(err); });
    child.stdin.on("error", err => { clearTimeout(timer); reject(err); });
    child.once("close", code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error("Почтовый сервер отклонил сообщение")); });
    child.stdin.end(message);
  });
}
