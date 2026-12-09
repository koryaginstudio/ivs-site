import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LegalDocument } from "@/components/LegalDocument";
import { policyDoc } from "@/components/legal-data";
import { legal } from "@/components/ivs-content";

export const metadata: Metadata = { title: "Политика обработки персональных данных — ЗАО «ИВС-Сети»" };

export default function PolicyPage() {
  return (
    <>
      <Header />
      <LegalDocument title="Политика в отношении обработки персональных данных в ЗАО «ИВС‑Сети»" note={policyDoc.approved} lines={policyDoc.lines} other={{ label: "Согласие на обработку персональных данных", href: legal.agreement }} />
      <Footer />
    </>
  );
}
