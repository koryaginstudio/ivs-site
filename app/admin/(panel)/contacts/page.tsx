import Link from "next/link";
import { getSiteContacts } from "@/lib/site-contacts";
import { saveContacts } from "../../actions";
import a from "../../admin.module.css";

export default async function ContactsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const contacts = await getSiteContacts();
  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Контакты</span></nav>
      <header className={a.top}>
        <div>
          <h1>Контакты</h1>
          <p>Телефон, почта, адрес и офисы. Эти данные показываются в шапке, подвале, на главной и на странице контактов.</p>
        </div>
      </header>
      {query.saved ? <p className={`${a.notice} ${a.noticeOk}`}>Контакты сохранены.</p> : null}
      {query.error ? <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p> : null}
      <form action={saveContacts} className={a.contactsForm}>
        <input type="hidden" name="officeCount" value={contacts.offices.length} />
        <label className={a.field}><span>Телефон</span><input className={a.input} name="phone" defaultValue={contacts.phone} /></label>
        <label className={a.field}><span>Почта</span><input className={a.input} name="email" defaultValue={contacts.email} /></label>
        <label className={a.field}><span>Адрес</span><input className={a.input} name="address" defaultValue={contacts.address} /></label>
        {contacts.offices.map((office, index) => (
          <fieldset key={office.city} className={a.fieldset}>
            <legend>{office.city}</legend>
            <label className={a.field}><span>Город</span><input className={a.input} name={`city-${index}`} defaultValue={office.city} /></label>
            <label className={a.field}><span>Адрес офиса</span><input className={a.input} name={`address-${index}`} defaultValue={office.address} /></label>
            <label className={a.field}><span>Телефон офиса</span><input className={a.input} name={`phone-${index}`} defaultValue={office.phone} /></label>
            <label className={a.field}><span>Почта офиса</span><input className={a.input} name={`emails-${index}`} defaultValue={office.emails.join(", ")} /></label>
            <label className={a.field}><span>Широта для карты</span><input className={a.input} name={`lat-${index}`} defaultValue={office.coordinates[0]} /></label>
            <label className={a.field}><span>Долгота для карты</span><input className={a.input} name={`lon-${index}`} defaultValue={office.coordinates[1]} /></label>
            {office.service ? (
              <>
                <label className={a.field}><span>Сервис</span><input className={a.input} name={`serviceLabel-${index}`} defaultValue={office.service.label} /></label>
                <label className={a.field}><span>Почта сервиса</span><input className={a.input} name={`serviceEmail-${index}`} defaultValue={office.service.email} /></label>
                <label className={a.field}><span>Телефон сервиса</span><input className={a.input} name={`servicePhone-${index}`} defaultValue={office.service.phone} /></label>
              </>
            ) : (
              <input type="hidden" name={`servicePhone-${index}`} value="" />
            )}
          </fieldset>
        ))}
        <button type="submit" className={`${a.btn} ${a.btnPrimary}`}>Сохранить</button>
      </form>
    </>
  );
}
