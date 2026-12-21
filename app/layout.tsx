import { allowIndexing } from "@/lib/indexing";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { CookieBanner } from "@/components/CookieBanner";
import { Preloader } from "@/components/Preloader";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import "./globals.css";

// Дизайн-система ИВС-СЕТИ: только Inter в разных начертаниях.
const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--f-inter", display: "swap" });

// На сервере ИВС контент подключается после сборки.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // title/description повторяют живой ivs-corp.ru - единая выдача в поиске и шеринге
  title: "ЗАО «ИВС-Сети» — полный комплекс ИТ-услуг",
  description:
    "Более 10 направлений деятельности в сфере информационных технологий, множество реализованных проектов, внедрение комплексных решений для предприятий различных отраслей",
  // favicon.ico и apple-icon.png лежат в app/ и подхватываются автоматически, собраны из актуального знака
  icons: { icon: [{ url: "/ivs-mark-v2.svg?v=3", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "48x48" }] },
  robots: { index: allowIndexing(), follow: allowIndexing() },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookie = (await getSitePage("shared"))?.blocks.find((block) => block.kind === "cookie");
  return (
    <html lang="ru" className={inter.variable} suppressHydrationWarning>
      <body id="page-top" tabIndex={-1}>
        <Preloader />
        {children}
        <CookieBanner copy={{
          title: fieldValue(cookie, "title", "Файлы cookie - только с вашего согласия"),
          text: fieldValue(cookie, "text", "Сайт использует необходимые cookie для работы сайта. Аналитические, функциональные и рекламные cookie включатся только после вашего выбора."),
          more: fieldValue(cookie, "more", "Подробнее об использовании cookie"),
          necessary: fieldValue(cookie, "necessary", "Только необходимые"),
          all: fieldValue(cookie, "all", "Принять все"),
        }} />
      </body>
    </html>
  );
}
