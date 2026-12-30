"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { NewsPhoto } from "@/components/NewsPhoto";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import s from "./PhotoGallery.module.css";

type Viewer = {
  photos: string[];
  label: string;
  open: (index: number) => void;
};

const PhotoContext = createContext<Viewer | null>(null);

function reduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PhotoViewer({ photos, label, children }: { photos: string[]; label: string; children: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null);
  const [dir, setDir] = useState(0);
  const touchX = useRef<number | null>(null);
  const titleId = useId();

  const close = () => setOpen(null);
  const show = (index: number) => {
    if (!photos[index]) return;
    setDir(0);
    setOpen(index);
  };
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
    if (open === null || !photos.length) return;
    const next = photos[(open + 1) % photos.length];
    const prev = photos[(open - 1 + photos.length) % photos.length];
    [next, prev].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [open, photos]);

  const lightbox = open === null || !photos[open] ? null : createPortal(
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
    <PhotoContext.Provider value={{ photos, label, open: show }}>
      {children}
      {lightbox}
    </PhotoContext.Provider>
  );
}

export function PhotoOpen({
  index,
  className,
  children,
  label,
  suppressOpenRef,
}: {
  index: number;
  className?: string;
  children: ReactNode;
  label?: string;
  suppressOpenRef?: MutableRefObject<boolean>;
}) {
  const viewer = useContext(PhotoContext);
  if (!viewer?.photos[index]) return <>{children}</>;
  return (
    <button
      type="button"
      className={className || s.open}
      aria-label={label || `${viewer.label}: открыть фото ${index + 1} из ${viewer.photos.length}`}
      onClick={() => {
        if (suppressOpenRef?.current) return;
        viewer.open(index);
      }}
    >
      {children}
    </button>
  );
}

function visiblePhotoIndex(node: HTMLUListElement) {
  const slides = [...node.children] as HTMLElement[];
  if (!slides.length) return 0;
  const maxScroll = node.scrollWidth - node.clientWidth;
  if (maxScroll > 2 && node.scrollLeft >= maxScroll - 2) return slides.length - 1;
  const marker = node.scrollLeft + Math.min(48, node.clientWidth * 0.12);
  let current = 0;
  for (let index = 0; index < slides.length; index += 1) {
    if (slides[index].offsetLeft <= marker) current = index;
    else break;
  }
  return current;
}

