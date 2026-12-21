import type { SiteButton } from "@/lib/site-copy-defaults";
import { SiteButton as ActionButton } from "./SiteButton";
import s from "../app/home.module.css";

// Шапка секции: один заголовок и кнопки перехода справа.
export function SectionHead({
  title,
  linkHref,
  linkLabel,
  buttons,
  aside,
}: {
  title: React.ReactNode;
  linkHref?: string;
  linkLabel?: string;
  buttons?: SiteButton[];
  aside?: React.ReactNode;
}) {
  const actions = buttons?.length
    ? buttons
    : linkHref && linkLabel
      ? [{ id: "link", label: linkLabel, href: linkHref, icon: "arrow" as const, tone: "link" as const, color: "" }]
      : [];
  return (
    <div className={s.head}>
      <h2 className={s.headTitle}>
        {title}
        {aside}
      </h2>
      {actions.length ? (
        <div className={s.headActions}>
          {actions.map((button) => (
            <ActionButton key={button.id} button={button} fallbackHref={linkHref || "/"} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
