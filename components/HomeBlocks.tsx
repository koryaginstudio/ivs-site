import { getReviews } from "@/lib/company-content";
import { getNav, getPartnerLogos } from "@/lib/site-data";
import { getSitePage } from "@/lib/site-copy";
import { buttonsOf, fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";
import { About } from "@/components/About";
import { Cards } from "@/components/Cards";
import { ContactsBlock } from "@/components/ContactsBlock";
import { Hero } from "@/components/Hero";
import { HomeStats } from "@/components/HomeStats";
import { News } from "@/components/News";
import { Partners } from "@/components/Partners";
import { PendingBlock } from "@/components/PendingBlock";
import { Projects } from "@/components/Projects";
import { Reviews } from "@/components/Reviews";
import { Services } from "@/components/Services";

export async function HomeBlocks({ blocks, preview = false }: { blocks: SiteBlock[]; preview?: boolean }) {
  const [reviews, nav, partnerLogos, servicesPage] = await Promise.all([getReviews(), getNav(), getPartnerLogos(), getSitePage("services")]);
  const mega = nav.find((item) => item.kind === "mega");
  const askLabel = fieldValue(servicesPage?.blocks.find((block) => block.id === "head"), "ask", "Задать вопрос");

  return (
    <>
      {blocks.map((block) => {
        if (block.hidden && !preview) return null;
        if (block.kind === "hero") return <Hero key={block.id} copy={block} />;
        if (block.kind === "industries") return <Cards key={block.id} copy={block} />;
        if (block.kind === "about") {
          return (
            <div key={block.id}>
              <About copy={block} />
              <HomeStats copy={block} />
            </div>
          );
        }
        if (block.kind === "services" && mega?.kind === "mega" && mega.groups.length > 0) {
          return <Services key={block.id} label={fieldValue(block, "title", mega.label)} href={mega.href} groups={mega.groups} allLabel={fieldValue(block, "button", "Все компетенции")} askLabel={askLabel} buttons={buttonsOf("home", block)} />;
        }
        if (block.kind === "projects") return <Projects key={block.id} title={fieldValue(block, "title", "Опыт")} allLabel={fieldValue(block, "button", "Все проекты")} buttons={buttonsOf("home", block)} labels={{ industry: fieldValue(block, "industry", "Отрасль"), allIndustries: fieldValue(block, "allIndustries", "Все отрасли"), competency: fieldValue(block, "competency", "Компетенция"), allCompetencies: fieldValue(block, "allCompetencies", "Все компетенции") }} />;
        if (block.kind === "partners" && partnerLogos.length > 0) {
          return <Partners key={block.id} partners={partnerLogos} title={fieldValue(block, "title", "Наши партнёры")} allLabel={fieldValue(block, "button", "Все партнёры")} buttons={buttonsOf("home", block)} />;
        }
        if (block.kind === "news") return <News key={block.id} title={fieldValue(block, "title", "Новости и мероприятия")} allLabel={fieldValue(block, "button", "Все материалы")} buttons={buttonsOf("home", block)} />;
        if (block.kind === "reviews" && reviews.length > 0) {
          return <Reviews key={block.id} reviews={reviews} title={fieldValue(block, "title", "Отзывы клиентов")} allLabel={fieldValue(block, "button", "Все отзывы")} buttons={buttonsOf("home", block)} />;
        }
        if (block.kind === "contacts") return <ContactsBlock key={block.id} copy={block} />;
        if (block.kind === "pending") return <PendingBlock key={block.id} text={fieldValue(block, "text", "Разработка в процессе")} />;
        return null;
      })}
    </>
  );
}
