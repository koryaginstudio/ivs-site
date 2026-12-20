"use client";
import { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { manage } from "@/app/admin/access";
import a from "@/app/admin/admin.module.css";

type Row = { id: string; login: string; owner: boolean; created: string };

export function AdminUsers({ rows, owner }: { rows: Row[]; owner: boolean }) {
  const [mode, setMode] = useState<"add" | "password" | "remove" | null>(null);
  const [target, setTarget] = useState<Row>();
  const [state, submit, pending] = useActionState(manage, undefined);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      setMode(null);
      router.refresh();
    }
  }, [state, router]);
  return (
    <>
      <div className={a.top}>
        <div>
          <h1>Администраторы</h1>
          <p>
            {owner
              ? "Владелец управляет доступом. Администраторы редактируют материалы сайта."
              : "Вы можете изменить свой пароль. Доступом сотрудников управляет владелец."}
          </p>
        </div>
        <div className={a.toolbar}>
          <button className={a.btn + " " + a.btnGhost} onClick={() => setMode("password")}>
            Сменить пароль
          </button>
          {owner && (
            <button className={a.btn + " " + a.btnPrimary} onClick={() => setMode("add")}>
              Добавить администратора
            </button>
          )}
        </div>
      </div>
      {!mode && state?.ok && (
        <p role="status" className={a.notice + " " + a.noticeOk}>
          {state.ok}
        </p>
      )}
      {mode && (
        <form action={submit} key={mode + target?.id} className={a.panel} style={{ marginBottom: 24 }}>
          <input type="hidden" name="operation" value={mode} />
          <input type="hidden" name="id" value={target?.id ?? ""} />
          <strong className={a.fieldWide}>
            {mode === "remove"
              ? "Удалить " + target?.login + " и завершить все сеансы пользователя?"
              : mode === "password"
                ? "Смена пароля"
                : "Новая учётная запись"}
          </strong>
          {state?.error && (
            <div role="alert" className={a.fieldWide + " " + a.notice + " " + a.noticeErr}>
              {state.error}
            </div>
          )}
          {mode === "add" && (
            <label className={a.field}>
              <span>Логин</span>
              <input name="login" autoComplete="off" className={a.input} minLength={3} maxLength={40} required />
            </label>
          )}
          {mode !== "remove" && (
            <label className={a.field}>
              <span>{mode === "add" ? "Пароль сотрудника" : "Новый пароль"}</span>
              <input
                type="password"
                autoComplete="new-password"
                name="newPassword"
                className={a.input}
                required
                minLength={15}
                maxLength={128}
              />
              <small>Минимум 15 символов</small>
            </label>
          )}
          <label className={a.field}>
            <span>Ваш текущий пароль</span>
            <input
              className={a.input}
              name="current"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          <div className={a.toolbar + " " + a.fieldWide}>
            <button
              type="submit"
              disabled={pending}
              className={a.btn + " " + (mode === "remove" ? a.btnDanger : a.btnPrimary)}
            >
              {mode === "remove" ? "Подтвердить удаление" : "Сохранить"}
            </button>
            <button type="button" className={a.btn + " " + a.btnGhost} onClick={() => setMode(null)}>
              Отмена
            </button>
          </div>
        </form>
      )}
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Логин</th>
              <th>Роль</th>
              <th>Добавлен</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.login}</strong>
                </td>
                <td>{row.owner ? "Владелец" : "Администратор"}</td>
                <td>{new Date(row.created).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" })}</td>
                <td>
                  {owner && !row.owner && (
                    <button
                      className={a.btn + " " + a.btnDanger + " " + a.btnSmall}
                      onClick={() => {
                        setTarget(row);
                        setMode("remove");
                      }}
                    >
                      Удалить
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
