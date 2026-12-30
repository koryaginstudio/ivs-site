"use client";

import { useRef, type DragEvent, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { cancelTrackScroll } from "./animateTrackScroll";

// Перетаскивание горизонтальной ленты мышью. Тач остаётся нативным свайпом.
// Клик по карточке срабатывает только если указатель почти не сдвинулся.
export function useDragScroll(trackRef: RefObject<HTMLElement | null>) {
  const drag = useRef<{ x: number; scroll: number; moved: boolean; id: number } | null>(null);
  const suppressClick = useRef(false);

  const holdReleasedPosition = (track: HTMLElement, left: number) => {
    // После ручного жеста snap нельзя возвращать: mandatory откатит ленту к началу карточки.
    track.style.scrollSnapType = "none";
    track.style.scrollBehavior = "auto";
    track.scrollLeft = left;
    requestAnimationFrame(() => {
      if (trackRef.current === track) track.scrollLeft = left;
    });
  };

  const finish = (pointerId?: number) => {
    const track = trackRef.current;
    const state = drag.current;
    if (!state) return;
    if (track && pointerId != null && track.hasPointerCapture(pointerId)) {
      try {
        track.releasePointerCapture(pointerId);
      } catch {
        // Указатель уже отпущен.
      }
    }
    if (state.moved) {
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
    if (track) {
      const left = track.scrollLeft;
      if (state.moved) holdReleasedPosition(track, left);
      track.removeAttribute("data-dragging");
      if (state.moved) track.scrollLeft = left;
      else {
        track.style.scrollSnapType = "";
        track.style.scrollBehavior = "";
      }
    }
    drag.current = null;
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const track = trackRef.current;
      if (track) cancelTrackScroll(track);
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      if (!track) return;
      drag.current = { x: event.clientX, scroll: track.scrollLeft, moved: false, id: event.pointerId };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const state = drag.current;
      const track = trackRef.current;
      if (!state || !track) return;
      const delta = event.clientX - state.x;
      if (!state.moved && Math.abs(delta) > 6) {
        state.moved = true;
        track.setAttribute("data-dragging", "");
        track.style.scrollSnapType = "none";
        track.style.scrollBehavior = "auto";
        try {
          track.setPointerCapture(state.id);
        } catch {
          // Синтетические события без активного указателя продолжают жест, пока курсор над лентой.
        }
      }
      if (state.moved) {
        event.preventDefault();
        track.scrollLeft = state.scroll - delta;
      }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      finish(event.pointerId);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      finish(event.pointerId);
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!suppressClick.current) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick.current = false;
    },
    onDragStart(event: DragEvent<HTMLElement>) {
      event.preventDefault();
    },
  };
}
