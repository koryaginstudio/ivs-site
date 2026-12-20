"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/access";
import a from "@/app/admin/admin.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className={a.loginForm}>
      {state?.error && (
        <p className={`${a.notice} ${a.noticeErr}`} role="alert">
          {state.error}
        </p>
      )}
      <label className={a.field}>
        <span>Логин</span>
        <input
          className={a.input}
          name="login"
          autoComplete="username"
          autoFocus
          required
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
          required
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
              minLength={15}
              maxLength={128}
              required
            />
          </label>
          <label className={a.field}>
            <span>Повторите новый пароль</span>
            <input
              className={a.input}
              name="repeat"
              type="password"
              autoComplete="new-password"
              minLength={15}
              maxLength={128}
              required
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
