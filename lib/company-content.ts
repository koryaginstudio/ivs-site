import { cache } from "react";
import reviewSeed from "./reviews-seed.json";
import vacancySeed from "./vacancies-seed.json";
import { readStore } from "./admin/store";

export type Review = { id: string; organization: string; mark: string; author: string; role: string; text: string; logo: string | null; documentUrl: string | null; sortOrder: number };
// Шаблон вакансии для админки (правка 09.12.2026):
// facts — плашки «Опыт / Занятость / График», sections[].view — как показать раздел:
// list — список, cards — плитки (условия), tags — метки (ключевые навыки).
export type VacancyFact = { label: string; value: string };
export type VacancySection = { title: string; items: string[]; view?: "list" | "cards" | "tags" };
export type Vacancy = { id: string; title: string; city: string; phone: string; email: string; summary: string[]; facts?: VacancyFact[]; sections: VacancySection[]; sortOrder: number };

// Одинаковые записи и поля для главной, разделов компании и будущей админки.
async function published<T>(table: string, fallback: T[]): Promise<T[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const db = createClient(url, key, {auth: {persistSession: false, autoRefreshToken: false}});
      const {data, error} = await db.from(table).select("content").eq("is_published", true).order("sort_order");
      if (error) throw error;
      return (data ?? []).map(row => row.content as T);
    } catch (error) {
      console.warn(`[${table}] Используется локальный снимок`, error instanceof Error ? error.message : error);
    }
  }
  // локально — правки из админки (.data/admin/<раздел>.json), иначе снапшот из кода
  return readStore(table, fallback);
}
export const baseReviews = reviewSeed as Review[];
export const baseVacancies = vacancySeed as Vacancy[];
// Новые сверху: sortOrder меньше = новее (письмо 10–11.12.2026)
export const getReviews = cache(async () => {
  const items = await published<Review>("reviews", reviewSeed);
  return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
});
export const getVacancies = cache(() => published<Vacancy>("vacancies", vacancySeed as Vacancy[]));
