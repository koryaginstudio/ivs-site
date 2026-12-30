import Link from "next/link";
import { mailFrom, mailStatus } from "@/lib/admin/mail";
import { registrationRecipients, requestRecipients, resumeRecipients } from "@/lib/admin/notify";
import { getSiteContacts } from "@/lib/site-contacts";
import { readStore } from "@/lib/admin/store";
import { saveMailSettings, sendMailCheck } from "../../actions";
import a from "../../admin.module.css";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const join = (emails: string[]) => emails.join("\n");

export default async function MailPage({ searchParams }: Props) {
  const query = await searchParams;
  const status = mailStatus();
  const contacts = await getSiteContacts();
  const [requestSaved, resumeSaved, registrationSaved, requestNow, resumeNow, registrationNow] = await Promise.all([
    readStore<{ emails?: string[] }>("request-emails", { emails: [] }),
    readStore<{ emails?: string[] }>("resume-emails", { emails: [] }),
    readStore<{ emails?: string[] }>("registration-emails", { emails: [] }),
    requestRecipients(),
    resumeRecipients(""),
    registrationRecipients(),
  ]);

  return (
    <>
      <nav className={a.crumbs}><Link href="/admin">Обзор</Link><span>/</span><span>Почта</span></nav>
      <header className={a.top}>
        <div>
          <h1>Почта</h1>
          <p>Сюда приходят письма о заявках «Задать вопрос», регистрациях и резюме. Сами ключи почтового сервера задаются на хосте, в этом разделе только ящики.</p>
        </div>
      </header>

      {query.saved ? <p className={`${a.notice} ${a.noticeOk}`}>Адреса сохранены.</p> : null}
      {query.checked ? <p className={`${a.notice} ${a.noticeOk}`}>Проверочное письмо отправлено. Откройте ящик и убедитесь, что оно пришло.</p> : null}
      {query.error ? <p className={`${a.notice} ${a.noticeErr}`} role="alert">{query.error}</p> : null}

      <p className={`${a.notice} ${status.ready ? a.noticeOk : a.noticeErr}`}>
        {status.ready
          ? `Настройки почты прочитаны: ${status.mode === "smtp" ? "SMTP " + status.detail : "sendmail"}. Отправитель: ${mailFrom()}. Это ещё не проверка входа на почтовый сервер.`
          : (status.reason || "Почта на сервере ещё не настроена. Заявки сохраняются, письма не уходят.") + " Что прописать — в инструкции docs/pochta.md."}
      </p>

      <form action={saveMailSettings} className={a.contactsForm}>
        <label className={a.field}>
          <span>Ящики для «Задать вопрос»</span>
          <textarea className={a.textarea} name="requestEmails" rows={4} defaultValue={join(requestSaved.emails ?? [])} placeholder={contacts.email} />
          <small>По одному адресу в строке. Если пусто, письмо уйдёт на {contacts.email}. Сейчас: {requestNow.join(", ") || "ящик не задан"}.</small>
        </label>
        <label className={a.field}>
          <span>Дополнительные ящики для резюме</span>
          <textarea className={a.textarea} name="resumeEmails" rows={3} defaultValue={join(resumeSaved.emails ?? [])} />
          <small>Основной адрес берётся из вакансии, обычно job@ivs-corp.ru. Сюда можно добавить ещё ящики. Сейчас без вакансии: {resumeNow.join(", ") || "ящик не задан"}.</small>
        </label>
        <label className={a.field}>
          <span>Ящики для регистраций на мероприятия</span>
          <textarea className={a.textarea} name="registrationEmails" rows={3} defaultValue={join(registrationSaved.emails ?? [])} />
          <small>Если у мероприятия указана своя почта, используется она. Сейчас по умолчанию: {registrationNow.join(", ") || "ящик не задан"}.</small>
        </label>
        <button type="submit" className={`${a.btn} ${a.btnPrimary}`}>Сохранить</button>
      </form>

      <form action={sendMailCheck} className={a.contactsForm} style={{ marginTop: 24 }}>
        <button type="submit" className={`${a.btn} ${a.btnGhost}`} disabled={!status.ready}>Отправить проверочное письмо</button>
        <small>Письмо уйдёт на ящики для «Задать вопрос». Нажимайте только после настройки почты на сервере.</small>
      </form>

      <p className={a.muted} style={{ marginTop: 24 }}>
        Подробный журнал соединения и отправки смотрите в разделе <Link href="/admin/logs">Логи</Link>.
      </p>
    </>
  );
}