export function PhotoStrip({ className }: { className?: string }) {
  const viewer = useContext(PhotoContext);
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const [scrollable, setScrollable] = useState(false);
  const [current, setCurrent] = useState(0);
  const drag = useRef<{ x: number; scroll: number; moved: boolean; pointerId: number } | null>(null);
  const suppressOpen = useRef(false);
  const animationFrame = useRef<number | null>(null);
  const targetIndex = useRef(0);
  const programmatic = useRef(false);
  const [dragging, setDragging] = useState(false);

  const stopAnimation = () => {
    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
    }
    programmatic.current = false;
  };

  const sync = () => {
    const node = track.current;
    if (!node) return;
    const overflow = node.scrollWidth - node.clientWidth > 2;
    setScrollable(overflow);
    setEdges({
      start: node.scrollLeft < 2,
      end: !overflow || node.scrollLeft >= node.scrollWidth - node.clientWidth - 2,
    });
    const next = visiblePhotoIndex(node);
    if (!programmatic.current && !drag.current) targetIndex.current = next;
    setCurrent(next);
  };

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    node.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", sync);
      stopAnimation();
    };
  }, [viewer?.photos.length]);

  if (!viewer?.photos.length) return null;

  const finishScroll = (index: number) => {
    animationFrame.current = null;
    programmatic.current = false;
    targetIndex.current = index;
    setCurrent(index);
    sync();
  };

  const animateScroll = (target: number, index: number) => {
    const node = track.current;
    if (!node) return;
    stopAnimation();
    const start = node.scrollLeft;
    const end = Math.max(0, Math.min(target, node.scrollWidth - node.clientWidth));
    targetIndex.current = index;
    setCurrent(index);
    if (reduceMotion() || Math.abs(end - start) < 1) {
      node.scrollLeft = end;
      finishScroll(index);
      return;
    }
    programmatic.current = true;
    let startedAt: number | null = null;
    // Как у ленты отзывов: cubic ease-out, длительность чуть длиннее из-за ширины кадра.
    const duration = Math.min(560, Math.max(420, Math.round(300 + Math.abs(end - start) * 0.2)));
    const tick = (now: number) => {
      if (startedAt === null) startedAt = now;
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.scrollLeft = start + (end - start) * eased;
      if (progress < 1) animationFrame.current = requestAnimationFrame(tick);
      else finishScroll(index);
    };
    animationFrame.current = requestAnimationFrame(tick);
  };

  const move = (direction: number) => {
    const node = track.current;
    if (!node) return;
    const slides = [...node.children] as HTMLElement[];
    if (!slides.length) return;
    if (!programmatic.current) targetIndex.current = visiblePhotoIndex(node);
    const next = Math.max(0, Math.min(targetIndex.current + direction, slides.length - 1));
    const slide = slides[next];
    animateScroll(slide ? slide.offsetLeft : node.scrollLeft + direction * Math.max(node.clientWidth * 0.75, 220), next);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    if (event.button !== 0 || event.pointerType === "touch") return;
    const node = track.current;
    if (!node) return;
    stopAnimation();
    targetIndex.current = visiblePhotoIndex(node);
    drag.current = { x: event.clientX, scroll: node.scrollLeft, moved: false, pointerId: event.pointerId };
    const finish = (up: PointerEvent) => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      endDrag(up);
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLUListElement>) => {
    const state = drag.current;
    const node = track.current;
    if (!state || !node) return;
    const delta = event.clientX - state.x;
    if (!state.moved && Math.abs(delta) > 6) {
      state.moved = true;
      setDragging(true);
      try {
        node.setPointerCapture(state.pointerId);
      } catch {
        // Синтетические события без активного указателя продолжают жест, пока курсор над лентой.
      }
    }
    if (state.moved) node.scrollLeft = state.scroll - delta;
  };

  const endDrag = (event: { pointerId: number }) => {
    const node = track.current;
    const state = drag.current;
    if (!state) return;
    if (node?.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
    if (state.moved) {
      suppressOpen.current = true;
      window.setTimeout(() => { suppressOpen.current = false; }, 80);
    }
    drag.current = null;
    setDragging(false);
    sync();
  };

  const showNav = viewer.photos.length > 1;
  const total = viewer.photos.length;

  return (
    <div className={`${s.strip} ${className || ""}`}>
      <ul
        ref={track}
        className={s.slider}
        data-dragging={dragging || undefined}
        aria-label={viewer.label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {viewer.photos.map((src, index) => (
          <li key={src} className={s.slide}>
            <PhotoOpen index={index} className={s.slideOpen} suppressOpenRef={suppressOpen}>
              <ResponsivePhoto src={src} alt="" size="full" fit="contain" onLoad={sync} />
            </PhotoOpen>
          </li>
        ))}
      </ul>
      {showNav ? (
        <div className={s.stripBar}>
          <p className={s.stripCount} aria-live="polite">{current + 1} / {total}</p>
          <div className={s.stripNav} data-scrollable={scrollable || undefined}>
            <button type="button" className={s.stripArrow} disabled={!scrollable || edges.start} aria-label="Предыдущие фото" onClick={() => move(-1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M19 12H5m6-6-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className={s.stripArrow} disabled={!scrollable || edges.end} aria-label="Следующие фото" onClick={() => move(1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type GalleryProps = {
  photos: string[];
  label: string;
  listClassName?: string;
  mediaClassName?: string;
  buttonClassName?: string;
};

export function PhotoGallery({ photos, label, listClassName, mediaClassName, buttonClassName }: GalleryProps) {
  return (
    <PhotoViewer photos={photos} label={label}>
      <ul className={listClassName} aria-label={label}>
        {photos.map((src, index) => (
          <li key={src}>
            <PhotoOpen index={index} className={buttonClassName || s.open}>
              <NewsPhoto src={src} alt="" size="card" className={mediaClassName} />
            </PhotoOpen>
          </li>
        ))}
      </ul>
    </PhotoViewer>
  );
}
