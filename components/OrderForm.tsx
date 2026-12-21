"use client";

import { useState } from "react";
import s from "./OrderForm.module.css";

export type OrderFormCopy = {
  project?: string;
  service?: string;
  consult?: string;
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
  comment?: string;
  commentHint?: string;
  projectHint?: string;
  submit?: string;
  sending?: string;
  sent?: string;
  note?: string;
  error?: string;
};

export type OrderFormProps = {
  services: string[];
  initialService?: string;
  projectTitle?: string;
  policyHref: string;
  agreementHref: string;
  copy?: OrderFormCopy;
};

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

export function OrderForm({ services, initialService, projectTitle, policyHref, agreementHref, copy }: OrderFormProps) {
  const text = {
    project: copy?.project ?? "Проект:",
    service: copy?.service ?? "Услуга",
    consult: copy?.consult ?? "Консультация по услугам",
    name: copy?.name ?? "Имя",
    phone: copy?.phone ?? "Телефон",
    email: copy?.email ?? "E-mail",
    company: copy?.company ?? "Компания",
    comment: copy?.comment ?? "Комментарий",
    commentHint: copy?.commentHint ?? "Коротко опишите задачу",
    projectHint: copy?.projectHint ?? "Интересует похожий проект: {проект}",
    submit: copy?.submit ?? "Отправить заявку",
    sending: copy?.sending ?? "Отправляем…",
    sent: copy?.sent ?? "Заявка отправлена. Мы свяжемся с вами в ближайшее время.",
    note: copy?.note ?? "Нажимая кнопку, вы отправляете заявку специалистам ЗАО «ИВС-Сети».",
    error: copy?.error ?? "Не получилось отправить заявку. Попробуйте ещё раз.",
  };
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (phone.replace(/\D/g, "").length !== PHONE_DIGITS) {
      setError("Укажите телефон полностью: +7 (XXX) XXX-XX-XX.");
      form.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
      return;
    }
    setError("");
    setPending(true);
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: field("name"),
          phone,
          email: field("email"),
          company: field("company"),
          comment: field("comment"),
          service: field("service") || "Консультация",
          project: projectTitle ?? "",
          consent: data.get("consent") === "on",
          website: field("website"),
        }),
      });
      const result = await response.json().catch(() => ({ ok: false }));
      if (!response.ok || !result.ok) {
        setError(result.error || text.error);
        return;
      }
      setSent(true);
      form.reset();
      setPhone("");
    } catch {
      setError(text.error);
    } finally {
      setPending(false);
    }
  };

  return (
    <form className={s.form} onSubmit={onSubmit} noValidate={false}>
      {projectTitle ? (
        <p className={`${s.note} ${s.wide}`}>{text.project} {projectTitle}</p>
      ) : null}
      <label className={`${s.field} ${s.wide}`}>
        <span>{text.service}</span>
        <select name="service" defaultValue={initialService && services.includes(initialService) ? initialService : ""}>
          <option value="">{text.consult}</option>
          {services.map((service) => <option key={service} value={service}>{service}</option>)}
        </select>
      </label>
      <label className={s.field}>
        <span>{text.name} <b aria-hidden="true">*</b></span>
        <input name="name" required autoComplete="name" maxLength={120} />
      </label>
      <label className={s.field}>
        <span>{text.phone} <b aria-hidden="true">*</b></span>
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder="+7 (___) ___-__-__"
          value={phone}
          onChange={(event) => setPhone(formatPhone(event.target.value))}
        />
      </label>
      <label className={s.field}>
        <span>{text.email}</span>
        <input name="email" type="email" autoComplete="email" maxLength={160} />
      </label>
      <label className={s.field}>
        <span>{text.company}</span>
        <input name="company" autoComplete="organization" maxLength={200} />
      </label>
      <label className={`${s.field} ${s.wide}`}>
        <span>{text.comment}</span>
        <textarea name="comment" rows={4} maxLength={2000} placeholder={text.commentHint} defaultValue={projectTitle ? text.projectHint.replace("{проект}", projectTitle) : undefined} />
      </label>
      <label className={s.hp} aria-hidden="true">
        <span>Сайт</span>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className={`${s.consent} ${s.wide}`}>
        <input type="checkbox" name="consent" required />
        <span>
          Я даю <a href={agreementHref} target="_blank" rel="noopener noreferrer">согласие на обработку персональных данных</a> и
          ознакомлен с <a href={policyHref} target="_blank" rel="noopener noreferrer">политикой обработки персональных данных</a>.
        </span>
      </label>
      {error && <p className={`${s.error} ${s.wide}`} role="alert">{error}</p>}
      <div className={`${s.actions} ${s.wide}`}>
        <button type="submit" className={s.submit} disabled={pending || sent}>{pending ? text.sending : text.submit}</button>
        <p className={s.note} aria-live="polite">
          {sent ? text.sent : text.note}
        </p>
      </div>
    </form>
  );
}
