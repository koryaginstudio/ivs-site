// Заявки с сайта и регистрации на мероприятия хранятся в той же таблице ivs_content в Supabase.
import "server-only";
import { randomUUID } from "node:crypto";
import { readStore, updateStore } from "./store";
import { supabaseConfigured } from "./supabase";

export type OrderRequest = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  comment: string;
  service: string;
  project: string;
};

export type ResumeApplication = {
  id: string;
  createdAt: string;
  vacancyId: string;
  vacancyTitle: string;
  vacancyEmail: string;
  name: string;
  phone: string;
  email: string;
  comment: string;
  fileName: string;
  filePath: string;
  contentType: string;
};

export type EventRegistration = {
  id: string;
  createdAt: string;
  eventSlug: string;
  eventTitle: string;
  name: string;
  lastName?: string;
  firstName?: string;
  middleName?: string;
  phone: string;
  email: string;
  company: string;
  position: string;
  comment: string;
};

export function registrationName(item: Pick<EventRegistration, "name" | "lastName" | "firstName" | "middleName">) {
  const parts = [item.lastName, item.firstName, item.middleName].map((part) => String(part ?? "").trim()).filter(Boolean);
  return parts.length ? parts.join(" ") : item.name;
}

const ORDER_KEY = "order-requests";
const EVENT_KEY = "event-registrations";
const RESUME_KEY = "resume-applications";

const clip = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

export function submissionsReady() {
  return supabaseConfigured();
}

export async function saveOrderRequest(input: Omit<OrderRequest, "id" | "createdAt">) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const item: OrderRequest = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    name: clip(input.name, 120),
    phone: clip(input.phone, 32),
    email: clip(input.email, 160),
    company: clip(input.company, 200),
    comment: clip(input.comment, 2000),
    service: clip(input.service, 200),
    project: clip(input.project, 300),
  };
  await updateStore<OrderRequest[]>(ORDER_KEY, [], items => [item, ...items]);
  return item;
}

export async function saveResumeApplication(input: Omit<ResumeApplication, "id" | "createdAt">) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const item: ResumeApplication = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    vacancyId: clip(input.vacancyId, 80),
    vacancyTitle: clip(input.vacancyTitle, 200),
    vacancyEmail: clip(input.vacancyEmail, 160),
    name: clip(input.name, 120),
    phone: clip(input.phone, 32),
    email: clip(input.email, 160),
    comment: clip(input.comment, 2000),
    fileName: clip(input.fileName, 160),
    filePath: clip(input.filePath, 80),
    contentType: clip(input.contentType, 120),
  };
  await updateStore<ResumeApplication[]>(RESUME_KEY, [], items => [item, ...items]);
  return item;
}

export async function saveEventRegistration(input: Omit<EventRegistration, "id" | "createdAt">) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const item: EventRegistration = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    eventSlug: clip(input.eventSlug, 120),
    eventTitle: clip(input.eventTitle, 300),
    name: clip(input.name, 160),
    lastName: clip(input.lastName, 80),
    firstName: clip(input.firstName, 80),
    middleName: clip(input.middleName, 80),
    phone: clip(input.phone, 32),
    email: clip(input.email, 160),
    company: clip(input.company, 200),
    position: clip(input.position, 160),
    comment: clip(input.comment, 2000),
  };
  await updateStore<EventRegistration[]>(EVENT_KEY, [], items => [item, ...items]);
  return item;
}

export async function listOrderRequests() {
  return readStore<OrderRequest[]>(ORDER_KEY, []);
}

export async function deleteOrderRequest(id: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  await updateStore<OrderRequest[]>(ORDER_KEY, [], items => items.filter(item => item.id !== id));
}

export async function listResumeApplications() {
  return readStore<ResumeApplication[]>(RESUME_KEY, []);
}

export async function findResumeApplication(id: string) {
  return (await listResumeApplications()).find((item) => item.id === id) ?? null;
}

export async function deleteResumeApplication(id: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  await updateStore<ResumeApplication[]>(RESUME_KEY, [], items => items.filter(item => item.id !== id));
}

export async function listEventRegistrations(eventSlug: string) {
  const items = await readStore<EventRegistration[]>(EVENT_KEY, []);
  return items.filter((item) => item.eventSlug === eventSlug);
}

export async function deleteEventRegistration(id: string, eventSlug: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  await updateStore<EventRegistration[]>(EVENT_KEY, [], items => items.filter(item => !(item.id === id && item.eventSlug === eventSlug)));
}
