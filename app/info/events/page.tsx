import type { Metadata } from "next";
import Link from "next/link";
import { EventRegistration } from "@/components/EventRegistration";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { legal } from "@/components/ivs-content";
import { eventHref, formatEventDate, isUpcoming, type IvsEvent } from "@/components/events-data";
import { getEvents, getRegistrationEmails } from "@/lib/site-data";
import p from "../../projects/projects.module.css";
import s from "./events.module.css";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Мероприятия — ЗАО «ИВС-Сети»",
  description: "ИТ-мероприятия Пермского края: конференции, семинары и курсы ЗАО «ИВС-Сети» с ведущими производителями.",
};

function EventCard({ event, upcoming }: { event: IvsEvent; upcoming?: boolean }) {
  const external = Boolean(event.externalUrl);
  return (
    <a className={s.card} href={eventHref(event)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      <span className={s.cover}><img src={event.cover} alt="" loading="lazy" /></span>
      <span className={s.cardBody}>
        {upcoming && <span className={s.badge}>Регистрация открыта</span>}
        <span className={s.meta}><time dateTime={event.date}>{formatEventDate(event.date)}</time><span>{event.category}</span></span>
        <h3 className={s.cardTitle}>{event.title}{external ? " ↗" : ""}</h3>
        {event.partners && <span className={s.partners}>{event.partners}</span>}
      </span>
    </a>
  );
}

export default function EventsPage() {
  const sorted = [...getEvents()].sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = sorted.filter((event) => isUpcoming(event)).reverse();
  const eventRegistrationEmails = getRegistrationEmails(upcoming[0]);
  const archive = sorted.filter((event) => !isUpcoming(event));

  return (
    <>
      <Header />
      <main className={p.page}>
        <nav className={p.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Мероприятия</span>
        </nav>
        <header className={p.head}>
          <h1>Мероприятия</h1>
          <p>ИТ-мероприятия Пермского края: конференции, семинары и практические курсы с ведущими российскими производителями. Участие бесплатное.</p>
        </header>

        {upcoming.length > 0 && (
          <section className={s.section}>
            <h2 className={s.sectionTitle}>Ближайшие</h2>
            <div className={s.grid}>{upcoming.map((event) => <EventCard key={event.slug} event={event} upcoming />)}</div>
          </section>
        )}


        <section className={s.section}>
          <h2 className={s.sectionTitle}>Архив мероприятий</h2>
          <div className={s.grid}>{archive.map((event) => <EventCard key={event.slug} event={event} />)}</div>
        </section>

        {upcoming.length === 0 && (
          <section className={s.invite} aria-labelledby="events-invite">
            <div>
              <h2 id="events-invite">Ближайшие мероприятия готовятся</h2>
              <p>Оставьте контакты — пришлём приглашение и программу следующего мероприятия, как только откроется регистрация.</p>
            </div>
            <EventRegistration eventTitle="Следующее мероприятие" emails={eventRegistrationEmails} policyHref={legal.policy} agreementHref={legal.agreement} />
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
