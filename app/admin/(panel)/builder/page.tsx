import Link from "next/link";
import a from "../../admin.module.css";

// Заготовка под конструктор страниц и новых разделов — функционал обсуждается с ИВС.
export default function BuilderPage() {
  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Добавить раздел</span></nav>
      <header className={a.top}>
        <div>
          <h1>Добавить раздел</h1>
          <p>Конструктор новых разделов и страниц сайта.</p>
        </div>
      </header>
      <section className={a.soon}>
        <span className={a.soonBadge}>В разработке</span>
        <h2>Скоро здесь можно будет собирать новые страницы и разделы сайта</h2>
        <p>Готовые блоки в стиле сайта — заголовок, текст с фото, карточки, видео, форма заявки — без участия разработчика. Состав конструктора сейчас согласовываем.</p>
        <Link href="/admin" className={`${a.btn} ${a.btnGhost}`}>Вернуться к обзору</Link>
      </section>
    </>
  );
}
