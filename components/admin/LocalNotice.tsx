"use client";

// Аккуратное уведомление справа снизу: админка пока локальная. Можно скрыть — запоминается в браузере.
import { useEffect, useState } from "react";
import a from "@/app/admin/admin.module.css";

const KEY = "ivs-admin-local-notice-hidden";

export function LocalNotice() {
  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(localStorage.getItem(KEY) !== "1"), []);
  if (!visible) return null;
  return (
    <div className={a.toast} role="status">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8v5M12 16.5v.5M10.3 3.8 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" /></svg>
      <p>
        <strong>Админка и фото — локально</strong>
        Правки и файлы пишутся на диск этого компьютера (/uploads). На сервере ИВС тот же принцип: локальные файлы + их БД, без облака.
      </p>
      <button type="button" aria-label="Скрыть уведомление" onClick={() => { localStorage.setItem(KEY, "1"); setVisible(false); }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}
