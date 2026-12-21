import { Reveal } from "./Reveal";
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import { getSiteContacts } from "@/lib/site-contacts";
import { getSitePage } from "@/lib/site-copy";
import s from "../app/home.module.css";

// Контактный блок: без формы (согласовано с заказчиком) — телефон, почта, офисы, переход на страницу контактов.
export async function ContactsBlock({ title, copy }: { title?: string; copy?: SiteBlock }) {
  const [contacts, home] = await Promise.all([getSiteContacts(), copy ? Promise.resolve(null) : getSitePage("home")]);
  const block = copy ?? home?.blocks.find((item) => item.kind === "contacts");
  const heading = title ?? fieldValue(block, "title", "Как мы можем помочь вашему бизнесу?");
  return (
    <Reveal as="section" className={s.section} id="contacts" ariaLabel="Контакты">
      <div className={s.contactPanel}>
        <div className={s.contactMain}>
          <h2 className={s.contactTitle}>{heading}</h2>
          <p className={s.contactLead}>
            {fieldValue(block, "text", "Позвоните или напишите — ответим на вопросы и подберём решение под вашу задачу.")}
          </p>
          <a href={contacts.phoneHref} className={s.contactPhone}>
            {contacts.phone}
          </a>
          <a href={`mailto:${contacts.email}`} className={s.contactMail}>
            {contacts.email}
          </a>
          <span className={s.contactAddr}>{contacts.address}</span>
          <a href="/contacts/" className={`${s.btn} ${s.btnPrimary} ${s.contactBtn}`}>
            <span className={s.btnChip}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {fieldValue(block, "button", "Все контакты")}
          </a>
        </div>
        <ul className={s.officeList} aria-label="Офисы">
          {contacts.offices.map((office) => (
            <li key={office.city} className={s.office}>
              <span className={s.officeCity}>{office.city.replace(/^г\.\s*/, "")}</span>
              <span className={s.officeDetail}>{office.address.replace(/^г\.\s*[^,]+,\s*/, "")}</span>
              <span className={s.officeLinks}>
                <a href={office.phoneHref}>{office.phone}</a>
                <a href={`mailto:${office.emails[0] ?? contacts.email}`}>{office.emails[0] ?? contacts.email}</a>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
