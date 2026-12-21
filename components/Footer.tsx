import { requisites } from "@/components/ivs-content";
import { getNav } from "@/lib/site-data";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { getSiteContacts } from "@/lib/site-contacts";
import { applyMenuLabels } from "@/lib/site-menu";
import s from "../app/home.module.css";
import { BackToTop } from "./BackToTop";

// Футер: тёмная подложка (surface-inverse из ДС), разделы и контакты — как на ivs-corp.ru.
// Документы — реальные ссылки старого сайта (проверены 20.11). «Использование cookie» -
// наша страница /cookie/: отдельного документа у ИВС нет, текст взят из их cookie-уведомления.
const soutHref = "https://ivs-corp.ru/upload/%D0%A1%D0%92%D0%9E%D0%94%D0%9D%D0%90%D0%AF%20%D0%92%D0%95%D0%94%D0%9E%D0%9C%D0%9E%D0%A1%D0%A2%D0%AC%20%D0%A1%D0%9E%D0%A3%D0%A2%20%D0%97%D0%90%D0%9E%20%D0%98%D0%92%D0%A1%20%D0%A1%D0%95%D0%A2%D0%98%2018.04.24.pdf";

export async function Footer() {
  const [rawNav, contacts, shared] = await Promise.all([getNav(), getSiteContacts(), getSitePage("shared")]);
  const footer = shared?.blocks.find((block) => block.kind === "footer");
  const header = shared?.blocks.find((block) => block.kind === "header");
  const nav = applyMenuLabels(rawNav, header);
  const company = nav.find((n) => n.kind === "menu" && n.href === "/company/");
  const services = nav.find((n) => n.kind === "mega");
  const companyItems = company?.kind === "menu" ? company.items : [];
  const serviceGroups = services?.kind === "mega" ? services.groups : [];
  const legalDocs = [
    { label: fieldValue(footer, "policy", "Политика обработки персональных данных"), href: "/policy/" },
    { label: fieldValue(footer, "agreement", "Согласие на обработку персональных данных"), href: "/agreement/" },
    { label: fieldValue(footer, "cookie", "Использование cookie"), href: "/cookie/" },
    { label: fieldValue(footer, "requisites", "Реквизиты компании"), href: "/company/requisites/" },
    { label: fieldValue(footer, "sout", "Сведения о СОУТ"), href: soutHref },
  ];

  return (
    <footer className={s.footer}>
      <div className={s.footerInner}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <img src="/ivs-mark-white.svg" alt="ИВС" width={72} height={72} className={s.footerLogo} />
            <span className={s.footerTagline}>{fieldValue(footer, "tagline", "Создаём будущее с 1990 года")}</span>
            <a href={contacts.phoneHref} className={s.footerPhone}>
              {contacts.phone}
            </a>
            <a href={`mailto:${contacts.email}`} className={s.footerMail}>
              {contacts.email}
            </a>
            <span className={s.footerAddr}>{contacts.address}</span>
          </div>

          <nav className={s.footerCol} aria-label={company?.label}>
            <span className={s.footerColTitle}>{company?.label}</span>
            {companyItems.map((i) => (
              <a key={i.label} href={i.href} className={s.footerLink}>
                {i.label}
              </a>
            ))}
          </nav>

          <nav className={s.footerCol} aria-label={services?.label ?? "Компетенции"}>
            <span className={s.footerColTitle}>{services?.label ?? "Компетенции"}</span>
            {serviceGroups.map((g) => (
              <a key={g.label} href={g.href} className={s.footerLink}>
                {g.label}
              </a>
            ))}
          </nav>

          <nav className={s.footerCol} aria-label="Разделы">
            <span className={s.footerColTitle}>{fieldValue(footer, "sections", "Разделы")}</span>
            <a href="/projects/" className={s.footerLink}>
              {fieldValue(footer, "experience", "Опыт")}
            </a>
            <a href="/info/news/" className={s.footerLink}>
              {fieldValue(footer, "news", "Новости и мероприятия")}
            </a>
            <a href="/contacts/" className={s.footerLink}>
              {fieldValue(footer, "contacts", "Контакты")}
            </a>
            <a href="https://link-services-ivs.tilda.ws/" className={s.footerLink}>
              {fieldValue(footer, "products", "Продукты Link для ВКС")}
            </a>
          </nav>

          <nav className={s.footerCol} aria-label="Документы">
            <span className={s.footerColTitle}>{fieldValue(footer, "docs", "Документы")}</span>
            {legalDocs.map((d) => (
              <a key={d.label} href={d.href} className={s.footerLink}>
                {d.label}
              </a>
            ))}
          </nav>
        </div>

        <div className={s.footerBottom}>
          {/* год обновляется автоматически, диапазон — от основания компании (1990) */}
          <span>
            © 1990–{new Date().getFullYear()} {requisites.name}
          </span>
          <BackToTop label={fieldValue(footer, "top", "Наверх")} />
        </div>
      </div>
    </footer>
  );
}
