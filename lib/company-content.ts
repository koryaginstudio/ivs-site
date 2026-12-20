import { cache } from "react";
import reviewSeed from "./reviews-seed.json";
import vacancySeed from "./vacancies-seed.json";
import { licenses as licenseSeed, soutPdf as soutPdfSeed, type License } from "@/components/licenses-data";
import { hasStoreKey, readStore, writeStore } from "./admin/store";
import { supabaseConfigured } from "./admin/supabase";

export type Review = { id: string; organization: string; mark: string; author: string; role: string; text: string; logo: string | null; documentUrl: string | null; sortOrder: number };
export type VacancyFact = { label: string; value: string };
export type VacancySection = { title: string; items: string[]; view?: "list" | "cards" | "tags" };
export type Vacancy = { id: string; title: string; city: string; phone: string; email: string; summary: string[]; facts?: VacancyFact[]; sections: VacancySection[]; sortOrder: number };

export const baseReviews = reviewSeed as Review[];
export const baseVacancies = vacancySeed as Vacancy[];

export const getReviews = cache(async () => {
  const items = await readStore<Review[]>("reviews", []);
  return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
});
export const getVacancies = cache(async () => readStore<Vacancy[]>("vacancies", []));

export type { License };

async function ensureLicenses() {
  if (!supabaseConfigured()) return;
  if (!(await hasStoreKey("licenses"))) {
    try {
      await writeStore("licenses", licenseSeed);
    } catch (error) {
      console.error("[licenses] не удалось записать исходный список:", error);
    }
  }
  if (!(await hasStoreKey("license-docs"))) {
    try {
      await writeStore("license-docs", { soutPdf: soutPdfSeed });
    } catch (error) {
      console.error("[licenses] не удалось записать PDF СОУТ:", error);
    }
  }
}

export const getLicenses = cache(async () => {
  await ensureLicenses();
  return readStore<License[]>("licenses", []);
});

export const getSoutPdf = cache(async () => {
  await ensureLicenses();
  return (await readStore<{ soutPdf?: string | null }>("license-docs", { soutPdf: null })).soutPdf || null;
});
