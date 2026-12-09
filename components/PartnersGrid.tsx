"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import c from "../app/company/company.module.css";

// Сетка партнёров с поиском и сортировкой (правка 09.12.2026).
type Item = { name: string; logo: string; href?: string };
type SortMode = "ru-first" | "lat-first" | "za";

const collator = new Intl.Collator("ru", { sensitivity: "base", numeric: true });
const isCyrillic = (name: string) => /[А-Яа-яЁё]/.test(name.replace(/^[^A-Za-zА-Яа-яЁё]+/, "")[0] ?? "");

const SORTS: { value: SortMode; label: string }[] = [
  { value: "ru-first", label: "А–Я, затем A–Z" },
  { value: "lat-first", label: "A–Z, затем А–Я" },
  { value: "za", label: "В обратном порядке" },
];

export function PartnersGrid({ partners }: { partners: Item[] }) {
  const [sort, setSort] = useState<SortMode>("ru-first");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? partners.filter((p) => p.name.toLowerCase().includes(q)) : partners;
    const sorted = [...filtered].sort((a, b) => {
      const ka = isCyrillic(a.name) ? 0 : 1;
      const kb = isCyrillic(b.name) ? 0 : 1;
      if (sort === "lat-first") return kb - ka || collator.compare(a.name, b.name);
      return ka - kb || collator.compare(a.name, b.name);
    });
    return sort === "za" ? sorted.reverse() : sorted;
  }, [partners, query, sort]);

  return (
    <>
      <div className={c.partnerTools}>
        <label className={c.partnerSearch}>
          <input type="search" aria-label="Поиск партнёра" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Найти партнёра" />
        </label>
        <div className={c.partnerSort} role="radiogroup" aria-label="Сортировка">
          {SORTS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={sort === item.value}
              className={sort === item.value ? c.partnerSortActive : undefined}
              onClick={() => setSort(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className={c.partnerCount}>{list.length} из {partners.length}</span>
      </div>
      <ul className={c.partnerGrid}>
        {list.map((partner) => (
          <li key={partner.name}>
            {partner.href ? (
              <Link className={c.partnerCard} href={partner.href} data-link="">
                <img src={partner.logo} alt="" loading="lazy" />
                <span>{partner.name}</span>
              </Link>
            ) : (
              <div className={c.partnerCard}>
                <img src={partner.logo} alt="" loading="lazy" />
                <span>{partner.name}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className={c.partnerEmpty}>Ничего не найдено.</p>}
    </>
  );
}
