"use client";

import { Reveal } from "./Reveal";
import { useEffect, useRef, useState } from "react";
import { about } from "@/components/ivs-content";
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import s from "../app/home.module.css";

// О компании коротко: формулировка из раздела «О компании» ivs-corp.ru, цифры — с главной старого сайта.
// Контрастная красная плашка: слева текст и цифры, справа корпоративный ролик ИВС (прислан заказчиком 25.11.2026).
export function About({ copy }: { copy?: SiteBlock }) {
  const numbers = [
    { value: fieldValue(copy, "num1Value", about.numbers[0].value), label: fieldValue(copy, "num1Label", about.numbers[0].label) },
    { value: fieldValue(copy, "num2Value", about.numbers[1].value), label: fieldValue(copy, "num2Label", about.numbers[1].label) },
  ];
  const videoRef = useRef<HTMLVideoElement>(null);
  // До чтения системной настройки движение запрещено, чтобы reduced-motion не запускался даже на кадр.
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reducedMotion) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [reducedMotion]);

  return (
    <Reveal as="section" className={s.section} ariaLabel="О компании">
      <div className={s.aboutPanel}>
        <div className={s.aboutMain}>
          <h2 className={s.aboutTitle}>{fieldValue(copy, "title", about.title)}</h2>
          <p className={s.aboutText}>{fieldValue(copy, "text", about.text)}</p>
          <ul className={s.aboutNums}>
            {numbers.map((n) => (
              <li key={n.label} className={s.aboutNum}>
                <span className={s.aboutNumValue}>{n.value}</span>
                <span className={s.aboutNumLabel}>{n.label}</span>
              </li>
            ))}
          </ul>
          <a href={about.href} className={`${s.btn} ${s.btnSecondary} ${s.aboutBtn}`}>
            <span className={s.btnChip}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {fieldValue(copy, "button", "Подробнее о компании")}
          </a>
        </div>
        <div className={s.aboutMedia}>
          <video
            ref={videoRef}
            className={s.aboutVideo}
            src={about.video}
            poster={about.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Корпоративный видеоролик ЗАО «ИВС-Сети»"
          />
        </div>
      </div>
    </Reveal>
  );
}
