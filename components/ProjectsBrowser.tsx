"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ProjectPost } from "@/lib/projects";
import { industryGroupOf, industryGroups } from "@/lib/project-filters";
import s from "../app/home.module.css";

const PAGE_SIZE = 8;

// Иконки отраслей в выпадающем списке — те же 3D-картинки, что в блоке «Отрасли»
const iconFile: Record<string, string> = { government: "government-large-flag" };
const industryIcon = (icon?: string) => (icon ? `/industry-icons/gloss/${iconFile[icon] ?? icon}.webp` : null);

function IndustryIcon({ icon }: { icon?: string }) {
  const src = industryIcon(icon);
  return (
    <span className={s.projDropIcon} aria-hidden="true">
      {src ? (
        <img src={src} alt="" width={28} height={28} />
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></svg>
      )}
    </span>
  );
}
const FADE_OUT_MS = 180;
const SETTLE_MS = 420;

// Из витрины «Все отрасли» убраны две карточки: у первой неудачное фото (знак видеонаблюдения),
// у второй нет изображения вовсе. В группах отраслей оба проекта по-прежнему показываются.
const SHOWCASE_HIDE = new Set([
  "tekhnicheskoe-perevooruzhenie-sistema-tekhnologicheskogo-videonablyudeniya-na-fabrike-i-proizvodstve",
  "sozdanie-edinogo-pochtovogo-domena-dlya-gosudarstvennykh-i-munitsipalnykh-uchrezhdeniy",
]);

// Карточки проектов + переключатель групп отраслей со счётчиками под сеткой
// (шкала лет убрана по просьбе заказчика 24.11.2026, год остаётся в данных).
// Фильтрация мгновенная, на клиенте - данные уже загружены сервером из слоя БД.
// Смена группы идёт в три фазы: старые карточки гаснут, высота сцены плавно
// перетекает к новой, новые карточки каскадно поднимаются - без скачков вёрстки.
export function ProjectsBrowser({ projects }: { projects: ProjectPost[] }) {
  const [group, setGroup] = useState<string | null>(null);
  const showcase = useMemo(() => projects.filter((p) => !SHOWCASE_HIDE.has(p.slug)), [projects]);
  const [shown, setShown] = useState(() => projects.filter((p) => !SHOWCASE_HIDE.has(p.slug)).slice(0, PAGE_SIZE));
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const [open, setOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  // список закрывается кликом мимо него
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!dropRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const pinCancel = useRef<(() => void) | null>(null);
  const timers = useRef<number[]>([]);

  // «Все отрасли» + группы со счётчиками; пустые группы не показываем
  const nodes = useMemo(
    () => [
      { key: "all", label: "Все отрасли", value: null as string | null, icon: undefined as string | undefined, count: projects.length },
      ...industryGroups
        .map((item) => ({
          key: item.slug,
          label: item.label,
          value: item.slug as string | null,
          icon: item.icon as string | undefined,
          count: projects.filter((p) => item.industryIds.includes(p.industryId ?? -1)).length,
        }))
        .filter((node) => node.count > 0),
    ],
    [projects],
  );

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  // новые карточки смонтированы - меряем их высоту после коммита DOM
  // и плавно тянем сцену к ней; до этого момента сцена держит старую высоту
  useEffect(() => {
    if (phase !== "in") return;
    const stage = stageRef.current;
    const grid = gridRef.current;
    if (stage && grid) stage.style.height = `${grid.offsetHeight}px`;
  }, [phase, shown]);

  const selectGroup = (next: string | null) => {
    const target = next;
    setGroup(target);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ids = industryGroups.find((item) => item.slug === target)?.industryIds ?? [];
    const list = (target === null ? showcase : projects.filter((p) => ids.includes(p.industryId ?? -1))).slice(0, PAGE_SIZE);
    clearTimers();

    if (reducedMotion) {
      setShown(list);
      setPhase("idle");
      return;
    }

    // пока высота сцены перетекает, держим переключатель групп на том же месте экрана -
    // иначе страница «проваливается» под него при сжатии сетки
    pinCancel.current?.();
    const tabs = tabsRef.current;
    let stopPin = () => {};
    if (tabs) {
      const initialTop = tabs.getBoundingClientRect().top;
      const startedAt = performance.now();
      let raf = 0;
      let cancelled = false;
      const cancelOnUserScroll = () => {
        cancelled = true;
      };
      const pin = () => {
        if (!cancelled) {
          const delta = tabs.getBoundingClientRect().top - initialTop;
          if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: "instant" });
        }
        if (!cancelled && performance.now() - startedAt < 1200) raf = requestAnimationFrame(pin);
      };
      raf = requestAnimationFrame(pin);
      window.addEventListener("wheel", cancelOnUserScroll, { once: true, passive: true });
      window.addEventListener("touchmove", cancelOnUserScroll, { once: true, passive: true });
      stopPin = () => {
        cancelled = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("wheel", cancelOnUserScroll);
        window.removeEventListener("touchmove", cancelOnUserScroll);
      };
    }
    pinCancel.current = stopPin;

    // фиксируем текущую высоту, чтобы она анимировалась, а не прыгала
    const stage = stageRef.current;
    const grid = gridRef.current;
    if (stage && grid) stage.style.height = `${grid.offsetHeight}px`;

    setPhase("out");
    timers.current.push(
      window.setTimeout(() => {
        setShown(list);
        setPhase("in");
        timers.current.push(
          window.setTimeout(() => {
            // возвращаем auto - сцена снова резиновая под адаптив
            if (stageRef.current) stageRef.current.style.height = "";
            setPhase("idle");
          }, SETTLE_MS),
        );
      }, FADE_OUT_MS),
    );
  };

  return (
    <>
      {/* Отрасль — свой выпадающий список в стиле сайта под заголовком (правка 09.12.2026) */}
      <div className={s.projFilter} ref={tabsRef}>
        <span className={s.projFilterLabel} id="proj-industry-label">Отрасль</span>
        <div className={s.projDrop} ref={dropRef} data-open={open || undefined}>
          <button
            type="button"
            className={s.projDropButton}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby="proj-industry-label proj-industry-value"
            onClick={() => setOpen((v) => !v)}
            onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          >
            <IndustryIcon icon={nodes.find((n) => n.value === group)?.icon} />
            <span id="proj-industry-value">{nodes.find((n) => n.value === group)?.label ?? "Все отрасли"}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <ul className={s.projDropList} role="listbox" aria-labelledby="proj-industry-label">
            {nodes.map((node) => {
              const selected = group === node.value;
              return (
                <li key={node.key} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    data-selected={selected || undefined}
                    onClick={() => { setOpen(false); if (!selected) selectGroup(node.value); }}
                    onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
                  >
                    <span className={s.projDropName}><IndustryIcon icon={node.icon} />{node.label}</span>
                    {selected ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" /></svg>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div ref={stageRef} className={s.projStage} data-phase={phase}>
        <ul ref={gridRef} className={s.projGrid}>
          {shown.map((p, i) => (
            <li key={p.slug} style={{ "--i": i } as React.CSSProperties}>
              <a href={"/projects/" + p.slug + "/"} className={s.projCard}>
                <span className={s.projMedia}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" /> : null}
                </span>
                <span className={s.projMeta}>
                  {industryGroupOf(p.industryId) ? <span className={s.projIndustry}>{industryGroupOf(p.industryId)!.label}</span> : null}
                </span>
                <span className={s.projCardTitle}>{p.title}</span>
                {p.description ? <span className={s.projDesc}>{p.description}</span> : null}
                <span className={s.projArrow} aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

    </>
  );
}
