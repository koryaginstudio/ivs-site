import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PendingBlock } from "@/components/PendingBlock";
import { YandexOfficesMap } from "@/components/YandexOfficesMap";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { getSiteContacts } from "@/lib/site-contacts";
import s from "./contacts.module.css";

export const metadata: Metadata = {
  title: "Контакты — ЗАО «ИВС-Сети»",
  description: "Контакты центрального офиса ЗАО «ИВС-Сети» в Перми и подразделений в Березниках и Кирове.",
};

export default async function ContactsPage() {
  const [contacts, page] = await Promise.all([getSiteContacts(), getSitePage("contacts-page")]);
  const centralOffice = contacts.offices[0];
  const blocks = page?.blocks ?? [];

  return (
    <>
      <Header />
      <main className={s.contactsPage}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{fieldValue(blocks.find((block) => block.id === "head"), "title", "Контакты")}</span>
        </nav>

        {blocks.map((block) => {
          if (block.kind === "page-head") {
            return (
              <header className={s.pageHead} key={block.id}>
                <h1>{fieldValue(block, "title", "Контакты")}</h1>
              </header>
            );
          }
          if (block.kind === "contacts-central" && centralOffice) {
            return (
              <section className={s.central} aria-labelledby="central-office-title" key={block.id}>
                <div className={s.centralCopy}>
                  <span className={s.eyebrow}>{fieldValue(block, "eyebrow", "Центральный офис")}</span>
                  <h2 id="central-office-title">{contacts.address}</h2>
                  <dl className={s.contactList}>
                    <div>
                      <dt>{fieldValue(block, "phoneLabel", "Справочная служба")}</dt>
                      <dd><a href={centralOffice.phoneHref}>{centralOffice.phone}</a></dd>
                    </div>
                    <div>
                      <dt>{fieldValue(block, "emailLabel", "E-mail")}</dt>
                      <dd><a href={`mailto:${contacts.email}`}>{contacts.email}</a></dd>
                    </div>
                  </dl>
                  <a
                    className={s.questionLink}
                    href={`mailto:${contacts.email}?subject=%D0%92%D0%BE%D0%BF%D1%80%D0%BE%D1%81%20%D1%81%20%D1%81%D0%B0%D0%B9%D1%82%D0%B0`}
                  >
                    {fieldValue(block, "button", "Задать вопрос")}
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                </div>
                <YandexOfficesMap offices={contacts.offices} />
              </section>
            );
          }
          if (block.kind === "contacts-offices") {
            return (
              <section className={s.departments} aria-labelledby="departments-title" key={block.id}>
                <div className={s.departmentsIntro}>
                  <h2 id="departments-title">{fieldValue(block, "title", "Наши подразделения")}</h2>
                  <p>{fieldValue(block, "text", "Наша компания имеет широкую сеть региональных представительств и дилеров. Вы можете обратиться в ближайший к Вам офис для получения дополнительных консультаций.")}</p>
                </div>
                <div className={s.officeList}>
                  {contacts.offices.map((office) => (
                    <article className={s.officeRow} key={office.city}>
                      <h3>{office.city}</h3>
                      <p className={s.officeAddress}>{office.address}</p>
                      <div className={s.officeContacts}>
                        <div className={s.officeMainContacts}>
                          {office.emails.map((email) => (
                            <a href={`mailto:${email}`} key={email}>{email}</a>
                          ))}
                          <a className={s.officePhone} href={office.phoneHref}>{office.phone}</a>
                        </div>
                        {office.service ? (
                          <div className={s.service}>
                            <span>{office.service.label}</span>
                            <a href={`mailto:${office.service.email}`}>{office.service.email}</a>
                            <a className={s.officePhone} href={office.service.phoneHref}>{office.service.phone}</a>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          }
          if (block.kind === "pending") return <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />;
          return null;
        })}
      </main>
      <Footer />
    </>
  );
}
