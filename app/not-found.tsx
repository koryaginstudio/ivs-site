import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SiteButton } from "@/components/SiteButton";
import { buttonsOf, fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import s from "./not-found.module.css";

export default async function NotFound() {
  const copy = (await getSitePage("not-found"))?.blocks.find((block) => block.id === "head");
  return (
    <>
      <Header />
      <main className={s.wrap}>
        <span aria-hidden="true">404</span>
        <div>
          <h1>{fieldValue(copy, "title", "Страница не найдена")}</h1>
          <p>{fieldValue(copy, "text", "Проверьте адрес или найдите нужный раздел через поиск.")}</p>
          <div className={s.actions}>
            {buttonsOf("not-found", copy ?? { id: "head", kind: "not-found", title: "", fields: [] }).map((button, index) => (
              <SiteButton key={button.id} button={button} fallbackHref={index === 0 ? "/" : "/search/"} />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
