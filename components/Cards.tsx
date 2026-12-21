import { Reveal } from "./Reveal";
import { IndustryCard } from "./IndustryCard";
import { SectionHead } from "./SectionHead";
import s from "../app/home.module.css";
import styles from "./IndustryCards.module.css";
import { getIndustryGroups } from "@/lib/site-data";
import { buttonsOf, fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";

const projects = "/projects/";

export async function Cards({ copy }: { copy?: SiteBlock }) {
  const groups = await getIndustryGroups();
  if (!groups.length) return null;
  return (
    <Reveal as="section" className={s.cards} ariaLabel="Направления деятельности">
      <header className={styles.industriesHead}>
        <SectionHead title={fieldValue(copy, "title", "Отрасли")} buttons={buttonsOf("home", copy ?? { id: "industries", kind: "industries", title: "", fields: [] })} />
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
