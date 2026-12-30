"use client";

// Поля формы админки в едином стиле сайта: без системных выпадашек, календарей и «путь к файлу».
// Значения уходят на сервер скрытыми полями формы: строкой, а списки — JSON.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Option, RowColumn } from "@/lib/admin/collections";
import a from "@/app/admin/admin.module.css";
import { beginAdminSave, finishAdminUpload, UPLOAD_DISMISS } from "./SaveOverlay";
import { uploadAdminFile, uploadErrorMessage } from "./upload-file";
import { canCropFile, useImageCrop } from "./ImageCrop";
import { uploadAccept, type UploadKind } from "@/lib/admin/media-policy";
import { PdfPages } from "./PdfPages";

/* ---------- общие мелочи ---------- */

function useOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const handle = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside();
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && onOutside();
    document.addEventListener("pointerdown", handle);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", handle);
      document.removeEventListener("keydown", key);
    };
  }, [ref, onOutside, active]);
}

const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);
export const Grip = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" /></svg>
);
const Cross = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
const Plus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);

/** Перестановка перетаскиванием за «гамбургер»: возвращает обработчики для строк. */
export function useDragOrder<T>(items: T[], setItems: (next: T[]) => void) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const handleProps = (index: number) => ({
    draggable: true,
    onDragStart: (event: React.DragEvent) => {
      setDragging(index);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
      const row = (event.currentTarget as HTMLElement).closest("[data-row]") as HTMLElement | null;
      if (row) event.dataTransfer.setDragImage(row, 24, 24);
    },
    onDragEnd: () => {
      setDragging(null);
      setOver(null);
    },
  });
  const rowProps = (index: number) => ({
    "data-row": "",
    "data-dragging": dragging === index || undefined,
    "data-over": over === index && dragging !== null && dragging !== index ? (dragging < index ? "after" : "before") : undefined,
    onDragOver: (event: React.DragEvent) => {
      if (dragging === null) return;
      event.preventDefault();
      setOver(index);
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      if (dragging === null || dragging === index) return;
      const next = [...items];
      const [moved] = next.splice(dragging, 1);
      next.splice(index, 0, moved);
      setItems(next);
      setDragging(null);
      setOver(null);
    },
  });
  return { handleProps, rowProps };
}

/* ---------- выпадающий список ---------- */

