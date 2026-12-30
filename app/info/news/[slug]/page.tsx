import { ArticleStory } from "@/components/ArticleStory";
import { PhotoGallery } from "@/components/PhotoGallery";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { isNarrowImage, readImageSize } from "@/lib/image-size";
import { formatNewsDate, getLatestNews, getNewsBySlug, kindLabel, newsItemHref } from "@/lib/news";
import { stripPresentation } from "@/lib/rich-text";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import s from "../news.module.css";

export const revalidate = 300;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const items = await getLatestNews(100);
  return items.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getNewsBySlug(slug);
  if (!article) return { title: "Новость не найдена — ЗАО «ИВС-Сети»" };
  return {
    title: `${article.title} — ЗАО «ИВС-Сети»`,
    description: article.excerpt || article.title,
  };
}

export default async function NewsArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const [article, items] = await Promise.all([getNewsBySlug(slug), getLatestNews(100)]);
  if (!article) notFound();
  const narrowImage = isNarrowImage(await readImageSize(article.image));

  const index = items.findIndex((item) => item.slug === article.slug);
  const newer = index > 0 ? items[index - 1] : null;
  const older = index >= 0 && index < items.length - 1 ? items[index + 1] : null;
  const copy = (await getSitePage("news"))?.blocks.find((block) => block.id === "article");

  return (
    <>
      <Header />
      <main className={s.articlePage}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <Link href="/info/news/">{fieldValue(copy, "crumb", "Новости")}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{fieldValue(copy, "material", "Материал")}</span>
        </nav>

        <article>
          <ArticleStory
            image={article.image}
            alt={article.title}
            narrowHint={narrowImage}
            heading={(
              <header className={s.articleHead}>
                <div className={s.meta}>
                  <span>{kindLabel[article.kind]}</span>
                  <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>
                </div>
                <h1>{article.title}</h1>
              </header>
            )}
          >
            <div className={s.articleLayout} data-photos={article.photos?.length ? "true" : undefined}>
              <div>
                <div className={s.articleBody} dangerouslySetInnerHTML={{ __html: stripPresentation(article.contentHtml) }} />
              </div>
              <aside className={s.articleAside}>
                <Link href="/info/news/" className={s.backLink}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {fieldValue(copy, "back", "Все новости и мероприятия")}
                </Link>
                {article.photos?.length ? (
                  <PhotoGallery
                    photos={article.photos}
                    label="Фотографии материала"
                    listClassName={s.articleGallery}
                    mediaClassName={s.articleGalleryMedia}
                    buttonClassName={s.articleGalleryOpen}
                  />
                ) : null}
              </aside>
            </div>
          </ArticleStory>
        </article>

        {newer || older ? (
          <nav className={s.articleNav} aria-label="Соседние публикации">
            {newer ? (
              <Link href={newsItemHref(newer.slug)} className={s.articleNavLink}>
                <span>{fieldValue(copy, "prev", "Предыдущий материал")}</span>
                <strong>{newer.title}</strong>
              </Link>
            ) : <span />}
            {older ? (
              <Link href={newsItemHref(older.slug)} className={`${s.articleNavLink} ${s.articleNavNext}`}>
                <span>{fieldValue(copy, "next", "Следующий материал")}</span>
                <strong>{older.title}</strong>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </main>
      <Footer />
    </>
  );
}
