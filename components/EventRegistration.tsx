"use client";

import { useState } from "react";
import s from "./OrderForm.module.css";

// Регистрация на мероприятие (письмо Леонида): ФИО, телефон +7 (XXX) XXXXXXX, e-mail,
// компания, должность, комментарий. Заявка уходит на адреса организаторов.
// Пока серверной отправки нет, заявка собирается в письмо почтовой программы посетителя;
// при появлении обработчика на сервере ИВС submit меняется на POST, поля остаются.
type Props = {
  eventTitle: string;
  emails: string[];
  policyHref: string;
  agreementHref: string;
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

export function EventRegistration({ eventTitle, emails, policyHref, agreementHref }: Props) {
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (phone.replace(/\D/g, "").length !== PHONE_DIGITS) {
      setError("Укажите телефон полностью: +7 (XXX) XXXXXXX.");
      form.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
      return;
    }
    setError("");
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const body = [
      `Мероприятие: ${eventTitle}`,
      `ФИО: ${field("name")}`,
      `Телефон: ${phone}`,
      `E-mail: ${field("email")}`,
      `Компания: ${field("company")}`,
      `Должность: ${field("position")}`,
      field("comment") && `\nКомментарий:\n${field("comment")}`,
    ].filter(Boolean).join("\n");
    window.location.href = `mailto:${emails.join(",")}?subject=${encodeURIComponent(`Регистрация: ${eventTitle}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <form className={s.form} onSubmit={onSubmit}>
      <label className={`${s.field} ${s.wide}`}>
        <span>ФИО <b aria-hidden="true">*</b></span>
        <input name="name" required autoComplete="name" maxLength={160} />
      </label>
      <label className={s.field}>
        <span>Телефон <b aria-hidden="true">*</b></span>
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
        <span>E-mail <b aria-hidden="true">*</b></span>
        <input name="email" type="email" required autoComplete="email" maxLength={160} />
      </label>
      <label className={s.field}>
        <span>Компания <b aria-hidden="true">*</b></span>
        <input name="company" required autoComplete="organization" maxLength={200} />
      </label>
      <label className={s.field}>
        <span>Должность <b aria-hidden="true">*</b></span>
        <input name="position" required autoComplete="organization-title" maxLength={160} />
      </label>
      <label className={`${s.field} ${s.wide}`}>
        <span>Комментарий</span>
        <textarea name="comment" rows={3} maxLength={2000} />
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
        <button type="submit" className={s.submit}>Зарегистрироваться</button>
        <p className={s.note} aria-live="polite">
          {sent
            ? `Откроется письмо с заявкой в вашей почтовой программе. Если она не открылась, напишите на ${emails.join(" или ")}.`
            : "Участие бесплатное. Нажимая кнопку, вы подготовите письмо с заявкой в своей почтовой программе."}
        </p>
      </div>
    </form>
  );
}
