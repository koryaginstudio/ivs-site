import type { MetadataRoute } from "next";
import { getLicenses } from "@/lib/company-content";
import { getProjects } from "@/lib/projects";
import { getEvents, getNav, getPartners } from "@/lib/site-data";
import { getLatestNews } from "@/lib/news";
import { siteOrigin } from "@/lib/indexing";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, news, nav, partners, events, licenses] = await Promise.all([getProjects(), getLatestNews(100), getNav(), getPartners(), getEvents(), getLicenses()]);
  const urls = new Set(["/", "/policy", "/agreement", "/cookie", "/order"]);
  const add = (href: string) => {
    if (/^\/(?:company|services|projects|info\/(?:events|news)|contacts)(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(href)) {
      urls.add(href.replace(/\/$/, ""));
    }
  };
  for (const item of nav) {
    add(item.href);
    if (item.kind === "menu") item.items.forEach(link => add(link.href));
    if (item.kind === "mega") for (const group of item.groups) {
      add(group.href);
      group.items.forEach(link => add(link.href));
    }
  }
  licenses.forEach(item => add("/company/licenses/" + encodeURIComponent(item.id)));
  partners.forEach(item => add("/company/partners/" + item.slug));
  events.filter(item => !item.externalUrl).forEach(item => add("/info/events/" + item.slug));
  projects.forEach(item => add("/projects/" + item.slug));
  news.filter(item => item.kind === "news").forEach(item => add("/info/news/" + item.slug));
  return Array.from(urls, path => ({ url: siteOrigin() + path }));
}
