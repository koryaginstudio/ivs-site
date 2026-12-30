const frames = new WeakMap<HTMLElement, number>();

// Тот же ход, что у ленты отзывов: cubic ease-out за 420 мс.
const DURATION_MS = 420;

export function cancelTrackScroll(track: HTMLElement) {
  const frame = frames.get(track);
  if (frame != null) {
    cancelAnimationFrame(frame);
    frames.delete(track);
  }
}

export function animateTrackScroll(track: HTMLElement, left: number) {
  cancelTrackScroll(track);
  const max = Math.max(0, track.scrollWidth - track.clientWidth);
  const end = Math.max(0, Math.min(left, max));
  const start = track.scrollLeft;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.style.scrollSnapType = "none";
  track.style.scrollBehavior = "auto";

  const finish = () => {
    frames.delete(track);
    track.scrollLeft = end;
    track.style.scrollSnapType = "";
    track.style.scrollBehavior = "";
  };

  if (reducedMotion || Math.abs(end - start) < 1) {
    finish();
    return;
  }

  let startedAt: number | null = null;
  const tick = (now: number) => {
    if (startedAt === null) startedAt = now;
    const progress = Math.min((now - startedAt) / DURATION_MS, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    track.scrollLeft = start + (end - start) * eased;
    if (progress < 1) frames.set(track, requestAnimationFrame(tick));
    else finish();
  };
  frames.set(track, requestAnimationFrame(tick));
}

export function carouselPageTarget(track: HTMLElement, direction: number) {
  const card = track.firstElementChild;
  const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
  const step = card ? card.getBoundingClientRect().width + gap : track.clientWidth;
  if (!step) return track.scrollLeft;
  const page = Math.max(step, Math.floor((track.clientWidth + gap) / step) * step);
  const pageCards = Math.max(1, Math.round(page / step));
  const currentIndex = Math.round(track.scrollLeft / step);
  const max = Math.max(0, track.scrollWidth - track.clientWidth);
  return Math.max(0, Math.min((currentIndex + direction * pageCards) * step, max));
}
