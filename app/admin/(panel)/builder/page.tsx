import Link from "next/link";
import { getSitePages } from "@/lib/site-copy";
import a from "../../admin.module.css";

export default async function SectionsPage() {
  const pages = await getSitePages();
  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Разделы</span></nav>
      <header className={a.top}>
        <div>
          <h1>Разделы</h1>
          <p>Страницы сайта разобраны на блоки в том же порядке, что и на сайте. Внутри блока можно править текст, кнопки и, на главной, показ блока.</p>
        </div>
      </header>
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr><th>Страница</th><th>Блоков</th><th></th></tr>
          </thead>
          <tbody>
            {pages.map((page) => (
              <tr key={page.id}>
                <td><Link className={a.title} href={`/admin/builder/${page.id}`}>{page.title}</Link></td>
                <td>{page.blocks.length}</td>
                <td><a className={a.iconBtn} href={page.href} target="_blank" rel="noopener noreferrer" aria-label="Открыть на сайте">↗</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
