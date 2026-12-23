import type { IvsEvent } from "../components/events-data";

/** Records created by older admin builds may live in the news collection. */
export function eventFromRecord(item: Record<string, unknown>): IvsEvent {
  const string = (value: unknown) => typeof value === "string" ? value : "";
  const paragraphs = (value: unknown) => Array.isArray(value) ? value.filter((line): line is string => typeof line === "string" && Boolean(line.trim())) : [];
  const about = paragraphs(item.about);
  const html = string(item.aboutHtml || item.contentHtml);
  const description = about.length ? about : html.replace(/<\/p>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").split("\n").map(line => line.trim()).filter(Boolean);
  return {
    ...item,
    slug: string(item.slug),
    title: string(item.title),
    date: string(item.date || item.publishedAt).slice(0, 10),
    cover: string(item.cover || item.image) || "/ivs-mark-backing.svg",
    category: string(item.category),
    format: string(item.format),
    partners: string(item.partners),
    sourceUrl: string(item.sourceUrl),
    externalUrl: string(item.externalUrl).trim() || undefined,
    about: description,
    photos: paragraphs(item.photos),
    program: Array.isArray(item.program) ? item.program.filter(row => row && typeof row === "object" && typeof row.title === "string" && typeof row.time === "string").map(row => ({ time: row.time, title: row.title, speakers: paragraphs(row.speakers) })) : [],
    registrationEmails: paragraphs(item.registrationEmails),
  };
}
