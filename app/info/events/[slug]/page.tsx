import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventRegistration } from "@/components/EventRegistration";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { legal } from "@/components/ivs-content";
import { eventHref, eventsHref, formatEventDate, isUpcoming } from "@/components/events-data";
import { findEventBySlug as findEvent, getEvents, getRegistrationEmails } from "@/lib/site-data";
import p from "../../../projects/projects.module.css";
import s from "../events.module.css";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getEvents()).filter((event) => !event.externalUrl).map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await findEvent((await params).slug);
  return event ? { title: `${event.title} — ЗАО «ИВС-Сети»`, description: event.about?.[0] ?? event.format } : {};
}

export default async function EventPage({ params }: Props) {
  const event = await findEvent((await params).slug);
  if (!event) notFound();
  const upcoming = isUpcoming(event);
  const eventRegistrationEmails = await getRegistrationEmails(event);
  const nextEvent = (await getEvents()).filter((item) => item.slug !== event.slug && isUpcoming(item)).sort((a, b) => a.date.localeCompare(b.date))[0];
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

        {/* Поверх фото — только заголовок и подзаголовок; дата, место, формат и условия — строкой фактов ниже (правка 09.12.2026) */}
        <header className={s.hero}>
          <ResponsivePhoto src={event.cover} alt="" size="full" loading="eager" />
          <div className={s.heroInner}>
            <h1>{event.title}</h1>
            {event.subtitle && <p className={s.heroSubtitle}>{event.subtitle}</p>}
          </div>
        </header>

        <dl className={s.facts}>
          <div>
            <dt>Дата</dt>
            <dd><time dateTime={event.date}>{formatEventDate(event.date)}</time></dd>
          </div>
          {event.venue && (
            <div>
              <dt>Место</dt>
              <dd>{event.venue}</dd>
            </div>
          )}
          <div>
            <dt>Формат</dt>
            <dd>{event.format}</dd>
          </div>
          <div>
            <dt>Участие</dt>
            <dd>Бесплатное</dd>
          </div>
        </dl>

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
                        <ResponsivePhoto src={src} alt="" size="card" />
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
              {event.address && <><dt>Адрес</dt><dd>{event.address}</dd></>}
              {event.partners && <><dt>Партнёры</dt><dd>{event.partners}</dd></>}
              <dt>Организатор</dt><dd>ЗАО «ИВС-Сети»</dd>
            </dl>
          </aside>
        </div>

        {!upcoming && (
          <section className={s.invite} aria-labelledby="event-next">
            <div>
              <h2 id="event-next">{nextEvent ? "Хотите на следующее мероприятие?" : "Ближайшее мероприятие готовится"}</h2>
              <p>
                Это мероприятие уже прошло. Оставьте контакты — пришлём приглашение и программу следующего, как только откроется регистрация.
              </p>
              {nextEvent && (
                <p className={s.nextLink}>
                  Ближайшее: <Link href={eventHref(nextEvent)}>{nextEvent.title}, {formatEventDate(nextEvent.date)}</Link>
                </p>
              )}
            </div>
            <EventRegistration eventTitle="Следующее мероприятие" emails={await getRegistrationEmails(nextEvent)} policyHref={legal.policy} agreementHref={legal.agreement} />
          </section>
        )}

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
