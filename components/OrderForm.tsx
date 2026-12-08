"use client";

import { useState } from "react";
import s from "./OrderForm.module.css";

// Форма «Заказать услугу» (письмо заказчика 24.11.2026: кнопка ведёт на форму обратной связи).
// Пока серверной отправки нет, заявка собирается в письмо почтовой программы посетителя.
// Когда на сервере ИВС появится обработчик, достаточно заменить submit на POST в API -
// поля и проверка останутся теми же.
export type OrderFormProps = {
  services: string[];
  initialService?: string;
  email: string;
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
  const part = (from: number, to: number) => digits.slice(from, to);
  let out = "+7";
  if (digits.length > 1) out += " (" + part(1, 4);
  if (digits.length >= 4) out += ")";
  if (digits.length > 4) out += " " + part(4, 7);
  if (digits.length > 7) out += "-" + part(7, 9);
  if (digits.length > 9) out += "-" + part(9, 11);
  return out;
}

export function OrderForm({ services, initialService, email, policyHref, agreementHref }: OrderFormProps) {
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (phone.replace(/\D/g, "").length !== PHONE_DIGITS) {
      setError("Укажите телефон полностью: +7 (XXX) XXX-XX-XX.");
      form.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
      return;
    }
    setError("");
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const service = field("service") || "Консультация";
    const body = [
      `Услуга: ${service}`,
      `Имя: ${field("name")}`,
      `Телефон: ${phone}`,
      field("email") && `E-mail: ${field("email")}`,
      field("company") && `Компания: ${field("company")}`,
      field("comment") && `\nКомментарий:\n${field("comment")}`,
    ].filter(Boolean).join("\n");
    const href = `mailto:${email}?subject=${encodeURIComponent(`Заявка на услугу «${service}»`)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setSent(true);
  };

  return (
    <form className={s.form} onSubmit={onSubmit} noValidate={false}>
      <label className={`${s.field} ${s.wide}`}>
        <span>Услуга</span>
        <select name="service" defaultValue={initialService && services.includes(initialService) ? initialService : ""}>
          <option value="">Консультация по услугам</option>
          {services.map((service) => <option key={service} value={service}>{service}</option>)}
        </select>
      </label>
      <label className={s.field}>
        <span>Имя <b aria-hidden="true">*</b></span>
        <input name="name" required autoComplete="name" maxLength={120} />
      </label>
      <label className={s.field}>
        <span>Телефон <b aria-hidden="true">*</b></span>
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
        <span>E-mail</span>
        <input name="email" type="email" autoComplete="email" maxLength={160} />
      </label>
      <label className={s.field}>
        <span>Компания</span>
        <input name="company" autoComplete="organization" maxLength={200} />
      </label>
      <label className={`${s.field} ${s.wide}`}>
        <span>Комментарий</span>
        <textarea name="comment" rows={4} maxLength={2000} placeholder="Коротко опишите задачу" />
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
        <button type="submit" className={s.submit}>Отправить заявку</button>
        <p className={s.note} aria-live="polite">
          {sent
            ? `Откроется письмо с заявкой в вашей почтовой программе. Если она не открылась, напишите на ${email}.`
            : "Нажимая кнопку, вы подготовите письмо с заявкой в своей почтовой программе."}
        </p>
      </div>
    </form>
  );
}
