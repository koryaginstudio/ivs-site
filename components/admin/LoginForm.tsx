"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/admin/access";
import a from "@/app/admin/admin.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [fieldError, setFieldError] = useState("");

  return (
    <form
      action={action}
      className={a.loginForm}
      noValidate
      onSubmit={(event) => {
        const form = event.currentTarget;
        const loginValue = String(new FormData(form).get("login") ?? "").trim();
        const passwordValue = String(new FormData(form).get("password") ?? "");
        if (!loginValue || !passwordValue) {
          event.preventDefault();
          setFieldError(!loginValue ? "Введите логин." : "Введите пароль.");
          return;
        }
        if (state?.setup) {
          const next = String(new FormData(form).get("newPassword") ?? "");
          const repeat = String(new FormData(form).get("repeat") ?? "");
          if (next.length < 15) {
            event.preventDefault();
            setFieldError("Новый пароль должен быть не короче 15 символов.");
            return;
          }
          if (next !== repeat) {
            event.preventDefault();
            setFieldError("Пароли не совпадают.");
            return;
          }
        }
        setFieldError("");
      }}
    >
      {(state?.error || fieldError) && (
        <p className={`${a.notice} ${a.noticeErr}`} role="alert">
          {fieldError || state?.error}
        </p>
      )}
      <label className={a.field}>
        <span>Логин</span>
        <input
          className={a.input}
          name="login"
          autoComplete="username"
          autoFocus
          maxLength={40}
          defaultValue={state?.login ?? ""}
          key={state?.login ?? "login"}
        />
      </label>
      <label className={a.field}>
        <span>{state?.setup ? "Повторите временный пароль" : "Пароль"}</span>
        <input
          className={a.input}
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={128}
        />
      </label>
      {state?.setup && (
        <>
          <p className={a.muted}>Для первого входа задайте личный пароль длиной от 15 символов.</p>
          <label className={a.field}>
            <span>Новый пароль</span>
            <input
              className={a.input}
              name="newPassword"
              type="password"
              autoComplete="new-password"
              maxLength={128}
            />
          </label>
          <label className={a.field}>
            <span>Повторите новый пароль</span>
            <input
              className={a.input}
              name="repeat"
              type="password"
              autoComplete="new-password"
              maxLength={128}
            />
          </label>
        </>
      )}
      <button type="submit" className={`${a.btn} ${a.btnPrimary}`} disabled={pending}>
        {pending ? "Проверяем…" : state?.setup ? "Сохранить и войти" : "Войти"}
      </button>
    </form>
  );
}
