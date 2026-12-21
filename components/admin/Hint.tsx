"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import a from "@/app/admin/admin.module.css";

export function Hint({ text, children }: { text: string; children: ReactNode }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const show = (node: HTMLElement) => {
    const rect = node.getBoundingClientRect();
    setPos({ x: rect.left + rect.width / 2, y: rect.top });
  };

  return (
    <span
      className={a.hint}
      tabIndex={0}
      onMouseEnter={(event) => show(event.currentTarget)}
      onMouseLeave={() => setPos(null)}
      onFocus={(event) => show(event.currentTarget)}
      onBlur={() => setPos(null)}
    >
      {children}
      {pos && createPortal(
        <span className={a.hintBubbleFixed} style={{ left: pos.x, top: pos.y }} role="tooltip">{text}</span>,
        document.body,
      )}
    </span>
  );
}
