import { redirect } from "next/navigation";

// Мероприятия влиты в общую ленту «Новости и мероприятия» (письмо 10–11.12.2026).
// Карточки мероприятий по-прежнему открываются по /info/events/[slug]/.
export default function EventsPage() {
  redirect("/info/news/");
}
