import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { nav, orderHref } from "@/components/ivs-content";
import { servicePages, type ServiceBlock } from "@/components/service-pages-data";
import { DIRECTION_ICONS, SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactsBlock } from "@/components/ContactsBlock";
import { getProjects } from "@/lib/projects";
import serviceProjects from "@/lib/service-projects.json";
import styles from "./services.module.css";

export const revalidate = 300;

// Связь компетенций с проектами сохранена, но пока не показывается: заказчик просил убрать
// переходы к проектам (24.11.2026) и оставить возможность включить их позже.
const SHOW_SERVICE_PROJECTS = false;

const serviceNav = nav.find((item) => item.kind === "mega");
const sectionLabel = serviceNav?.label ?? "Компетенции";
const groups = serviceNav?.kind === "mega" ? serviceNav.groups : [];
type Props = { params: Promise<{ slug?: string[] }> };

function resolve(slug?: string[]) {
  const href = "/services/" + (slug?.length ? slug.join("/") + "/" : "");
  const group = groups.find((group) => href === group.href || group.items.some((item) => item.href === href));
  const item = group?.items.find((item) => item.href === href);
  return { href, group, item, title: item?.label ?? group?.label ?? sectionLabel };
}

export function generateStaticParams() {
  return [
    { slug: [] },
    ...groups.flatMap((group) => [group, ...group.items].map((item) => ({ slug: item.href.split("/").filter(Boolean).slice(1) }))),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: resolve((await params).slug).title + " — ЗАО «ИВС-Сети»" };
}

// Описание со старого сайта: подряд идущие пункты собираются в один список.
function Description({ blocks }: { blocks: ServiceBlock[] }) {
  const out: React.ReactNode[] = [];
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === "ul" || block.type === "ol") {
      const items: string[] = [];
      while (index < blocks.length && blocks[index].type === block.type) items.push(blocks[index++].text);
      index--;
      const List = block.type;
      out.push(<List key={index}>{items.map((text) => <li key={text}>{text}</li>)}</List>);
    } else if (block.type === "h") {
      out.push(<h2 key={index}>{block.text}</h2>);
    } else {
      out.push(<p key={index}>{block.text}</p>);
    }
  }
  return <div className={styles.description}>{out}</div>;
}

export default async function ServicePage({ params }: Props) {
  const slug = (await params).slug;
  const { href, group, item, title } = resolve(slug);
  if (slug?.length && !group) notFound();
  const description = servicePages[href];

  const mapping = serviceProjects as Record<string, string[]>;
  const selectedSlugs = item ? mapping[href] ?? [] : group ? group.items.flatMap((entry) => mapping[entry.href] ?? []) : [];
  const selected = new Set(selectedSlugs);
  const projects = SHOW_SERVICE_PROJECTS && (item || group) ? (await getProjects()).filter((project) => selected.has(project.slug)) : [];

  return (
    <>
      <Header />
      <main className={styles.page}>
        <nav className={styles.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span>/</span>
          {group ? <Link href="/services/">{sectionLabel}</Link> : <span>{sectionLabel}</span>}
          {group && <><span>/</span>{item ? <Link href={group.href}>{group.label}</Link> : <span>{group.label}</span>}</>}
          {item && <><span>/</span><span aria-current="page">{item.label}</span></>}
        </nav>
        <h1>{title}</h1>

        {!group ? (
          <div className={styles.directions}>
            {groups.map((entry, index) => (
              <article key={entry.href}>
                <span className={styles.icon}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {DIRECTION_ICONS[SERVICE_GROUP_ICONS[index]]}
                  </svg>
                </span>
                <h2><Link href={entry.href}>{entry.label}</Link></h2>
                <ul>{entry.items.map((sub) => <li key={sub.href}><Link href={sub.href}>{sub.label}</Link></li>)}</ul>
                <Link href={orderHref(entry.label)} className={styles.orderSmall}>Заказать услугу ↗︎</Link>
              </article>
            ))}
          </div>
        ) : (
          <div className={item ? styles.layout : styles.layoutGroup}>
            {item ? (
            <aside className={styles.question}>
              <span className={styles.icon} aria-hidden="true">
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
                  <path d="m8 10 3 3 5-5" />
                </svg>
              </span>
              <h2>Наши специалисты ответят на любой интересующий вопрос по услуге</h2>
              <a href="#contacts" className={styles.outline}>Задать вопрос</a>
            </aside>
            ) : (
              // Направление: фото слева (1/3), состав справа (2/3). Пока фото нет — заглушка (правка 09.12.2026)
              <figure className={styles.photo} aria-label={`Фото направления «${title}» — скоро`}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" />
                </svg>
                <figcaption>Фото направления</figcaption>
              </figure>
            )}
            <div className={styles.content}>
              {item && (
                <section className={styles.order} aria-label="Заказать услугу">
                  <p>Оформите заявку на услугу, мы свяжемся с вами в ближайшее время и ответим на все интересующие вопросы.</p>
                  <Link href={orderHref(title)} className={styles.button}>Заказать услугу ↗︎</Link>
                </section>
              )}

              {!item && (
                <section aria-label="Состав направления">
                  <h2>Что входит в направление</h2>
                  <ul className={styles.subtypes}>
                    {group.items.map((sub) => (
                      <li key={sub.href}><Link href={sub.href}>{sub.label}<span aria-hidden="true">↗︎</span></Link></li>
                    ))}
                  </ul>
                </section>
              )}

              {item && (description ? (
                <Description blocks={description} />
              ) : (
                <div className={styles.description}>
                  <p>
                    Услуга входит в направление «{group.label}». Состав и сроки работ специалисты ЗАО «ИВС-Сети»
                    подберут под вашу задачу — оставьте заявку или позвоните нам.
                  </p>
                  <h2>Другие услуги направления</h2>
                  <ul>
                    {group.items.filter((sub) => sub.href !== href).map((sub) => (
                      <li key={sub.href}><Link href={sub.href}>{sub.label}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}

              {SHOW_SERVICE_PROJECTS && projects.length > 0 && (
                <section aria-label="Реализованные проекты">
                  <h2>Реализованные проекты</h2>
                  <div className={styles.projects}>
                    {projects.map((project) => (
                      <Link key={project.slug} href={`/projects/${project.slug}/`} className={styles.project}>
                        {project.image && <img src={project.image} alt="" loading="lazy" />}
                        <h3>{project.title}</h3>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
              <Link href={item ? group.href : "/services/"} className={styles.back}>← Назад к списку</Link>
            </div>
          </div>
        )}
      </main>
      <ContactsBlock title="Наши специалисты ответят на ваши вопросы" />
      <Footer />
    </>
  );
}
