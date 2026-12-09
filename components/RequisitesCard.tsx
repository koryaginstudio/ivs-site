"use client";

import { useState } from "react";
import styles from "./RequisitesCard.module.css";

type Row = { label: string; value: string; href?: string };

// Реквизиты: таблица и копирование одним нажатием (правка 09.12.2026)
export function RequisitesCard({ rows }: { rows: Row[] }) {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1800);
    } catch {
      setCopied(null);
    }
  };

  const all = rows.map((row) => `${row.label}: ${row.value}`).join("\n");

  return (
    <section className={styles.wrap} aria-label="Реквизиты компании">
      <div className={styles.card}>
        <div className={styles.top}>
          <h2>Карточка предприятия</h2>
          <button type="button" className={styles.copyAll} onClick={() => copy("all", all)} data-done={copied === "all"}>
            {copied === "all" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
            )}
            {copied === "all" ? "Скопировано" : "Скопировать всё"}
          </button>
        </div>
        <dl className={styles.rows}>
          {rows.map((row) => (
            <div key={row.label} className={styles.row}>
              <dt>{row.label}</dt>
              <dd>
                {row.href ? <a href={row.href}>{row.value}</a> : row.value}
                <button
                  type="button"
                  className={styles.copy}
                  onClick={() => copy(row.label, row.value)}
                  aria-label={`Скопировать: ${row.label}`}
                  data-done={copied === row.label}
                >
                  {copied === row.label ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" /></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
                  )}
                </button>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
