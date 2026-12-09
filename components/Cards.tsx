import { Reveal } from "./Reveal";
import { IndustryCard } from "./IndustryCard";
import { SectionHead } from "./SectionHead";
import s from "../app/home.module.css";
import styles from "./IndustryCards.module.css";
import { industryGroups } from "@/lib/project-filters";

const projects = "/projects/";
const stats = [
  { value: "1400+", label: "крупных ИТ-проектов" },
  { value: "200+", label: "сертифицированных специалистов" },
  // вместо «36 лет» - просьба заказчика 24.11.2026
  { value: "Since 1990", label: "на рынке ИТ" },
];

export function Cards() {
  return (
    <Reveal as="section" className={s.cards} ariaLabel="Направления деятельности">
      {/* Цифры отдельной плашкой, отрасли — своим блоком ниже (правка 09.12.2026: «преимущества и отрасли в одном») */}
      <div className={`${styles.introStatement} ${styles.statsPanel}`} aria-label="ЗАО «ИВС-Сети» в цифрах">
        {stats.map(({ value, label }) => (
          <div className={styles.proof} key={value}>
            <strong className={styles.proofValue}>{value}</strong>
            <span className={styles.proofLabel}>{label}</span>
          </div>
        ))}
      </div>
      <header className={styles.industriesHead}>
        <SectionHead title="Отрасли" />
      </header>
      <ul className={`${s.cardGrid} ${s.cardGridGroups}`}>
        {industryGroups.map(({ slug, icon, label }) => (
          <li key={slug}>
            <IndustryCard icon={icon} label={label} href={`${projects}?industries=${slug}`} />
          </li>
        ))}
      </ul>
      {/* «Все проекты» под карточками отраслей (правка 09.12.2026) */}
      <div className={styles.more}>
        <a href={projects} className={s.headLink}>
          Все проекты
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </Reveal>
  );
}
