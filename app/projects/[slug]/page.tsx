import { CoverPhoto } from "@/components/CoverPhoto";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Projects } from "@/components/Projects";
import { getProjects } from "@/lib/projects";
import { getIndustryGroups } from "@/lib/site-data";
import s from "../projects.module.css";

type Props = { params: Promise<{ slug: string }> };

async function findProject(params: Props["params"]) {
  const [{ slug }, projects] = await Promise.all([params, getProjects()]);
  return projects.find((project) => project.slug === slug);
}

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findProject(params);
  return project ? { title: project.title + " — ЗАО «ИВС-Сети»" } : {};
}

export default async function ProjectPage({ params }: Props) {
  const project = await findProject(params);
  if (!project) notFound();
  const group = (await getIndustryGroups()).find((item) => project.industryId != null && item.industryIds.includes(project.industryId));
  const task = (project.description ?? "").trim();
  const solution = (project.solution ?? "").trim();
  const result = (project.result ?? "").trim();
  const sections = [
    { title: "Задача", text: task },
    { title: "Решение", text: solution },
    { title: "Результат", text: result },
  ].filter((section) => section.text);

  return (
    <>
      <Header />
      <main>
        <article className={s.page}>
          <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
            <Link href="/">Главная</Link><span aria-hidden="true">/</span>
            <Link href="/projects/">Опыт</Link><span aria-hidden="true">/</span>
            <span aria-current="page">{project.title}</span>
          </nav>
          {/* Карточка кейса: Задача / Решение / Результат (письмо 10–11.12.2026) */}
          <header className={s.caseHead}>
            {group && <span className={s.caseEyebrow}>{group.label}</span>}
            <h1>{project.title}</h1>
          </header>
          <div className={s.case}>
            <figure className={s.caseMedia}>
              {project.image ? <CoverPhoto src={project.image} alt="" size="half" loading="eager" /> : <span className={s.caseMediaEmpty} aria-hidden="true" />}
            </figure>
            <div className={s.caseBody}>
              {sections.length ? (
                sections.map((section) => (
                  <section key={section.title} className={s.caseSection}>
                    <h2>{section.title}</h2>
                    {/<\w+/.test(section.text) ? (
                      <div className={s.caseHtml} dangerouslySetInnerHTML={{ __html: section.text }} />
                    ) : (
                      section.text.split(/\n\s*\n/).map((text) => (
                        <p key={text}>{text}</p>
                      ))
                    )}
                  </section>
                ))
              ) : (
                <p>Подробности проекта уточняйте у специалистов ЗАО «ИВС-Сети».</p>
              )}
              <dl className={s.caseFacts}>
                {group && <div><dt>Направление</dt><dd>{group.label}</dd></div>}
                {project.industry && <div><dt>Отрасль</dt><dd>{project.industry}</dd></div>}
                <div><dt>Исполнитель</dt><dd>ЗАО «ИВС-Сети»</dd></div>
              </dl>
              <div className={s.caseActions}>
                <Link href={`/order/?project=${encodeURIComponent(project.title)}`} className={s.caseButton}>Обсудить похожий проект</Link>
                <Link href="/projects/" className={s.caseBack}>← Все проекты</Link>
              </div>
            </div>
          </div>
          {project.photos?.length ? (
            <ul className={s.caseGallery} aria-label="Фотографии проекта">
              {project.photos.map((src) => (
                <li key={src}><ResponsivePhoto src={src} alt="" size="card" /></li>
              ))}
            </ul>
          ) : null}
        </article>
        <Projects title="Актуальные проекты" />
        <ContactsBlock title="Наши специалисты ответят на ваши вопросы" />
      </main>
      <Footer />
    </>
  );
}
