import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { OrderForm } from "@/components/OrderForm";
import { PendingBlock } from "@/components/PendingBlock";
import { legal, nav } from "@/components/ivs-content";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { getSiteContacts } from "@/lib/site-contacts";
import s from "../projects/projects.module.css";

export const metadata: Metadata = {
  title: "Задать вопрос — ЗАО «ИВС-Сети»",
  description: "Заявка на услугу ЗАО «ИВС-Сети»: специалисты свяжутся с вами и ответят на вопросы.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const competencies = nav.find((item) => item.kind === "mega");
const services = competencies?.kind === "mega"
  ? competencies.groups.flatMap((group) => [group.label, ...group.items.map((item) => item.label)])
  : [];

export default async function OrderPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const service = Array.isArray(params.service) ? params.service[0] : params.service;
  const project = Array.isArray(params.project) ? params.project[0] : params.project;
  const [page, phone] = await Promise.all([getSitePage("order"), getSiteContacts()]);
  const head = page?.blocks.find((block) => block.id === "head");
  const form = page?.blocks.find((block) => block.id === "form");

  return (
    <>
      <Header />
      <main className={s.page}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span>
          <Link href="/services/">{competencies?.label ?? "Компетенции"}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{fieldValue(head, "title", "Задать вопрос")}</span>
        </nav>
        <header className={s.head}>
          <h1>{fieldValue(head, "title", "Задать вопрос")}</h1>
          <p>
            {fieldValue(head, "text", "Оформите заявку на услугу, мы свяжемся с вами в ближайшее время и ответим на все интересующие вопросы. Можно и позвонить:")}{" "}
            <a href={phone.phoneHref}>{phone.phone}</a>.
          </p>
        </header>
        <div style={{ marginTop: "clamp(32px, 4vw, 48px)" }}>
          <OrderForm
            services={services}
            initialService={service}
            projectTitle={project}
            policyHref={legal.policy}
            agreementHref={legal.agreement}
            copy={{
              project: fieldValue(form, "project", "Проект:"),
              service: fieldValue(form, "service", "Услуга"),
              consult: fieldValue(form, "consult", "Консультация по услугам"),
              name: fieldValue(form, "name", "Имя"),
              phone: fieldValue(form, "phone", "Телефон"),
              email: fieldValue(form, "email", "E-mail"),
              company: fieldValue(form, "company", "Компания"),
              comment: fieldValue(form, "comment", "Комментарий"),
              commentHint: fieldValue(form, "commentHint", "Коротко опишите задачу"),
              projectHint: fieldValue(form, "projectHint", "Интересует похожий проект: {проект}"),
              submit: fieldValue(form, "submit", "Отправить заявку"),
              sending: fieldValue(form, "sending", "Отправляем…"),
              sent: fieldValue(form, "sent", "Заявка отправлена. Мы свяжемся с вами в ближайшее время."),
              note: fieldValue(form, "note", "Нажимая кнопку, вы отправляете заявку специалистам ЗАО «ИВС-Сети»."),
              error: fieldValue(form, "error", "Не получилось отправить заявку. Попробуйте ещё раз."),
            }}
          />
        {page?.blocks.filter((block) => block.kind === "pending").map((block) => (
          <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />
        ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
