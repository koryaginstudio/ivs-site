import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { findCollection } from "@/lib/admin/collections";
import { decodeId, encodeId, isEdited, loadList, type Item } from "@/lib/admin/data";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { DIRECTION_ICONS } from "@/components/direction-icons";
import type { DirectionIcon } from "@/components/ivs-content";
import { deleteItem, moveItem, resetSection } from "../../actions";
import a from "../../admin.module.css";

type Props = { params: Promise<{ section: string }>; searchParams: Promise<Record<string, string | undefined>> };

const formatDate = (value: unknown) => {
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value ?? "") : date.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
};

function Cell({ item, column }: { item: Item; column: { key: string; type?: string } }) {
  const value = item[column.key];
  if (column.key === "icon") {
    return <span className={a.cellIcon}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{DIRECTION_ICONS[value as DirectionIcon] ?? DIRECTION_ICONS.box}</svg></span>;
  }
  if (column.type === "image") return value ? <img className={`${a.thumb} ${a.thumbContain}`} src={String(value)} alt="" loading="lazy" /> : <span className={a.thumb} />;
  if (column.type === "date") return <span className={a.muted}>{formatDate(value)}</span>;
  if (column.type === "count") return <span className={a.muted}>{Array.isArray(value) ? value.length : 0}</span>;
  return <span className={a.muted}>{value === 0 ? "—" : String(value ?? "—")}</span>;
}

export default async function SectionPage({ params, searchParams }: Props) {
  const { section } = await params;
  const query = await searchParams;
  const col = findCollection(section);
  if (!col) notFound();
  if (col.kind === "singleton") redirect(`/admin/${col.key}/edit${query.saved ? "?saved=1" : ""}`);

  const all = loadList(col);
  const q = (query.q ?? "").trim().toLowerCase();
  const items = q ? all.filter((item) => JSON.stringify(item).toLowerCase().includes(q)) : all;
  const titleKey = col.columns.find((c) => !c.type && c.key !== "icon")?.key ?? col.idKey;
  const savedTitle = query.saved ? all.find((item) => String(item[col.idKey]) === decodeId(query.saved!))?.[titleKey] : null;

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>{col.title}</span></nav>
      <header className={a.top}>
        <div>
          <h1>{col.title}</h1>
          <p>{col.description}</p>
        </div>
        <div className={a.actions}>
          {isEdited(col) && (
            <form action={resetSection}>
              <input type="hidden" name="__section" value={col.key} />
              <ConfirmSubmit className={`${a.btn} ${a.btnGhost}`} message="Вернуть раздел к исходным данным? Все правки этого раздела из админки удалятся.">
                Сбросить правки
              </ConfirmSubmit>
            </form>
          )}
          {!col.derived && (
            <Link href={`/admin/${col.key}/new`} className={`${a.btn} ${a.btnPrimary}`}>
              <AdminIcon name="plus" />
              Добавить {col.noun}
            </Link>
          )}
        </div>
      </header>

      {query.saved && <p className={`${a.notice} ${a.noticeOk}`}>Сохранено{savedTitle ? `: «${String(savedTitle)}»` : ""}. Изменения уже на сайте.</p>}
      {query.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p>}
      {query.deleted && <p className={`${a.notice} ${a.noticeOk}`}>Запись удалена.</p>}
      {query.reset && <p className={`${a.notice} ${a.noticeOk}`}>Раздел возвращён к исходным данным.</p>}

      <form className={a.toolbar} role="search">
        <input className={a.search} type="search" name="q" defaultValue={query.q ?? ""} placeholder={`Поиск: ${col.title.toLowerCase()}`} />
        <button type="submit" className={`${a.btn} ${a.btnGhost}`}>Найти</button>
        <span className={a.muted}>{items.length} из {all.length}</span>
      </form>

      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              {col.columns.map((column) => <th key={column.key}>{column.label}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const id = encodeId(String(item[col.idKey]));
              const url = col.publicUrl?.(item);
              return (
                <tr key={id}>
                  {col.columns.map((column) => (
                    <td key={column.key}>
                      {column.key === titleKey ? (
                        <Link className={a.title} href={`/admin/${col.key}/${id}`}>{String(item[column.key] ?? "—")}</Link>
                      ) : (
                        <Cell item={item} column={column} />
                      )}
                    </td>
                  ))}
                  <td>
                    <div className={a.rowActions}>
                      {!q && !col.derived && (
                        <form action={moveItem}>
                          <input type="hidden" name="__section" value={col.key} />
                          <input type="hidden" name="__id" value={id} />
                          <button className={a.iconBtn} name="dir" value="up" title="Выше" aria-label="Выше" disabled={index === 0}><AdminIcon name="up" size={16} /></button>
                          <button className={a.iconBtn} name="dir" value="down" title="Ниже" aria-label="Ниже" disabled={index === items.length - 1}><AdminIcon name="down" size={16} /></button>
                        </form>
                      )}
                      {url && <a className={a.iconBtn} href={url} target="_blank" rel="noopener noreferrer" title="Открыть на сайте" aria-label="Открыть на сайте"><AdminIcon name="site" size={16} /></a>}
                      <Link className={a.iconBtn} href={`/admin/${col.key}/${id}`} title="Изменить" aria-label="Изменить"><AdminIcon name="edit" size={16} /></Link>
                      {!col.derived && (
                        <form action={deleteItem}>
                          <input type="hidden" name="__section" value={col.key} />
                          <input type="hidden" name="__id" value={id} />
                          <ConfirmSubmit className={a.iconBtn} title="Удалить" message={`Удалить «${String(item[titleKey] ?? "")}»? Запись пропадёт с сайта.`}>
                            <AdminIcon name="trash" size={16} />
                          </ConfirmSubmit>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
