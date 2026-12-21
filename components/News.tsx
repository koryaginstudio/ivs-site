import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import { Reveal } from "./Reveal";
import { getCombinedFeed } from "@/lib/feed";
import { formatNewsDate, feedItemHref, kindLabel } from "@/lib/news-format";
import { newsHref } from "@/components/ivs-content";
import type { SiteButton } from "@/lib/site-copy-defaults";
import { SectionHead } from "./SectionHead";
import s from "../app/home.module.css";

const SHOWCASE_SIZE = 4;

// Витрина главной: общая лента новостей и мероприятий за последний год.
export async function News({ title = "Новости и мероприятия", allLabel = "Все материалы", buttons }: { title?: string; allLabel?: string; buttons?: SiteButton[] }) {
  const items = (await getCombinedFeed(20)).slice(0, SHOWCASE_SIZE);
  if (!items.length) return null;

  return (
    <Reveal as="section" className={s.section} ariaLabel="Новости и мероприятия">
      <SectionHead title={title} linkHref={newsHref} linkLabel={allLabel} buttons={buttons} />
      <ul className={s.newsGrid} data-count={items.length}>
        {items.map((n) => (
          <li key={n.slug}>
            <a href={feedItemHref(n)} className={s.newsCard}>
              <span className={s.newsMedia}>
                {n.image ? <ResponsivePhoto src={n.image} alt="" size="card" /> : null}
              </span>
              <span className={s.newsMeta}>
                <span className={s.newsKind}>{kindLabel[n.kind]}</span>
                <time dateTime={n.publishedAt}>{formatNewsDate(n.publishedAt)}</time>
              </span>
              <span className={s.newsTitle}>{n.title}</span>
              <span className={s.newsArrow} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
