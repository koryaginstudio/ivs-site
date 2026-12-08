import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { OrderForm } from "@/components/OrderForm";
import { contacts, legal, nav, phone } from "@/components/ivs-content";
import s from "../projects/projects.module.css";

export const metadata: Metadata = {
  title: "Заказать услугу — ЗАО «ИВС-Сети»",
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

  return (
    <>
      <Header />
      <main className={s.page}>
        <nav className={s.breadcrumbs} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link><span aria-hidden="true">/</span>
          <Link href="/services/">{competencies?.label ?? "Компетенции"}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Заказать услугу</span>
        </nav>
        <header className={s.head}>
          <h1>Заказать услугу</h1>
          <p>
            Оформите заявку на услугу, мы свяжемся с вами в ближайшее время и ответим на все интересующие вопросы.
            Можно и позвонить: <a href={phone.href}>{phone.label}</a>.
          </p>
        </header>
        <div style={{ marginTop: "clamp(32px, 4vw, 48px)" }}>
          <OrderForm
            services={services}
            initialService={service}
            email={contacts.email}
            policyHref={legal.policy}
            agreementHref={legal.agreement}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
