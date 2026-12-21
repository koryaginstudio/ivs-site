"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { manage } from "@/app/admin/access";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { Hint } from "@/components/admin/Hint";
import { finishAdminSave } from "@/components/admin/SaveOverlay";
import a from "@/app/admin/admin.module.css";

type Row = { id: string; login: string; owner: boolean; created: string };
type Mode = "add" | "edit" | "remove";

function PasswordField({ name, label }: { name: string; label: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className={a.field}>
      <span>{label}</span>
      <span className={a.passwordWrap}>
        <input
          className={a.input}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          minLength={15}
          maxLength={128}
        />
        <button
          type="button"
          className={a.passwordToggle}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
        >
          {visible ? "Скрыть" : "Показать"}
        </button>
      </span>
      <small>Минимум 15 символов</small>
    </label>
  );
}

export function AdminUsers({ rows, owner, login }: { rows: Row[]; owner: boolean; login: string }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [target, setTarget] = useState<Row>();
  const [open, setOpen] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [state, submit, pending] = useActionState(manage, undefined);
  const router = useRouter();

  const show = (next: Mode, row?: Row) => {
    setTarget(row);
    setMode(next);
    requestAnimationFrame(() => setOpen(true));
  };
  const hide = () => {
    setOpen(false);
    window.setTimeout(() => {
      setMode(null);
      setTarget(undefined);
    }, 320);
  };

  useEffect(() => {
    if (state?.ok) {
      finishAdminSave({ ok: true, message: state.ok });
      router.refresh();
      setOpen(false);
      const timer = window.setTimeout(() => {
        setMode(null);
        setTarget(undefined);
      }, 320);
      return () => window.clearTimeout(timer);
    }
    if (state?.error) finishAdminSave({ ok: false, message: state.error });
  }, [state, router]);

  return (
    <>
      <div className={a.top}>
        <div>
          <h1>Администраторы</h1>
          <p>
            {owner
              ? "Добавляйте сотрудников и открывайте карточку, чтобы сменить пароль. Сохранённый пароль виден точками."
              : "Откройте свою карточку, чтобы сменить пароль."}
          </p>
        </div>
        {owner && (
          <div className={a.toolbar}>
            <button className={a.btn + " " + a.btnPrimary} onClick={() => show("add")}>
              Добавить администратора
            </button>
          </div>
        )}
      </div>
      {!mode && state?.ok && (
        <p role="status" className={a.notice + " " + a.noticeOk}>
          {state.ok}
        </p>
      )}
      <div className={`${a.panelReveal} ${open ? a.panelRevealOpen : ""}`}>
        <div className={a.panelRevealInner}>
          {mode && (
            <form
              action={submit}
              key={mode + (target?.id ?? "new")}
              className={a.panel}
              style={{ marginBottom: 24 }}
              data-admin-save={mode === "remove" ? "delete" : "save"}
              noValidate
              onSubmit={(event) => {
                if (mode === "remove") {
                  setFieldError("");
                  return;
                }
                const data = new FormData(event.currentTarget);
                const loginValue = String(data.get("login") ?? "").trim();
                const passwordValue = String(data.get("newPassword") ?? "");
                if (mode === "add" && loginValue.length < 3) {
                  event.preventDefault();
                  setFieldError("Логин должен быть не короче 3 символов.");
                  return;
                }
                if (passwordValue.length < 15) {
                  event.preventDefault();
                  setFieldError("Пароль должен быть не короче 15 символов.");
                  return;
                }
                setFieldError("");
              }}
            >
              <input type="hidden" name="operation" value={mode} />
              <input type="hidden" name="id" value={target?.id ?? ""} />
              <strong className={a.fieldWide}>
                {mode === "remove"
                  ? "Удалить " + target?.login + " и завершить все сеансы пользователя?"
                  : mode === "edit"
                    ? "Карточка " + target?.login
                    : "Новая учётная запись"}
              </strong>
              {(fieldError || state?.error) && (
                <div role="alert" className={a.fieldWide + " " + a.notice + " " + a.noticeErr}>
                  {fieldError || state?.error}
                </div>
              )}
              {mode === "add" && (
                <label className={a.field}>
                  <span>Логин</span>
                  <input name="login" autoComplete="off" className={a.input} minLength={3} maxLength={40} />
                </label>
              )}
              {mode === "edit" && (
                <label className={a.field}>
                  <span>Логин</span>
                  <input className={a.input} value={target?.login ?? ""} readOnly />
                </label>
              )}
              {mode !== "remove" && <PasswordField name="newPassword" label="Пароль" />}
              <div className={a.toolbar + " " + a.fieldWide}>
                <button
                  type="submit"
                  disabled={pending}
                  className={a.btn + " " + (mode === "remove" ? a.btnDanger : a.btnPrimary)}
                >
                  {mode === "remove" ? "Подтвердить удаление" : "Сохранить"}
                </button>
                <button type="button" className={a.btn + " " + a.btnGhost} onClick={hide}>
                  Отмена
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <div className={a.tableWrap}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Логин</th>
              <th>Пароль</th>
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
                <td>
                  <Hint text="Открыть карточку и задать новый пароль">
                    <button
                      type="button"
                      className={a.passwordMask}
                      onClick={() => show("edit", row)}
                    >
                      ••••••••
                    </button>
                  </Hint>
                </td>
                <td>{row.owner ? "Владелец" : "Администратор"}</td>
                <td>{new Date(row.created).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" })}</td>
                <td>
                  <div className={a.rowActions}>
                    {(owner || row.login === login) && (
                      <button
                        type="button"
                        className={a.iconBtn}
                        title="Изменить"
                        aria-label="Изменить"
                        onClick={() => show("edit", row)}
                      >
                        <AdminIcon name="edit" size={16} />
                      </button>
                    )}
                    {owner && rows.length > 1 && (
                      <button
                        type="button"
                        className={a.iconBtn}
                        title="Удалить"
                        aria-label="Удалить"
                        onClick={() => show("remove", row)}
                      >
                        <AdminIcon name="trash" size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
