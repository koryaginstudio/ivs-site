import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { NewsArchive } from "@/components/NewsArchive";
import { formatNewsDate, getLatestNews, newsItemHref, onlyRecentNews } from "@/lib/news";
import s from "./news.module.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Новости — ЗАО «ИВС-Сети»",
  description: "Новости, проекты и события ЗАО «ИВС-Сети» за последний год.",
};

export default async function NewsPage() {
  const items = onlyRecentNews(await getLatestNews(100));
  const [featured] = items;

  return (
    <>
      <Header />
      <main className={s.newsPage}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Новости</span>
        </nav>

        <header className={s.pageHead}>
          <h1>Новости</h1>
        </header>

        {featured ? (
          <article className={s.featured}>
            <Link href={newsItemHref(featured.slug)} className={s.featuredLink}>
              <span className={s.featuredCopy}>
                <span className={s.meta}>
                  <span>Последняя новость</span>
                  <time dateTime={featured.publishedAt}>{formatNewsDate(featured.publishedAt)}</time>
                </span>
                <h2>{featured.title}</h2>
                {featured.excerpt ? <span className={s.featuredExcerpt}>{featured.excerpt}</span> : null}
                <span className={s.readMore}>
                  Читать материал
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
              <span className={s.featuredMedia}>
                {featured.image ? <img src={featured.image} alt="" /> : null}
              </span>
            </Link>
          </article>
        ) : (
          <p className={s.empty}>Публикации скоро появятся.</p>
        )}

        {/* в списке «за год» — все публикации, включая главную (иначе свежая новость в счёт не попадала) */}
        <NewsArchive items={items} />
      </main>
      <Footer />
    </>
  );
}
