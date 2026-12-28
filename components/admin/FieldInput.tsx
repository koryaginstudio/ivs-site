"use client";

import { currentCompetencyId } from "@/lib/project-filters";
import type { Field } from "@/lib/admin/collections";
import type { Item } from "@/lib/admin/data";
import { DIRECTION_ICONS, ICON_LABELS, ICON_PACK } from "@/components/direction-icons";
import { DatePicker, Gallery, ImageUpload, ListInput, RowsInput, Select, SlugInput, MultiSelect, EmailSelect, IndustryIconPicker, ViewModePicker } from "./fields";
import { RichTextEditor } from "./RichTextEditor";
import a from "@/app/admin/admin.module.css";

const INDUSTRY_ICON_CHOICES = [
  "government", "education", "medicine", "engineering", "commercial",
  "oil-gas", "energy", "metallurgy", "forestry", "chemistry", "logistics",
] as const;

const str = (value: unknown) => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
};
const arr = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export function FieldInput({
  field,
  item,
  isNew,
  slugPrefix,
  onValueChange,
  onSlugChange,
}: {
  field: Field;
  item: Item;
  isNew: boolean;
  slugPrefix?: string;
  onValueChange?: (value: string) => void;
  onSlugChange?: (value: string) => void;
}) {
  const value = item[field.name];
  const wide =
    ("wide" in field && field.wide) ||
    ["textarea", "html", "list", "rows", "icon", "industry-icon", "image", "gallery", "slug", "multiselect", "emails"].includes(field.type);
  const className = `${a.field} ${wide ? a.fieldWide : ""}`;
  const required = "required" in field && field.required;
  const label = (
    <span className={a.label}>
      {field.label}
      {required && <i aria-label="обязательное поле">*</i>}
    </span>
  );
  const hint = field.hint ? <small>{field.hint}</small> : null;

  switch (field.type) {
    case "checkbox":
      return (
        <label className={`${className} ${a.toggle} ${wide ? a.toggleWide : ""}`}>
          <input type="checkbox" name={field.name} defaultChecked={Boolean(value)} />
          <span aria-hidden="true" />
          {field.label}
        </label>
      );
    case "select": {
      const options = Array.isArray(field.options) ? field.options : [];
      if (field.onlyNew && !isNew) return null;
      return (
        <div className={className}>
          {label}
          <Select
            name={field.name}
            options={options}
            value={str(value)}
            placeholder={field.placeholder}
            onChange={onValueChange}
          />
          {hint}
        </div>
      );
    }
    case "date":
      return (
        <div className={className}>
          {label}
          <DatePicker name={field.name} value={str(value)} required={field.required} />
          {hint}
        </div>
      );
    case "slug":
      return (
        <div className={className}>
          {label}
          <SlugInput name={field.name} value={str(value)} prefix={slugPrefix ?? field.prefix} required={field.required} onChange={onSlugChange} />
          {hint}
        </div>
      );
    case "icon": {
      const current = str(value) || "box";
      return (
        <fieldset className={`${className} ${a.fieldset}`}>
          <legend className={a.label}>{field.label}</legend>
          <div className={a.icons}>
            {ICON_PACK.map((name) => (
              <label key={name} className={a.iconOption} title={ICON_LABELS[name]}>
                <input type="radio" name={field.name} value={name} defaultChecked={current === name} />
                <span>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {DIRECTION_ICONS[name]}
                  </svg>
                  <small>{ICON_LABELS[name]}</small>
                </span>
              </label>
            ))}
          </div>
          {hint}
        </fieldset>
      );
    }
    case "industry-icon":
      return (
        <div className={className}>
          {label}
          <IndustryIconPicker name={field.name} value={str(value) || "engineering"} choices={[...INDUSTRY_ICON_CHOICES]} />
          {hint}
        </div>
      );
    case "multiselect": {
      const options = Array.isArray(field.options) ? field.options : [];
      const selected = Array.isArray(value)
        ? value.map(id => String(field.name === "competencyIds" ? currentCompetencyId(Number(id)) : id))
        : str(value).split(/[,\s]+/).filter(Boolean);
      return (
        <div className={className}>
          {label}
          <MultiSelect name={field.name} options={options} value={selected} />
          {hint}
        </div>
      );
    }
    case "emails":
      return (
        <div className={className}>
          {label}
          <EmailSelect name={field.name} options={Array.isArray(field.options) ? field.options : []} value={arr<string>(value)} />
          {hint}
        </div>
      );
    case "view-mode":
      return (
        <div className={className}>
          {label}
          <ViewModePicker name={field.name} value={str(value) || "list"} />
          {hint}
        </div>
      );
    case "image":
      return (
        <div className={className}>
          {label}
          <ImageUpload name={field.name} value={str(value)} accept={field.accept} folder={field.folder} />
          {hint}
        </div>
      );
    case "gallery":
      return (
        <div className={className}>
          {label}
          <Gallery name={field.name} value={arr<string>(value)} folder={field.folder} />
          {hint}
        </div>
      );
    case "list":
      return (
        <div className={className}>
          {label}
          <ListInput name={field.name} value={arr<string>(value)} placeholder={field.placeholder} multiline={field.multiline} addLabel={field.addLabel} />
          {hint}
        </div>
      );
    case "rows":
      return (
        <div className={className}>
          {label}
          <RowsInput name={field.name} value={arr<Record<string, unknown>>(value)} columns={field.columns} addLabel={field.addLabel} />
          {hint}
        </div>
      );
    case "html":
      return (
        <div className={className}>
          {label}
          <RichTextEditor name={field.name} value={str(value)} placeholder={field.placeholder || field.label} />
          {hint}
        </div>
      );
    case "textarea":
      return (
        <label className={className}>
          {label}
          <AutoTextarea name={field.name} placeholder={field.placeholder} defaultValue={str(value)} />
          {hint}
        </label>
      );
    default:
      return (
        <label className={className}>
          {label}
          <input
            className={a.input}
            name={field.name}
            type="text"
            inputMode={field.type === "number" ? "numeric" : field.type === "url" ? "url" : undefined}
            defaultValue={field.type === "number" && !value ? "" : str(value)}
            placeholder={"placeholder" in field ? field.placeholder : undefined}
            required={required}
            onChange={onValueChange ? (event) => onValueChange(event.target.value) : undefined}
          />
          {hint}
        </label>
      );
  }
}

function AutoTextarea({ name, placeholder, defaultValue }: { name: string; placeholder?: string; defaultValue?: string }) {
  return (
    <textarea
      className={`${a.textarea} ${a.textareaAuto}`}
      name={name}
      placeholder={placeholder}
      defaultValue={defaultValue}
      rows={3}
      onInput={(event) => {
        const el = event.currentTarget;
        el.style.height = "auto";
        el.style.height = `${Math.max(72, el.scrollHeight)}px`;
      }}
      ref={(el) => {
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.max(72, el.scrollHeight)}px`;
      }}
    />
  );
}
