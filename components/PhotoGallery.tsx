"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { NewsPhoto } from "@/components/NewsPhoto";
import s from "./PhotoGallery.module.css";

type Props = {
  photos: string[];
  label: string;
  listClassName?: string;
  mediaClassName?: string;
  buttonClassName?: string;
};

function reduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PhotoGallery({ photos, label, listClassName, mediaClassName, buttonClassName }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const [dir, setDir] = useState(0);
  const touchX = useRef<number | null>(null);
  const titleId = useId();

  const close = () => setOpen(null);
  const go = (step: number) => {
    setDir(step);
    setOpen((current) => current === null || photos.length < 2 ? current : (current + step + photos.length) % photos.length);
  };

  useEffect(() => {
    if (open === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, photos.length]);

  useEffect(() => {
    if (open === null) return;
    const next = photos[(open + 1) % photos.length];
    const prev = photos[(open - 1 + photos.length) % photos.length];
    [next, prev].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [open, photos]);

  const lightbox = open === null ? null : createPortal(
    <div
      className={s.overlay}
      data-motion={reduceMotion() ? "off" : "on"}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={close}
    >
      <p id={titleId} className={s.srOnly}>{label}</p>
      <button type="button" className={s.close} aria-label="Закрыть" onClick={close}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      {photos.length > 1 ? (
        <>
          <button type="button" className={`${s.nav} ${s.prev}`} aria-label="Предыдущее фото" onClick={(event) => { event.stopPropagation(); go(-1); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m15 18-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className={`${s.nav} ${s.next}`} aria-label="Следующее фото" onClick={(event) => { event.stopPropagation(); go(1); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      ) : null}
      <figure
        className={s.stage}
        style={{ "--slide-dir": dir } as CSSProperties}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={(event) => { touchX.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          const end = event.changedTouches[0]?.clientX;
          touchX.current = null;
          if (start == null || end == null) return;
          if (end - start > 48) go(-1);
          if (start - end > 48) go(1);
        }}
      >
        <img key={photos[open]} src={photos[open]} alt={`${label}, фото ${open + 1} из ${photos.length}`} />
        {photos.length > 1 ? <figcaption>{open + 1} / {photos.length}</figcaption> : null}
      </figure>
    </div>,
    document.body,
  );

  return (
    <>
      <ul className={listClassName} aria-label={label}>
        {photos.map((src, index) => (
          <li key={src}>
            <button
              type="button"
              className={buttonClassName || s.open}
              aria-label={`${label}: открыть фото ${index + 1} из ${photos.length}`}
              onClick={() => { setDir(0); setOpen(index); }}
            >
              <NewsPhoto src={src} alt="" size="card" className={mediaClassName} />
            </button>
          </li>
        ))}
      </ul>
      {lightbox}
    </>
  );
}
