import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { findCollection } from "@/lib/admin/collections";
import { decodeId, encodeId, loadList, type Item } from "@/lib/admin/data";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { Hint } from "@/components/admin/Hint";
import { SortableTable, type TableRow } from "@/components/admin/SortableTable";
import { DIRECTION_ICONS } from "@/components/direction-icons";
import type { DirectionIcon } from "@/components/ivs-content";
import { deleteItem, duplicateItem } from "../../actions";
import a from "../../admin.module.css";

type Props = { params: Promise<{ section: string }>; searchParams: Promise<Record<string, string | undefined>> };

const formatDate = (value: unknown) => {
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value ?? "") : date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
};

const coverKeys = new Set(["projects", "news", "service-pages"]);

function Cell({ item, column, section }: { item: Item; column: { key: string; type?: string }; section: string }) {
  const value = item[column.key];
  if (column.key === "icon") {
    const name = String(value ?? "");
    const gloss: Record<string, string> = { government: "government-large-flag", logistics: "logistics-bed-cycle" };
    if (name && !DIRECTION_ICONS[name as DirectionIcon] && (gloss[name] || name.includes("-") || ["engineering", "medicine", "education", "commercial", "oil-gas", "energy", "metallurgy", "forestry", "chemistry"].includes(name))) {
      const file = gloss[name] ?? name;
      return <img className={a.thumb} src={`/industry-icons/gloss/${file}.webp`} alt="" width={40} height={40} style={{ objectFit: "contain", background: "transparent" }} />;
    }
    return <span className={a.cellIcon}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{DIRECTION_ICONS[value as DirectionIcon] ?? DIRECTION_ICONS.box}</svg></span>;
  }
  if (column.type === "image") {
    const cover = coverKeys.has(section);
    return value ? <img className={`${a.thumb} ${cover ? a.thumbCover : a.thumbContain}`} src={String(value)} alt="" loading="lazy" /> : <span className={a.thumb} />;
  }
  if (column.type === "date") return <span className={a.muted}>{formatDate(value)}</span>;
  if (column.type === "count") return <span className={a.muted}>{Array.isArray(value) ? value.length : 0}</span>;
  if (column.key === "kind") return <span className={a.muted}>{value === "event" ? "Мероприятие" : "Новость"}</span>;
  if (column.key === "group") return <span className={a.muted}>{value === "sout" ? "СОУТ" : value === "licenses" ? "Лицензии" : String(value ?? "—")}</span>;
  return <span className={a.muted}>{value === 0 || value === "" || value == null ? "—" : String(value)}</span>;
}

