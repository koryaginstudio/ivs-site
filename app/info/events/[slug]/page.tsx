import { PhotoOpen, PhotoStrip, PhotoViewer } from "@/components/PhotoGallery";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventRegistration } from "@/components/EventRegistration";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { legal } from "@/components/ivs-content";
import { eventHref, eventsHref, formatEventDate, isUpcoming } from "@/components/events-data";
import { findEventBySlug as findEvent, getEvents } from "@/lib/site-data";
import { photoSlides } from "@/lib/photos";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import p from "../../../projects/projects.module.css";
import s from "../events.module.css";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await findEvent((await params).slug);
  return event ? { title: `${event.title} — ЗАО «ИВС-Сети»`, description: event.about?.[0] ?? event.format } : {};
}

export default async function EventPage({ params }: Props) {
  const event = await findEvent((await params).slug);
  if (!event) notFound();
  const upcoming = isUpcoming(event);
  const nextEvent = (await getEvents()).filter((item) => item.slug !== event.slug && isUpcoming(item)).sort((a, b) => a.date.localeCompare(b.date))[0];
  const full = Boolean(event.about?.length || event.program?.length || event.photos?.length);
  const copy = (await getSitePage("news"))?.blocks.find((block) => block.id === "event");
  const slides = photoSlides(event.cover, event.photos);
  const photosTitle = fieldValue(copy, "photos", "Фотоотчёт");
  const programTitle = fieldValue(copy, "program", "Программа");
  const formCopy = {
    lastName: fieldValue(copy, "lastName", "Фамилия"),
    firstName: fieldValue(copy, "firstName", "Имя"),
    middleName: fieldValue(copy, "middleName", "Отчество"),
    phone: fieldValue(copy, "phone", "Телефон"),
    email: fieldValue(copy, "email", "E-mail"),
    company: fieldValue(copy, "company", "Компания"),
    position: fieldValue(copy, "position", "Должность"),
    comment: fieldValue(copy, "comment", "Комментарий"),
    submit: fieldValue(copy, "submit", "Зарегистрироваться"),
    sending: fieldValue(copy, "sending", "Отправляем…"),
    sent: fieldValue(copy, "sent", "Регистрация принята. Мы свяжемся с вами по указанным контактам."),
    note: fieldValue(copy, "note", "Участие бесплатное. Нажимая кнопку, вы отправляете регистрацию организаторам."),
  };

  return (
    <>
      <Header />
      <main className={`${p.page} ${s.eventPage}`}>
        <PhotoViewer photos={slides} label={fieldValue(copy, "photos", "Фотоотчёт")}>
        <nav className={p.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span>
          <Link href={eventsHref}>{fieldValue(copy, "crumb", "Мероприятия")}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{event.title}</span>
        </nav>

        {/* Поверх фото — только заголовок и подзаголовок; дата, место, формат и условия — строкой фактов ниже (правка 09.12.2026) */}
        <header className={s.hero}>
          <PhotoOpen index={0} className={s.heroOpen} label={`Открыть обложку: ${event.title}`}>
            <ResponsivePhoto src={event.cover} alt="" size="full" loading="eager" />
          </PhotoOpen>
          <div className={s.heroInner}>
            <h1>{event.title}</h1>
            {event.subtitle && <p className={s.heroSubtitle}>{event.subtitle}</p>}
          </div>
        </header>

        <dl className={s.facts}>
          <div>
            <dt>{fieldValue(copy, "date", "Дата")}</dt>
            <dd><time dateTime={event.date}>{formatEventDate(event.date)}</time></dd>
          </div>
          {event.venue && (
            <div>
              <dt>{fieldValue(copy, "venue", "Место")}</dt>
              <dd>{event.venue}</dd>
            </div>
          )}
          {event.format && <div>
            <dt>{fieldValue(copy, "format", "Формат")}</dt>
            <dd>{event.format}</dd>
          </div>}
          <div>
            <dt>{fieldValue(copy, "access", "Участие")}</dt>
            <dd>{fieldValue(copy, "free", "Бесплатное")}</dd>
          </div>
        </dl>

        <div className={s.body}>
          <div>
            {event.about?.length ? (
              <section className={s.about}>
                <h2>{upcoming ? fieldValue(copy, "about", "О мероприятии") : fieldValue(copy, "past", "Как это было")}</h2>
                {event.about.map((text, index) => <p key={`${index}-${text}`}>{text || "\u00a0"}</p>)}
              </section>
            ) : null}
            {!event.photos?.length && event.program?.length ? (
              <section>
                <h2 style={{ marginTop: event.about?.length ? 48 : 0 }}>{programTitle}</h2>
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
            {!event.photos?.length && !full && (event.sourceUrl || event.externalUrl) && (
              <section className={s.about}>
                <p>{fieldValue(copy, "external", "Программа и итоги мероприятия опубликованы на его странице.")}</p>
                <a className={s.source} href={event.sourceUrl || event.externalUrl} target="_blank" rel="noopener noreferrer">{fieldValue(copy, "externalLink", "Страница мероприятия ↗")}</a>
              </section>
            )}
          </div>

          <aside className={s.aside}>
            <dl className={s.asideCard}>
              {event.address && <><dt>{fieldValue(copy, "address", "Адрес")}</dt><dd>{event.address}</dd></>}
              {event.partners && <><dt>{fieldValue(copy, "partners", "Партнёры")}</dt><dd>{event.partners}</dd></>}
              <dt>{fieldValue(copy, "organizer", "Организатор")}</dt><dd>{fieldValue(copy, "organizerName", "ЗАО «ИВС-Сети»")}</dd>
            </dl>
          </aside>
        </div>

        {event.photos?.length ? (
          <section className={s.gallery} aria-label={photosTitle}>
            <h2>{photosTitle}</h2>
            <PhotoStrip className={s.galleryStrip} />
          </section>
        ) : null}

        {event.photos?.length && event.program?.length ? (
          <section className={s.programAfter}>
            <h2>{programTitle}</h2>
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

        {event.photos?.length && !full && (event.sourceUrl || event.externalUrl) ? (
          <section className={s.about}>
            <p>{fieldValue(copy, "external", "Программа и итоги мероприятия опубликованы на его странице.")}</p>
            <a className={s.source} href={event.sourceUrl || event.externalUrl} target="_blank" rel="noopener noreferrer">{fieldValue(copy, "externalLink", "Страница мероприятия ↗")}</a>
          </section>
        ) : null}

        {!upcoming && (
          <section className={s.invite} aria-labelledby="event-next">
            <div>
              <h2 id="event-next">{nextEvent ? fieldValue(copy, "nextTitle", "Хотите на следующее мероприятие?") : fieldValue(copy, "soonTitle", "Ближайшее мероприятие готовится")}</h2>
              <p>
                {fieldValue(copy, "pastText", "Это мероприятие уже прошло. Оставьте контакты — пришлём приглашение и программу следующего, как только откроется регистрация.")}
              </p>
              {nextEvent && (
                <p className={s.nextLink}>
                  {fieldValue(copy, "nearest", "Ближайшее:")} <Link href={eventHref(nextEvent)}>{nextEvent.title}, {formatEventDate(nextEvent.date)}</Link>
                </p>
              )}
            </div>
            <EventRegistration eventSlug={event.slug} eventTitle="Следующее мероприятие" policyHref={legal.policy} agreementHref={legal.agreement} copy={formCopy} />
          </section>
        )}

        {upcoming && (
          <section className={s.registration} id="registration">
            <h2>{fieldValue(copy, "registration", "Регистрация")}</h2>
            <EventRegistration eventSlug={event.slug} eventTitle={`${event.title}, ${formatEventDate(event.date)}`} policyHref={legal.policy} agreementHref={legal.agreement} copy={formCopy} />
          </section>
        )}
        </PhotoViewer>
      </main>
      <Footer />
    </>
  );
}
