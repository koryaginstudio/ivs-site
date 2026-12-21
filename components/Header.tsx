import { getNav } from "@/lib/site-data";
import { getSiteContacts } from "@/lib/site-contacts";
import { fieldValue } from "@/lib/site-copy-defaults";
import { getSitePage } from "@/lib/site-copy";
import { applyMenuLabels } from "@/lib/site-menu";
import { HeaderClient } from "./HeaderClient";

// Серверная обёртка шапки: меню (компетенции, продукты) читается с учётом правок из админки.
export async function Header() {
  const [nav, contacts, shared] = await Promise.all([getNav(), getSiteContacts(), getSitePage("shared")]);
  const header = shared?.blocks.find((block) => block.kind === "header");
  return (
    <HeaderClient
      nav={applyMenuLabels(nav, header)}
      phone={{ label: contacts.phone, href: contacts.phoneHref }}
      email={contacts.email}
      searchPlaceholder={fieldValue(header, "search", "Поиск по сайту")}
      askLabel={fieldValue(header, "ask", "Задать вопрос")}
    />
  );
}