export function Select({ name, options, value: initial, placeholder = "Выберите", onChange, compact = false }: {
  name?: string;
  options: Option[];
  value?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  compact?: boolean;
}) {
  const [value, setValue] = useState(initial ?? "");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useOutside(root, () => setOpen(false), open);
  const current = options.find((option) => option.value === value);
  return (
    <div className={a.select} ref={root} data-open={open || undefined} data-compact={compact || undefined}>
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" className={a.selectButton} onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}>
        <span data-empty={!current || undefined}>{current?.label ?? placeholder}</span>
        <Chevron />
      </button>
      {open && (
        <ul className={a.selectMenu} role="listbox">
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                onClick={() => {
                  setValue(option.value);
                  onChange?.(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- дата ---------- */

const MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function DatePicker({ name, value: initial, required }: { name: string; value?: string; required?: boolean }) {
  const [value, setValue] = useState((initial ?? "").slice(0, 10));
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useOutside(root, () => setOpen(false), open);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").map(Number) : null;
  const today = new Date();
  const [view, setView] = useState<[number, number]>(parsed ? [parsed[0], parsed[1] - 1] : [today.getFullYear(), today.getMonth()]);
  const [year, month] = view;
  const first = (new Date(year, month, 1).getDay() + 6) % 7; // понедельник — первый
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (step: number) => setView(([y, m]) => (m + step < 0 ? [y - 1, 11] : m + step > 11 ? [y + 1, 0] : [y, m + step]));
  const label = parsed ? `${parsed[2]} ${MONTHS_GEN[parsed[1] - 1]} ${parsed[0]}` : "";
  return (
    <div className={a.select} ref={root} data-open={open || undefined}>
      <input type="hidden" name={name} value={value} required={required} />
      <button type="button" className={a.selectButton} onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open}>
        <span data-empty={!label || undefined}>{label || "Выберите дату"}</span>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4" /></svg>
      </button>
      {open && (
        <div className={a.calendar} role="dialog" aria-label="Выбор даты">
          <div className={a.calendarHead}>
            <button type="button" onClick={() => shift(-1)} aria-label="Предыдущий месяц">‹</button>
            <strong>{MONTHS[month]} {year}</strong>
            <button type="button" onClick={() => shift(1)} aria-label="Следующий месяц">›</button>
          </div>
          <div className={a.calendarGrid}>
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((day) => <span key={day}>{day}</span>)}
            {cells.map((day, index) =>
              day === null ? <i key={`e${index}`} /> : (
                <button
                  type="button"
                  key={day}
                  data-selected={value === iso(year, month, day) || undefined}
                  data-today={iso(year, month, day) === iso(today.getFullYear(), today.getMonth(), today.getDate()) || undefined}
                  onClick={() => {
                    setValue(iso(year, month, day));
                    setOpen(false);
                  }}
                >
                  {day}
                </button>
              ),
            )}
          </div>
          <div className={a.calendarFoot}>
            <button type="button" onClick={() => { const d = new Date(); setValue(iso(d.getFullYear(), d.getMonth(), d.getDate())); setView([d.getFullYear(), d.getMonth()]); setOpen(false); }}>Сегодня</button>
            {!required && value && <button type="button" onClick={() => { setValue(""); setOpen(false); }}>Очистить</button>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- фото / видео / документ ---------- */

const isVideo = (src: string) => /\.(webm|mp4|mov)(\?|$)/i.test(src);
const isPdf = (src: string) => /\.pdf(\?|$)/i.test(src);

export function ImageUpload({ name, value: initial, accept = "image", folder }: { name: string; value?: string; accept?: UploadKind; folder: string }) {
  const [value, setValue] = useState(initial ?? "");
  const [uploadedName, setUploadedName] = useState("");
  const [drag, setDrag] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const types = uploadAccept(accept);
  const crop = useImageCrop();

  useEffect(() => {
    const dismiss = () => setError("");
    window.addEventListener(UPLOAD_DISMISS, dismiss);
    return () => window.removeEventListener(UPLOAD_DISMISS, dismiss);
  }, []);

  const take = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const prepared = accept === "image" && canCropFile(file) ? await crop.ask(file, "Обрезать обложку") : file;
      if (!prepared) return;
      beginAdminSave("upload");
      const url = await uploadAdminFile(prepared, folder, accept);
      setValue(url);
      setUploadedName(prepared.name);
      finishAdminUpload({ ok: true });
    } catch (err) {
      const message = uploadErrorMessage(err);
      setError(message);
      finishAdminUpload({ ok: false, message });
    } finally {
      busy.current = false;
      setPending(false);
      if (input.current) input.current.value = "";
    }
  };
  const clear = () => {
    if (busy.current) return;
    setValue("");
    setUploadedName("");
    setError("");
    if (input.current) input.current.value = "";
  };

  const src = value;
  const video = isVideo(value);
  const pdf = isPdf(value);
  const what = accept === "video" ? "видео" : accept === "document" ? "файл" : "фото";

  return (
    <div
      className={a.upload}
      data-upload-pending={pending ? "1" : undefined}
      data-upload-error={error ? "1" : undefined}
      data-drag={drag || undefined}
      data-filled={src ? "" : undefined}
      onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(event) => { event.preventDefault(); setDrag(false); take(event.dataTransfer.files); }}
    >
      <input type="hidden" name={name} value={value} />
      <input ref={input} type="file" accept={types} hidden disabled={pending} onChange={(event) => take(event.target.files)} />
      {error ? <p className={a.srOnly} role="alert">{error}</p> : null}
      {src ? (
        <div className={a.uploadPreview} data-pdf={pdf || undefined}>
          {video ? <video src={src} muted loop autoPlay playsInline /> : pdf ? <PdfPages src={src} /> : <img src={src} alt="" />}
        </div>
      ) : (
        <button type="button" className={a.uploadEmpty} disabled={pending} onClick={() => input.current?.click()}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          <strong>Загрузить {what}</strong>
          <span>Нажмите или перетащите файл сюда (до 50 МБ)</span>
        </button>
      )}
      {src && (
        <div className={a.uploadBar}>
          <span>{uploadedName ? `Загружен: ${uploadedName} — сохраните карточку` : "Текущий файл"}</span>
          <button type="button" className={`${a.btn} ${a.btnGhost} ${a.btnSmall}`} disabled={pending} onClick={() => input.current?.click()}>Заменить</button>
          <button type="button" className={`${a.btn} ${a.btnDanger} ${a.btnSmall}`} disabled={pending} onClick={clear}>Убрать</button>
        </div>
      )}
      {crop.view}
    </div>
  );
}

/* ---------- фотоотчёт: несколько фото ---------- */

export function Gallery({ name, value: initial, folder }: { name: string; value?: string[]; folder: string }) {
  const [kept, setKept] = useState<string[]>(initial ?? []);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const { handleProps, rowProps } = useDragOrder(kept, setKept);
  const empty = kept.length === 0;
  const crop = useImageCrop();

  useEffect(() => {
    const dismiss = () => setError("");
    window.addEventListener(UPLOAD_DISMISS, dismiss);
    return () => window.removeEventListener(UPLOAD_DISMISS, dismiss);
  }, []);

  const add = async (files: FileList | null) => {
    if (!files?.length || busy.current) return;
    const picked = Array.from(files);
    busy.current = true;
    setPending(true);
    setError("");
    const failures: string[] = [];
    let started = false;
    try {
      for (let i = 0; i < picked.length; i++) {
        const file = picked[i];
        const status = `Фото ${i + 1} из ${picked.length}: ${file.name}`;
        setProgress(status);
        try {
          const prepared = canCropFile(file) ? await crop.ask(file, `Обрезать фото ${i + 1} из ${picked.length}`) : file;
          if (!prepared) continue;
          started = true;
          beginAdminSave("upload", status);
          const url = await uploadAdminFile(prepared, folder, "image");
          setKept(prev => [...prev, url]);
        } catch (err) {
          failures.push(uploadErrorMessage(err));
        }
      }
      if (failures.length) {
        const message = failures.length === 1
          ? failures[0]
          : `Не удалось загрузить ${failures.length} файлов. Проверьте соединение и попробуйте ещё раз.`;
        setError(message);
        finishAdminUpload({ ok: false, message });
      } else if (started) finishAdminUpload({ ok: true });
    } finally {
      busy.current = false;
      setPending(false);
      setProgress("");
      if (input.current) input.current.value = "";
    }
  };

  const openPicker = () => input.current?.click();

  return (
    <div
      className={a.gallery}
      data-upload-pending={pending ? "1" : undefined}
      data-upload-error={error ? "1" : undefined}
      onDragOver={(event) => event.dataTransfer.types.includes("Files") && event.preventDefault()}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        add(event.dataTransfer.files);
      }}
    >
      <input type="hidden" name={name} value={JSON.stringify(kept)} />
      <input
        ref={input}
        type="file"
        accept={uploadAccept("image")}
        disabled={pending}
        multiple
        hidden
        onChange={(event) => {
          add(event.target.files);
          event.target.value = "";
        }}
      />
      {error ? <p className={a.srOnly} role="alert">{error}</p> : null}
      {empty && (
        <button type="button" className={a.galleryEmpty} disabled={pending} onClick={openPicker}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          <strong>Загрузить несколько фото</strong>
          <span>Выберите несколько фото (до 50 МБ каждое)</span>
        </button>
      )}
      {kept.map((src, index) => (
        <figure key={src} className={a.galleryItem} {...rowProps(index)}>
          <img src={src} alt="" {...handleProps(index)} />
          <button type="button" aria-label="Убрать фото" onClick={() => setKept(prev => prev.filter((item) => item !== src))}><Cross /></button>
        </figure>
      ))}
      {!empty && (
        <button type="button" className={a.galleryAdd} disabled={pending} onClick={openPicker}>
          <Plus />
          Ещё фото
        </button>
      )}
      {crop.view}
    </div>
  );
}

/* ---------- список строк ---------- */

type Keyed<T> = { key: number; value: T };
let counter = 0;
const keyed = <T,>(values: T[]): Keyed<T>[] => values.map((value) => ({ key: ++counter, value }));

export function ListInput({ name, value, placeholder, multiline, addLabel = "Добавить" }: { name: string; value?: string[]; placeholder?: string; multiline?: boolean; addLabel?: string }) {
  const [rows, setRows] = useState(() => keyed(value?.length ? value : []));
  const { handleProps, rowProps } = useDragOrder(rows, setRows);
  const json = useMemo(() => JSON.stringify(rows.map((row) => row.value.trim()).filter(Boolean)), [rows]);
  const set = (key: number, next: string) => setRows(rows.map((row) => (row.key === key ? { ...row, value: next } : row)));
  return (
    <div className={a.repeater}>
      <input type="hidden" name={name} value={json} />
      {rows.map((row, index) => (
        <div key={row.key} className={a.repeatRow} {...rowProps(index)}>
          <span className={a.grip} title="Перетащите, чтобы поменять порядок" {...handleProps(index)}><Grip /></span>
          <span className={a.repeatNum}>{index + 1}</span>
          {multiline ? (
            <textarea className={`${a.textarea} ${a.textareaRow}`} rows={Math.max(2, Math.ceil(row.value.length / 95) + 1)} value={row.value} placeholder={placeholder} onChange={(event) => set(row.key, event.target.value)} />
          ) : (
            <input className={a.input} value={row.value} placeholder={placeholder} onChange={(event) => set(row.key, event.target.value)} />
          )}
          <button type="button" className={a.iconBtn} aria-label="Удалить строку" title="Удалить" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}><Cross /></button>
        </div>
      ))}
      <button type="button" className={a.repeatAdd} onClick={() => setRows([...rows, ...keyed([""])])}><Plus />{addLabel}</button>
    </div>
  );
}

/* ---------- список записей с несколькими полями ---------- */

type Row = Record<string, unknown>;
const cellText = (value: unknown) => (Array.isArray(value) ? value.join("\n") : value == null ? "" : String(value));

export function RowsInput({ name, value, columns, addLabel = "Добавить" }: { name: string; value?: Row[]; columns: RowColumn[]; addLabel?: string }) {
  const [rows, setRows] = useState(() => keyed(value ?? []));
  const { handleProps, rowProps } = useDragOrder(rows, setRows);
  const json = useMemo(
    () =>
      JSON.stringify(
        rows
          .map(({ value: row }) => {
            const out: Row = { ...row };
            for (const column of columns) {
              const text = cellText(row[column.key]);
              out[column.key] = column.type === "list" ? text.split("\n").map((line) => line.trim()).filter(Boolean) : text.trim();
            }
            return out;
          })
          .filter((row) => columns.some((column) => (Array.isArray(row[column.key]) ? (row[column.key] as unknown[]).length : row[column.key]))),
      ),
    [rows, columns],
  );
  const set = (key: number, column: string, next: string) => setRows(rows.map((row) => (row.key === key ? { ...row, value: { ...row.value, [column]: next } } : row)));
  const simple = columns.length <= 2 && columns.every((column) => !column.type || column.type === "text");

  return (
    <div className={a.repeater}>
      <input type="hidden" name={name} value={json} />
      {simple && rows.length > 0 && (
        <div className={`${a.repeatRow} ${a.repeatHead}`} data-cols={columns.length}>
          <span /><span />
          {columns.map((column) => <span key={column.key}>{column.label}</span>)}
          <span />
        </div>
      )}
      {rows.map((row, index) => (
        <div key={row.key} className={`${a.repeatRow} ${simple ? "" : a.repeatCard}`} data-cols={simple ? columns.length : undefined} {...rowProps(index)}>
          <span className={a.grip} title="Перетащите, чтобы поменять порядок" {...handleProps(index)}><Grip /></span>
          <span className={a.repeatNum}>{index + 1}</span>
          {simple ? (
            columns.map((column) => (
              <input key={column.key} className={a.input} value={cellText(row.value[column.key])} placeholder={column.placeholder ?? column.label} aria-label={column.label} onChange={(event) => set(row.key, column.key, event.target.value)} />
            ))
          ) : (
            <div className={a.repeatFields}>
              {columns.map((column) => (
                <div key={column.key} className={`${a.field} ${column.wide || column.type === "view-mode" ? a.fieldWide : ""}`}>
                  <span className={a.label}>{column.label}</span>
                  {column.type === "select" ? (
                    <Select options={column.options ?? []} value={cellText(row.value[column.key]) || column.options?.[0]?.value} onChange={(next) => set(row.key, column.key, next)} />
                  ) : column.type === "view-mode" ? (
                    <ViewModePicker value={cellText(row.value[column.key]) || "list"} onChange={(next) => set(row.key, column.key, next)} />
                  ) : column.type === "list" || column.type === "textarea" ? (
                    <textarea className={`${a.textarea} ${a.textareaRow} ${a.textareaAuto}`} rows={Math.max(3, cellText(row.value[column.key]).split("\n").length + 1)} value={cellText(row.value[column.key])} placeholder={column.placeholder} onChange={(event) => set(row.key, column.key, event.target.value)} />
                  ) : (
                    <input className={a.input} value={cellText(row.value[column.key])} placeholder={column.placeholder} onChange={(event) => set(row.key, column.key, event.target.value)} />
                  )}
                </div>
              ))}
            </div>
          )}
          <button type="button" className={a.iconBtn} aria-label="Удалить" title="Удалить" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}><Cross /></button>
        </div>
      ))}
      <button type="button" className={a.repeatAdd} onClick={() => setRows([...rows, ...keyed([{} as Row])])}><Plus />{addLabel}</button>
    </div>
  );
}

/* ---------- адрес страницы ---------- */

export function SlugInput({ name, value, prefix, required, onChange }: { name: string; value?: string; prefix: string; required?: boolean; onChange?: (value: string) => void }) {
  const [text, setText] = useState(value ?? "");
  useEffect(() => {
    setText(value ?? "");
  }, [value]);
  const bad = text !== "" && !/^[a-z0-9-]+$/.test(text);
  return (
    <div className={a.slug} data-bad={bad || undefined}>
      <span>{prefix}</span>
      <input name={name} value={text} required={required} placeholder={required ? "adres-stranicy" : "соберётся автоматически"} onChange={(event) => {
        const next = event.target.value.toLowerCase().replace(/\s+/g, "-");
        setText(next);
        onChange?.(next);
      }} pattern="[a-z0-9-]+" title="Латиница, цифры и дефис" />
      <span>/</span>
    </div>
  );
}

/* ---------- мультивыбор ---------- */

export function MultiSelect({ name, options, value: initial }: { name: string; options: Option[]; value?: string[] }) {
  const [selected, setSelected] = useState<string[]>(initial ?? []);
  const toggle = (value: string) =>
    setSelected((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  return (
    <div className={a.checks}>
      <input type="hidden" name={name} value={JSON.stringify(selected)} />
      {options.map((option) => (
        <label key={option.value} className={a.check}>
          <input type="checkbox" checked={selected.includes(option.value)} onChange={() => toggle(option.value)} />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

/* ---------- почта: выбор с мягким раскрытием ---------- */

export function EmailSelect({ name, options, value: initial }: { name: string; options: Option[]; value?: string[] }) {
  const [selected, setSelected] = useState<string[]>(initial?.length ? initial : options.map((o) => o.value));
  const [open, setOpen] = useState(Boolean(initial?.length));
  const toggle = (value: string) =>
    setSelected((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  const summary = selected.length ? selected.join(", ") : "Не выбрано";
  return (
    <div className={a.emailPick} data-open={open || undefined}>
      <input type="hidden" name={name} value={JSON.stringify(selected)} />
      <button type="button" className={a.emailPickToggle} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span>{summary}</span>
        <Chevron />
      </button>
      <div className={a.emailPickShell}>
        <div className={a.emailPickBody}>
          <div className={a.checks}>
            {options.map((option) => (
              <label key={option.value} className={a.check}>
                <input type="checkbox" checked={selected.includes(option.value)} onChange={() => toggle(option.value)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 3D-иконки отраслей ---------- */

const industryFile: Record<string, string> = {
  government: "government-large-flag",
  logistics: "logistics-bed-cycle",
};
const industryLabel: Record<string, string> = {
  government: "Госсектор",
  education: "Образование",
  medicine: "Медицина",
  engineering: "Промышленность",
  commercial: "Коммерция",
  "oil-gas": "Нефть и газ",
  energy: "Энергетика",
  metallurgy: "Металлургия",
  forestry: "ЛПК",
  chemistry: "Химия",
  logistics: "Логистика",
};

export function IndustryIconPicker({ name, value: initial, choices }: { name: string; value?: string; choices: string[] }) {
  const [value, setValue] = useState(initial || choices[0] || "engineering");
  return (
    <div className={a.industryIcons}>
      <input type="hidden" name={name} value={value} />
      {choices.map((icon) => {
        const file = industryFile[icon] ?? icon;
        return (
          <button
            key={icon}
            type="button"
            className={a.industryIcon}
            data-on={value === icon || undefined}
            title={industryLabel[icon] ?? icon}
            onClick={() => setValue(icon)}
          >
            <img src={`/industry-icons/gloss/${file}.webp`} alt="" width={56} height={56} />
            <small>{industryLabel[icon] ?? icon}</small>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- вид раздела вакансии ---------- */

const VIEW_MODES = [
  { value: "list", label: "Список", desc: "Пункты друг под другом" },
  { value: "cards", label: "Карточки", desc: "Отдельные плашки" },
  { value: "tags", label: "Метки", desc: "Короткие теги в ряд" },
] as const;

export function ViewModePicker({ name, value: initial, onChange }: { name?: string; value?: string; onChange?: (value: string) => void }) {
  const [value, setValue] = useState(initial || "list");
  return (
    <div className={a.viewModes} role="radiogroup" aria-label="Как показать раздел">
      {name && <input type="hidden" name={name} value={value} />}
      {VIEW_MODES.map((mode) => (
        <button
          key={mode.value}
          type="button"
          role="radio"
          aria-checked={value === mode.value}
          className={a.viewMode}
          data-on={value === mode.value || undefined}
          onClick={() => {
            setValue(mode.value);
            onChange?.(mode.value);
          }}
        >
          <strong>{mode.label}</strong>
          <span>{mode.desc}</span>
        </button>
      ))}
    </div>
  );
}
