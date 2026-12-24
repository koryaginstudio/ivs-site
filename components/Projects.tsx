import { Reveal } from "./Reveal";
import { getProjects } from "@/lib/projects";
import { getIndustryGroups } from "@/lib/site-data";
import { projectsCatalogHref } from "@/components/ivs-content";
import type { SiteButton } from "@/lib/site-copy-defaults";
import { SectionHead } from "./SectionHead";
import { ProjectsBrowser } from "./ProjectsBrowser";
import s from "../app/home.module.css";

// Опыт: карточки с фото 1:1 и переключатель групп отраслей (шкала лет убрана 24.11.2026).
// Данные - из слоя lib/projects (Supabase, пока - локальный снапшот каталога ivs-corp.ru).
function showcaseOrder(projects: Awaited<ReturnType<typeof getProjects>>) {
  return projects
    .map((project, index) => ({ project, index }))
    .sort((a, b) => {
      const featured = Number(Boolean(b.project.featured)) - Number(Boolean(a.project.featured));
      if (featured) return featured;
      const year = (b.project.year ?? 0) - (a.project.year ?? 0);
      if (year) return year;
      return a.index - b.index;
    })
    .map((item) => item.project);
}

export async function Projects({ title = "Опыт", allLabel = "Все проекты", buttons }: { title?: string; allLabel?: string; buttons?: SiteButton[] }) {
  const projects = await getProjects();
  const industries = await getIndustryGroups();
  // На главной все проекты: сначала избранные, затем остальные от новых лет к старым.
  const showcase = showcaseOrder(projects);
  if (!showcase.length) return null;

  return (
    <Reveal as="section" className={s.section} ariaLabel="Опыт">
      <SectionHead title={title} linkHref={projectsCatalogHref} linkLabel={allLabel} buttons={buttons} />
      <ProjectsBrowser projects={showcase} industries={industries} />
    </Reveal>
  );
}
