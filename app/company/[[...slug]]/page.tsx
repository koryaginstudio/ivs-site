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
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { applyMenuLabels } from "@/lib/site-menu";
import { PendingBlock } from "@/components/PendingBlock";
import { getNav, getPartners, getPartnerLogos, getRequisiteRows, type PartnerEntry } from "@/lib/site-data";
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

async function findLicense(slug?: string[]) {
  if (slug?.length !== 2 || slug[0] !== "licenses") return undefined;
  return (await getLicenses()).find((item) => item.id === slug[1]);
}

export async function generateStaticParams() {
  const companyPages = pages.filter((page) => page.href.startsWith("/company/"));
  const [partners, licenses] = await Promise.all([getPartners(), getLicenses()]);
  return [
    ...companyPages.map(({ href }) => ({ slug: href.split("/").filter(Boolean).slice(1) })),
    ...partners.map(({ slug }) => ({ slug: ["partners", slug] })),
    ...licenses.map(({ id }) => ({ slug: ["licenses", id] })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const partner = await findPartner(slug);
  if (partner) return { title: partner.name + " — партнёры ЗАО «ИВС-Сети»" };
  const license = await findLicense(slug);
  if (license) return { title: license.title + " — ЗАО «ИВС-Сети»" };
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

async function PartnerDetail({ partner, sectionLabel, partnersLabel, detail }: { partner: PartnerPage | PartnerEntry; sectionLabel: string; partnersLabel: string; detail?: SiteBlock }) {
  const logo = (await getPartnerLogos()).find((item) => item.name === partner.name);
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: partnersLabel, href: partnersHref }, { label: partner.name }]} />
      <header className={s.head}><h1>{partner.name}</h1></header>
      <div className={c.partner}>
        <aside className={c.partnerAside}>
          {logo && <div className={c.partnerLogoBox}><img src={logo.logo} alt={partner.name} /></div>}
          {partner.site && (
            <a className={c.partnerSite} href={partner.site} target="_blank" rel="noopener noreferrer">
              {fieldValue(detail, "site", "Официальный сайт:")} {partner.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          )}
          {/* кнопка «Заказать» → форма (письмо 10–11.12.2026); подпись как везде — «Задать вопрос» */}
          <Link className={c.partnerOrder} href={`/order/?service=${encodeURIComponent(partner.name)}`}>
            {fieldValue(detail, "ask", "Задать вопрос")}
          </Link>
          <Link className={c.partnerBack} href={partnersHref}>{fieldValue(detail, "back", "← Все партнёры")}</Link>
        </aside>
        <div className={c.partnerBody}>
          {partner.blocks.length ? <PartnerText blocks={partner.blocks} /> : <p>{fieldValue(detail, "fallback", "{партнёр} — партнёр ЗАО «ИВС-Сети».").replace("{партнёр}", partner.name)}</p>}
        </div>
      </div>
    </article>
  );
}

