"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import a from "@/app/admin/admin.module.css";

const KEY = "ivs-admin-save";
const EVENT = "ivs-admin-save";

export type SaveKind = "save" | "delete" | "copy" | "order" | "upload";
export const UPLOAD_DISMISS = "ivs-admin-upload-dismiss";
type Phase = "loading" | "ok" | "error";
type View = { phase: Phase; kind: SaveKind; message: string };
type Stored = View & { at: number };

const loadingText: Record<SaveKind, string> = {
  save: "Сохраняем…",
  delete: "Удаляем…",
  copy: "Создаём копию…",
  order: "Сохраняем порядок…",
  upload: "Загружаем файл…",
};

const okText: Record<SaveKind, string> = {
  save: "Успешно сохранено",
  delete: "Запись удалена",
  copy: "Копия создана",
  order: "Порядок сохранён",
  upload: "Файл загружен",
};

function readStored(): Stored | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Stored;
    if (!data.kind || !data.phase || !data.at || Date.now() - data.at > 120000) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function writeStored(view: View) {
  sessionStorage.setItem(KEY, JSON.stringify({ ...view, at: Date.now() }));
}

function emit(view: View) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: view }));
}

export function beginAdminSave(kind: SaveKind = "save", message?: string) {
  const view = { phase: "loading" as const, kind, message: message || loadingText[kind] };
  writeStored(view);
  emit(view);
}

export function finishAdminUpload(result: { ok: boolean; message?: string }) {
  if (result.ok) {
    clearStored();
    window.dispatchEvent(new CustomEvent(EVENT, { detail: null }));
    return;
  }
  finishAdminSave({
    ok: false,
    kind: "upload",
    message: result.message || "Не удалось загрузить файл. Проверьте соединение и попробуйте ещё раз.",
  });
}

export function finishAdminSave(result: { ok: boolean; message?: string; kind?: SaveKind }) {
  const kind = result.kind ?? readStored()?.kind ?? "save";
  const view: View = {
    phase: result.ok ? "ok" : "error",
    kind,
    message: result.message || (result.ok ? okText[kind] : "Не удалось сохранить. Попробуйте ещё раз."),
  };
  writeStored(view);
  emit(view);
}

function clearStored() {
  sessionStorage.removeItem(KEY);
}

function kindFromForm(form: HTMLFormElement): SaveKind {
  const marked = form.getAttribute("data-admin-save");
  if (marked === "delete" || marked === "copy" || marked === "order" || marked === "save" || marked === "upload") return marked;
  const operation = (form.elements.namedItem("operation") as HTMLInputElement | null)?.value;
  return operation === "remove" ? "delete" : "save";
}

function shouldSkip(form: HTMLFormElement) {
  if (form.getAttribute("data-admin-save-skip") === "1") return true;
  if (form.getAttribute("role") === "search") return true;
  return Boolean(form.querySelector('input[name="q"]'));
}

