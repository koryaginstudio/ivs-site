"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSitePage } from "@/app/admin/actions";
import {
  BUTTON_ICONS,
  BUTTON_TONES,
  buttonFieldKeys,
  buttonsOf,
  hasButtonEditor,
  type SiteBlock,
  type SiteButton,
  type SiteButtonIcon,
  type SiteButtonTone,
} from "@/lib/site-copy-defaults";
import { Grip, useDragOrder } from "./fields";
import { beginAdminSave, finishAdminSave } from "./SaveOverlay";
import type { SaveKind } from "./SaveOverlay";
import a from "@/app/admin/admin.module.css";

function prepare(pageId: string, blocks: SiteBlock[]) {
  return blocks.map((block) => hasButtonEditor(pageId, block) ? { ...block, buttons: buttonsOf(pageId, block) } : block);
}

function BlockPreview({ pageId, block, stamp }: { pageId: string; block: SiteBlock; stamp: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.28);
  const [contentHeight, setContentHeight] = useState(720);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const update = () => setScale(Math.max(node.clientWidth / 1440, 0.18));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fit = () => {
      const doc = view.current?.contentDocument;
      if (!doc?.body) return;
      const next = Math.ceil(Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight, 240));
      setContentHeight((current) => (Math.abs(current - next) > 2 ? next : current));
    };
    fit();
    const timer = window.setInterval(fit, 350);
    const stop = window.setTimeout(() => window.clearInterval(timer), 5000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [block.id, stamp]);

  if (pageId !== "home") {
    const line = block.fields.find((field) => field.multiline)?.value || block.fields[0]?.value || block.title;
    return (
      <div className={a.blockShotFallback}>
        <strong>{block.title}</strong>
        <p>{line}</p>
      </div>
    );
  }

  return (
    <div ref={frame} className={a.blockShot} style={{ height: Math.max(160, Math.round(contentHeight * scale)) }} aria-hidden="true">
      <iframe
        ref={view}
        title={`Вид блока ${block.title}`}
        src={`/admin/preview/home/${encodeURIComponent(block.id)}?v=${stamp}`}
        tabIndex={-1}
        onLoad={() => {
          const doc = view.current?.contentDocument;
          if (!doc?.body) return;
          setContentHeight(Math.ceil(Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight, 240)));
        }}
        style={{ width: 1440, height: contentHeight, transform: `scale(${scale})` }}
      />
    </div>
  );
}

