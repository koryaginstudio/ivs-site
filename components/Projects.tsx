import { Reveal } from "./Reveal";
import { getProjects } from "@/lib/projects";
import { getCompetencyFilters, getIndustryGroups } from "@/lib/site-data";
import { projectsCatalogHref } from "@/components/ivs-content";
import type { SiteButton } from "@/lib/site-copy-defaults";
import { SectionHead } from "./SectionHead";
import { ProjectsBrowser } from "./ProjectsBrowser";
import s from "../app/home.module.css";

// Опыт: карточки с фото 1:1 и фильтры по отрасли и компетенции.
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

type Labels = {
  industry?: string;
  allIndustries?: string;
  competency?: string;
  allCompetencies?: string;
};

export async function Projects({ title = "Опыт", allLabel = "Все проекты", buttons, labels }: { title?: string; allLabel?: string; buttons?: SiteButton[]; labels?: Labels }) {
  const [projects, industries, competencies] = await Promise.all([getProjects(), getIndustryGroups(), getCompetencyFilters()]);
  // На главной все проекты: сначала избранные, затем остальные от новых лет к старым.
  const showcase = showcaseOrder(projects);
  if (!showcase.length) return null;

  return (
    <Reveal as="section" className={s.section} ariaLabel="Опыт">
      <SectionHead title={title} linkHref={projectsCatalogHref} linkLabel={allLabel} buttons={buttons} />
      <ProjectsBrowser projects={showcase} industries={industries} competencies={competencies} labels={labels} />
    </Reveal>
  );
}