export default async function SectionPage({ params, searchParams }: Props) {
  const { section } = await params;
  const query = await searchParams;
  if (section === "events") redirect("/admin/news");
  const col = findCollection(section);
  if (!col) notFound();
  if (col.kind === "singleton") redirect(`/admin/${col.key}/edit${query.saved ? "?saved=1" : ""}`);

  const all = await loadList(col);
  const q = (query.q ?? "").trim().toLowerCase();
  const kindFilter = col.key === "news" ? (query.kind === "news" || query.kind === "event" ? query.kind : "all") : "all";
  const byKind = kindFilter === "all" ? all : all.filter((item) => (item.kind === "event" ? "event" : "news") === kindFilter);
  const items = q ? byKind.filter((item) => JSON.stringify(item).toLowerCase().includes(q)) : byKind;
  const titleKey = col.columns.find((c) => !c.type && c.key !== "icon" && c.key !== "kind")?.key ?? col.idKey;
  const savedTitle = query.saved ? all.find((item) => String(item[col.idKey]) === decodeId(query.saved!))?.[titleKey] : null;
  const filterLocked = Boolean(q) || kindFilter !== "all";

  const rows: TableRow[] = items.map((item) => {
    const id = encodeId(String(item[col.idKey]));
    const url = col.publicUrl?.(item);
    const deletable = !(col.key === "service-pages" && item.isGroup);
    const emptyCompetencies = col.key === "projects" && !(Array.isArray(item.competencyIds) && item.competencyIds.length);
    return {
      id,
      cells: col.columns.map((column) =>
        column.key === titleKey ? (
          <span key={column.key} className={a.titleCell}>
            <Link className={a.title} href={`/admin/${col.key}/${id}`}>{String(item[column.key] ?? "—")}</Link>
            {emptyCompetencies ? (
              <Hint text="Компетенции не указаны">
                <span className={a.warnIcon} aria-label="Компетенции не указаны">!</span>
              </Hint>
            ) : null}
          </span>
        ) : (
          <Cell key={column.key} item={item} column={column} section={col.key} />
        ),
      ),
      actions: (
        <div className={a.rowActions}>
          {url && <a className={a.iconBtn} href={url} target="_blank" rel="noopener noreferrer" title="Открыть на сайте" aria-label="Открыть на сайте"><AdminIcon name="site" size={16} /></a>}
          <Link className={a.iconBtn} href={`/admin/${col.key}/${id}`} title="Изменить" aria-label="Изменить"><AdminIcon name="edit" size={16} /></Link>
          {!col.derived && (
            <form action={duplicateItem} data-admin-save="copy">
              <input type="hidden" name="__section" value={col.key} />
              <input type="hidden" name="__id" value={id} />
              <button type="submit" className={a.iconBtn} title="Дублировать" aria-label="Дублировать">
                <AdminIcon name="copy" size={16} />
              </button>
            </form>
          )}
          {deletable && (
            <form action={deleteItem} data-admin-save="delete">
              <input type="hidden" name="__section" value={col.key} />
              <input type="hidden" name="__id" value={id} />
              <ConfirmSubmit className={a.iconBtn} title="Удалить" message={`Удалить «${String(item[titleKey] ?? "")}»? Запись пропадёт с сайта.`}>
                <AdminIcon name="trash" size={16} />
              </ConfirmSubmit>
            </form>
          )}
        </div>
      ),
    };
  });

  const kindHref = (kind: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", query.q ?? "");
    if (kind !== "all") params.set("kind", kind);
    const qs = params.toString();
    return `/admin/${col.key}${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>{col.title}</span></nav>
      <header className={a.top}>
        <div>
          <h1>{col.title}</h1>
          <p>{col.description}</p>
        </div>
      </header>

      {query.saved && <p className={`${a.notice} ${a.noticeOk}`}>Сохранено{savedTitle ? `: «${String(savedTitle)}»` : ""}. Изменения уже на сайте.</p>}
      {query.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p>}
      {query.deleted && <p className={`${a.notice} ${a.noticeOk}`}>Запись удалена.</p>}

      {col.key === "news" && (
        <div className={a.kindFilter} role="tablist" aria-label="Тип материала">
          {([["all", "Все"], ["news", "Новости"], ["event", "Мероприятия"]] as const).map(([value, label]) => (
            <Link key={value} href={kindHref(value)} className={a.kindFilterBtn} data-on={kindFilter === value || undefined} role="tab" aria-selected={kindFilter === value}>
              {label}
            </Link>
          ))}
        </div>
      )}

      <div className={a.toolbar}>
        <form className={a.searchBox} role="search" data-admin-save-skip="1">
          {kindFilter !== "all" && <input type="hidden" name="kind" value={kindFilter} />}
          <input type="search" name="q" defaultValue={query.q ?? ""} placeholder={`Поиск: ${col.title.toLowerCase()}`} aria-label="Поиск" />
          <button type="submit" aria-label="Найти" title="Найти">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </form>
        <span className={a.muted}>{q || kindFilter !== "all" ? `Найдено ${items.length} из ${all.length}` : `Всего ${all.length}`}</span>
        <Link href={`/admin/${col.key}/new`} className={`${a.btn} ${a.btnPrimary} ${a.toolbarAdd}`}>
          <AdminIcon name="plus" />
          Добавить {col.noun}
        </Link>
      </div>
      {filterLocked && <p className={a.muted} style={{ margin: "-4px 0 12px", fontSize: 13 }}>Во время поиска и фильтра порядок не меняется. <Link href={`/admin/${col.key}`}>Сбросить</Link></p>}

      <SortableTable section={col.key} headers={col.columns.map((column) => column.label)} rows={rows} sortable={!filterLocked && !col.derived} />
    </>
  );
}
