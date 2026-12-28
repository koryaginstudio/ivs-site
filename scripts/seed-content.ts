// Одноразовый перенос снимков из репозитория в пустую таблицу ivs_content.
// Если в базе уже есть хотя бы один раздел, скрипт ничего не перезаписывает.
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { nav, requisites, partnerLogos, partnerPages } from "../components/ivs-content.ts";
const SERVICE_GROUP_ICONS = ["building", "code", "server", "shield", "network", "bolt", "support", "box"];
import { newsSeed } from "../lib/news-seed.ts";
import { newsContent } from "../lib/news-content.ts";
import { projectsSeed } from "../lib/projects-seed.ts";
import { industryGroups } from "../lib/project-filters.ts";
import reviewSeed from "../lib/reviews-seed.json" with { type: "json" };
import vacancySeed from "../lib/vacancies-seed.json" with { type: "json" };
import { events, eventRegistrationEmails } from "../components/events-data.ts";
import { licenses, soutPdf } from "../components/licenses-data.ts";
import { servicePages, type ServiceBlock } from "../components/service-pages-data.ts";

const databaseUrl = process.env.IVS_DATABASE_URL?.trim();
const url = process.env.IVS_SUPABASE_URL?.trim();
const key = process.env.IVS_SUPABASE_SECRET_KEY?.trim();
if (!databaseUrl && (!url || !key)) {
  console.error("Задайте IVS_DATABASE_URL или ключи Supabase.");
  process.exit(1);
}

function blocksToText(blocks: ServiceBlock[]): string {
  return blocks
    .map((block, index) => {
      const prev = blocks[index - 1];
      const sep = index === 0 ? "" : block.type === prev?.type && (block.type === "ul" || block.type === "ol") ? "\n" : "\n\n";
      const line = block.type === "h" ? `## ${block.text}` : block.type === "ul" ? `- ${block.text}` : block.type === "ol" ? `1. ${block.text}` : block.text;
      return sep + line;
    })
    .join("");
}

const mega = nav.find((item) => item.kind === "mega");
const competencies = (mega?.kind === "mega" ? mega.groups : []).map((group, index) => ({
  ...group,
  icon: SERVICE_GROUP_ICONS[index] ?? "box",
}));
const productsMenu = nav.find((item) => item.kind === "menu" && item.label === "Продукты");
const products = productsMenu?.kind === "menu" ? productsMenu.items : [];
const partners = [
  ...partnerLogos.map((logo) => {
    const page = partnerPages.find((item) => item.name === logo.name);
    return { slug: page?.slug ?? "", name: logo.name, logo: logo.logo, site: page?.site ?? null, blocks: page?.blocks ?? [], ...(logo.compact ? { compact: true } : {}) };
  }),
  ...partnerPages
    .filter((page) => !partnerLogos.some((logo) => logo.name === page.name))
    .map((page) => ({ slug: page.slug, name: page.name, logo: "", site: page.site, blocks: page.blocks })),
].filter((item) => item.slug);

const servicePageEntries = competencies.flatMap((group) =>
  [group, ...group.items].map((link) => ({
    href: link.href,
    title: link.label,
    text: blocksToText(servicePages[link.href] ?? []),
    photo: null,
  })),
);

async function readCurrent() {
  if (databaseUrl) {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      await client.query(await readFile(fileURLToPath(new URL("../postgres/schema.sql", import.meta.url)), "utf8"));
      const result = await client.query("select version, data from ivs_content where id = 1");
      return result.rows[0] ?? null;
    } finally {
      await client.end();
    }
  }
  const db = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.from("ivs_content").select("version,data").eq("id", 1).maybeSingle();
  if (error) {
    console.error("Не удалось прочитать ivs_content:", error.message);
    process.exit(1);
  }
  return data;
}

const data = await readCurrent();
const current = data?.data && typeof data.data === "object" && !Array.isArray(data.data) ? data.data as Record<string, unknown> : {};
if (Object.keys(current).length > 0) {
  console.log("В ivs_content уже есть разделы, перезапись не выполняется.");
  console.log("Разделы:", Object.keys(current).sort().join(", "));
  process.exit(0);
}

const payload = {
  competencies,
  "service-pages": servicePageEntries,
  industries: industryGroups,
  products,
  projects: projectsSeed,
  news: newsSeed.map((post) => ({ ...post, contentHtml: newsContent[post.slug]?.contentHtml ?? "" })),
  events,
  partners,
  reviews: reviewSeed,
  vacancies: vacancySeed,
  licenses,
  "license-docs": { soutPdf },
  requisites: { rows: requisites.rows },
  "registration-emails": { emails: eventRegistrationEmails },
};

const next = { version: Number(data?.version ?? 0) + 1, data: payload };
if (databaseUrl) {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const write = await client.query(
      "update ivs_content set version = $1, data = $2::jsonb where id = 1 and version = $3 returning version",
      [next.version, JSON.stringify(payload), Number(data?.version ?? 0)],
    );
    if (!write.rowCount) {
      console.error("Не удалось записать контент: конфликт версии");
      process.exit(1);
    }
  } finally {
    await client.end();
  }
} else {
  const db = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const write = data
    ? await db.from("ivs_content").update(next).eq("id", 1).eq("version", data.version ?? 0).select("version")
    : await db.from("ivs_content").insert({ id: 1, ...next }).select("version");
  if (write.error || !write.data?.length) {
    console.error("Не удалось записать контент:", write.error?.message ?? "конфликт версии");
    process.exit(1);
  }
}
console.log("Пустая база заполнена исходными разделами админки.");
