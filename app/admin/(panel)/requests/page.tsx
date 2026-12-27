import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { listOrderRequests } from "@/lib/admin/submissions";
import { deleteOrderRequest } from "../../actions";
import a from "../../admin.module.css";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const formatWhen = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export default async function RequestsPage({ searchParams }: Props) {
  const query = await searchParams;
  const items = await listOrderRequests();

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Заявки с сайта</span></nav>
      <header className={a.top}>
        <div>
          <h1>Заявки с сайта</h1>
          <p>Заявки с формы «Задать вопрос» сохраняются здесь. После настройки почты на сервере письмо об новой заявке уходит на ящики из раздела «Почта».</p>
        </div>
      </header>

      {query.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p>}
      {query.saved && <p className={`${a.notice} ${a.noticeOk}`}>Сохранено. Запись удалена из Supabase.</p>}

      {items.length ? (
        <div className={a.tableWrap}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Имя</th>
                <th>Телефон</th>
                <th>E-mail</th>
                <th>Компания</th>
                <th>Услуга</th>
                <th>Проект</th>
                <th>Комментарий</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td className={a.muted}>{formatWhen(row.createdAt)}</td>
                  <td>{row.name}</td>
                  <td>{row.phone}</td>
                  <td>{row.email || "—"}</td>
                  <td>{row.company || "—"}</td>
                  <td>{row.service || "—"}</td>
                  <td className={a.muted}>{row.project || "—"}</td>
                  <td className={a.muted}>{row.comment || "—"}</td>
                  <td>
                    <form action={deleteOrderRequest} data-admin-save="delete">
                      <input type="hidden" name="id" value={row.id} />
                      <ConfirmSubmit className={`${a.btn} ${a.btnDanger} ${a.btnSmall}`} title="Удалить" message={`Удалить заявку «${row.name}»?`}>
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
        <p className={a.muted}>Пока нет заявок с сайта.</p>
      )}
    </>
  );
}
