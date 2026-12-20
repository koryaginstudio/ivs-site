"use client";

// Таблица раздела: номер строки и перестановка перетаскиванием за «гамбургер». Порядок сразу сохраняется.
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reorderItems } from "@/app/admin/actions";
import { Grip, useDragOrder } from "./fields";
import { beginAdminSave, finishAdminSave } from "./SaveOverlay";
import a from "@/app/admin/admin.module.css";

export type TableRow = { id: string; cells: React.ReactNode[]; actions: React.ReactNode };

export function SortableTable({ section, headers, rows: initial, sortable }: { section: string; headers: string[]; rows: TableRow[]; sortable: boolean }) {
  const [rows, setRows] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => setRows(initial), [initial]);

  const save = (next: TableRow[]) => {
    setRows(next);
    beginAdminSave("order");
    start(async () => {
      const result = await reorderItems(section, next.map((row) => row.id));
      finishAdminSave({
        ok: result.ok,
        kind: "order",
        message: result.ok ? "Порядок сохранён" : result.error ?? "Не получилось сохранить порядок.",
      });
      router.refresh();
    });
  };
  const { handleProps, rowProps } = useDragOrder(rows, save);

  return (
    <>
      <div className={a.tableWrap} data-pending={pending || undefined}>
        <table className={a.table}>
          <thead>
            <tr>
              <th className={a.numCol}>№</th>
              {headers.map((header, index) => <th key={index}>{header}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} {...(sortable ? rowProps(index) : {})}>
                <td className={a.numCol}>
                  <span className={a.num}>
                    {sortable && <span className={a.grip} title="Перетащите, чтобы поменять порядок" {...handleProps(index)}><Grip /></span>}
                    {index + 1}
                  </span>
                </td>
                {row.cells.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
                <td>{row.actions}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className={a.empty}>Ничего не найдено.</p>}
      </div>
    </>
  );
}
