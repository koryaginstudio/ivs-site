import { safeHref, type SiteButton as SiteButtonData } from "@/lib/site-copy-defaults";
import s from "../app/home.module.css";

function contrast(color: string) {
  const value = color.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? "#1f1e1e" : "#ffffff";
}

export function ButtonIcon({ icon }: { icon: SiteButtonData["icon"] }) {
  if (icon === "none") return null;
  if (icon === "projects") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 8.5h16V19H4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 8.5V6.5h6v2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M4 12.5h16" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }
  if (icon === "chevron") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === "phone") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 13l4 1.5V18a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === "mail") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 6h16v12H4z" stroke="currentColor" strokeWidth="1.8" />
        <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteButton({ button, fallbackHref = "/", className }: { button: SiteButtonData; fallbackHref?: string; className?: string }) {
  const href = safeHref(button.href, fallbackHref);
  const custom = button.color ? { background: button.color, borderColor: button.color, color: contrast(button.color) } : undefined;
  if (button.tone === "link") {
    return (
      <a href={href} className={`${s.headLink}${className ? ` ${className}` : ""}`} style={button.color ? { color: button.color } : undefined}>
        {button.label}
        <ButtonIcon icon={button.icon} />
      </a>
    );
  }
  const tone = button.tone === "secondary" ? s.btnSecondary : s.btnPrimary;
  return (
    <a href={href} className={`${s.btn} ${tone}${className ? ` ${className}` : ""}`} style={custom}>
      {button.icon !== "none" ? (
        <span className={s.btnChip}>
          <ButtonIcon icon={button.icon} />
        </span>
      ) : null}
      {button.label}
    </a>
  );
}
