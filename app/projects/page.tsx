import type { Metadata } from "next";
import Link from "next/link";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ProjectsCatalog } from "@/components/ProjectsCatalog";
import { getProjects } from "@/lib/projects";
import { getCompetencyFilters, getIndustryGroups } from "@/lib/site-data";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { PendingBlock } from "@/components/PendingBlock";
import s from "./projects.module.css";

export const metadata: Metadata = {
  title: "Опыт — ЗАО «ИВС-Сети»",
  description: "Опыт ЗАО «ИВС-Сети»: реализованные проекты с фильтрами по отраслям и компетенциям.",
};

export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [projects, params, industries, competencyFilters, page] = await Promise.all([getProjects(), searchParams, getIndustryGroups(), getCompetencyFilters(), getSitePage("projects")]);
  const head = page?.blocks.find((block) => block.id === "head");

  return (
    <>
      <Header />
      <main className={s.page}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{fieldValue(head, "title", "Опыт")}</span>
        </nav>

        <header className={s.head}>
          <h1>{fieldValue(head, "title", "Опыт")}</h1>
          <p>{fieldValue(head, "text", "Благодаря нашему опыту вы сократите бюджет на 10-30% по сравнению с разработчиками, которые будут разбираться на вашем проекте.")}</p>
        </header>

        <ProjectsCatalog
          competencyFilters={competencyFilters}
          projects={projects}
          industries={industries}
          initialFilters={{
            industries: first(params.industries) ?? "all",
            competencies: first(params.competencies) ?? "all",
            page: first(params.PAGEN_1) ?? "1",
          }}
          labels={{
            industry: fieldValue(head, "industry", "Отрасль"),
            allIndustries: fieldValue(head, "allIndustries", "Все отрасли"),
            competency: fieldValue(head, "competency", "Компетенция"),
            allCompetencies: fieldValue(head, "allCompetencies", "Все компетенции"),
            found: fieldValue(head, "found", "Найдено:"),
            reset: fieldValue(head, "reset", "Сбросить фильтры"),
            emptyTitle: fieldValue(head, "emptyTitle", "Проекты не найдены"),
            emptyText: fieldValue(head, "emptyText", "Попробуйте изменить сочетание фильтров или посмотреть весь каталог."),
            showAll: fieldValue(head, "showAll", "Показать все проекты"),
          }}
        />
        {page?.blocks.filter((block) => block.kind === "pending").map((block) => <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />)}
      </main>
      <ContactsBlock title={fieldValue(head, "contacts", "Наши специалисты ответят на ваши вопросы")} />
      <Footer />
    </>
  );
}
