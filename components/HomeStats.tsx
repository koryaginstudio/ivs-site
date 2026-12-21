import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import s from "../app/home.module.css";
import styles from "./IndustryCards.module.css";

const stats = [
  { value: "1400+", label: "крупных ИТ-проектов" },
  { value: "200+", label: "сертифицированных специалистов" },
  { value: "1990", label: "Год основания" },
];

export function HomeStats({ copy }: { copy?: SiteBlock }) {
  const statsNow = [
    { value: fieldValue(copy, "stat1Value", stats[0].value), label: fieldValue(copy, "stat1Label", stats[0].label) },
    { value: fieldValue(copy, "stat2Value", stats[1].value), label: fieldValue(copy, "stat2Label", stats[1].label) },
    { value: fieldValue(copy, "stat3Value", stats[2].value), label: fieldValue(copy, "stat3Label", stats[2].label) },
  ];
  return (
    <section className={s.homeStats} aria-label="ЗАО «ИВС-Сети» в цифрах">
      <div className={`${styles.introStatement} ${styles.statsPanel}`}>
        {statsNow.map(({ value, label }) => (
          <div className={styles.proof} key={`${value}-${label}`}>
            <strong className={styles.proofValue}>{value}</strong>
            <span className={styles.proofLabel}>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
