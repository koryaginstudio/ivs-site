// Заявки с сайта и регистрации на мероприятия хранятся в той же таблице ivs_content в Supabase.
import "server-only";
import { randomUUID } from "node:crypto";
import { readStore, writeStore } from "./store";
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

export type EventRegistration = {
  id: string;
  createdAt: string;
  eventSlug: string;
  eventTitle: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  position: string;
  comment: string;
};

const ORDER_KEY = "order-requests";
const EVENT_KEY = "event-registrations";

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
  const items = await readStore<OrderRequest[]>(ORDER_KEY, []);
  await writeStore(ORDER_KEY, [item, ...items]);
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
    phone: clip(input.phone, 32),
    email: clip(input.email, 160),
    company: clip(input.company, 200),
    position: clip(input.position, 160),
    comment: clip(input.comment, 2000),
  };
  const items = await readStore<EventRegistration[]>(EVENT_KEY, []);
  await writeStore(EVENT_KEY, [item, ...items]);
  return item;
}

export async function listOrderRequests() {
  return readStore<OrderRequest[]>(ORDER_KEY, []);
}

export async function deleteOrderRequest(id: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const items = await readStore<OrderRequest[]>(ORDER_KEY, []);
  await writeStore(ORDER_KEY, items.filter((item) => item.id !== id));
}

export async function listEventRegistrations(eventSlug: string) {
  const items = await readStore<EventRegistration[]>(EVENT_KEY, []);
  return items.filter((item) => item.eventSlug === eventSlug);
}

export async function deleteEventRegistration(id: string, eventSlug: string) {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  const items = await readStore<EventRegistration[]>(EVENT_KEY, []);
  await writeStore(EVENT_KEY, items.filter((item) => !(item.id === id && item.eventSlug === eventSlug)));
}
