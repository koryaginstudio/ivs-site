"use client";
import { useState, type ReactNode } from "react";
import type { Vacancy, VacancyFact, VacancySection } from "@/lib/company-content";
import styles from "./Vacancies.module.css";

// Карточка вакансии собирается по шаблону из данных (правка 09.12.2026):
// плашки фактов, разделы-списки, условия плитками, навыки метками — всё правится в админке.

const clean = (text: string) => text.replace(/[;.]\s*$/, "").trim();

// Старые записи без facts: «Требуемый опыт работы: 1–3 года», «Полная занятость, полный день».
function factsOf(job: Vacancy): VacancyFact[] {
  if (job.facts?.length) return job.facts;
  return job.summary.flatMap((line) => {
    const [label, value] = line.split(/:\s*/);
    return value ? [{ label, value }] : line.split(/,\s*/).map((part) => ({ label: "", value: part }));
  });
}

const factIcons: Record<string, ReactNode> = {
  "Опыт работы": <><path d="M4 8h16v11H4z" /><path d="M9 8V5h6v3M4 13h16" /></>,
  "Занятость": <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
  "График": <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
};
const fallbackIcon = <><circle cx="12" cy="12" r="8" /><path d="m9 12 2 2 4-4" /></>;

function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function Section({ section }: { section: VacancySection }) {
  const view = section.view ?? "list";
  return (
    <section className={`${styles.block} ${styles[`block_${view}`] ?? ""}`}>
      <h4>{section.title}</h4>
      {view === "tags" ? (
        <ul className={styles.tags}>{section.items.map((item) => <li key={item}>{clean(item)}</li>)}</ul>
      ) : view === "cards" ? (
        <ul className={styles.perks}>
          {section.items.map((item) => (
            <li key={item}><span className={styles.perkIcon}><Icon size={18}><path d="m5 12 4.5 4.5L19 7" /></Icon></span>{clean(item)}</li>
          ))}
        </ul>
      ) : (
        <ul className={styles.list}>{section.items.map((item) => <li key={item}>{clean(item)}</li>)}</ul>
      )}
    </section>
  );
}

export function Vacancies({ vacancies }: { vacancies: Vacancy[] }) {
  const [opened, setOpened] = useState<string[]>([]);
  const [application, setApplication] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const cities = [...new Set(vacancies.map((v) => v.city))];
  const toggle = (id: string) => setOpened((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <section className={styles.section} aria-label="Открытые вакансии">
      {cities.map((city) => {
        const jobs = vacancies.filter((v) => v.city === city);
        return (
          <div key={city}>
            <h2>г. {city}</h2>
            <p className={styles.contact}>
              По всем вопросам обращайтесь по тел. <a href={`tel:${jobs[0].phone.replace(/[^+\d]/g, "")}`}>{jobs[0].phone}</a> или по адресу{" "}
              <a href={`mailto:${jobs[0].email}`}>{jobs[0].email}</a>
            </p>
            <div className={styles.jobs}>
              {jobs.map((job) => {
                const open = opened.includes(job.id);
                const facts = factsOf(job);
                const lists = job.sections.filter((s) => (s.view ?? "list") === "list");
                const extra = job.sections.filter((s) => (s.view ?? "list") !== "list");
                return (
                  <article key={job.id} className={styles.job} data-open={open}>
                    <h3 className={styles.title}>
                      <button type="button" id={`${job.id}-trigger`} aria-expanded={open} aria-controls={`${job.id}-panel`} onClick={() => toggle(job.id)}>
                        <span className={styles.titleText}>
                          {job.title}
                          <span className={styles.chips}>
                            {facts.map((fact) => <span key={fact.value} className={styles.chip}>{fact.label === "Опыт работы" ? `Опыт ${fact.value}` : fact.value}</span>)}
                          </span>
                        </span>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                    </h3>
                    <div className={styles.collapse} data-open={open} inert={!open} id={`${job.id}-panel`} role="region" aria-labelledby={`${job.id}-trigger`} aria-hidden={!open}>
                      <div className={styles.clip}>
                        <div className={styles.body}>
                          <dl className={styles.facts}>
                            {facts.map((fact) => (
                              <div key={fact.value} className={styles.fact}>
                                <span className={styles.factIcon}><Icon>{factIcons[fact.label] ?? fallbackIcon}</Icon></span>
                                <div>
                                  {fact.label && <dt>{fact.label}</dt>}
                                  <dd>{fact.value}</dd>
                                </div>
                              </div>
                            ))}
                          </dl>
                          {lists.length > 0 && <div className={styles.columns}>{lists.map((s) => <Section key={s.title} section={s} />)}</div>}
                          {extra.map((s) => <Section key={s.title} section={s} />)}
                          <button type="button" className={styles.apply} aria-expanded={application === job.id} onClick={() => setApplication(application === job.id ? null : job.id)}>
                            Отправить резюме ↗
                          </button>
                          {application === job.id && (
                            <div className={styles.applyDetails}>
                              <p>Отправьте резюме на <strong>{job.email}</strong>, указав вакансию «{job.title}».</p>
                              <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(job.email); setCopied(job.id); } catch { setCopied(null); } }}>{copied === job.id ? "Адрес скопирован" : "Скопировать адрес"}</button>
                              <a href={`mailto:${job.email}?subject=${encodeURIComponent("Отклик на вакансию «" + job.title + "»")}`}>Открыть почтовую программу</a>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
      {!vacancies.length && <p>Сейчас открытых вакансий нет.</p>}
    </section>
  );
}
