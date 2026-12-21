"use client";

import { Reveal } from "./Reveal";
import { useEffect, useRef, useState } from "react";
import { orderHref, type DirectionIcon, type NavGroup } from "@/components/ivs-content";
import type { SiteButton } from "@/lib/site-copy-defaults";
import { DIRECTION_ICONS, SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import { SectionHead } from "./SectionHead";
import s from "../app/home.module.css";
import styles from "./Services.module.css";


const basePreviews = [
  { video: "/services/complex-projects-v3.webm", poster: "/services/complex-projects-v3.jpg", project: "Стройплощадка и инженеры" },
  { video: "/services/software-v3.webm", poster: "/services/software-v3.jpg", project: "Команда разработки" },
  { video: "/services/infrastructure-v3.webm", poster: "/services/infrastructure-v3.jpg", project: "Серверный узел" },
  { video: "/services/security-v3.webm", poster: "/services/security-v3.jpg", project: "Центр мониторинга ИБ" },
  { video: "/services/telecom-v3.webm", poster: "/services/telecom-v3.jpg", project: "Сетевое оборудование" },
  { video: "/services/engineering-v3.webm", poster: "/services/engineering-v3.jpg", project: "Инженерные системы" },
  { video: "/services/support-v3.webm", poster: "/services/support-v3.jpg", project: "Служба поддержки" },
  { video: "/services/supply-v3.webm", poster: "/services/supply-v3.jpg", project: "Склад и логистика" },
];

function subserviceLabel(count: number) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} подуслуг`;
  if (last === 1) return `${count} подуслуга`;
  if (last >= 2 && last <= 4) return `${count} подуслуги`;
  return `${count} подуслуг`;
}

type Group = NavGroup & { icon?: DirectionIcon; video?: string; poster?: string };

// Направления приходят пропсом со страницы — с правками из админки (иконка, видео, состав).
export function Services({ label = "Компетенции", href = "/services/", groups, allLabel = "Все компетенции", askLabel = "Задать вопрос", buttons }: { label?: string; href?: string; groups: Group[]; allLabel?: string; askLabel?: string; buttons?: SiteButton[] }) {
  const services = { kind: "mega" as const, label, href, groups };
  const previews = groups.map((group, index) => ({ ...basePreviews[index % basePreviews.length], ...(group.video ? { video: group.video, project: group.label } : {}), ...(group.poster ? { poster: group.poster } : {}) }));
  const [active, setActive] = useState(0);
  const [displayActive, setDisplayActive] = useState(0);
  const [layers, setLayers] = useState([0, 0]);
  const [visibleLayer, setVisibleLayer] = useState(0);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [open, setOpen] = useState(-1); // по умолчанию все направления закрыты
  // аккордеон: клик раскрывает панель и переключает видео, повторный клик закрывает;
  // внутри панели - плашка «Задать вопрос» (письмо заказчика 24.11.2026), подуслуги ведут на свои описания
  const toggle = (index: number) => {
    if (open === index) {
      setOpen(-1);
    } else {
      setActive(index);
      setOpen(index);
    }
  };
  // До чтения системной настройки движение запрещено, чтобы reduced-motion не запускался даже на кадр.
  const [reducedMotion, setReducedMotion] = useState(true);
  const previewRailRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (active === displayActive) return;
    if (layers[1 - visibleLayer] !== active) {
      setLayers((previous) => previous.map((item, index) => index === visibleLayer ? item : active));
    }
  }, [active, displayActive, layers, visibleLayer]);

  useEffect(() => {
    const incoming = 1 - visibleLayer;
    if (active === displayActive || layers[incoming] !== active) return;
    const video = videoRefs.current[incoming];
    let cancelled = false;
    let finished = false;

    const show = () => {
      if (cancelled || finished) return;
      finished = true;
      setVisibleLayer(incoming);
      setDisplayActive(active);
    };

    const poster = new Image();
    poster.src = previews[active].poster;
    const showPoster = () => void poster.decode().then(show, show);

    const play = () => {
      if (!video) return showPoster();
      if (reducedMotion) return showPoster();
      void video.play().then(show, showPoster);
    };

    if (reducedMotion || !video || video.error) showPoster();
    else if (video.readyState >= 2) play();
    else {
      video.addEventListener("loadeddata", play, { once: true });
      video.addEventListener("error", showPoster, { once: true });
    }
    const timeout = window.setTimeout(showPoster, 1100);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      video?.removeEventListener("loadeddata", play);
      video?.removeEventListener("error", showPoster);
    };
  }, [active, displayActive, layers, reducedMotion, visibleLayer]);

  useEffect(() => {
    const current = videoRefs.current[visibleLayer];
    const previous = videoRefs.current[1 - visibleLayer];
    if (reducedMotion) {
      current?.pause();
      previous?.pause();
      return;
    }
    void current?.play().catch(() => {});
    const pause = window.setTimeout(() => previous?.pause(), 380);
    return () => window.clearTimeout(pause);
  }, [visibleLayer, reducedMotion]);

  useEffect(() => {
    const rail = previewRailRef.current;
    const preview = previewRef.current;
    if (!rail || !preview) return;

    const desktop = window.matchMedia("(min-width: 941px)");
    let frame: number | null = null;
    let current = 0;
    let initialized = false;

    const getTarget = () => {
      const maxOffset = Math.max(0, rail.clientHeight - preview.offsetHeight);
      return Math.min(Math.max(100 - rail.getBoundingClientRect().top, 0), maxOffset);
    };

    const tick = () => {
      frame = null;
      if (!desktop.matches || reducedMotion) {
        preview.style.transform = "";
        initialized = false;
        return;
      }

      const target = getTarget();
      if (!initialized) {
        current = target;
        initialized = true;
      }
      const distance = target - current;
      current = Math.abs(distance) < 0.08 ? target : current + distance * 0.14;
      preview.style.transform = `translate3d(0, ${current.toFixed(2)}px, 0)`;
      if (current !== target) frame = requestAnimationFrame(tick);
    };

    const requestTick = () => {
      if (frame === null) frame = requestAnimationFrame(tick);
    };

    const handleModeChange = () => {
      initialized = false;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      requestTick();
    };

    const observer = new ResizeObserver(requestTick);
    observer.observe(rail);
    observer.observe(preview);
    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick);
    desktop.addEventListener("change", handleModeChange);
    requestTick();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", requestTick);
      window.removeEventListener("resize", requestTick);
      desktop.removeEventListener("change", handleModeChange);
      preview.style.transform = "";
    };
  }, [reducedMotion]);

  if (services?.kind !== "mega") return null;

  const current = services.groups[displayActive] ?? services.groups[0];
  const preview = previews[displayActive] ?? previews[0];

  return (
    <Reveal as="section" id="services" className={`${s.section} ${s.sectionMuted}`} ariaLabel={services.label}>
      <SectionHead title={services.label} linkHref={services.href} linkLabel={allLabel} buttons={buttons} />
      <div className={styles.layout}>
        <ol className={styles.list}>
          {services.groups.map((group, index) => {
            const isOpen = open === index;
            const panelId = `service-panel-${index}`;
            const triggerId = `service-trigger-${index}`;

            return (
              <li
                className={styles.item}
                key={group.href}
                data-open={isOpen}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setActive(index);
                }}
              >
                <button
                  type="button"
                  id={triggerId}
                  className={styles.trigger}
                  onClick={() => toggle(index)}
                  onFocus={() => setActive(index)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span className={styles.icon} aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      {DIRECTION_ICONS[group.icon ?? SERVICE_GROUP_ICONS[index] ?? "box"]}
                    </svg>
                  </span>
                  <span className={styles.label}>{group.label}</span>
                  <span className={styles.toggle} aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>
                <div
                  id={panelId}
                  className={styles.panel}
                  data-open={isOpen}
                  role="region"
                  aria-labelledby={triggerId}
                  aria-hidden={!isOpen}
                >
                  <div className={styles.panelClip}>
                    <div className={styles.panelInner}>
                      <ul className={styles.sublist}>
                        {group.items.map((item, itemIndex) => (
                          <li key={item.href}>
                            <a href={item.href} tabIndex={isOpen ? 0 : -1} onMouseDown={(event) => { if (event.button === 0) event.preventDefault(); }}>
                              <span className={styles.subserviceIndex} aria-hidden="true">
                                {String(itemIndex + 1).padStart(2, "0")}
                              </span>
                              <span>{item.label}</span>
                              <svg className={styles.subserviceArrow} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </a>
                          </li>
                        ))}
                      </ul>
                      <a className={styles.directionLink} href={orderHref(group.label)} tabIndex={isOpen ? 0 : -1}>
                        {askLabel}
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className={styles.previewRail} ref={previewRailRef}>
          <figure className={styles.preview} ref={previewRef}>
            <div className={styles.media}>
              {[0, 1].map((slot) => {
                const layer = previews[layers[slot]];
                return (
                  <div
                    key={slot}
                    className={styles.mediaLayer}
                    data-visible={visibleLayer === slot}
                    style={{ backgroundImage: `url(${layer.poster})` }}
                  >
                    <video
                      key={layer.video}
                      ref={(node) => { videoRefs.current[slot] = node; }}
                      className={styles.video}
                      src={layer.video}
                      poster={layer.poster}
                      muted
                      loop
                      playsInline
                      preload={reducedMotion ? "none" : "auto"}
                      aria-hidden="true"
                    />
                  </div>
                );
              })}
            </div>
            <figcaption className={styles.caption} aria-live="polite">
              <span className={styles.captionTitle}>{current.label}</span>
              <span className={styles.captionMeta}>
                {subserviceLabel(current.items.length)} · {preview.project}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </Reveal>
  );
}
