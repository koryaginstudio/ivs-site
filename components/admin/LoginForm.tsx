"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";
import a from "@/app/admin/admin.module.css";

export function LoginForm({ testMode }: { testMode: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className={a.loginForm}>
      {state?.error && <p className={`${a.notice} ${a.noticeErr}`} role="alert">{state.error}</p>}
      <label className={a.field}>
        <span>Логин</span>
        <input className={a.input} name="login" autoComplete="username" autoFocus defaultValue={state?.login ?? (testMode ? "test" : "")} key={state?.login ?? "login"} />
      </label>
      <label className={a.field}>
        <span>Пароль</span>
        <input className={a.input} name="password" type="password" autoComplete="current-password" defaultValue={testMode ? "test" : undefined} />
      </label>
      <button type="submit" className={`${a.btn} ${a.btnPrimary}`} disabled={pending}>
        {pending ? "Проверяем…" : "Войти"}
      </button>
    </form>
  );
}
