import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LegalDocument } from "@/components/LegalDocument";
import { agreementDoc } from "@/components/legal-data";
import { legal } from "@/components/ivs-content";

export const metadata: Metadata = { title: "Согласие на обработку персональных данных — ЗАО «ИВС-Сети»" };

export default function AgreementPage() {
  return (
    <>
      <Header />
      <LegalDocument title={agreementDoc.title} lines={agreementDoc.lines} other={{ label: "Политика обработки персональных данных", href: legal.policy }} />
      <Footer />
    </>
  );
}
