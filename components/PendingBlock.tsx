import { Reveal } from "./Reveal";
import s from "../app/home.module.css";

export function PendingBlock({ text = "Разработка в процессе" }: { text?: string }) {
  return (
    <Reveal as="section" className={s.section} ariaLabel="Новый блок">
      <p>{text}</p>
    </Reveal>
  );
}
