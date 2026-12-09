import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Projects } from "@/components/Projects";
import { getProjects } from "@/lib/projects";
import { industryGroupOf } from "@/lib/project-filters";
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
  const group = industryGroupOf(project.industryId);
  const paragraphs = (project.description ?? "").split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean);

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
          {/* Карточка кейса: фото и описание рядом, факты и действие — справа (правка 09.12.2026) */}
          <header className={s.caseHead}>
            {group && <span className={s.caseEyebrow}>{group.label}</span>}
            <h1>{project.title}</h1>
          </header>
          <div className={s.case}>
            <figure className={s.caseMedia}>
              {project.image ? <img src={project.image} alt="" /> : <span className={s.caseMediaEmpty} aria-hidden="true" />}
            </figure>
            <div className={s.caseBody}>
              <h2>О проекте</h2>
              {paragraphs.length ? paragraphs.map((text) => <p key={text}>{text}</p>) : <p>Подробности проекта уточняйте у специалистов ЗАО «ИВС-Сети».</p>}
              <dl className={s.caseFacts}>
                {group && <div><dt>Направление</dt><dd>{group.label}</dd></div>}
                {project.industry && <div><dt>Отрасль</dt><dd>{project.industry}</dd></div>}
                <div><dt>Исполнитель</dt><dd>ЗАО «ИВС-Сети»</dd></div>
              </dl>
              <div className={s.caseActions}>
                <a href="#contacts" className={s.caseButton}>Обсудить похожий проект</a>
                <Link href="/projects/" className={s.caseBack}>← Все проекты</Link>
              </div>
            </div>
          </div>
        </article>
        <Projects title="Актуальные проекты" />
        <ContactsBlock title="Наши специалисты ответят на ваши вопросы" />
      </main>
      <Footer />
    </>
  );
}
