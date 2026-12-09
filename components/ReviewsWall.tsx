"use client";

import { useMemo, useState } from "react";
import type { Review } from "@/lib/company-content";
import styles from "./ReviewsWall.module.css";

// Страница «Отзывы»: несколько карточек в ряд вместо одного отзыва на весь экран (правка 09.12.2026).
// Длинный текст свёрнут, раскрывается по кнопке; поиск по организации и автору.
const LONG = 420;

export function ReviewsWall({ reviews }: { reviews: Review[] }) {
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Set<string>>(new Set());

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter((r) => `${r.organization} ${r.author} ${r.role}`.toLowerCase().includes(q));
  }, [reviews, query]);

  const toggle = (id: string) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section className={styles.wall} aria-label="Отзывы клиентов">
      <div className={styles.tools}>
        <input
          type="search"
          className={styles.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Найти по организации или автору"
          aria-label="Поиск по отзывам"
        />
        <span className={styles.count}>{list.length} из {reviews.length}</span>
      </div>
      <div className={styles.grid}>
        {list.map((review) => {
          const long = review.text.length > LONG;
          const open = opened.has(review.id);
          return (
            <article key={review.id} className={styles.card} data-review-id={review.id}>
              <header className={styles.head}>
                {review.logo ? (
                  <span className={`${styles.mark} ${styles.markLogo}`}><img src={review.logo} alt="" width={56} height={56} loading="lazy" /></span>
                ) : (
                  <span className={styles.mark} title="Логотип не предоставлен" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3" /></svg></span>
                )}
                <h2 className={styles.org}>{review.organization}</h2>
              </header>
              <p className={styles.text} data-clamped={long && !open} id={`${review.id}-text`}>{review.text}</p>
              {long && (
                <button type="button" className={styles.more} aria-expanded={open} aria-controls={`${review.id}-text`} onClick={() => toggle(review.id)}>
                  {open ? "Свернуть" : "Читать полностью"}
                </button>
              )}
              <footer className={styles.foot}>
                <div className={styles.who}>
                  <span className={styles.author}>{review.author}</span>
                  {review.role && <span className={styles.role}>{review.role}</span>}
                </div>
                {review.documentUrl && (
                  <a className={styles.doc} href={review.documentUrl} target="_blank" rel="noopener noreferrer" aria-label={`Оригинал отзыва — ${review.organization}`}>
                    Оригинал
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </a>
                )}
              </footer>
            </article>
          );
        })}
      </div>
      {list.length === 0 && <p className={styles.empty}>Ничего не найдено.</p>}
    </section>
  );
}
