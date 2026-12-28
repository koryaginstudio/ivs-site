"use client";

// Редактор наборного текста: жирный / курсив / подчёркивание / зачёркивание / списки / размер / цвет.
// При активной кнопке дальше печатается уже в выбранном стиле (document.execCommand).
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cleanEditorHtml, plainTextToHtml } from "@/lib/rich-text";
import a from "@/app/admin/admin.module.css";

const SIZES = [
  { value: "3", label: "Обычный" },
  { value: "2", label: "Мелкий" },
  { value: "4", label: "Крупный" },
  { value: "5", label: "Очень крупный" },
];

const COLORS = [
  { value: "#1f1e1e", label: "Чёрный" },
  { value: "#d83437", label: "Красный ИВС" },
  { value: "#5c5a5a", label: "Серый" },
  { value: "#1a5fb4", label: "Синий" },
];

type Props = { name: string; value?: string; placeholder?: string };

const emptyHtml = (value?: string) => {
  const raw = (value ?? "").trim();
  if (!raw) return "<p><br></p>";
  if (/<\w+/.test(raw)) return raw;
  return raw
    .split(/\n\s*\n/)
    .map((p) => `<p>${p.trim().replace(/\n/g, "<br>")}</p>`)
    .join("");
};

export function RichTextEditor({ name, value = "", placeholder }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(() => emptyHtml(value));
  const [active, setActive] = useState<Record<string, boolean>>({});
  const labelId = useId();

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const next = cleanEditorHtml(emptyHtml(value)) || "<p><br></p>";
    if (el.innerHTML !== next) el.innerHTML = next;
    setHtml(next === "<p><br></p>" ? "" : next);
  }, [value]);

  const sync = () => {
    const next = editorRef.current?.innerHTML ?? "";
    setHtml(next === "<p><br></p>" || next === "<br>" || next === "" ? "" : next);
    refreshActive();
  };

  const refreshActive = () => {
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
        insertOrderedList: document.queryCommandState("insertOrderedList"),
      });
    } catch {
      /* ignore */
    }
  };

  const run = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    sync();
  };

  // Enter — новая строка без абзацного отступа. Пустая строка отделяет абзац.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const node = window.getSelection()?.anchorNode ?? null;
    const element = node instanceof Element ? node : node?.parentElement;
    if (element?.closest("li, ul, ol, table")) return;
    event.preventDefault();
    document.execCommand("insertLineBreak");
    sync();
  };

  return (
    <div className={a.rich}>
      <div className={a.richToolbar} role="toolbar" aria-label="Форматирование текста">
        <button type="button" className={a.richBtn} data-on={active.bold || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("bold")} title="Жирный" aria-label="Жирный" aria-pressed={active.bold}>
          <strong>Ж</strong>
        </button>
        <button type="button" className={a.richBtn} data-on={active.italic || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("italic")} title="Курсив" aria-label="Курсив" aria-pressed={active.italic}>
          <em>К</em>
        </button>
        <button type="button" className={a.richBtn} data-on={active.underline || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("underline")} title="Подчёркивание" aria-label="Подчёркивание" aria-pressed={active.underline}>
          <span style={{ textDecoration: "underline" }}>Ч</span>
        </button>
        <button type="button" className={a.richBtn} data-on={active.strikeThrough || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("strikeThrough")} title="Зачёркивание" aria-label="Зачёркивание" aria-pressed={active.strikeThrough}>
          <span style={{ textDecoration: "line-through" }}>abc</span>
        </button>
        <span className={a.richSep} aria-hidden="true" />
        <button type="button" className={a.richBtn} data-on={active.insertUnorderedList || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("insertUnorderedList")} title="Маркированный список" aria-label="Маркированный список" aria-pressed={active.insertUnorderedList}>
          ••
        </button>
        <button type="button" className={a.richBtn} data-on={active.insertOrderedList || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => run("insertOrderedList")} title="Нумерованный список" aria-label="Нумерованный список" aria-pressed={active.insertOrderedList}>
          1.
        </button>
        <span className={a.richSep} aria-hidden="true" />
        <label className={a.richSelect}>
          <span className={a.srOnly} id={labelId}>Размер</span>
          <select aria-labelledby={labelId} defaultValue="3" onMouseDown={(e) => e.stopPropagation()} onChange={(event) => run("fontSize", event.target.value)}>
            {SIZES.map((size) => (
              <option key={size.value} value={size.value}>{size.label}</option>
            ))}
          </select>
        </label>
        <label className={a.richSelect}>
          <span className={a.srOnly}>Цвет</span>
          <select defaultValue={COLORS[0].value} onMouseDown={(e) => e.stopPropagation()} onChange={(event) => run("foreColor", event.target.value)}>
            {COLORS.map((color) => (
              <option key={color.value} value={color.value}>{color.label}</option>
            ))}
          </select>
        </label>
        <span className={a.richSep} aria-hidden="true" />
        <button type="button" className={a.richBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => run("removeFormat")} title="Сбросить оформление" aria-label="Сбросить оформление">
          ×
        </button>
      </div>
      <div
        ref={editorRef}
        className={a.richEditor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder || "Текст"}
        onInput={sync}
        onBlur={sync}
        onKeyDown={onKeyDown}
        onKeyUp={refreshActive}
        onMouseUp={refreshActive}
        onPaste={(event) => {
          event.preventDefault();
          const html = event.clipboardData.getData("text/html");
          const text = event.clipboardData.getData("text/plain");
          const clean = html ? cleanEditorHtml(html) : plainTextToHtml(text);
          editorRef.current?.focus();
          document.execCommand("insertHTML", false, clean || "<p><br></p>");
          sync();
        }}
      />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
