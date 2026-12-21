"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Страница компетенции должна открываться сверху. Если браузер сохранил прошлую прокрутку,
// возвращаем страницу к началу.
export function ScrollReset() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname.startsWith("/services")) return;
    if (location.hash) return;
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const toTop = () => window.scrollTo(0, 0);
    toTop();
    const frame = requestAnimationFrame(toTop);
    const timer = window.setTimeout(toTop, 80);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      history.scrollRestoration = previous;
    };
  }, [pathname]);

  return null;
}
