import { RequisitesCard } from "@/components/RequisitesCard";
import { getReviews, getVacancies } from "@/lib/company-content";
import { Vacancies } from "@/components/Vacancies";
import { PartnersGrid } from "@/components/PartnersGrid";
import { AutoVideo } from "@/components/AutoVideo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReviewsWall } from "@/components/ReviewsWall";
import { about, aboutPage, nav, requisites, partnerLogos, partnerPages, partnersHref, type PartnerPage } from "@/components/ivs-content";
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
      <PartnersGrid partners={partnerLogos.map(({ name, logo, href }) => ({ name, logo, href }))} />
    </article>
  );
}

// Иконки карточек «Нам доверяют…» (правка 09.12.2026)
const qualityIcons: Record<string, ReactNode> = {
  certificate: <><circle cx="12" cy="9" r="5" /><path d="m9 13.5-1.5 7L12 18l4.5 2.5-1.5-7" /><path d="m10 9 1.5 1.5L14.5 7.5" /></>,
  handshake: <><path d="m11 17 2 2a1.4 1.4 0 0 0 2-2" /><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2L15 11l-1.5 1a2 2 0 0 1-2.6-3L13.5 7a3 3 0 0 1 3.4-.4L21 8.5" /><path d="M3 8.5 6.5 7l5 5" /><path d="M3 15.5 7 19a1.4 1.4 0 0 0 2-2" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></>,
  spark: <><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /><circle cx="12" cy="12" r="3" /></>,
};

function AboutCompany({ label }: { label: string }) {
  const { founded, outro } = aboutPage;
  const years = new Date().getFullYear() - Number(founded.year);
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label }]} />
      <header className={s.head}>
        <h1>{label}</h1>
      </header>
      <div className={c.about}>
        <div className={c.aboutIntro}>
          <p className={c.aboutLead}>{aboutPage.lead}</p>
          <dl className={c.aboutFacts}>
            <div className={c.aboutYear}>
              <dt>{founded.label}</dt>
              <dd>{founded.year}</dd>
            </div>
            <div>
              <dt>на рынке ИТ</dt>
              <dd>{years} лет</dd>
            </div>
            {about.numbers.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <AutoVideo
          src={about.video}
          poster={about.poster}
          label="Корпоративный видеоролик ЗАО «ИВС-Сети»"
          frameClassName={c.aboutVideoFrame}
          className={c.aboutVideo}
          buttonClassName={c.aboutSound}
        />
      </div>
      <h2 className={c.qualitiesIntro}>{aboutPage.intro}</h2>
      <ul className={c.qualities}>
        {aboutPage.qualities.map((quality) => (
          <li key={quality.title} className={c.quality}>
            <span className={c.qualityIcon} aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {qualityIcons[quality.icon]}
              </svg>
            </span>
            <h3>{quality.title}</h3>
            <p className={c.qualityFact}>{quality.fact}</p>
            <ul className={c.qualityList}>
              {quality.text.map((text) => <li key={text}>{text}</li>)}
            </ul>
          </li>
        ))}
      </ul>
      <section className={c.outro} aria-label="Наш принцип">
        <div className={c.outroQuote}>
          <svg width="40" height="32" viewBox="0 0 40 32" fill="currentColor" aria-hidden="true"><path d="M0 32V19.2C0 8.3 6 1.9 16.2 0l1.8 4.3C12.2 6 9.3 9.4 9 14h8v18H0Zm22 0V19.2C22 8.3 28 1.9 38.2 0L40 4.3C34.2 6 31.3 9.4 31 14h8v18H22Z" /></svg>
          <blockquote>{outro.quote}</blockquote>
          <p>{outro.text}</p>
        </div>
        <div className={c.outroCta}>
          <p>{outro.cta}</p>
          <Link href={outro.button.href} className={c.outroButton}>
            {outro.button.label}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </Link>
        </div>
      </section>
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

        {slug === "reviews" && <ReviewsWall reviews={reviews} />}
        {slug === "vacancy" && <Vacancies vacancies={vacancies} />}
        {slug === "licenses" && <LicensesGallery />}
        {slug === "requisites" && <RequisitesCard rows={requisites.rows} />}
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
