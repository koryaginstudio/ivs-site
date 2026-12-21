import { RequisitesCard } from "@/components/RequisitesCard";
import { getLicenses, getReviews, getSoutPdf, getVacancies, type License } from "@/lib/company-content";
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
import { about, aboutPage, nav, partnersHref, type PartnerPage } from "@/components/ivs-content";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { PendingBlock } from "@/components/PendingBlock";
import { getPartners, getPartnerLogos, getRequisiteRows, type PartnerEntry } from "@/lib/site-data";
import s from "../../projects/projects.module.css";
import c from "../company.module.css";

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

async function findPartner(slug?: string[]) {
  if (slug?.length !== 2 || slug[0] !== "partners") return undefined;
  return (await getPartners()).find((page) => page.slug === slug[1]);
}

export async function generateStaticParams() {
  const companyPages = pages.filter((page) => page.href.startsWith("/company/"));
  const partners = await getPartners();
  return [
    ...companyPages.map(({ href }) => ({ slug: href.split("/").filter(Boolean).slice(1) })),
    ...partners.map(({ slug }) => ({ slug: ["partners", slug] })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const partner = await findPartner(slug);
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

async function PartnerDetail({ partner }: { partner: PartnerPage | PartnerEntry }) {
  const logo = (await getPartnerLogos()).find((item) => item.name === partner.name);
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
          {/* кнопка «Заказать» → форма (письмо 10–11.12.2026); подпись как везде — «Задать вопрос» */}
          <Link className={c.partnerOrder} href={`/order/?service=${encodeURIComponent(partner.name)}`}>
            Задать вопрос
          </Link>
          <Link className={c.partnerBack} href={partnersHref}>← Все партнёры</Link>
        </aside>
        <div className={c.partnerBody}>
          {partner.blocks.length ? <PartnerText blocks={partner.blocks} /> : <p>{partner.name} — партнёр ЗАО «ИВС-Сети».</p>}
        </div>
      </div>
    </article>
  );
}

async function PartnersDirectory() {
  const logos = await getPartnerLogos();
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: "Партнёры" }]} />
      <header className={s.head}>
        <h1>Партнёры</h1>
        <p>Ведущие российские и мировые производители оборудования и программного обеспечения. Нажмите на логотип, чтобы узнать о партнёре подробнее.</p>
      </header>
      <PartnersGrid partners={logos.map(({ name, logo, href }) => ({ name, logo, href }))} />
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

async function AboutCompany({ label }: { label: string }) {
  const page = await getSitePage("company");
  const intro = page?.blocks.find((block) => block.id === "intro");
  const qualities = page?.blocks.find((block) => block.id === "qualities");
  const year = fieldValue(intro, "year", aboutPage.founded.year);
  const years = new Date().getFullYear() - Number(year);
  const cards = [1, 2, 3, 4].map((index) => ({
    icon: aboutPage.qualities[index - 1]?.icon ?? "spark",
    title: fieldValue(qualities, `q${index}Title`, aboutPage.qualities[index - 1]?.title ?? ""),
    fact: fieldValue(qualities, `q${index}Fact`, aboutPage.qualities[index - 1]?.fact ?? ""),
    text: fieldValue(qualities, `q${index}Text`, (aboutPage.qualities[index - 1]?.text ?? []).join("\n\n")).split(/\n+/).filter(Boolean),
  }));
  const introBlock = (
    <div className={c.about}>
      <div className={c.aboutIntro}>
        <p className={c.aboutLead}>{fieldValue(intro, "lead", aboutPage.lead)}</p>
        <dl className={c.aboutFacts}>
          <div className={c.aboutYear}>
            <dt>{fieldValue(intro, "yearLabel", aboutPage.founded.label)}</dt>
            <dd>{year}</dd>
          </div>
          <div>
            <dt>{fieldValue(intro, "marketLabel", "на рынке ИТ")}</dt>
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
  );
  const qualitiesBlock = (
    <>
      <h2 className={c.qualitiesIntro}>{fieldValue(qualities, "intro", aboutPage.intro)}</h2>
      <ul className={c.qualities}>
        {cards.map((quality) => (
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
    </>
  );
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label }]} />
      <header className={s.head}>
        <h1>{label}</h1>
      </header>
      {(page?.blocks ?? []).map((block) => {
        if (block.id === "intro") return <div key={block.id}>{introBlock}</div>;
        if (block.id === "qualities") return <div key={block.id}>{qualitiesBlock}</div>;
        if (block.kind === "pending") return <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />;
        return null;
      })}
    </article>
  );
}

export default async function CompanyPage({ params }: Props) {
  const route = (await params).slug;
  const partner = await findPartner(route);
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
        {slug === "licenses" && <LicensesGallery items={await getLicenses()} pdf={await getSoutPdf()} />}
        {slug === "requisites" && <RequisitesCard rows={await getRequisiteRows()} />}
        <ContactsBlock />
      </main>
      <Footer />
    </>
  );
}

// Лицензии и СОУТ: скан открывается в новой вкладке; если скана нет — пустой лист с названием.
function LicenseCard({ item }: { item: License }) {
  const preview = item.thumb || (item.image && !/\.pdf(\?|$)/i.test(item.image) ? item.image : null);
  const sheet = preview
    ? <img src={preview} alt="" loading="lazy" />
    : <span className={c.licenseBlank} aria-hidden="true">{item.image ? "Открыть PDF" : "Скан будет добавлен"}</span>;
  const body = <><span className={c.licenseSheet}>{sheet}</span><span className={c.licenseTitle}>{item.title}</span></>;
  return item.image
    ? <a className={c.licenseCard} href={item.image} target="_blank" rel="noopener noreferrer">{body}</a>
    : <div className={c.licenseCard}>{body}</div>;
}

function LicensesGallery({ items, pdf }: { items: License[]; pdf: string | null }) {
  const main = items.filter((item) => item.group === "licenses");
  const sout = items.filter((item) => item.group === "sout");
  return (
    <section className={c.licenses}>
      <div className={c.licenseGrid}>{main.map((item) => <LicenseCard key={item.id} item={item} />)}</div>
      {sout.length > 0 && <h2 className={c.licenseGroup}>Специальная оценка условий труда</h2>}
      {sout.length > 0 && <div className={c.licenseGrid}>{sout.map((item) => <LicenseCard key={item.id} item={item} />)}</div>}
      {pdf && <a className={c.licensePdf} href={pdf} target="_blank" rel="noopener noreferrer">Сводная ведомость СОУТ, PDF ↗</a>}
    </section>
  );
}
