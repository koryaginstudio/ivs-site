"use client";

import { useState } from "react";
import type { Field } from "@/lib/admin/collections";
import type { Item } from "@/lib/admin/data";
import { FieldInput } from "./FieldInput";

export function FormFields({ fields, item, isNew }: { fields: Field[]; item: Item; isNew: boolean }) {
  const [kind, setKind] = useState(String(item.kind ?? "news"));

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
          item={field.name === "kind" ? { ...item, kind } : item}
          isNew={isNew}
          slugPrefix={field.type === "slug" && kind === "event" ? "/info/events/" : undefined}
          onValueChange={field.name === "kind" ? setKind : undefined}
        />
      ))}
    </>
  );
}
