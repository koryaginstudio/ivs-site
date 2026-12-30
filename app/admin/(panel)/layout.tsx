import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { collections } from "@/lib/admin/collections";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { SideLink } from "@/components/admin/SideLink";
import { LocalNotice } from "@/components/admin/LocalNotice";
import { SaveOverlay } from "@/components/admin/SaveOverlay";
import { logout } from "../access";
import a from "../admin.module.css";

export const metadata: Metadata = { title: "Админка ИВС", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const groups = ["Структура", "Контент", "Компания"] as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className={a.shell} data-admin-shell="1">
      <aside className={a.side}>
        <Link href="/admin" className={a.brand}>
          <img src="/ivs-mark-v2.svg" alt="ИВС" width={40} height={40} />
          <span aria-hidden="true" className={a.brandSlash}>/</span>
          <strong>Панель управления</strong>
        </Link>
        <nav className={a.navGroup} aria-label="Обзор">
          <SideLink href="/admin" icon="home" label="Обзор" exact />
        </nav>
        {groups.map((group) => (
          <nav key={group} className={a.navGroup} aria-label={group}>
            <p>{group}</p>
            {collections.filter((col) => col.group === group && !col.hidden).map((col) => (
              <SideLink key={col.key} href={`/admin/${col.key}`} icon={col.icon} label={col.title} />
            ))}
            {group === "Структура" ? <SideLink href="/admin/builder" icon="layers" label="Разделы" /> : null}
            {group === "Контент" ? <SideLink href="/admin/requests" icon="mail" label="Заявки с сайта" /> : null}
            {group === "Компания" ? <SideLink href="/admin/resumes" icon="user" label="Резюме" /> : null}
            {group === "Компания" ? <SideLink href="/admin/contacts" icon="mail" label="Контакты" /> : null}
          </nav>
        ))}
        <nav className={a.navGroup} aria-label="Настройки">
          <p>Настройки</p>
          <SideLink href="/admin/users" icon="user" label="Администраторы" />
          <SideLink href="/admin/mail" icon="mail" label="Почта" />
          <SideLink href="/admin/logs" icon="log" label="Логи" />
        </nav>
        <div className={a.sideFoot}>
          <a href="/" target="_blank" rel="noopener noreferrer" className={a.navLink}>
            <AdminIcon name="site" />
            Открыть сайт
          </a>
          <div className={a.account}>
            <span className={a.avatar} aria-hidden="true">{user.slice(0, 1).toUpperCase()}</span>
            <span className={a.accountText}>
              <small>Вы вошли:</small>
              <strong title={user}>{user}</strong>
            </span>
            <form action={logout} data-admin-save-skip="1">
              <button type="submit" className={a.logout} title="Выйти из админки" aria-label="Выйти из админки">
                <AdminIcon name="logout" />
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className={a.main}>
        {children}
        <LocalNotice />
        <SaveOverlay />
      </main>
    </div>
  );
}
