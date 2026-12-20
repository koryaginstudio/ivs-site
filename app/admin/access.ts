"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/guard";
import {
  SESSION_COOKIE,
  SESSION_TTL,
  account,
  change,
  digest,
  current,
  directory,
  issue,
  localSetup,
  matches,
  openTempAdminSession,
  reserve,
  resetAttempts,
  revoke,
  tempAdminMatch,
  validLogin,
  validPassword,
} from "@/lib/admin/accounts";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");
const name = (form: FormData) => text(form, "login").trim().toLowerCase();
const unavailable = "Хранилище учётных записей недоступно. Обратитесь к администратору сервера.";
const invalid = "Неверный логин или пароль.";
const limited = "Слишком много попыток. Повторите через 5 минут.";
const policy = "Используйте от 15 до 128 символов.";
type LoginState = { error?: string; login?: string; setup?: boolean } | undefined;

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const login = name(form);
  const password = text(form, "password");
  const next = text(form, "newPassword");
  if (!validLogin(login) || !password || password.length > 128) return { error: invalid };
  let token: string;
  try {
    const tempOk = tempAdminMatch(login, password);
    if (!tempOk && !(await reserve(login))) return { login, error: limited };
    if (tempOk) {
      token = await openTempAdminSession();
    } else {
      const { data } = await directory();
      const found = data.users.find((u) => u.login === login);
      if (!data.users.length && login === "admin") {
        const initial = localSetup() ? "admin" : process.env.IVS_INITIAL_PASSWORD;
        if (!initial || (!localSetup() && !validPassword(initial)) || initial !== password)
          return { login, error: invalid };
        if (!validPassword(next) || next === initial || next !== text(form, "repeat")) {
          await change((d) => resetAttempts(d, login));
          return {
            login,
            setup: true,
            error: next ? "Пароли должны совпадать и отличаться от временного. " + policy : undefined,
          };
        }
        const owner = await account(login, next, true);
        token = await change((d) => {
          if (d.users.length) return "";
          d.users.push(owner);
          resetAttempts(d, login);
          return issue(d, owner.id);
        });
      } else {
        if (!(await matches(password, found?.hash)) || !found) return { login, error: invalid };
        token = await change((d) => {
          if (!d.users.some((u) => u.id === found.id && u.hash === found.hash)) return "";
          resetAttempts(d, login);
          return issue(d, found.id);
        });
      }
    }
  } catch {
    return { login, error: unavailable };
  }
  if (!token) return { login, error: invalid };
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
  redirect("/admin");
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await revoke(token);
  jar.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function manage(
  _: { error?: string; ok?: string } | undefined,
  form: FormData,
): Promise<{ error?: string; ok?: string }> {
  const actor = await requireAdmin();
  const token = (await cookies()).get(SESSION_COOKIE)!.value;
  const action = text(form, "operation");
  const login = name(form);
  const password = text(form, "newPassword");
  const confirm = text(form, "current");
  if (confirm.length > 128 || !confirm) return { error: invalid };
  try {
    if (!(await reserve(actor))) return { error: limited };
    const me = current((await directory()).data, token);
    if (!me || !(tempAdminMatch(actor, confirm) || (await matches(confirm, me.hash))))
      return { error: "Проверьте свой пароль." };
    await change((d) => resetAttempts(d, actor));
    if (action !== "password" && !me.owner) return { error: "Недостаточно прав." };
    if (action === "add" && !validLogin(login))
      return {
        error: "Логин должен содержать 3–40 латинских букв, цифр или знаков . _ - и начинаться с буквы или цифры.",
      };
    if (action !== "remove" && (!validPassword(password) || password === confirm))
      return { error: "Выберите другой пароль. " + policy };
    const candidate = action === "remove" ? null : await account(action === "password" ? actor : login, password);
    return await change((d) => {
      const active = current(d, token);
      if (!active || active.hash !== me.hash) return { error: "Войдите заново." };
      if (action === "password" && candidate) {
        active.hash = candidate.hash;
        d.sessions = d.sessions.filter((s) => s.id !== active.id || s.digest === digest(token));
        return { ok: "Пароль изменён. Остальные сеансы завершены." };
      }
      if (!active.owner) return { error: "Недостаточно прав." };
      if (action === "add" && candidate) {
        if (d.users.some((u) => u.login === login)) return { error: "Этот логин уже занят." };
        d.users.push(candidate);
        return { ok: "Администратор добавлен." };
      }
      const id = text(form, "id");
      const target = d.users.find((u) => u.id === id);
      if (action !== "remove" || !target || target.owner || active.id === id || d.users.length < 2)
        return { error: "Удаление недоступно." };
      d.sessions = d.sessions.filter((s) => s.id !== id);
      d.users = d.users.filter((u) => u.id !== id);
      return { ok: "Администратор удалён. Доступ отозван." };
    });
  } catch {
    return { error: unavailable };
  }
}
