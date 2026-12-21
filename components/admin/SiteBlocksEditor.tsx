"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSitePage } from "@/app/admin/actions";
import { Grip, useDragOrder } from "./fields";
import { beginAdminSave, finishAdminSave } from "./SaveOverlay";
import type { SiteBlock } from "@/lib/site-copy-defaults";
import type { SaveKind } from "./SaveOverlay";
import a from "@/app/admin/admin.module.css";

export function SiteBlocksEditor({ pageId, initial }: { pageId: string; initial: SiteBlock[] }) {
  const [blocks, setBlocks] = useState(initial);
  const [open, setOpen] = useState(initial[0]?.id ?? "");
  const [pending, start] = useTransition();
  const router = useRouter();

  const persist = (next: SiteBlock[], message: string, kind: SaveKind = "save") => {
    setBlocks(next);
    beginAdminSave(kind);
    start(async () => {
      const result = await saveSitePage(pageId, next);
      finishAdminSave({ ok: result.ok, kind, message: result.ok ? message : result.error ?? "Не получилось сохранить." });
      router.refresh();
    });
  };

  const { handleProps, rowProps } = useDragOrder(blocks, (next) => persist(next, "Порядок блоков сохранён", "order"));

  const updateField = (blockId: string, key: string, value: string) => {
    setBlocks((current) => current.map((block) => block.id === blockId
      ? { ...block, fields: block.fields.map((field) => field.key === key ? { ...field, value } : field) }
      : block));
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

  return (
    <div className={a.blockList} data-pending={pending || undefined}>
      {blocks.map((block, index) => (
        <article key={block.id} className={a.blockCard} {...rowProps(index)}>
          <div className={a.blockHead}>
            <button type="button" className={a.grip} aria-label={`Переместить блок ${block.title}`} {...handleProps(index)}>
              <Grip />
            </button>
            <span className={a.blockNum}>{index + 1}</span>
            <button type="button" className={a.blockTitle} onClick={() => setOpen(open === block.id ? "" : block.id)}>
              {block.title}
            </button>
            {block.kind === "pending" ? (
              <button type="button" className={`${a.btn} ${a.btnGhost} ${a.btnSmall}`} onClick={() => removeBlock(block.id)}>Удалить</button>
            ) : null}
          </div>
          {open === block.id ? (
            <div className={a.blockFields}>
              {block.fields.map((field) => (
                <label key={field.key} className={a.field}>
                  <span>{field.label}</span>
                  {field.multiline ? (
                    <textarea className={a.textarea} rows={4} value={field.value} onChange={(event) => updateField(block.id, field.key, event.target.value)} />
                  ) : (
                    <input className={a.input} value={field.value} onChange={(event) => updateField(block.id, field.key, event.target.value)} />
                  )}
                </label>
              ))}
              <button
                type="button"
                className={`${a.btn} ${a.btnPrimary}`}
                onClick={() => persist(blocks, "Тексты сохранены")}
              >
                Сохранить
              </button>
            </div>
          ) : null}
        </article>
      ))}
      <button type="button" className={a.repeatAdd} onClick={addBlock}>+ Добавить блок</button>
    </div>
  );
}
