import { Reveal } from "./Reveal";
import { IndustryCard } from "./IndustryCard";
import { SectionHead } from "./SectionHead";
import s from "../app/home.module.css";
import styles from "./IndustryCards.module.css";
import { getIndustryGroups } from "@/lib/site-data";
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";

const projects = "/projects/";
const stats = [
  { value: "1400+", label: "крупных ИТ-проектов" },
  { value: "200+", label: "сертифицированных специалистов" },
  // «Since 1990» / «на рынке ИТ» → «1990» / «Год основания» (письмо 10–11.12.2026)
  { value: "1990", label: "Год основания" },
];

export async function Cards({ copy }: { copy?: SiteBlock }) {
  const groups = await getIndustryGroups();
  if (!groups.length) return null;
  const statsNow = [
    { value: fieldValue(copy, "stat1Value", stats[0].value), label: fieldValue(copy, "stat1Label", stats[0].label) },
    { value: fieldValue(copy, "stat2Value", stats[1].value), label: fieldValue(copy, "stat2Label", stats[1].label) },
    { value: fieldValue(copy, "stat3Value", stats[2].value), label: fieldValue(copy, "stat3Label", stats[2].label) },
  ];
  return (
    <Reveal as="section" className={s.cards} ariaLabel="Направления деятельности">
      {/* Цифры отдельной плашкой, отрасли — своим блоком ниже (правка 09.12.2026: «преимущества и отрасли в одном») */}
      <div className={`${styles.introStatement} ${styles.statsPanel}`} aria-label="ЗАО «ИВС-Сети» в цифрах">
        {statsNow.map(({ value, label }) => (
          <div className={styles.proof} key={value}>
            <strong className={styles.proofValue}>{value}</strong>
            <span className={styles.proofLabel}>{label}</span>
          </div>
        ))}
      </div>
      <header className={styles.industriesHead}>
        <SectionHead title={fieldValue(copy, "title", "Отрасли")} linkHref={projects} linkLabel={fieldValue(copy, "button", "Все проекты")} />
      </header>
      <ul className={`${s.cardGrid} ${s.cardGridGroups}`}>
        {groups.map(({ slug, icon, label }) => (
          <li key={slug}>
            <IndustryCard icon={icon} label={label} href={`${projects}?industries=${slug}`} />
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
