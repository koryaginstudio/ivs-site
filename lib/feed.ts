import { getEvents } from "@/lib/site-data";
import { getLatestNews, onlyRecentNews, type NewsPost } from "@/lib/news";

// Общая лента «Новости и мероприятия» (письмо 10–11.12.2026): один раздел, одна страница.

export async function getCombinedFeed(limit = 100): Promise<NewsPost[]> {
  const [news, events] = await Promise.all([getLatestNews(limit), getEvents()]);
  const fromEvents: NewsPost[] = events.map((event) => ({
    slug: event.slug,
    title: event.title,
    kind: "event" as const,
    publishedAt: event.date,
    image: event.cover || null,
    sourceUrl: event.sourceUrl,
    excerpt: event.about?.[0] ?? event.format ?? "",
  }));
  const merged = [...fromEvents, ...news.filter(item => item.kind !== "event")];
  // новости могут уже иметь kind=event — не дублируем по slug
  const unique = merged.filter((item, index) => merged.findIndex((other) => other.slug === item.slug) === index);
  return onlyRecentNews(unique).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1)).slice(0, limit);
}
