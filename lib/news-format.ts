import type { NewsKind, NewsPost } from "./news";

const dateFmt = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const formatNewsDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "Дата уточняется" : dateFmt.format(date);
};
export const newsItemHref = (slug: string, kind: NewsKind = "news") =>
  kind === "event" ? `/info/events/${slug}/` : `/info/news/${slug}/`;
export const feedItemHref = (item: Pick<NewsPost, "slug" | "kind">) => newsItemHref(item.slug, item.kind);

export const kindLabel: Record<NewsKind, string> = {
  news: "Новость",
  event: "Мероприятие",
};
