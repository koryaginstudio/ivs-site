import { getNav } from "@/lib/site-data";
import { HeaderClient } from "./HeaderClient";

// Серверная обёртка шапки: меню (компетенции, продукты) читается с учётом правок из админки.
export async function Header() {
  return <HeaderClient nav={await getNav()} />;
}
