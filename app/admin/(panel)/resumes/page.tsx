import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { listResumeApplications } from "@/lib/admin/submissions";
import { deleteResume } from "../../actions";
import a from "../../admin.module.css";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const formatWhen = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export default async function ResumesPage({ searchParams }: Props) {
  const query = await searchParams;
  const items = await listResumeApplications();

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Резюме</span></nav>
      <header className={a.top}>
        <div>
          <h1>Резюме</h1>
          <p>Отклики с формы на странице вакансий. Файл можно скачать, запись удалить.</p>
        </div>
      </header>

      {query.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p>}
      {query.saved && <p className={`${a.notice} ${a.noticeOk}`}>Сохранено. Запись удалена.</p>}

      {items.length ? (
        <div className={a.tableWrap}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Вакансия</th>
                <th>Имя</th>
                <th>Телефон</th>
                <th>E-mail</th>
                <th>Комментарий</th>
                <th>Файл</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td className={a.muted}>{formatWhen(row.createdAt)}</td>
                  <td>{row.vacancyTitle}</td>
                  <td>{row.name}</td>
                  <td>{row.phone}</td>
                  <td>{row.email}</td>
                  <td className={a.muted}>{row.comment || "—"}</td>
                  <td><a href={`/api/admin/resumes/${row.id}`}>{row.fileName}</a></td>
                  <td>
                    <form action={deleteResume} data-admin-save="delete">
                      <input type="hidden" name="id" value={row.id} />
                      <ConfirmSubmit className={`${a.btn} ${a.btnDanger} ${a.btnSmall}`} title="Удалить" message={`Удалить отклик «${row.name}»?`}>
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
        <p className={a.muted}>Пока нет откликов на вакансии.</p>
      )}
    </>
  );
}
