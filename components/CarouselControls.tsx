"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import s from "../app/home.module.css";
import { useDragScroll } from "./useDragScroll";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={direction === "right" ? "M5 12h14m-6-6 6 6-6 6" : "M19 12H5m6-6-6 6 6 6"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CarouselControls({ trackRef, resetKey }: { trackRef: RefObject<HTMLUListElement | null>; resetKey?: string | number | null }) {
  const [position, setPosition] = useState({ start: true, end: true });
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const sync = () => setPosition({ start: track.scrollLeft < 2, end: track.scrollLeft >= track.scrollWidth - track.clientWidth - 2 });
    const observer = new ResizeObserver(sync);
    observer.observe(track);
    const mutation = new MutationObserver(sync);
    mutation.observe(track, { childList: true });
    track.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => { observer.disconnect(); mutation.disconnect(); track.removeEventListener("scroll", sync); };
  }, [trackRef]);
  useEffect(() => { trackRef.current?.scrollTo({ left: 0, behavior: "instant" }); }, [trackRef, resetKey]);
  const move = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.firstElementChild;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    track.scrollBy({ left: direction * Math.max(step, Math.floor((track.clientWidth + gap) / step) * step), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  if (position.start && position.end) return null;
  return <div className={s.partnerControls} style={{ justifyContent: "flex-end" }}>
    <div className={s.partnerArrows}>
      <button type="button" className={s.partnerArrow} disabled={position.start} aria-label="Предыдущие карточки" onClick={() => move(-1)}><Arrow direction="left" /></button>
      <button type="button" className={s.partnerArrow} disabled={position.end} aria-label="Следующие карточки" onClick={() => move(1)}><Arrow direction="right" /></button>
    </div>
  </div>;
}

export function NewsCarousel({ children, count }: { children: ReactNode; count: number }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const drag = useDragScroll(trackRef);
  return <>
    <ul className={`${s.newsGrid} ${s.newsCarousel}`} data-count={count} ref={trackRef} tabIndex={0} aria-label="Новости и мероприятия, прокручиваемая лента" {...drag}>{children}</ul>
    <CarouselControls trackRef={trackRef} resetKey={count} />
  </>;
}
