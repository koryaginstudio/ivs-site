"use client";

import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { NewsPost } from "@/lib/news";
import { formatNewsDate, kindLabel, feedItemHref } from "@/lib/news-format";
import s from "@/app/info/news/news.module.css";

function plural(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "публикация";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "публикации";
  return "публикаций";
}

// Архив без шкалы лет (просьба заказчика 24.11.2026): в списке только публикации за последний год,
// отбор делает страница через onlyRecentNews.
export function NewsArchive({ items }: { items: NewsPost[] }) {
  const [previewSlug, setPreviewSlug] = useState(items[0]?.slug ?? "");
  const [displayedSlug, setDisplayedSlug] = useState(items[0]?.slug ?? "");
  const [previewVisible, setPreviewVisible] = useState(true);

  const filtered = items;
  const selectedPreview = filtered.find((item) => item.slug === previewSlug) ?? filtered[0];
  const preview = filtered.find((item) => item.slug === displayedSlug) ?? filtered[0];

  useEffect(() => {
    const nextSlug = selectedPreview?.slug ?? "";
    if (nextSlug === displayedSlug) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayedSlug(nextSlug);
      setPreviewVisible(true);
      return;
    }

    setPreviewVisible(false);
    const timer = window.setTimeout(() => {
      setDisplayedSlug(nextSlug);
      setPreviewVisible(true);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [selectedPreview?.slug, displayedSlug]);

  return (
    <section className={s.archive} aria-labelledby="news-archive-title">
      <div className={s.archiveHead}>
        <h2 id="news-archive-title" className={s.archiveTitle}>Публикации за год</h2>
        <p className={s.resultCount} aria-live="polite">
          {filtered.length} {plural(filtered.length)}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className={s.empty}>Других публикаций за последний год нет.</p>
      ) : (
        <div className={s.archiveGrid}>
          <ol className={s.newsList}>
            {filtered.map((item) => {
              const active = selectedPreview?.slug === item.slug;
              return (
                <li
                  key={item.slug}
                  className={s.newsRow}
                  data-active={active || undefined}
                >
                  <Link
                    href={feedItemHref(item)}
                    className={s.newsRowLink}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setPreviewSlug(item.slug);
                    }}
                    onFocus={() => setPreviewSlug(item.slug)}
                  >
                    <span className={s.rowContent}>
                      <span className={s.rowTitle}>{item.title}</span>
                      <span className={s.rowMetaMobile}>
                        {kindLabel[item.kind]} · {formatNewsDate(item.publishedAt)}
                      </span>
                    </span>
                    {item.image ? (
                      <span className={s.rowMedia} aria-hidden="true">
                        <ResponsivePhoto src={item.image} alt="" size="thumbnail" />
                      </span>
                    ) : null}
                    <span className={s.rowMeta}>
                      <span>{kindLabel[item.kind]}</span>
                      <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
                    </span>
                    <svg className={s.rowArrow} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ol>

          {preview ? (
            <aside className={s.previewPane} aria-label="Превью выбранной публикации" data-switching={!previewVisible || undefined}>
              <Link href={feedItemHref(preview)} className={s.previewLink} tabIndex={-1} aria-hidden="true" title="Открыть материал">
                <span className={s.previewMedia} key={preview.slug}>
                  {preview.image ? <ResponsivePhoto src={preview.image} alt="" size="half" loading="eager" /> : null}
                </span>
                <span className={s.previewCaption}>
                  <span>{formatNewsDate(preview.publishedAt)}</span>
                </span>
              </Link>
            </aside>
          ) : null}
        </div>
      )}
    </section>
  );
}