export function SiteBlocksEditor({ pageId, initial }: { pageId: string; initial: SiteBlock[] }) {
  const [blocks, setBlocks] = useState(() => prepare(pageId, initial));
  const [open, setOpen] = useState(initial[0]?.id ?? "");
  const [stamp, setStamp] = useState(0);
  const [pending, start] = useTransition();
  const router = useRouter();
  const hiddenFields = buttonFieldKeys();

  const persist = (next: SiteBlock[], message: string, kind: SaveKind = "save") => {
    setBlocks(next);
    beginAdminSave(kind);
    start(async () => {
      const result = await saveSitePage(pageId, next);
      finishAdminSave({ ok: result.ok, kind, message: result.ok ? message : result.error ?? "Не получилось сохранить." });
      if (result.ok) setStamp((value) => value + 1);
      router.refresh();
    });
  };

  const { handleProps, rowProps } = useDragOrder(blocks, (next) => persist(next, "Порядок блоков сохранён", "order"));

  const updateField = (blockId: string, key: string, value: string) => {
    setBlocks((current) => current.map((block) => block.id === blockId
      ? { ...block, fields: block.fields.map((field) => field.key === key ? { ...field, value } : field) }
      : block));
  };

  const updateButtons = (blockId: string, buttons: SiteButton[]) => {
    setBlocks((current) => current.map((block) => block.id === blockId ? { ...block, buttons } : block));
  };

  const addBlock = () => {
    const block: SiteBlock = {
      id: `pending-${Date.now()}`,
      kind: "pending",
      title: "Новый блок",
      fields: [{ key: "text", label: "Текст", value: "Разработка в процессе", multiline: true }],
    };
    const next = [...blocks, block];
    setOpen(block.id);
    persist(next, "Блок добавлен", "save");
  };

  const removeBlock = (id: string) => {
    persist(blocks.filter((block) => block.id !== id), "Блок удалён", "delete");
  };

  const toggleHidden = (id: string) => {
    const next = blocks.map((block) => block.id === id ? { ...block, hidden: !block.hidden } : block);
    persist(next, next.find((block) => block.id === id)?.hidden ? "Блок скрыт" : "Блок показан", "save");
  };

  return (
    <div className={a.blockList} data-pending={pending || undefined}>
      {blocks.map((block, index) => {
        const expanded = open === block.id;
        const buttons = block.buttons ?? [];
        return (
          <article
            key={block.id}
            className={a.blockCard}
            data-open={expanded || undefined}
            data-hidden={block.hidden || undefined}
            {...rowProps(index)}
          >
            <BlockPreview pageId={pageId} block={block} stamp={stamp} />
            <div className={a.blockHead}>
              <button type="button" className={a.grip} aria-label={`Переместить блок ${block.title}`} {...handleProps(index)}>
                <Grip />
              </button>
              <span className={a.blockNum}>{index + 1}</span>
              <button type="button" className={a.blockTitle} onClick={() => setOpen(expanded ? "" : block.id)} aria-expanded={expanded}>
                {block.title}
                {block.hidden ? <small>Скрыт на сайте</small> : null}
              </button>
              {pageId === "home" ? (
                <button
                  type="button"
                  className={a.blockSwitch}
                  role="switch"
                  aria-checked={!block.hidden}
                  aria-label={block.hidden ? `Показать блок ${block.title}` : `Скрыть блок ${block.title}`}
                  onClick={() => toggleHidden(block.id)}
                >
                  <span />
                </button>
              ) : null}
              <button type="button" className={a.blockToggle} onClick={() => setOpen(expanded ? "" : block.id)}>
                {expanded ? "Свернуть" : "Изменить"}
              </button>
              {block.kind === "pending" ? (
                <button type="button" className={`${a.btn} ${a.btnGhost} ${a.btnSmall}`} onClick={() => removeBlock(block.id)}>Удалить</button>
              ) : null}
            </div>
            <div className={a.blockBody} inert={!expanded || undefined}>
              <div className={a.blockBodyInner}>
                <div className={a.blockFields}>
                  {block.fields.filter((field) => !(hasButtonEditor(pageId, block) && hiddenFields.has(field.key))).map((field) => (
                    <label key={field.key} className={a.field}>
                      <span>{field.label}</span>
                      {field.multiline ? (
                        <textarea className={a.textarea} rows={4} value={field.value} onChange={(event) => updateField(block.id, field.key, event.target.value)} />
                      ) : (
                        <input className={a.input} value={field.value} onChange={(event) => updateField(block.id, field.key, event.target.value)} />
                      )}
                    </label>
                  ))}
                  {hasButtonEditor(pageId, block) ? (
                    <div className={a.buttonEditor}>
                      <div className={a.buttonEditorHead}>
                        <strong>Кнопки</strong>
                        <button
                          type="button"
                          className={a.repeatAdd}
                          onClick={() => updateButtons(block.id, [...buttons, {
                            id: `button-${Date.now()}`,
                            label: "Новая кнопка",
                            href: "/",
                            icon: "arrow",
                            tone: "primary",
                            color: "",
                          }])}
                        >
                          + Добавить кнопку
                        </button>
                      </div>
                      {buttons.map((button, buttonIndex) => (
                        <div key={button.id} className={a.buttonCard}>
                          <div className={a.buttonCardHead}>
                            <span>Кнопка {buttonIndex + 1}</span>
                            <button type="button" className={`${a.btn} ${a.btnGhost} ${a.btnSmall}`} onClick={() => updateButtons(block.id, buttons.filter((item) => item.id !== button.id))}>
                              Удалить
                            </button>
                          </div>
                          <div className={a.buttonGrid}>
                            <label className={a.field}>
                              <span>Текст</span>
                              <input className={a.input} value={button.label} onChange={(event) => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, label: event.target.value } : item))} />
                            </label>
                            <label className={a.field}>
                              <span>Куда ведёт</span>
                              <input className={a.input} value={button.href} placeholder="/services/" onChange={(event) => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, href: event.target.value } : item))} />
                            </label>
                          </div>
                          <div className={a.iconPick} role="group" aria-label="Иконка кнопки">
                            {BUTTON_ICONS.map((icon) => (
                              <button
                                key={icon.id}
                                type="button"
                                className={a.iconChoice}
                                data-on={button.icon === icon.id || undefined}
                                onClick={() => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, icon: icon.id as SiteButtonIcon } : item))}
                              >
                                {icon.label}
                              </button>
                            ))}
                          </div>
                          <div className={a.tonePick} role="group" aria-label="Цвет кнопки">
                            {BUTTON_TONES.map((tone) => (
                              <button
                                key={tone.id}
                                type="button"
                                className={a.toneChoice}
                                data-tone={tone.id}
                                data-on={button.tone === tone.id || undefined}
                                onClick={() => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, tone: tone.id as SiteButtonTone } : item))}
                              >
                                {tone.label}
                              </button>
                            ))}
                            <label className={a.colorPick}>
                              <span>Свой цвет</span>
                              <input
                                type="color"
                                value={button.color || "#d83437"}
                                onChange={(event) => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, color: event.target.value } : item))}
                              />
                              {button.color ? (
                                <button type="button" className={a.colorReset} onClick={() => updateButtons(block.id, buttons.map((item) => item.id === button.id ? { ...item, color: "" } : item))}>
                                  Сбросить
                                </button>
                              ) : null}
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <button type="button" className={`${a.btn} ${a.btnPrimary}`} onClick={() => persist(blocks, "Блок сохранён")}>
                    Сохранить
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
      <button type="button" className={a.repeatAdd} onClick={addBlock}>+ Добавить блок</button>
    </div>
  );
}
