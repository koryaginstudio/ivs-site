import { DevelopmentPlaceholder } from "@/components/DevelopmentPlaceholder";
import { getReviews, getVacancies } from "@/lib/company-content";
import { Vacancies } from "@/components/Vacancies";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Reviews } from "@/components/Reviews";
import { about, aboutPage, nav, partnerLogos, partnerPages, partnersHref, type PartnerPage } from "@/components/ivs-content";
import s from "../../projects/projects.module.css";
import c from "../company.module.css";
import { licenses, soutPdf, type License } from "@/components/licenses-data";

export const revalidate = 300;

type Props = { params: Promise<{ slug?: string[] }> };
// Раздел ищется по адресу, а не по подписи: подпись меню меняется («Компания» → «О нас»).
const company = nav.find((item) => item.kind === "menu" && item.href === "/company/");
const sectionLabel = company?.label ?? "О нас";
const pages = company?.kind === "menu" ? company.items : [];

function findPage(slug?: string[]) {
  const path = slug?.length ? "/company/" + slug.join("/") + "/" : "/company/";
  return pages.find((page) => page.href === path);
}

function findPartner(slug?: string[]) {
  if (slug?.length !== 2 || slug[0] !== "partners") return undefined;
  return partnerPages.find((page) => page.slug === slug[1]);
}

export function generateStaticParams() {
  return [
    ...pages.map(({ href }) => ({ slug: href.split("/").filter(Boolean).slice(1) })),
    ...partnerPages.map(({ slug }) => ({ slug: ["partners", slug] })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const partner = findPartner(slug);
  if (partner) return { title: partner.name + " — партнёры ЗАО «ИВС-Сети»" };
  const page = findPage(slug);
  return page ? { title: page.label + " — ЗАО «ИВС-Сети»" } : {};
}

// Ссылки в тексте старого сайта приходят простым текстом — делаем их кликабельными.
function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s,;)]+)/g).map((part, index) =>
    /^https?:\/\//.test(part) ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer">
        {part.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
      </a>
    ) : (
      part
    ),
  );
}

function PartnerText({ blocks }: { blocks: string[] }) {
  // Подряд идущие строки «• …» собираем в один список.
  const groups: (string | string[])[] = [];
  for (const block of blocks) {
    if (block.startsWith("• ")) {
      const last = groups[groups.length - 1];
      if (Array.isArray(last)) last.push(block.slice(2));
      else groups.push([block.slice(2)]);
    } else groups.push(block);
  }
  return (
    <>
      {groups.map((group, index) =>
        Array.isArray(group) ? (
          <ul key={index}>
            {group.map((item, itemIndex) => <li key={itemIndex}>{linkify(item)}</li>)}
          </ul>
        ) : (
          <p key={index}>{linkify(group)}</p>
        ),
      )}
    </>
  );
}

function Breadcrumbs({ trail }: { trail: { label: string; href?: string }[] }) {
  return (
    <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
      <Link href="/">Главная</Link><span aria-hidden="true">/</span>
      {trail.map((item, index) =>
        item.href ? (
          <span key={index} style={{ display: "contents" }}>
            <Link href={item.href}>{item.label}</Link><span aria-hidden="true">/</span>
          </span>
        ) : (
          <span key={index} aria-current="page">{item.label}</span>
        ),
      )}
    </nav>
  );
}

function PartnerDetail({ partner }: { partner: PartnerPage }) {
  const logo = partnerLogos.find((item) => item.name === partner.name);
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: "Партнёры", href: partnersHref }, { label: partner.name }]} />
      <header className={s.head}><h1>{partner.name}</h1></header>
      <div className={c.partner}>
        <aside className={c.partnerAside}>
          {logo && <div className={c.partnerLogoBox}><img src={logo.logo} alt={partner.name} /></div>}
          {partner.site && (
            <a className={c.partnerSite} href={partner.site} target="_blank" rel="noopener noreferrer">
              Официальный сайт: {partner.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          )}
          <Link className={c.partnerBack} href={partnersHref}>← Все партнёры</Link>
        </aside>
        <div className={c.partnerBody}>
          {partner.blocks.length ? <PartnerText blocks={partner.blocks} /> : <p>{partner.name} — партнёр ЗАО «ИВС-Сети».</p>}
        </div>
      </div>
    </article>
  );
}

