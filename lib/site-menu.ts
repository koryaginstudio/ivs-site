import type { NavItem } from "@/components/ivs-content";
import { fieldValue, type SiteBlock } from "@/lib/site-copy-defaults";

const companyItems: Record<string, string> = {
  "/company/": "company",
  "/company/licenses/": "licenses",
  "/company/partners/": "partners",
  "/company/reviews/": "reviews",
  "/company/vacancy/": "vacancy",
  "/contacts/": "contacts",
  "/company/requisites/": "requisites",
};

// Подписи шапки и подвала берутся из блока «Шапка» в разделе «Общие блоки».
export function applyMenuLabels(nav: NavItem[], block?: SiteBlock): NavItem[] {
  return nav.map((item) => {
    if (item.kind === "menu" && item.href === "/company/") {
      return {
        ...item,
        label: fieldValue(block, "about", item.label),
        items: item.items.map((link) => {
          const key = companyItems[link.href];
          return key ? { ...link, label: fieldValue(block, key, link.label) } : link;
        }),
      };
    }
    if (item.kind === "mega") return { ...item, label: fieldValue(block, "competencies", item.label) };
    if (item.kind === "link" && item.href === "/projects/") return { ...item, label: fieldValue(block, "experience", item.label) };
    if (item.kind === "link" && item.href === "/info/news/") return { ...item, label: fieldValue(block, "news", item.label) };
    if (item.kind === "menu") return { ...item, label: fieldValue(block, "products", item.label) };
    return item;
  });
}
