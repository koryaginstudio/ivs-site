"use client";

import { CoverPhoto } from "@/components/CoverPhoto";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ProjectPost } from "@/lib/projects";
import { currentCompetencyId, type IndustryGroup, type ProjectFilterOption } from "@/lib/project-filters";
import { htmlToPlainText } from "@/lib/rich-text";
import s from "../app/home.module.css";

import { animateTrackScroll } from "./animateTrackScroll";
import { CarouselControls } from "./CarouselControls";
import { useDragScroll } from "./useDragScroll";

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

function CompetencyIcon() {
  return (
    <span className={s.projDropIcon} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M4 12h16M4 17h10" /></svg>
    </span>
  );
}

const FADE_OUT_MS = 180;
const SETTLE_MS = 420;

type Labels = {
  industry?: string;
  allIndustries?: string;
  competency?: string;
  allCompetencies?: string;
};

type DropOption = {
  key: string;
  label: string;
  value: string | null;
  icon?: string;
  count: number;
};

function inIndustry(project: ProjectPost, group: IndustryGroup | undefined) {
  if (!group) return true;
  if (group.industryIds?.length) return group.industryIds.includes(project.industryId ?? -1);
  return project.industry === group.label;
}

function inCompetency(project: ProjectPost, competencyId: number | null) {
  if (competencyId == null) return true;
  return project.competencyIds.some((id) => currentCompetencyId(id) === currentCompetencyId(competencyId));
}

