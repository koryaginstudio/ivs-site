import Link from "next/link";
import { readServerLog } from "@/lib/admin/server-log";
import a from "../../admin.module.css";

const formatWhen = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

const levelLabel: Record<string, string> = { info: "инфо", warn: "внимание", error: "ошибка" };

export default async function LogsPage() {
  const items = readServerLog();

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Логи</span></nav>
      <header className={a.top}>
        <div>
          <h1>Логи</h1>
          <p>Журнал сервера: попытки отправки почты, ответы SMTP и ошибки сохранения или загрузки. Пароли и ключи сюда не пишутся. Хранятся последние 200 записей.</p>
        </div>
      </header>

      {items.length ? (
        <div className={a.tableWrap}>
          <table className={`${a.table} ${a.logTable}`}>
            <thead>
              <tr>
                <th>Время</th>
                <th>Уровень</th>
                <th>Источник</th>
                <th>Сообщение</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, index) => (
                <tr key={row.at + "-" + index}>
                  <td className={a.muted}>{formatWhen(row.at)}</td>
                  <td><span className={a.logLevel} data-level={row.level}>{levelLabel[row.level] || row.level}</span></td>
                  <td className={a.mono}>{row.source}</td>
                  <td className={a.logMessage}>{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={a.muted}>Пока нет записей. После отправки писем и ошибок сервера они появятся здесь. Тот же журнал пишется в консоль процесса сайта.</p>
      )}
    </>
  );
}
