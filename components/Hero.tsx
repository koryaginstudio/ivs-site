import { heroV2 } from "@/components/ivs-content";
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import { HeroIllustration } from "./HeroIllustration";
import s from "../app/home.module.css";

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Один продающий экран: заголовок, описание, две кнопки и 3D-иллюстрация.
// accent — версия 2.2: плашка залита радиальным градиентом акцентного цвета (референс — cortel.cloud/importozameshhenie-vmware).
export function Hero({ accent = false, copy }: { accent?: boolean; copy?: SiteBlock }) {
  const slogan = fieldValue(copy, "slogan", "Создаём\nбудущее").split("\n");
  return (
      <section className={s.hero}>
        <div className={accent ? `${s.panel} ${s.panelAccent}` : s.panel}>
          <div className={s.copy}>
            <h1 className={`${s.title} ${s.reveal}`} style={{ "--i": 0 } as React.CSSProperties}>
              {fieldValue(copy, "title", heroV2.title)} <span className={s.titleAccent}>{fieldValue(copy, "accent", heroV2.accent)}</span>
            </h1>
            <p className={`${s.lead} ${s.reveal}`} style={{ "--i": 1 } as React.CSSProperties}>
              {fieldValue(copy, "text", heroV2.text)}
            </p>
          </div>

          {/* 3D-иллюстрация акцентного цвета; за ней — мягкое красное свечение */}
          <div className={`${s.visual} ${s.reveal}`} style={{ "--i": 1 } as React.CSSProperties}>
            {/* Логотип «ИВС. Создаём будущее» над 3D - просьба руководства ИВС 24.11.2026.
                Знак не перерисован, слоган набран текстом, как в шапке старого сайта. */}
            <div className={s.heroBrand}>
              <img className={s.heroBrandMark} src="/ivs-mark-v2.svg" width={96} height={96} alt="ИВС" />
              <span className={s.heroBrandSlogan}>{slogan[0]}{slogan[1] ? <><br />{slogan[1]}</> : null}</span>
            </div>
            <div className={s.glassScene}>
              <span className={s.blobA} aria-hidden="true" />
              <span className={s.blobB} aria-hidden="true" />
              <HeroIllustration />
            </div>
          </div>

          <div className={`${s.actions2} ${s.reveal}`} style={{ "--i": 2 } as React.CSSProperties}>
            <a href="/services/" className={`${s.btn} ${s.btnPrimary}`}>
              <span className={s.btnChip}>
                <ArrowIcon />
              </span>
              {fieldValue(copy, "primary", "Все компетенции")}
            </a>
            <a href="/projects/" className={`${s.btn} ${s.btnSecondary}`}>
              <span className={s.btnChip}>
                <ArrowIcon />
              </span>
              {fieldValue(copy, "secondary", "Реализованные проекты")}
            </a>
          </div>
        </div>
      </section>
  );
}
