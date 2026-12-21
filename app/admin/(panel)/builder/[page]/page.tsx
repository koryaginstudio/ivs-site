import Link from "next/link";
import { notFound } from "next/navigation";
import { getSitePage } from "@/lib/site-copy";
import { SiteBlocksEditor } from "@/components/admin/SiteBlocksEditor";
import a from "../../../admin.module.css";

export default async function SectionBlocksPage({ params }: { params: Promise<{ page: string }> }) {
  const { page: pageId } = await params;
  const page = await getSitePage(pageId);
  if (!page) notFound();
  return (
    <>
      <nav className={a.crumbs}>
        <Link href="/admin">Обзор</Link><span>/</span>
        <Link href="/admin/builder">Разделы</Link><span>/</span>
        <span>{page.title}</span>
      </nav>
      <header className={a.top}>
        <div>
          <h1>{page.title}</h1>
          <p>Блоки стоят в порядке страницы. Перетащите карточку за значок слева. На главной блок можно скрыть переключателем. Тексты и кнопки сохраняются кнопкой «Сохранить».</p>
        </div>
        <a className={`${a.btn} ${a.btnGhost}`} href={page.href} target="_blank" rel="noopener noreferrer">Открыть на сайте</a>
      </header>
      <SiteBlocksEditor pageId={page.id} initial={page.blocks} />
    </>
  );
}
