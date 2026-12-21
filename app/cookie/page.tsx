import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import s from "../home.module.css";

export const metadata: Metadata = { title: "Использование cookie — ЗАО «ИВС-Сети»" };
export const revalidate = 300;

export default async function CookiePage() {
  const copy = (await getSitePage("cookie-page"))?.blocks.find((block) => block.id === "head");
  const categories = [
    { title: fieldValue(copy, "necessary", "Необходимые"), text: fieldValue(copy, "necessaryText", "Нужны для безопасности, авторизации, корзины и базовой работы сайта. Их нельзя отключить."), required: true },
    { title: fieldValue(copy, "prefs", "Предпочтения"), text: fieldValue(copy, "prefsText", "Запоминают язык, регион и другие выбранные вами параметры интерфейса.") },
    { title: fieldValue(copy, "analytics", "Аналитика"), text: fieldValue(copy, "analyticsText", "Помогает понять, как посетители используют сайт, и улучшать его на основе статистики посещений.") },
    { title: fieldValue(copy, "marketing", "Маркетинг"), text: fieldValue(copy, "marketingText", "Используется для оценки рекламы и показа более релевантных предложений на других площадках.") },
  ];

  return (
    <>
      <Header />
      <main className={s.staticPage}>
        <div className={s.staticWrap}>
          <h1 className={s.staticTitle}>{fieldValue(copy, "title", "Использование cookie")}</h1>
          <p className={s.staticLead}>{fieldValue(copy, "lead", "Файлы cookie - только с вашего согласия.")}</p>
          <p>{fieldValue(copy, "text", "Сайт использует необходимые cookie для работы сайта. Аналитические, функциональные и рекламные cookie включатся только после вашего выбора.")}</p>
          <p>{fieldValue(copy, "choice", "Выберите, какие категории можно использовать. Необходимые cookie всегда активны.")}</p>

          <ul className={s.cookieCats}>
            {categories.map((c) => (
              <li key={c.title} className={s.cookieCat}>
                <span className={s.cookieCatTitle}>
                  {c.title}
                  {c.required ? <span className={s.cookieCatBadge}>{fieldValue(copy, "always", "Всегда включены")}</span> : null}
                </span>
                <span className={s.cookieCatText}>{c.text}</span>
              </li>
            ))}
          </ul>

          <p>{fieldValue(copy, "keep", "Ваш выбор сохраняется на 180 дней, после чего уведомление появится снова.")}</p>
          <p>
            {fieldValue(copy, "more", "Подробнее об обработке данных:")}{" "}
            <a href="/policy/" className={s.staticLink}>
              {fieldValue(copy, "policy", "Политика обработки персональных данных")}
            </a>{" "}
            {fieldValue(copy, "and", "и")}{" "}
            <a href="/agreement/" className={s.staticLink}>
              {fieldValue(copy, "agreement", "Согласие на обработку персональных данных")}
            </a>
            .
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
