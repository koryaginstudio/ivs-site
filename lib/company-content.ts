import { cache } from "react";
import reviewSeed from "./reviews-seed.json";
import reviewScans from "./review-scans.json";
import vacancySeed from "./vacancies-seed.json";
import type { License } from "@/components/licenses-data";
import { readStore } from "./admin/store";
import { isLegacyLink } from "./legacy-links";
import { htmlToPlainLines } from "./rich-text";

const copiedScans = reviewScans as Record<string, string>;

function publicReviewScan(url: string | null) {
  if (!url) return null;
  if (copiedScans[url]) return copiedScans[url];
  return isLegacyLink(url) ? null : url;
}

export type Review = { id: string; organization: string; mark: string; author: string; role: string; text: string; logo: string | null; documentUrl: string | null; sortOrder: number };
export type VacancyFact = { label: string; value: string };
export type VacancySection = { title: string; items: string[]; view?: "list" | "cards" | "tags" };
export type Vacancy = { id: string; title: string; city: string; phone: string; email: string; summary: string[]; facts?: VacancyFact[]; sections: VacancySection[]; sortOrder: number };

export const baseReviews = reviewSeed as Review[];
export const baseVacancies = vacancySeed as Vacancy[];

export const getReviews = cache(async () => {
  const items = await readStore<Review[]>("reviews", []);
  return items.map(item => ({...item, text: htmlToPlainLines(item.text), documentUrl: publicReviewScan(item.documentUrl)})).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
});
export const getVacancies = cache(async () => readStore<Vacancy[]>("vacancies", []));

export type { License };

export const getLicenses = cache(async () => (await readStore<License[]>("licenses", [])).map(item=>({...item,image:isLegacyLink(item.image)?null:item.image,thumb:isLegacyLink(item.thumb)?null:item.thumb})));
export const getSoutPdf = cache(async () => {
  const value=(await readStore<{soutPdf?:string|null}>("license-docs",{soutPdf:null})).soutPdf || null;
  return isLegacyLink(value)?null:value;
});
