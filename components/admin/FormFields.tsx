"use client";

import { useEffect, useState } from "react";
import type { Field } from "@/lib/admin/collections";
import type { Item } from "@/lib/admin/data";
import { slugify, uniqueSlug } from "@/lib/admin/slug";
import { FieldInput } from "./FieldInput";

const EMPTY_SLUGS: string[] = [];

const sourceName = (fields: Field[]) =>
  (["title", "label", "name"] as const).find((name) => fields.some((field) => field.name === name));

export function FormFields({ fields, item, isNew, takenSlugs = EMPTY_SLUGS }: { fields: Field[]; item: Item; isNew: boolean; takenSlugs?: string[] }) {
  const [kind, setKind] = useState(String(item.kind ?? "news"));
  const titleField = sourceName(fields);
  const hasSlug = fields.some((field) => field.type === "slug");
  const [source, setSource] = useState(String((titleField ? item[titleField] : "") ?? ""));
  const [slug, setSlug] = useState(String(item.slug ?? ""));
  const [slugTouched, setSlugTouched] = useState(Boolean(item.slug));

  useEffect(() => {
    if (!isNew || !hasSlug || slugTouched) return;
    const next = source.trim() ? uniqueSlug(slugify(source), takenSlugs) : "";
    setSlug(next);
  }, [source, isNew, hasSlug, slugTouched, takenSlugs]);

  const visible = fields.filter((field) => {
    if (!("when" in field) || !field.when) return true;
    const current = field.when.name === "kind" ? kind : String(item[field.when.name] ?? "");
    return current === field.when.equals;
  });

  return (
    <>
      {visible.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          item={
            field.name === "kind"
              ? { ...item, kind }
              : field.name === "slug" && isNew && hasSlug
                ? { ...item, slug }
                : field.name === titleField
                  ? { ...item, [field.name]: source }
                  : item
          }
          isNew={isNew}
          slugPrefix={field.type === "slug" && kind === "event" ? "/info/events/" : undefined}
          onValueChange={
            field.name === "kind"
              ? setKind
              : field.name === titleField && isNew && hasSlug
                ? setSource
                : undefined
          }
          onSlugChange={
            field.type === "slug" && isNew
              ? (value) => {
                  setSlugTouched(true);
                  setSlug(value);
                }
              : undefined
          }
        />
      ))}
    </>
  );
}
