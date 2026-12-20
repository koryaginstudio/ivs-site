import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import s from "./not-found.module.css";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className={s.wrap}>
        <span aria-hidden="true">404</span>
        <div>
          <h1>Страница не найдена</h1>
          <p>Проверьте адрес или найдите нужный раздел через поиск.</p>
          <Link href="/">На главную</Link>
          <Link href="/search">Поиск по сайту</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
