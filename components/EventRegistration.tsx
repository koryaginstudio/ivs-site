"use client";

import { useState } from "react";
import s from "./OrderForm.module.css";

type Props = {
  eventSlug: string;
  eventTitle: string;
  policyHref: string;
  agreementHref: string;
  copy?: {
    lastName?: string;
    firstName?: string;
    middleName?: string;
    phone?: string;
    email?: string;
    company?: string;
    position?: string;
    comment?: string;
    submit?: string;
    sending?: string;
    sent?: string;
    note?: string;
  };
};

const PHONE_DIGITS = 11;

function formatPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("8")) digits = "7" + digits.slice(1);
  if (digits && !digits.startsWith("7")) digits = "7" + digits;
  digits = digits.slice(0, PHONE_DIGITS);
  if (!digits) return "";
  let out = "+7";
  if (digits.length > 1) out += " (" + digits.slice(1, 4);
  if (digits.length >= 4) out += ")";
  if (digits.length > 4) out += " " + digits.slice(4, 11);
  return out;
}

export function EventRegistration({ eventSlug, eventTitle, policyHref, agreementHref, copy }: Props) {
  const text = {
    lastName: copy?.lastName ?? "Фамилия",
    firstName: copy?.firstName ?? "Имя",
    middleName: copy?.middleName ?? "Отчество",
    phone: copy?.phone ?? "Телефон",
    email: copy?.email ?? "E-mail",
    company: copy?.company ?? "Компания",
    position: copy?.position ?? "Должность",
    comment: copy?.comment ?? "Комментарий",
    submit: copy?.submit ?? "Зарегистрироваться",
    sending: copy?.sending ?? "Отправляем…",
    sent: copy?.sent ?? "Регистрация принята. Мы свяжемся с вами по указанным контактам.",
    note: copy?.note ?? "Участие бесплатное. Нажимая кнопку, вы отправляете регистрацию организаторам.",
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
      setError("Укажите телефон полностью: +7 (XXX) XXXXXXX.");
      form.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
      return;
    }
    setError("");
    setPending(true);
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    try {
      const response = await fetch("/api/event-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventSlug,
          eventTitle,
          lastName: field("lastName"),
          firstName: field("firstName"),
          middleName: field("middleName"),
          phone,
          email: field("email"),
          company: field("company"),
          position: field("position"),
          comment: field("comment"),
          consent: data.get("consent") === "on",
          website: field("website"),
        }),
      });
      const result = await response.json().catch(() => ({ ok: false }));
      if (!response.ok || !result.ok) {
        setError(result.error || "Не получилось отправить регистрацию. Попробуйте ещё раз.");
        return;
      }
      setSent(true);
      form.reset();
      setPhone("");
    } catch {
      setError("Не получилось отправить регистрацию. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form className={s.form} onSubmit={onSubmit}>
      <label className={s.field}>
        <span>{text.lastName} <b aria-hidden="true">*</b></span>
        <input name="lastName" required autoComplete="family-name" maxLength={80} />
      </label>
      <label className={s.field}>
        <span>{text.firstName} <b aria-hidden="true">*</b></span>
        <input name="firstName" required autoComplete="given-name" maxLength={80} />
      </label>
      <label className={`${s.field} ${s.wide}`}>
        <span>{text.middleName}</span>
        <input name="middleName" autoComplete="additional-name" maxLength={80} />
      </label>
      <label className={s.field}>
        <span>{text.phone} <b aria-hidden="true">*</b></span>
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder="+7 (XXX) XXXXXXX"
          value={phone}
          onChange={(event) => setPhone(formatPhone(event.target.value))}
        />
      </label>
      <label className={s.field}>
        <span>{text.email} <b aria-hidden="true">*</b></span>
        <input name="email" type="email" required autoComplete="email" maxLength={160} />
      </label>
      <label className={s.field}>
        <span>{text.company} <b aria-hidden="true">*</b></span>
        <input name="company" required autoComplete="organization" maxLength={200} />
      </label>
      <label className={s.field}>
        <span>{text.position} <b aria-hidden="true">*</b></span>
        <input name="position" required autoComplete="organization-title" maxLength={160} />
      </label>
      <label className={`${s.field} ${s.wide}`}>
        <span>{text.comment}</span>
        <textarea name="comment" rows={3} maxLength={2000} />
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