async function PartnersDirectory({ sectionLabel, head, pending }: { sectionLabel: string; head?: SiteBlock; pending: SiteBlock[] }) {
  const logos = await getPartnerLogos();
  const title = fieldValue(head, "title", "Партнёры");
  return (
    <article className={s.page}>
      <Breadcrumbs trail={[{ label: sectionLabel, href: "/company/" }, { label: title }]} />
      <header className={s.head}>
        <h1>{title}</h1>
        <p>{fieldValue(head, "text", "Ведущие российские и мировые производители оборудования и программного обеспечения. Нажмите на логотип, чтобы узнать о партнёре подробнее.")}</p>
      </header>
      <PartnersGrid partners={logos.map(({ name, logo, href }) => ({ name, logo, href }))} />
      {pending.map((block) => <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />)}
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
          {[1, 2].map((index) => (
            <div key={index}>
              <dt>{fieldValue(intro, `stat${index}Label`, about.numbers[index - 1]?.label ?? "")}</dt>
              <dd>{fieldValue(intro, `stat${index}Value`, about.numbers[index - 1]?.value ?? "")}</dd>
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
      <Breadcrumbs trail={[{ label: fieldValue(intro, "title", label) }]} />
      <header className={s.head}>
        <h1>{fieldValue(intro, "title", label)}</h1>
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
  const [partner, license] = await Promise.all([findPartner(route), findLicense(route)]);
  const page = findPage(route);
  if (!page && !partner && !license) notFound();
  const slug = route?.[0];
  const [rawNav, shared, partnersCopy] = await Promise.all([getNav(), getSitePage("shared"), getSitePage("partners")]);
  const menu = applyMenuLabels(rawNav, shared?.blocks.find((block) => block.kind === "header")).find((item) => item.kind === "menu" && item.href === "/company/");
  const menuLabel = menu?.label ?? sectionLabel;
  const partnersLabel = menu?.kind === "menu" ? menu.items.find((item) => item.href === partnersHref)?.label ?? "Партнёры" : "Партнёры";

  if (license) {
    const copy = await getSitePage("licenses");
    const gallery = copy?.blocks.find((block) => block.id === "gallery");
    const label = fieldValue(copy?.blocks.find((block) => block.id === "head"), "title", "Лицензии");
    return (
      <>
        <Header />
        <main>
          <article className={s.page}>
            <Breadcrumbs trail={[{ label: menuLabel, href: "/company/" }, { label, href: "/company/licenses/" }, { label: license.title }]} />
            <header className={s.head}><h1>{license.title}</h1></header>
            <div className={c.licenseDetail}>
              {license.image ? (
                <>
                  {/\.pdf(\?|$)/i.test(license.image)
                    ? <object className={c.licenseDocument} data={license.image} type="application/pdf"><p>Для просмотра документа откройте PDF по ссылке ниже.</p></object>
                    : <img className={c.licenseDocument} src={license.image} alt={license.title} />}
                  <a className={c.licensePdf} href={license.image} target="_blank" rel="noopener noreferrer">Открыть документ ↗</a>
                </>
              ) : <p className={c.licenseBlank}>{fieldValue(gallery, "missing", "Скан будет добавлен")}</p>}
              <Link className={c.partnerBack} href="/company/licenses/">← Все лицензии</Link>
            </div>
          </article>
          <ContactsBlock />
        </main>
        <Footer />
      </>
    );
  }

  if (partner || !slug || slug === "partners") {
    return (
      <>
        <Header />
        <main>
          {partner ? (
            <PartnerDetail partner={partner} sectionLabel={menuLabel} partnersLabel={partnersLabel} detail={partnersCopy?.blocks.find((block) => block.id === "detail")} />
          ) : slug === "partners" ? (
            <PartnersDirectory sectionLabel={menuLabel} head={partnersCopy?.blocks.find((block) => block.id === "head")} pending={partnersCopy?.blocks.filter((block) => block.kind === "pending") ?? []} />
          ) : <AboutCompany label={page!.label} />}
          <ContactsBlock />
        </main>
        <Footer />
      </>
    );
  }

  const reviews = slug === "reviews" ? await getReviews() : [];
  const vacancies = slug === "vacancy" ? await getVacancies() : [];
  const pageCopy = await getSitePage(slug === "vacancy" ? "vacancy" : slug);
  const head = pageCopy?.blocks.find((block) => block.id === "head");
  const title = fieldValue(head, "title", page!.label);
  const licensesCopy = pageCopy?.blocks.find((block) => block.id === "gallery");

  return (
    <>
      <Header />
      <main>
        <article className={s.page}>
          <Breadcrumbs trail={[{ label: menuLabel, href: "/company/" }, { label: title }]} />
          <header className={s.head}><h1>{title}</h1></header>
        </article>

        {slug === "reviews" && <ReviewsWall reviews={reviews} />}
        {slug === "vacancy" && <Vacancies vacancies={vacancies} />}
        {slug === "licenses" && <LicensesGallery items={await getLicenses()} pdf={await getSoutPdf()} copy={licensesCopy} />}
        {slug === "requisites" && <RequisitesCard rows={await getRequisiteRows()} />}
        {pageCopy?.blocks.filter((block) => block.kind === "pending").map((block) => <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />)}
        <ContactsBlock />
      </main>
      <Footer />
    </>
  );
}

// Лицензии и СОУТ: каждая карточка ведёт на собственную страницу, даже если скан ещё не загружен.
function LicenseCard({ item, openLabel, missingLabel }: { item: License; openLabel: string; missingLabel: string }) {
  const preview = item.thumb || (item.image && !/\.pdf(\?|$)/i.test(item.image) ? item.image : null);
  const sheet = preview
    ? <img src={preview} alt="" loading="lazy" />
    : <span className={c.licenseBlank} aria-hidden="true">{item.image ? openLabel : missingLabel}</span>;
  const body = <><span className={c.licenseSheet}>{sheet}</span><span className={c.licenseTitle}>{item.title}</span></>;
  return <Link className={c.licenseCard} href={`/company/licenses/${encodeURIComponent(item.id)}/`}>{body}</Link>;
}

function LicensesGallery({ items, pdf, copy }: { items: License[]; pdf: string | null; copy?: SiteBlock }) {
  const main = items.filter((item) => item.group === "licenses");
  const sout = items.filter((item) => item.group === "sout");
  const openLabel = fieldValue(copy, "open", "Открыть PDF");
  const missingLabel = fieldValue(copy, "missing", "Скан будет добавлен");
  return (
    <section className={c.licenses}>
      <div className={c.licenseGrid}>{main.map((item) => <LicenseCard key={item.id} item={item} openLabel={openLabel} missingLabel={missingLabel} />)}</div>
      {sout.length > 0 && <h2 className={c.licenseGroup}>{fieldValue(copy, "sout", "Специальная оценка условий труда")}</h2>}
      {sout.length > 0 && <div className={c.licenseGrid}>{sout.map((item) => <LicenseCard key={item.id} item={item} openLabel={openLabel} missingLabel={missingLabel} />)}</div>}
      {pdf && <a className={c.licensePdf} href={pdf} target="_blank" rel="noopener noreferrer">{fieldValue(copy, "pdf", "Сводная ведомость СОУТ, PDF ↗")}</a>}
    </section>
  );
}