function FilterDrop({
  labelId,
  valueId,
  label,
  open,
  selectedLabel,
  icon,
  options,
  selectedValue,
  showIcons,
  onToggle,
  onClose,
  onSelect,
  rootRef,
}: {
  labelId: string;
  valueId: string;
  label: string;
  open: boolean;
  selectedLabel: string;
  icon: ReactNode;
  options: DropOption[];
  selectedValue: string | null;
  showIcons?: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (value: string | null) => void;
  rootRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className={s.projFilterGroup}>
      <span className={s.projFilterLabel} id={labelId}>{label}</span>
      <div className={s.projDrop} ref={rootRef} data-open={open || undefined}>
        <button
          type="button"
          className={s.projDropButton}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${labelId} ${valueId}`}
          onClick={onToggle}
          onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
        >
          {icon}
          <span id={valueId}>{selectedLabel}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <ul className={s.projDropList} role="listbox" aria-labelledby={labelId}>
          {options.map((option) => {
            const selected = selectedValue === option.value;
            return (
              <li key={option.key} role="option" aria-selected={selected}>
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  data-selected={selected || undefined}
                  onClick={() => { onClose(); if (!selected) onSelect(option.value); }}
                  onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
                >
                  <span className={s.projDropName}>
                    {showIcons ? <IndustryIcon icon={option.icon} /> : null}
                    {option.label}
                  </span>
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
  );
}

// Карточки проектов + фильтры отрасли и компетенции.
// Фильтрация мгновенная, на клиенте — данные уже загружены сервером из слоя БД.
// Смена фильтра идёт в три фазы: старые карточки гаснут, высота сцены плавно
// перетекает к новой, новые карточки каскадно поднимаются — без скачков вёрстки.
export function ProjectsBrowser({
  projects,
  industries = [],
  competencies = [],
  labels,
}: {
  projects: ProjectPost[];
  industries?: IndustryGroup[];
  competencies?: ProjectFilterOption[];
  labels?: Labels;
}) {
  const copy = {
    industry: labels?.industry ?? "Отрасль",
    allIndustries: labels?.allIndustries ?? "Все отрасли",
    competency: labels?.competency ?? "Компетенция",
    allCompetencies: labels?.allCompetencies ?? "Все компетенции",
  };
  const [industry, setIndustry] = useState<string | null>(null);
  const [competency, setCompetency] = useState<number | null>(null);
  const [shown, setShown] = useState(projects);
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const [open, setOpen] = useState<"industry" | "competency" | null>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const industryRef = useRef<HTMLDivElement>(null);
  const competencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!filtersRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const pinCancel = useRef<(() => void) | null>(null);
  const timers = useRef<number[]>([]);

  const drag = useDragScroll(gridRef);
  const selectedIndustry = industries.find((item) => item.slug === industry);
  const industryNodes = useMemo<DropOption[]>(() => {
    const pool = projects.filter((project) => inCompetency(project, competency));
    return [
      { key: "all", label: copy.allIndustries, value: null, icon: undefined, count: pool.length },
      ...industries
        .map((item) => ({
          key: item.slug,
          label: item.label,
          value: item.slug,
          icon: item.icon,
          count: pool.filter((project) => inIndustry(project, item)).length,
        }))
        .filter((node) => node.count > 0),
    ];
  }, [competency, copy.allIndustries, industries, projects]);

  const competencyNodes = useMemo<DropOption[]>(() => {
    const pool = projects.filter((project) => inIndustry(project, selectedIndustry));
    return [
      { key: "all", label: copy.allCompetencies, value: null, count: pool.length },
      ...competencies
        .map((item) => ({
          key: String(item.id),
          label: item.label,
          value: String(item.id),
          count: pool.filter((project) => inCompetency(project, item.id)).length,
        }))
        .filter((node) => node.count > 0),
    ];
  }, [competencies, copy.allCompetencies, projects, selectedIndustry]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => {
    if (phase !== "in") return;
    const stage = stageRef.current;
    const grid = gridRef.current;
    if (stage && grid) stage.style.height = `${grid.offsetHeight}px`;
  }, [phase, shown]);

  const applyFilters = (nextIndustry: string | null, nextCompetency: number | null) => {
    setIndustry(nextIndustry);
    setCompetency(nextCompetency);
    const nextGroup = industries.find((item) => item.slug === nextIndustry);
    const list = projects.filter((project) => inIndustry(project, nextGroup) && inCompetency(project, nextCompetency));
    clearTimers();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setShown(list);
      setPhase("idle");
      return;
    }

    pinCancel.current?.();
    pinCancel.current = null;

    const stage = stageRef.current;
    const grid = gridRef.current;
    if (stage && grid) stage.style.height = `${grid.offsetHeight}px`;

    setPhase("out");
    timers.current.push(
      window.setTimeout(() => {
        setShown(list);
        if (gridRef.current) animateTrackScroll(gridRef.current, 0);
        setPhase("in");
        timers.current.push(
          window.setTimeout(() => {
            if (stageRef.current) stageRef.current.style.height = "";
            setPhase("idle");
          }, SETTLE_MS),
        );
      }, FADE_OUT_MS),
    );
  };

  const industryLabel = industryNodes.find((node) => node.value === industry)?.label ?? copy.allIndustries;
  const competencyLabel = competencyNodes.find((node) => node.value === (competency == null ? null : String(competency)))?.label ?? copy.allCompetencies;

  return (
    <>
      <div className={s.projFilter} ref={filtersRef}>
        <FilterDrop
          labelId="proj-industry-label"
          valueId="proj-industry-value"
          label={copy.industry}
          open={open === "industry"}
          selectedLabel={industryLabel}
          icon={<IndustryIcon icon={industryNodes.find((node) => node.value === industry)?.icon} />}
          options={industryNodes}
          selectedValue={industry}
          showIcons
          onToggle={() => setOpen((value) => value === "industry" ? null : "industry")}
          onClose={() => setOpen(null)}
          onSelect={(value) => applyFilters(value, competency)}
          rootRef={industryRef}
        />
        <FilterDrop
          labelId="proj-competency-label"
          valueId="proj-competency-value"
          label={copy.competency}
          open={open === "competency"}
          selectedLabel={competencyLabel}
          icon={<CompetencyIcon />}
          options={competencyNodes}
          selectedValue={competency == null ? null : String(competency)}
          onToggle={() => setOpen((value) => value === "competency" ? null : "competency")}
          onClose={() => setOpen(null)}
          onSelect={(value) => applyFilters(industry, value == null ? null : Number(value))}
          rootRef={competencyRef}
        />
      </div>

      <div ref={stageRef} className={s.projStage} data-phase={phase}>
        {shown.length ? (
          <ul ref={gridRef} className={`${s.projGrid} ${s.projectCarousel}`} tabIndex={0} aria-label="Проекты, прокручиваемая лента" {...drag}>
            {shown.map((project, index) => {
              const description = project.description ? htmlToPlainText(project.description) : "";
              return (
                <li key={project.slug} style={{ "--i": index } as React.CSSProperties}>
                  <a href={"/projects/" + project.slug + "/"} className={s.projCard} draggable={false}>
                    <span className={s.projMedia}>
                      {project.image ? <CoverPhoto src={project.image} alt="" size="card" /> : null}
                    </span>
                    <span className={s.projMeta}>
                      {industries.find((group) => project.industryId != null && group.industryIds.includes(project.industryId)) ? <span className={s.projIndustry}>{industries.find((group) => project.industryId != null && group.industryIds.includes(project.industryId))!.label}</span> : null}
                    </span>
                    <span className={s.projCardTitle}>{project.title}</span>
                    {description ? <span className={s.projDesc}>{description}</span> : null}
                    <span className={s.projArrow} aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M7 17 17 7M8 7h9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={s.projEmpty}>По выбранным фильтрам проектов нет.</p>
        )}
      </div>
      {shown.length ? <CarouselControls trackRef={gridRef} resetKey={`${industry ?? "all"}:${competency ?? "all"}`} /> : null}
    </>
  );
}
