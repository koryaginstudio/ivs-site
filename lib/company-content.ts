import { cache } from "react";
import reviewSeed from "./reviews-seed.json";
import vacancySeed from "./vacancies-seed.json";
import { readStore } from "./admin/store";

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
