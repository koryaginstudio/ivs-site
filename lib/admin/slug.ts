const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

const SLUG_LIMIT = 90;

export function slugify(text: string) {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_LIMIT)
    .replace(/-+$/g, "") || `item-${Date.now()}`;
}

export function uniqueSlug(base: string, taken: Iterable<string>) {
  const used = new Set([...taken].map((value) => String(value)));
  const root = (base || "item").replace(/-+$/g, "").slice(0, SLUG_LIMIT).replace(/-+$/g, "") || "item";
  if (!used.has(root)) return root;
  for (let n = 2; n < 1000; n++) {
    const suffix = `-${n}`;
    const next = `${root.slice(0, SLUG_LIMIT - suffix.length).replace(/-+$/g, "")}${suffix}`;
    if (!used.has(next)) return next;
  }
  return `${root.slice(0, 70).replace(/-+$/g, "")}-${Date.now()}`;
}
