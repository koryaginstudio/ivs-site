import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LegalDocument } from "@/components/LegalDocument";
import { agreementDoc } from "@/components/legal-data";
import { legal } from "@/components/ivs-content";
import { fieldValue, textLines } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";

export const metadata: Metadata = { title: "Согласие на обработку персональных данных — ЗАО «ИВС-Сети»" };
export const revalidate = 300;

export default async function AgreementPage() {
  const copy = (await getSitePage("agreement"))?.blocks.find((block) => block.id === "doc");
  return (
    <>
      <Header />
      <LegalDocument
        title={fieldValue(copy, "title", agreementDoc.title)}
        lines={textLines(fieldValue(copy, "text", agreementDoc.lines.join("\n")))}
        other={{ label: fieldValue(copy, "other", "Политика обработки персональных данных"), href: legal.policy }}
      />
      <Footer />
    </>
  );
}
