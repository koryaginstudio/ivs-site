import test from "node:test";
import assert from "node:assert/strict";
import { slugify, uniqueSlug } from "../lib/admin/slug.ts";

test("title becomes a latin address", () => {
  assert.equal(slugify("С Новым годом"), "s-novym-godom");
  assert.equal(slugify("2026 год Учёбы и год Результатов"), "2026-god-ucheby-i-god-rezultatov");
  assert.equal(slugify("«ИВС»"), "ivs");
});

test("domain is not used as the default address", () => {
  assert.equal(slugify("https://new-ivs-corp.itsperm.ru/info/news/"), "https-new-ivs-corp-itsperm-ru-info-news");
  assert.notEqual(slugify("Новая новость"), "new-ivs-corp.itsperm.ru");
});

test("same title gets the next free address", () => {
  assert.equal(uniqueSlug("s-novym-godom", ["s-novym-godom"]), "s-novym-godom-2");
  assert.equal(uniqueSlug("s-novym-godom", ["s-novym-godom", "s-novym-godom-2"]), "s-novym-godom-3");
  assert.equal(uniqueSlug("kiberpatrul-v-dele", ["s-novym-godom"]), "kiberpatrul-v-dele");
});

test("long address stays within the limit after a suffix", () => {
  const base = "a".repeat(90);
  const next = uniqueSlug(base, [base]);
  assert.equal(next.length <= 90, true);
  assert.equal(next.endsWith("-2"), true);
  assert.equal(next === base, false);
});

test("current titles do not collapse into one shared address", () => {
  const titles = [
    "С Новым годом",
    "\"КИБЕРПАТРУЛЬ\" в деле",
    "2026 год Учёбы и год Результатов",
    "Пермский край переходит на отечественную операционную систему РЕД ОС",
  ];
  const slugs = titles.map((title) => slugify(title));
  assert.equal(new Set(slugs).size, titles.length);
});
