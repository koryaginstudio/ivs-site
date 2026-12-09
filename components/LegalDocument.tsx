import Link from "next/link";
import s from "../app/home.module.css";
import l from "./LegalDocument.module.css";

// Юридический документ на сайте (правка 09.12.2026 — раньше вели на старый сайт).
const isHeading = (line: string) => /^\d+\.\s+[А-ЯЁ0-9 ,()«»-]+$/.test(line);
// «1. ОБЩИЕ ПОЛОЖЕНИЯ» → «1. Общие положения»
const headingCase = (line: string) =>
  line.toLowerCase().replace(/^(\d+\.\s+)(.)/, (_, n: string, c: string) => n + c.toUpperCase()).replace(/зао/g, "ЗАО").replace(/«ивс-сети»/g, "«ИВС-Сети»");
const isItem = (line: string) => /^-\s*/.test(line);

export function LegalDocument({ title, note, lines, other }: {
  title: string;
  note?: string;
  lines: string[];
  other: { label: string; href: string };
}) {
  const blocks: ({ kind: "h" | "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const line of lines) {
    if (isItem(line)) {
      const text = line.replace(/^-\s*/, "");
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(text);
      else blocks.push({ kind: "ul", items: [text] });
    } else blocks.push({ kind: isHeading(line) ? "h" : "p", text: line });
  }

  return (
    <main className={s.staticPage}>
      <div className={`${s.staticWrap} ${l.doc}`}>
        {note && <p className={l.note}>{note}</p>}
        <h1 className={s.staticTitle}>{title}</h1>
        {blocks.map((block, index) =>
          block.kind === "ul" ? (
            <ul key={index} className={l.list}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>
          ) : block.kind === "h" ? (
            <h2 key={index} className={l.h}>{headingCase(block.text)}</h2>
          ) : (
            <p key={index}>{block.text}</p>
          ),
        )}
        <p className={l.other}>
          См. также: <Link href={other.href} className={s.staticLink}>{other.label}</Link>
        </p>
      </div>
    </main>
  );
}
