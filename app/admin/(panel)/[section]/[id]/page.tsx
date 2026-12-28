import Link from "next/link";
import { notFound } from "next/navigation";
import { findCollection, resolveFields } from "@/lib/admin/collections";
import { decodeId, loadList, loadSingle, type Item } from "@/lib/admin/data";
import { listEventRegistrations, registrationName } from "@/lib/admin/submissions";
import { FormFields } from "@/components/admin/FormFields";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { deleteRegistration, saveItem } from "../../../actions";
import a from "../../../admin.module.css";

type Props = { params: Promise<{ section: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> };

const formatWhen = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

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

  const heading = singleton
    ? col.title
    : isNew
      ? (col.key === "news" && item.kind === "event" ? "Добавить мероприятие" : `Добавить ${col.noun}`)
      : String(item.title ?? item.label ?? item.name ?? col.noun);
  const url = !isNew ? col.publicUrl?.(item) : null;
  const eventSlug = col.key === "news" && item.kind === "event" && !isNew ? String(item.slug ?? "") : "";
  const registrations = eventSlug ? await listEventRegistrations(eventSlug) : [];
  const takenSlugs = isNew && col.idKey === "slug"
    ? (await loadList(col)).map((entry) => String(entry.slug ?? "")).filter(Boolean)
    : [];
  const back = `/admin/${col.key}/${id}`;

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
            takenSlugs={takenSlugs}
          />
        </div>
        <aside className={a.aside}>
          <button type="submit" className={`${a.btn} ${a.btnPrimary}`}>{isNew ? "Добавить на сайт" : "Сохранить"}</button>
          {!singleton && <Link href={`/admin/${col.key}`} className={`${a.btn} ${a.btnGhost}`}>Отмена</Link>}
          {url && <a href={url} target="_blank" rel="noopener noreferrer" className={`${a.btn} ${a.btnGhost}`}>Открыть на сайте</a>}
          {eventSlug ? <a className={`${a.btn} ${a.btnGhost}`} href="#registrations">Регистрации ({registrations.length})</a> : null}
          <p>Сохранение сразу обновляет сайт. Дождитесь загрузки всех файлов, затем сохраните карточку. Поля со звёздочкой обязательны.</p>
        </aside>
      </form>

      {eventSlug ? (
        <section id="registrations" className={a.registrations}>
          <div className={a.registrationsHead}>
            <h2>Регистрации</h2>
            <a className={`${a.btn} ${a.btnGhost}`} href={`/api/admin/event-registrations?slug=${encodeURIComponent(eventSlug)}`}>Скачать Excel</a>
          </div>
          {registrations.length ? (
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Фамилия</th>
                    <th>Имя</th>
                    <th>Отчество</th>
                    <th>Телефон</th>
                    <th>E-mail</th>
                    <th>Компания</th>
                    <th>Должность</th>
                    <th>Комментарий</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((row) => (
                    <tr key={row.id}>
                      <td className={a.muted}>{formatWhen(row.createdAt)}</td>
                      <td>{row.lastName || row.name}</td>
                      <td>{row.firstName || "—"}</td>
                      <td>{row.middleName || "—"}</td>
                      <td>{row.phone}</td>
                      <td>{row.email}</td>
                      <td>{row.company}</td>
                      <td>{row.position}</td>
                      <td className={a.muted}>{row.comment || "—"}</td>
                      <td>
                        <form action={deleteRegistration} data-admin-save="delete">
                          <input type="hidden" name="slug" value={eventSlug} />
                          <input type="hidden" name="id" value={row.id} />
                          <input type="hidden" name="back" value={back} />
                          <ConfirmSubmit className={`${a.btn} ${a.btnDanger} ${a.btnSmall}`} title="Удалить" message={`Удалить регистрацию «${registrationName(row)}»?`}>
                            Удалить
                          </ConfirmSubmit>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={a.muted}>Пока нет регистраций на это мероприятие.</p>
          )}
        </section>
      ) : null}
    </>
  );
}
