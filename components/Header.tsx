import { getNav } from "@/lib/site-data";
import { getSiteContacts } from "@/lib/site-contacts";
import { HeaderClient } from "./HeaderClient";

// Серверная обёртка шапки: меню (компетенции, продукты) читается с учётом правок из админки.
export async function Header() {
  const [nav, contacts] = await Promise.all([getNav(), getSiteContacts()]);
  return <HeaderClient nav={nav} phone={{ label: contacts.phone, href: contacts.phoneHref }} />;
}
