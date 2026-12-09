import Link from "next/link";
import { collections } from "@/lib/admin/collections";
import { isEdited, loadList } from "@/lib/admin/data";
import { AdminIcon } from "@/components/admin/AdminIcon";
import a from "../admin.module.css";

const groups = ["Структура", "Контент", "Компания", "Настройки"] as const;

export default function Dashboard() {
  return (
    <>
      <header className={a.top}>
        <div>
          <h1>Панель управления сайтом</h1>
          <p>Выберите раздел: добавляйте, меняйте и удаляйте записи — изменения сразу появляются на сайте.</p>
        </div>
      </header>
      {groups.map((group) => (
        <section key={group}>
          <h2 className={a.groupTitle}>{group}</h2>
          <div className={a.cards}>
            {collections.filter((col) => col.group === group).map((col) => (
              <Link key={col.key} href={`/admin/${col.key}`} className={a.card}>
                <span className={a.cardIcon}><AdminIcon name={col.icon} size={22} /></span>
                {col.kind === "list" && <span className={a.count}>{loadList(col).length}</span>}
                <h2>{col.title}</h2>
                <p>{col.description}</p>
                {isEdited(col) && <span className={a.badge}>Есть правки из админки</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
