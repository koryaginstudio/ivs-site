import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";
import { adminTestMode } from "@/lib/admin/session";
import a from "../admin.module.css";

export const metadata: Metadata = { title: "Вход — админка ИВС", robots: { index: false, follow: false } };

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const testMode = adminTestMode();
  return (
    <main className={a.login}>
      <div className={a.loginCard}>
        <div className={a.loginBrand}>
          <img src="/ivs-mark-v2.svg" alt="ИВС" width={64} height={64} />
          <h1>Панель управления</h1>
          <p>ЗАО «ИВС-Сети» — вход для сотрудников</p>
        </div>
        {testMode && (
          <div className={a.testNote} role="note">
            <strong>Тестовый доступ</strong>
            <span>Подходит любой логин и пароль — например, <b>test</b> / <b>test</b>. Поля уже заполнены: просто нажмите «Войти».</span>
          </div>
        )}
        <LoginForm testMode={testMode} />
        <Link href="/" className={a.back}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
          Вернуться на сайт
        </Link>
      </div>
    </main>
  );
}
