// Индексация включается только для основного домена после согласования запуска.
export function siteOrigin() {
  return new URL(process.env.IVS_PUBLIC_ORIGIN || "https://ivs-site-three.vercel.app").origin;
}
export function allowIndexing() {
  return Boolean(process.env.IVS_PUBLIC_ORIGIN) && process.env.IVS_INDEXING === "1"
    && !siteOrigin().endsWith(".vercel.app") && process.env.VERCEL_ENV !== "preview";
}
