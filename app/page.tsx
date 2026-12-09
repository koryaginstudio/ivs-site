import { getReviews } from "@/lib/company-content";
import { Hero } from "@/components/Hero";
import { Cards } from "@/components/Cards";
import { About } from "@/components/About";
import { Services } from "@/components/Services";
import { Projects } from "@/components/Projects";
import { Partners } from "@/components/Partners";
import { News } from "@/components/News";
import { Reviews } from "@/components/Reviews";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Footer } from "@/components/Footer";
import { getNav, getPartnerLogos } from "@/lib/site-data";

// Новости приходят из БД - перевалидируем страницу раз в 5 минут, чтобы свежие материалы
// появлялись без пересборки (при работе на локальном снапшоте ничего не меняет).
export const revalidate = 300;

export default async function HomePage() {
  const reviews = await getReviews();
  const mega = getNav().find((item) => item.kind === "mega");
  return (
    <>
      <Hero />
      <Cards />
      <About />
      {mega?.kind === "mega" && <Services label={mega.label} href={mega.href} groups={mega.groups} />}
      <Projects />
      <Partners partners={getPartnerLogos()} />
      <News />
      <Reviews reviews={reviews} />
      <ContactsBlock />
      <Footer />
    </>
  );
}
