import "server-only";
import { getSiteContacts } from "@/lib/site-contacts";
import { getRegistrationEmails } from "@/lib/site-data";
import { readStore } from "./store";
import { publicOrigin, sendMail, type MailAttachment } from "./mail";
import type { OrderRequest, ResumeApplication } from "./submissions";

const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function parseEmails(raw: string) {
  return [...new Set(raw.split(/[\s,;]+/).map((item) => item.trim()).filter((item) => emailAddress.test(item)))];
}

async function storedEmails(key: string) {
  const saved = await readStore<{ emails?: string[] }>(key, { emails: [] });
  return parseEmails((saved.emails ?? []).join(" "));
}

async function contactsEmail() {
  const email = (await getSiteContacts()).email.trim();
  return emailAddress.test(email) ? [email] : [];
}

export async function requestRecipients() {
  const saved = await storedEmails("request-emails");
  return saved.length ? saved : contactsEmail();
}

export async function resumeRecipients(vacancyEmail: string) {
  const extra = await storedEmails("resume-emails");
  const vacancy = emailAddress.test(vacancyEmail.trim()) ? [vacancyEmail.trim()] : [];
  const all = [...new Set([...vacancy, ...extra])];
  return all.length ? all : requestRecipients();
}

export async function registrationRecipients() {
  return (await getRegistrationEmails()).filter((email) => emailAddress.test(email.trim()));
}

const when = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ru-RU");
};

export async function notifyOrderRequest(item: OrderRequest) {
  const to = await requestRecipients();
  if (!to.length) throw new Error("Не указаны адресаты заявки");
  const text = [
    "Поступила новая заявка «Задать вопрос».",
    "Дата: " + when(item.createdAt),
    "Имя: " + item.name,
    "Телефон: " + item.phone,
    "E-mail: " + (item.email || "не указан"),
    "Компания: " + (item.company || "не указана"),
    "Услуга: " + (item.service || "не указана"),
    "Проект: " + (item.project || "не указан"),
    "Комментарий: " + (item.comment || "нет"),
    "Список заявок: " + publicOrigin() + "/admin/requests",
  ].join("\r\n");
  await sendMail({ to, subject: "Новая заявка с сайта ИВС", text });
}

export async function notifyResume(item: ResumeApplication, file?: MailAttachment) {
  const to = await resumeRecipients(item.vacancyEmail);
  if (!to.length) throw new Error("Не указаны адресаты резюме");
  const text = [
    "Поступил отклик на вакансию.",
    "Дата: " + when(item.createdAt),
    "Вакансия: " + item.vacancyTitle,
    "Имя: " + item.name,
    "Телефон: " + item.phone,
    "E-mail: " + item.email,
    "Комментарий: " + (item.comment || "нет"),
    "Файл: " + item.fileName,
    "Список откликов: " + publicOrigin() + "/admin/resumes",
  ].join("\r\n");
  await sendMail({
    to,
    subject: "Отклик на вакансию «" + item.vacancyTitle + "»",
    text,
    attachments: file ? [file] : undefined,
  });
}

export async function sendTestMail() {
  const to = await requestRecipients();
  if (!to.length) throw new Error("Сначала укажите ящики для писем.");
  await sendMail({
    to,
    subject: "Проверочное письмо с сайта ИВС",
    text: "Это проверка почты сайта ИВС. Если письмо дошло, уведомления о заявках могут уходить на эти ящики.",
  });
}
