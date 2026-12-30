"use client";
import { useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import type { Vacancy, VacancyFact, VacancySection } from "@/lib/company-content";
import { ButtonIcon } from "./SiteButton";
import s from "../app/home.module.css";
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

function ApplyButton({ children, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`${s.btn} ${s.btnPrimary} ${styles.apply}${className ? ` ${className}` : ""}`}>
      <span className={s.btnChip}><ButtonIcon icon="arrow" /></span>
      {children}
    </button>
  );
}

const PHONE_DIGITS = 11;

function formatPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("8")) digits = "7" + digits.slice(1);
  if (digits && !digits.startsWith("7")) digits = "7" + digits;
  digits = digits.slice(0, PHONE_DIGITS);
  if (!digits) return "";
  const part = (from: number, to: number) => digits.slice(from, to);
  let out = "+7";
  if (digits.length > 1) out += " (" + part(1, 4);
  if (digits.length >= 4) out += ")";
  if (digits.length > 4) out += " " + part(4, 7);
  if (digits.length > 7) out += "-" + part(7, 9);
  if (digits.length > 9) out += "-" + part(9, 11);
  return out;
}

function ApplyForm({ job, onClose }: { job: Vacancy; onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (phone.replace(/\D/g, "").length !== PHONE_DIGITS) {
      setError("Укажите телефон полностью: +7 (XXX) XXX-XX-XX.");
      return;
    }
    setError("");
    setPending(true);
    const data = new FormData(form);
    data.set("phone", phone);
    data.set("vacancyId", job.id);
    try {
      const response = await fetch("/api/resumes", { method: "POST", body: data });
      const result = await response.json().catch(() => ({ ok: false }));
      if (!response.ok || !result.ok) {
        setError(result.error || "Не получилось отправить резюме. Попробуйте ещё раз.");
        return;
      }
      setSent(true);
      form.reset();
      setPhone("");
    } catch {
      setError("Не получилось отправить резюме. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  };

  if (sent) {
    return (
      <div className={styles.applyDetails}>
        <p>Резюме отправлено. Мы свяжемся с вами.</p>
        <button type="button" onClick={onClose}>Закрыть</button>
      </div>
    );
  }

  return (
    <form className={styles.applyForm} onSubmit={onSubmit}>
      <p>Заполните форму и прикрепите резюме. Можно также написать на <a href={`mailto:${job.email}`}>{job.email}</a>.</p>
      <label>
        <span>Имя *</span>
        <input name="name" required autoComplete="name" maxLength={120} />
      </label>
      <label>
        <span>Телефон *</span>
        <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="+7 (___) ___-__-__" value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} />
      </label>
      <label>
        <span>E-mail *</span>
        <input name="email" type="email" required autoComplete="email" maxLength={160} />
      </label>
      <label className={styles.applyWide}>
        <span>Комментарий</span>
        <textarea name="comment" rows={3} maxLength={2000} />
      </label>
      <label className={styles.applyWide}>
        <span>Файл резюме * (PDF, DOC, DOCX, до 10 МБ)</span>
        <input name="file" type="file" required accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
      </label>
      <label className={styles.applyHp} aria-hidden="true">
        <span>Сайт</span>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className={`${styles.applyConsent} ${styles.applyWide}`}>
        <input type="checkbox" name="consent" required />
        <span>
          Я даю <a href="/agreement/" target="_blank" rel="noopener noreferrer">согласие на обработку персональных данных</a> и
          ознакомлен с <a href="/policy/" target="_blank" rel="noopener noreferrer">политикой обработки персональных данных</a>.
        </span>
      </label>
      {error ? <p className={`${styles.applyError} ${styles.applyWide}`} role="alert">{error}</p> : null}
      <div className={`${styles.applyActions} ${styles.applyWide}`}>
        <ApplyButton type="submit" disabled={pending}>{pending ? "Отправляем…" : "Отправить резюме"}</ApplyButton>
        <button type="button" onClick={onClose}>Отмена</button>
      </div>
    </form>
  );
}

export function Vacancies({ vacancies }: { vacancies: Vacancy[] }) {
  const [opened, setOpened] = useState<string[]>([]);
  const [application, setApplication] = useState<string | null>(null);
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
                          {application === job.id ? (
                            <ApplyForm job={job} onClose={() => setApplication(null)} />
                          ) : (
                            <ApplyButton type="button" aria-expanded={false} onClick={() => setApplication(job.id)}>
                              Отправить резюме
                            </ApplyButton>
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
