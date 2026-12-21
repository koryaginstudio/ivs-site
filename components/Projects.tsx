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
export async function Projects({ title = "Опыт", allLabel = "Все проекты", buttons }: { title?: string; allLabel?: string; buttons?: SiteButton[] }) {
  const projects = await getProjects();
  const industries = await getIndustryGroups();
  // На главной — только избранные; если никто не отмечен, показываем как раньше.
  const featured = projects.filter((project) => project.featured);
  const showcase = featured.length ? featured : projects;
  if (!showcase.length) return null;

  return (
    <Reveal as="section" className={s.section} ariaLabel="Опыт">
      <SectionHead title={title} linkHref={projectsCatalogHref} linkLabel={allLabel} buttons={buttons} />
      <ProjectsBrowser projects={showcase} industries={industries} />
    </Reveal>
  );
}
