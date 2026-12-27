import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { nav, orderHref } from "@/components/ivs-content";
import type { ServiceBlock } from "@/components/service-pages-data";
import { DIRECTION_ICONS } from "@/components/direction-icons";
import { getNav, getServiceGroups, getServicePage } from "@/lib/site-data";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { stripPresentation } from "@/lib/rich-text";
import { applyMenuLabels } from "@/lib/site-menu";
import { PendingBlock } from "@/components/PendingBlock";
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
// Состав направлений — из админки; статически заранее собираются только исходные страницы,
// новые услуги из админки открываются на лету.
type Props = { params: Promise<{ slug?: string[] }> };

async function resolve(slug?: string[]) {
  const href = "/services/" + (slug?.length ? slug.join("/") + "/" : "");
  const groups = await getServiceGroups();
  const group = groups.find((group) => href === group.href || group.items.some((item) => item.href === href));
  const item = group?.items.find((item) => item.href === href);
  return { href, group, item, title: item?.label ?? group?.label ?? sectionLabel, groups };
}

export async function generateStaticParams() {
  const groups = await getServiceGroups();
  return [
    { slug: [] },
    ...groups.flatMap((group) => [group, ...group.items].map((item) => ({ slug: item.href.split("/").filter(Boolean).slice(1) }))),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await resolve((await params).slug)).title + " — ЗАО «ИВС-Сети»" };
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
  const { href, group, item, title, groups } = await resolve(slug);
  if (slug?.length && !group) notFound();
  const { blocks: description, html: descriptionHtml, photo } = await getServicePage(href);
  const [servicesCopy, shared, rawNav] = await Promise.all([getSitePage("services"), getSitePage("shared"), getNav()]);
  const head = servicesCopy?.blocks.find((block) => block.id === "head");
  const askLabel = fieldValue(head, "ask", "Задать вопрос");
  const menuLabel = applyMenuLabels(rawNav, shared?.blocks.find((block) => block.kind === "header")).find((item) => item.kind === "mega")?.label ?? sectionLabel;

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
          {group ? <Link href="/services/">{menuLabel}</Link> : <span>{menuLabel}</span>}
          {group && <><span>/</span>{item ? <Link href={group.href}>{group.label}</Link> : <span>{group.label}</span>}</>}
          {item && <><span>/</span><span aria-current="page">{item.label}</span></>}
        </nav>
        <h1>{title}</h1>

        {!group ? (
          <div className={styles.directions}>
            {groups.map((entry) => (
              <article key={entry.href}>
                <span className={styles.icon}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {DIRECTION_ICONS[entry.icon] ?? DIRECTION_ICONS.box}
                  </svg>
                </span>
                <h2><Link href={entry.href}>{entry.label}</Link></h2>
                <ul>{entry.items.map((sub) => <li key={sub.href}><Link href={sub.href}>{sub.label}</Link></li>)}</ul>
                <Link href={orderHref(entry.label)} className={styles.orderSmall}>{askLabel} ↗︎</Link>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.layoutGroup}>
            {/* Направление и услуга: фото слева (1/3), содержимое справа (2/3). Пока фото нет — заглушка (правка 09.12.2026) */}
            {photo ? (
              <figure className={`${styles.photo} ${styles.photoReal}`}>
                <img src={photo} alt={title} />
              </figure>
            ) : (
              <figure className={styles.photo} aria-label={`Фото направления «${title}» — скоро`}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" />
                </svg>
                <figcaption>{fieldValue(head, "photo", "Фото направления")}</figcaption>
              </figure>
            )}
            <div className={styles.content}>
              {!item && (descriptionHtml || description) && (
                <div style={{ marginBottom: 40 }}>
                  {descriptionHtml ? <div className={styles.description} dangerouslySetInnerHTML={{ __html: stripPresentation(descriptionHtml) }} /> : description && <Description blocks={description} />}
                </div>
              )}
              {!item && (
                <section aria-label="Состав направления">
                  <h2>{fieldValue(head, "includes", "Что входит в направление")}</h2>
                  <ul className={styles.subtypes}>
                    {group.items.map((sub) => (
                      <li key={sub.href}><Link href={sub.href}>{sub.label}<span aria-hidden="true">↗︎</span></Link></li>
                    ))}
                  </ul>
                </section>
              )}

              {item && (
                <>
                  {descriptionHtml ? (
                    <div className={styles.description} dangerouslySetInnerHTML={{ __html: stripPresentation(descriptionHtml) }} />
                  ) : description ? (
                    <Description blocks={description} />
                  ) : (
                    <div className={styles.description}>
                      <p className={styles.lead}>
                        {fieldValue(head, "fallback", "Услуга входит в направление «{направление}». Состав и сроки работ специалисты ЗАО «ИВС-Сети» подберут под вашу задачу — оставьте заявку или позвоните нам.").replace("{направление}", group.label)}
                      </p>
                    </div>
                  )}
                  <section className={styles.cta} aria-label={fieldValue(head, "ctaButton", "Задать вопрос")}>
                    <div>
                      <h2>{fieldValue(head, "ctaTitle", "Обсудим вашу задачу")}</h2>
                      <p>{fieldValue(head, "ctaText", "Оставьте заявку — свяжемся в ближайшее время и ответим на вопросы.")}</p>
                    </div>
                    <Link href={orderHref(title)} className={styles.button}>{fieldValue(head, "ctaButton", "Задать вопрос")}</Link>
                  </section>
                  {group.items.length > 1 && (
                    <section aria-label={fieldValue(head, "other", "Другие услуги направления")}>
                      <h2>{fieldValue(head, "other", "Другие услуги направления")}</h2>
                      <ul className={styles.subtypes}>
                        {group.items.filter((sub) => sub.href !== href).map((sub) => (
                          <li key={sub.href}><Link href={sub.href}>{sub.label}<span aria-hidden="true">↗︎</span></Link></li>
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}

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
              <Link href={item ? group.href : "/services/"} className={styles.back}>{fieldValue(head, "back", "← Назад к списку")}</Link>
            </div>
          </div>
        )}
      </main>
      {servicesCopy?.blocks.filter((block) => block.kind === "pending").map((block) => <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />)}
      <ContactsBlock title={fieldValue(head, "contacts", "Наши специалисты ответят на ваши вопросы")} />
      <Footer />
    </>
  );
}