function PartnersDirectory() {
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: "Партнёры" }]} />
      <header className={s.head}>
        <h1>Партнёры</h1>
        <p>Ведущие российские и мировые производители оборудования и программного обеспечения. Нажмите на логотип, чтобы узнать о партнёре подробнее.</p>
      </header>
      <ul className={c.partnerGrid}>
        {partnerLogos.map((partner) => (
          <li key={partner.name}>
            {partner.href ? (
              <Link className={c.partnerCard} href={partner.href} data-link="">
                <img src={partner.logo} alt="" loading="lazy" />
                <span>{partner.name}</span>
              </Link>
            ) : (
              <div className={c.partnerCard}>
                <img src={partner.logo} alt="" loading="lazy" />
                <span>{partner.name}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </article>
  );
}

function AboutCompany({ label }: { label: string }) {
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label }]} />
      <header className={s.head}>
        <h1>{label}</h1>
      </header>
      <div className={c.about}>
        <div>
          <p className={c.aboutLead}>{aboutPage.lead}</p>
          <p className={c.founded}>{aboutPage.founded}</p>
        </div>
        <video
          className={c.aboutVideo}
          src={about.video}
          poster={about.poster}
          controls
          muted
          playsInline
          preload="metadata"
          aria-label="Корпоративный видеоролик ЗАО «ИВС-Сети»"
        />
      </div>
      <p className={c.qualitiesIntro}>{aboutPage.intro}</p>
      <ul className={c.qualities}>
        {aboutPage.qualities.map((quality) => (
          <li key={quality.title} className={c.quality}>
            <h2>{quality.title}</h2>
            {quality.text.map((text) => <p key={text}>{text}</p>)}
          </li>
        ))}
      </ul>
      <div className={c.outro}>
        {aboutPage.outro.map((text) => <p key={text}>{text}</p>)}
      </div>
    </article>
  );
}

export default async function CompanyPage({ params }: Props) {
  const route = (await params).slug;
  const partner = findPartner(route);
  const page = findPage(route);
  if (!page && !partner) notFound();
  const slug = route?.[0];

  if (partner || !slug || slug === "partners") {
    return (
      <>
        <Header />
        <main>
          {partner ? <PartnerDetail partner={partner} /> : slug === "partners" ? <PartnersDirectory /> : <AboutCompany label={page!.label} />}
          <ContactsBlock />
        </main>
        <Footer />
      </>
    );
  }

  const isPending = slug === "requisites";
  if (isPending) return <><Header /><DevelopmentPlaceholder title={page!.label} /><Footer /></>;
  const reviews = slug === "reviews" ? await getReviews() : [];
  const vacancies = slug === "vacancy" ? await getVacancies() : [];

  return (
    <>
      <Header />
      <main>
        <article className={s.page}>
          <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: page!.label }]} />
          <header className={s.head}><h1>{page!.label}</h1></header>
        </article>

        {slug === "reviews" && <Reviews standalone reviews={reviews} />}
        {slug === "vacancy" && <Vacancies vacancies={vacancies} />}
        {slug === "licenses" && <LicensesGallery />}
        <ContactsBlock />
      </main>
      <Footer />
    </>
  );
}

// Лицензии и СОУТ: скан открывается в новой вкладке; если скана нет — пустой лист с названием.
function LicenseCard({ item }: { item: License }) {
  const sheet = item.thumb
    ? <img src={item.thumb} alt="" loading="lazy" />
    : <span className={c.licenseBlank} aria-hidden="true">Скан будет добавлен</span>;
  const body = <><span className={c.licenseSheet}>{sheet}</span><span className={c.licenseTitle}>{item.title}</span></>;
  return item.image
    ? <a className={c.licenseCard} href={item.image} target="_blank" rel="noopener noreferrer">{body}</a>
    : <div className={c.licenseCard}>{body}</div>;
}

function LicensesGallery() {
  const main = licenses.filter((item) => item.group === "licenses");
  const sout = licenses.filter((item) => item.group === "sout");
  return (
    <section className={c.licenses}>
      <div className={c.licenseGrid}>{main.map((item) => <LicenseCard key={item.title} item={item} />)}</div>
      <h2 className={c.licenseGroup}>Специальная оценка условий труда</h2>
      <div className={c.licenseGrid}>{sout.map((item) => <LicenseCard key={item.title} item={item} />)}</div>
      <a className={c.licensePdf} href={soutPdf} target="_blank" rel="noopener noreferrer">Сводная ведомость СОУТ, PDF ↗</a>
    </section>
  );
}
