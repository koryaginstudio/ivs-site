import { newsSeed } from "./news-seed";
import { newsContent } from "./news-content";
import { readStore } from "./admin/store";
import { isLegacyLink } from "./legacy-links";

export type NewsKind = "news" | "event";

export type NewsPost = {
  slug: string;
  title: string;
  kind: NewsKind;
  publishedAt: string;
  image: string | null;
  sourceUrl: string;
  excerpt: string;
};

export type NewsArticle = NewsPost & {
  contentHtml: string;
  photos?: string[];
};

export const NEWS_WINDOW_MONTHS = 12;

export function isRecentNews(post: NewsPost, now = new Date()): boolean {
  const border = new Date(now);
  border.setMonth(border.getMonth() - NEWS_WINDOW_MONTHS);
  return new Date(post.publishedAt) >= border;
}

export const onlyRecentNews = (items: NewsPost[], now = new Date()) => items.filter((item) => isRecentNews(item, now));

const sortByDate = (items: NewsPost[]) =>
  [...items].sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));

/** Исходный снимок только для одноразового переноса в пустую базу. Сайт его не читает. */
export const baseNewsArticles: NewsArticle[] = newsSeed.map((post) => ({ ...post, contentHtml: newsContent[post.slug]?.contentHtml ?? "" }));

const localArticles = async (): Promise<NewsArticle[]> => (await readStore<NewsArticle[]>("news", [])).map(item=>({...item,sourceUrl:isLegacyLink(item.sourceUrl)?"":item.sourceUrl}));
const localNews = async (): Promise<NewsPost[]> => (await localArticles()).map(({ contentHtml: _content, ...post }) => post);

export async function getLatestNews(limit = 3): Promise<NewsPost[]> {
  const safeLimit = Math.max(1, Math.min(limit, 100));
  return sortByDate(await localNews()).slice(0, safeLimit);
}

const orderBySlugs = (pool: NewsPost[], slugs: string[]): NewsPost[] =>
  slugs.map((slug) => pool.find((n) => n.slug === slug)).filter((n): n is NewsPost => !!n);

export async function getFeaturedNews(slugs: string[]): Promise<NewsPost[]> {
  return orderBySlugs(await localNews(), slugs);
}

export async function getNewsBySlug(slug: string): Promise<NewsArticle | null> {
  return (await localArticles()).find((item) => item.slug === slug) ?? null;
}

export { formatNewsDate, kindLabel, newsItemHref } from "./news-format";
