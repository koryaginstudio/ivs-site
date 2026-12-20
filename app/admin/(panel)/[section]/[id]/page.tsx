import Link from "next/link";
import { notFound } from "next/navigation";
import { findCollection, resolveFields } from "@/lib/admin/collections";
import { decodeId, loadList, loadSingle, type Item } from "@/lib/admin/data";
import { FormFields } from "@/components/admin/FormFields";
import { saveItem } from "../../../actions";
import a from "../../../admin.module.css";

type Props = { params: Promise<{ section: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function EditPage({ params, searchParams }: Props) {
  const { section, id } = await params;
  const query = await searchParams;
  const col = findCollection(section);
  if (!col) notFound();

  const singleton = col.kind === "singleton";
  const isNew = !singleton && id === "new";
  let item: Item = {};
  if (singleton) item = await loadSingle(col);
  else if (!isNew) {
    const found = (await loadList(col)).find((entry) => String(entry[col.idKey]) === decodeId(id));
    if (!found) notFound();
    item = found;
  } else if (col.key === "news") {
    item = { kind: query.kind === "event" ? "event" : "news", publishedAt: new Date().toISOString().slice(0, 10) };
  } else if (col.key === "industries") {
    item = { icon: "engineering" };
  } else if (col.key === "service-pages" && query.group) {
    item = { groupHref: query.group };
  }

  const titleField = col.fields[0]?.name;
  const heading = singleton ? col.title : isNew ? `Добавить ${col.noun}` : String(item[titleField === "groupHref" ? "title" : titleField] ?? col.noun);
  const url = !isNew ? col.publicUrl?.(item) : null;

  return (
    <>
      <nav className={a.crumbs}>
        <Link href="/admin">Обзор</Link><span>/</span>
        {singleton ? <span>{col.title}</span> : <><Link href={`/admin/${col.key}`}>{col.title}</Link><span>/</span><span>{isNew ? "Добавление" : "Редактирование"}</span></>}
      </nav>
      <header className={a.top}>
        <div>
          <h1>{heading}</h1>
          {singleton && <p>{col.description}</p>}
        </div>
      </header>

      {query.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p>}
      {query.saved && <p className={`${a.notice} ${a.noticeOk}`}>Сохранено. Изменения уже на сайте.</p>}

      <form action={saveItem} className={a.form} data-admin-save="save">
        <input type="hidden" name="__section" value={col.key} />
        {!singleton && !isNew && <input type="hidden" name="__id" value={id} />}
        <div className={a.panel}>
          <FormFields
            fields={await resolveFields(
              col.fields.filter((field) => !(col.key === "service-pages" && field.name === "groupHref" && item.isGroup)),
            )}
            item={item}
            isNew={isNew}
          />
        </div>
        <aside className={a.aside}>
          <button type="submit" className={`${a.btn} ${a.btnPrimary}`}>{isNew ? "Добавить на сайт" : "Сохранить"}</button>
          {!singleton && <Link href={`/admin/${col.key}`} className={`${a.btn} ${a.btnGhost}`}>Отмена</Link>}
          {url && <a href={url} target="_blank" rel="noopener noreferrer" className={`${a.btn} ${a.btnGhost}`}>Открыть на сайте</a>}
          <p>Сохранение сразу обновляет сайт. Выбранные фото и файлы загружаются вместе с формой. Поля со звёздочкой обязательны.</p>
        </aside>
      </form>
    </>
  );
}
