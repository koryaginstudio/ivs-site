import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { collections } from "@/lib/admin/collections";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { SideLink } from "@/components/admin/SideLink";
import { logout } from "../actions";
import a from "../admin.module.css";

export const metadata: Metadata = { title: "Админка ИВС", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const groups = ["Структура", "Контент", "Компания", "Настройки"] as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className={a.shell}>
      <aside className={a.side}>
        <Link href="/admin" className={a.brand}>
          <img src="/ivs-mark-v2.svg" alt="" width={40} height={40} />
          <span>
            <strong>ИВС-Сети</strong>
            <span>Панель управления</span>
          </span>
        </Link>
        <nav className={a.navGroup} aria-label="Обзор">
          <SideLink href="/admin" icon="home" label="Обзор" exact />
        </nav>
        {groups.map((group) => (
          <nav key={group} className={a.navGroup} aria-label={group}>
            <p>{group}</p>
            {collections.filter((col) => col.group === group).map((col) => (
              <SideLink key={col.key} href={`/admin/${col.key}`} icon={col.icon} label={col.title} />
            ))}
          </nav>
        ))}
        <div className={a.sideFoot}>
          <p className={a.user}>Вы вошли как {user}</p>
          <a href="/" target="_blank" rel="noopener noreferrer" className={a.navLink}>
            <AdminIcon name="site" />
            Открыть сайт
          </a>
          <form action={logout}>
            <button type="submit" className={a.navLink}>
              <AdminIcon name="logout" />
              Выйти
            </button>
          </form>
        </div>
      </aside>
      <main className={a.main}>
        <p className={a.local}>
          <AdminIcon name="eye" />
          Сейчас админка работает локально: правки сразу видны на сайте на этом компьютере. После переноса на сервер ИВС данные будут храниться в базе.
        </p>
        {children}
      </main>
    </div>
  );
}
