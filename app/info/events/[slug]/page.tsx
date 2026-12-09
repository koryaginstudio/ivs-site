import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventRegistration } from "@/components/EventRegistration";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { legal } from "@/components/ivs-content";
import { eventRegistrationEmails, events, eventsHref, findEvent, formatEventDate, isUpcoming } from "@/components/events-data";
import p from "../../../projects/projects.module.css";
import s from "../events.module.css";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return events.filter((event) => !event.externalUrl).map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = findEvent((await params).slug);
  return event ? { title: `${event.title} — ЗАО «ИВС-Сети»`, description: event.about?.[0] ?? event.format } : {};
}

export default async function EventPage({ params }: Props) {
  const event = findEvent((await params).slug);
  if (!event) notFound();
  const upcoming = isUpcoming(event);
  const full = Boolean(event.about?.length || event.program?.length);

  return (
    <>
      <Header />
      <main className={p.page}>
        <nav className={p.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span>
          <Link href={eventsHref}>Мероприятия</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{event.title}</span>
        </nav>

        <header className={s.hero}>
          <img src={event.cover} alt="" />
          <div className={s.heroInner}>
            <div className={s.heroMeta}>
              <time dateTime={event.date}>{formatEventDate(event.date)}</time>
              {event.venue && <span>{event.venue}</span>}
            </div>
            <p className={s.heroFormat}>{event.format}</p>
            <h1>{event.title}</h1>
            {event.subtitle && <p className={s.heroSubtitle}>{event.subtitle}</p>}
            <span className={s.free}>Участие бесплатное</span>
          </div>
        </header>

        <div className={s.body}>
          <div>
            {event.about?.length ? (
              <section className={s.about}>
                <h2>{upcoming ? "О мероприятии" : "Как это было"}</h2>
                {event.about.map((text) => <p key={text}>{text}</p>)}
              </section>
            ) : null}
            {event.photos?.length ? (
              <section className={s.gallery} aria-label="Фотоотчёт">
                <h2>Фотоотчёт</h2>
                <ul>
                  {event.photos.map((src, index) => (
                    <li key={src}>
                      <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`Фото ${index + 1} — открыть крупно`}>
                        <img src={src} alt="" loading="lazy" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {event.program?.length ? (
              <section>
                <h2 style={{ marginTop: event.about?.length || event.photos?.length ? 48 : 0 }}>Программа</h2>
                <ol className={s.program}>
                  {event.program.map((item) => (
                    <li key={item.time + item.title}>
                      <time>{item.time}</time>
                      <div>
                        <strong>{item.title}</strong>
                        {item.speakers?.map((speaker) => <span key={speaker}>{speaker}</span>)}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {!full && (
              <section className={s.about}>
                <p>Программа и итоги мероприятия опубликованы на его странице.</p>
                <a className={s.source} href={event.sourceUrl} target="_blank" rel="noopener noreferrer">Страница мероприятия ↗</a>
              </section>
            )}
          </div>

          <aside className={s.aside}>
            <dl className={s.asideCard}>
              <dt>Дата</dt><dd>{formatEventDate(event.date)}</dd>
              {event.venue && <><dt>Место</dt><dd>{event.venue}</dd></>}
              {event.address && <><dt>Адрес</dt><dd>{event.address}</dd></>}
              {event.partners && <><dt>Партнёры</dt><dd>{event.partners}</dd></>}
              <dt>Организатор</dt><dd>ЗАО «ИВС-Сети»</dd>
            </dl>
          </aside>
        </div>

        {upcoming && (
          <section className={s.registration} id="registration">
            <h2>Регистрация</h2>
            <EventRegistration eventTitle={`${event.title}, ${formatEventDate(event.date)}`} emails={eventRegistrationEmails} policyHref={legal.policy} agreementHref={legal.agreement} />
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
