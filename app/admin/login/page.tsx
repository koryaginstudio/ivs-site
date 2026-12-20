import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";
import { tempAdminOpen } from "@/lib/admin/accounts";
import a from "../admin.module.css";

export const metadata: Metadata = { title: "Вход — админка ИВС", robots: { index: false, follow: false } };

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const tempOpen = await tempAdminOpen();
  return (
    <main className={a.login}>
      <div className={a.loginCard}>
        <div className={a.loginBrand}>
          <img src="/ivs-mark-v2.svg" alt="ИВС" width={64} height={64} />
          <h1>Панель управления</h1>
          <p>ЗАО «ИВС-Сети» — вход для сотрудников</p>
        </div>
        {tempOpen && (
          <p className={`${a.notice} ${a.noticeOk}`} role="note">
            Временный вход: логин <b>admin</b>, пароль <b>admin</b>.
          </p>
        )}
        <LoginForm />
        <Link href="/" className={a.back}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
          Вернуться на сайт
        </Link>
      </div>
    </main>
  );
}