function SaveOverlayInner() {
  const [view, setView] = useState<View | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const closeTimer = useRef(0);
  const closeButton = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    clearStored();
    setView((current) => {
      if (current?.kind === "upload" && current.phase === "error") {
        window.dispatchEvent(new CustomEvent(UPLOAD_DISMISS));
      }
      return null;
    });
  }, []);

  const show = useCallback((next: View) => {
    window.clearTimeout(closeTimer.current);
    setView(next);
    if (next.phase === "ok") {
      closeTimer.current = window.setTimeout(() => {
        clearStored();
        setView(null);
      }, 3200);
    }
  }, []);

  useEffect(() => {
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<View | null>).detail;
      if (detail === null) {
        window.clearTimeout(closeTimer.current);
        clearStored();
        setView(null);
        return;
      }
      show(detail);
    };
    const onSubmit = (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || shouldSkip(form)) return;
      if (!form.closest("[data-admin-shell='1']")) return;
      if (form.querySelector('[data-upload-pending="1"], [data-upload-error="1"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        finishAdminSave({ ok: false, message: "Дождитесь загрузки файлов или закройте сообщение об ошибке. Затем сохраните карточку." });
        return;
      }
      if (form.dataset.adminSaving === "1") {
        event.preventDefault();
        event.stopImmediatePropagation();
        finishAdminSave({ ok: false, kind: kindFromForm(form), message: "Сохранение уже идёт. Повторно нажимать не нужно: дождитесь окончания." });
        return;
      }
      form.dataset.adminSaving = "1";
      beginAdminSave(kindFromForm(form));
    };
    window.addEventListener(EVENT, onEvent);
    document.addEventListener("submit", onSubmit, true);
    const stored = readStored();
    const params = new URLSearchParams(window.location.search);
    if (stored && stored.phase !== "ok" && params.get("deleted")) finishAdminSave({ ok: true, kind: "delete" });
    else if (stored && stored.phase !== "ok" && (params.get("saved") || params.get("settings") || params.get("checked"))) {
      finishAdminSave({
        ok: true,
        kind: stored.kind === "copy" || stored.kind === "delete" ? stored.kind : "save",
        message: params.get("checked") ? "Проверочное письмо отправлено." : undefined,
      });
    } else if (stored) show(stored);
    return () => {
      window.clearTimeout(closeTimer.current);
      window.removeEventListener(EVENT, onEvent);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [show]);

  useEffect(() => {
    const stored = readStored();
    const error = searchParams.get("error");
    if (error) {
      if (stored) finishAdminSave({ ok: false, kind: stored.kind, message: error });
      return;
    }
    // Успешный ответ сервера важнее ложного таймаута: на хосте ИВС запись в Supabase может занять больше 45 секунд.
    if (searchParams.get("deleted")) {
      if (stored && (stored.phase !== "ok" || stored.kind !== "delete")) finishAdminSave({ ok: true, kind: "delete" });
      return;
    }
    if (searchParams.get("saved") || searchParams.get("settings") || searchParams.get("checked")) {
      const kind = stored?.kind === "copy" || stored?.kind === "delete" ? stored.kind : "save";
      if (stored && stored.phase !== "ok") {
        finishAdminSave({
          ok: true,
          kind,
          message: searchParams.get("checked") ? "Проверочное письмо отправлено." : undefined,
        });
      }
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    if (view?.phase !== "loading") return;
    const timer = window.setTimeout(() => {
      if (readStored()?.phase === "loading") {
        const kind = readStored()?.kind ?? "save";
        finishAdminSave({
          ok: false,
          kind,
          message: kind === "delete"
            ? "Удаление заняло слишком много времени. Проверьте соединение и обновите список: запись могла уже удалиться."
            : kind === "upload"
              ? "Загрузка заняла слишком много времени. Проверьте соединение и попробуйте ещё раз."
              : "Сохранение заняло слишком много времени. Проверьте соединение и попробуйте ещё раз.",
        });
      }
    }, view.kind === "upload" ? 180000 : 90000);
    return () => window.clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (!view || view.phase === "loading") return;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, close]);

  if (!view) return null;

  const title = view.phase === "loading" ? view.message : view.phase === "ok" ? "Готово" : "Не получилось";

  return (
    <div className={a.saveOverlay} role="presentation">
      <div
        className={a.saveDialog}
        role={view.phase === "error" ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby="admin-save-title"
        aria-describedby="admin-save-text"
        aria-busy={view.phase === "loading"}
      >
        {view.phase === "loading" ? (
          <span className={a.saveSpinner} aria-hidden="true" />
        ) : (
          <span className={`${a.saveMark} ${view.phase === "ok" ? a.saveMarkOk : a.saveMarkErr}`} aria-hidden="true">
            {view.phase === "ok" ? "✓" : "!"}
          </span>
        )}
        <strong id="admin-save-title">{title}</strong>
        <p id="admin-save-text">
          {view.phase === "loading"
            ? view.kind === "upload"
              ? "Дождитесь окончания загрузки, затем сохраните карточку."
              : "Подождите, изменения записываются."
            : view.message}
        </p>
        {view.phase !== "loading" && (
          <button ref={closeButton} type="button" className={`${a.btn} ${a.btnPrimary}`} onClick={close}>
            Закрыть
          </button>
        )}
      </div>
    </div>
  );
}

export function SaveOverlay() {
  return (
    <Suspense fallback={null}>
      <SaveOverlayInner />
    </Suspense>
  );
}
