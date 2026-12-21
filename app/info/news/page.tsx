import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { NewsArchive } from "@/components/NewsArchive";
import { formatNewsDate, feedItemHref, kindLabel } from "@/lib/news-format";
import { getCombinedFeed } from "@/lib/feed";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { PendingBlock } from "@/components/PendingBlock";
import s from "./news.module.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Новости и мероприятия — ЗАО «ИВС-Сети»",
  description: "Новости и ИТ-мероприятия ЗАО «ИВС-Сети» за последний год.",
};

export default async function NewsPage() {
  const [items, page] = await Promise.all([getCombinedFeed(100), getSitePage("news")]);
  const [featured] = items;
  const head = page?.blocks.find((block) => block.id === "head");
  const title = fieldValue(head, "title", "Новости и мероприятия");

  return (
    <>
      <Header />
      <main className={s.newsPage}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{title}</span>
        </nav>

        <header className={s.pageHead}>
          <h1>{title}</h1>
        </header>

        {featured ? (
          <article className={s.featured}>
            <Link href={feedItemHref(featured)} className={s.featuredLink}>
              <span className={s.featuredCopy}>
                <span className={s.meta}>
                  <span>{kindLabel[featured.kind]}</span>
                  <time dateTime={featured.publishedAt}>{formatNewsDate(featured.publishedAt)}</time>
                </span>
                <h2>{featured.title}</h2>
                {featured.excerpt ? <span className={s.featuredExcerpt}>{featured.excerpt}</span> : null}
                <span className={s.readMore}>
                  {featured.kind === "event" ? fieldValue(head, "event", "Смотреть мероприятие") : fieldValue(head, "article", "Читать материал")}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
              <span className={s.featuredMedia}>
                {featured.image ? <ResponsivePhoto src={featured.image} alt="" size="half" loading="eager" /> : null}
              </span>
            </Link>
          </article>
        ) : (
          <p className={s.empty}>{fieldValue(head, "empty", "Публикации скоро появятся.")}</p>
        )}

        <NewsArchive items={items} />
        {page?.blocks.filter((block) => block.kind === "pending").map((block) => <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />)}
      </main>
      <Footer />
    </>
  );
}
