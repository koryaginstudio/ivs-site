import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LegalDocument } from "@/components/LegalDocument";
import { policyDoc } from "@/components/legal-data";
import { legal } from "@/components/ivs-content";
import { fieldValue, textLines } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";

export const metadata: Metadata = { title: "Политика обработки персональных данных — ЗАО «ИВС-Сети»" };
export const revalidate = 300;

export default async function PolicyPage() {
  const copy = (await getSitePage("policy"))?.blocks.find((block) => block.id === "doc");
  return (
    <>
      <Header />
      <LegalDocument
        title={fieldValue(copy, "title", "Политика в отношении обработки персональных данных в ЗАО «ИВС‑Сети»")}
        note={fieldValue(copy, "note", policyDoc.approved)}
        lines={textLines(fieldValue(copy, "text", policyDoc.lines.join("\n")))}
        other={{ label: fieldValue(copy, "other", "Согласие на обработку персональных данных"), href: legal.agreement }}
      />
      <Footer />
    </>
  );
}
