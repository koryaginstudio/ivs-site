import Link from "next/link";
import { findCollection } from "@/lib/admin/collections";
import { loadList, loadSingle, type Item } from "@/lib/admin/data";
import { AdminIcon } from "@/components/admin/AdminIcon";
import a from "../admin.module.css";

const list = (key: string) => loadList(findCollection(key)!);
const plural = (n: number, forms: [string, string, string]) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  return `${n} ${forms[mod10 === 1 && mod100 !== 11 ? 0 : mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20) ? 1 : 2]}`;
};

type Tile = { key: string; icon: string; title: string; value: number; note: string };

export default async function Dashboard() {
  const today = new Date().toISOString().slice(0, 10);
  const yearAgo = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);

  const groups = (await list("competencies")) as (Item & { items: unknown[] })[];
  const services = groups.reduce((sum, group) => sum + (group.items?.length ?? 0), 0);
  const pages = await list("service-pages");
  const withPhoto = pages.filter((page) => page.photo).length;
  const industries = await list("industries");
  const news = await list("news");
  const freshNews = news.filter((item) => String(item.publishedAt ?? item.date ?? "") >= yearAgo).length;
  const eventsCount = news.filter((item) => item.kind === "event").length;
  const upcoming = news.filter((item) => item.kind === "event" && String(item.publishedAt ?? item.date ?? "") >= today).length;
  const projects = await list("projects");
  const featured = projects.filter((item) => item.featured).length;
  const partners = await list("partners");
  const reviews = await list("reviews");
  const vacancies = await list("vacancies");
  const licenses = await list("licenses");
  const requisites = ((await loadSingle(findCollection("requisites")!)).rows as unknown[]) ?? [];
  const products = await list("products");

  const tiles: Tile[] = [
    { key: "competencies", icon: "layers", title: "Компетенции", value: groups.length, note: `${plural(groups.length, ["направление", "направления", "направлений"])}, внутри ${plural(services, ["услуга", "услуги", "услуг"])}` },
    { key: "service-pages", icon: "doc", title: "Страницы услуг", value: pages.length, note: `с фото — ${withPhoto}, без фото — ${pages.length - withPhoto}` },
    { key: "industries", icon: "layers", title: "Отрасли", value: industries.length, note: "группы на главной и в фильтре «Опыт»" },
    { key: "products", icon: "box", title: "Продукты в шапке", value: products.length, note: "пункты меню «Продукты»" },
    { key: "projects", icon: "briefcase", title: "Опыт", value: projects.length, note: `избранных первыми на главной — ${featured}` },
    { key: "news", icon: "news", title: "Новости и мероприятия", value: news.length, note: `за год — ${freshNews}, мероприятий — ${eventsCount}${upcoming ? `, скоро — ${upcoming}` : ""}` },
    { key: "partners", icon: "handshake", title: "Партнёры", value: partners.length, note: "по алфавиту автоматически" },
    { key: "reviews", icon: "quote", title: "Отзывы", value: reviews.length, note: "благодарственные письма" },
    { key: "vacancies", icon: "user", title: "Вакансии", value: vacancies.length, note: vacancies.length ? "открыты на сайте" : "сейчас нет вакансий" },
    { key: "licenses", icon: "doc", title: "Лицензии", value: licenses.length, note: `со сканом — ${licenses.filter((item) => item.image).length}` },
    { key: "requisites", icon: "doc", title: "Реквизиты", value: requisites.length, note: "строк в карточке" },
  ];

  return (
    <>
      <header className={a.top}>
        <div>
          <h1>Обзор</h1>
          <p>Что сейчас есть на сайте. Нажмите на плитку, чтобы перейти в раздел.</p>
        </div>
      </header>

      <div className={a.stats}>
        {tiles.map((tile) => (
          <Link key={tile.key} href={`/admin/${tile.key}`} className={a.stat}>
            <span className={a.statHead}>
              <span className={a.cardIcon}><AdminIcon name={tile.icon} size={20} /></span>
              {tile.title}
            </span>
            <strong>{tile.value}</strong>
            <small>{tile.note}</small>
          </Link>
        ))}
      </div>

      <h2 className={a.groupTitle} style={{ marginTop: 32 }}>Быстрые действия</h2>
      <div className={a.quick}>
        <Link href="/admin/news/new" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Новость</Link>
        <Link href="/admin/news/new?kind=event" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Мероприятие</Link>
        <Link href="/admin/projects/new" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Проект</Link>
        <Link href="/admin/industries/new" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Отрасль</Link>
        <Link href="/admin/service-pages/new" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Услуга</Link>
        <Link href="/admin/partners/new" className={`${a.btn} ${a.btnGhost}`}><AdminIcon name="plus" />Партнёр</Link>
      </div>
    </>
  );
}
