import type { Field } from "@/lib/admin/collections";
import type { Item } from "@/lib/admin/data";
import { DIRECTION_ICONS, SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import { DatePicker, Gallery, ImageUpload, ListInput, RowsInput, Select, SlugInput } from "./fields";
import a from "@/app/admin/admin.module.css";

const iconNames: Record<string, string> = {
  building: "Стройка", code: "Код", server: "Сервер", shield: "Защита", network: "Сеть", bolt: "Энергия", support: "Поддержка", box: "Поставка",
};

const str = (value: unknown) => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
};
/** Простой HTML (только абзацы и переносы) показываем обычным текстом — так удобнее править. */
function htmlToText(html: string) {
  if (!html || /<(?!\/?(p|br)\b)[a-z]/i.test(html)) return html.replace(/<\/p>\s*<p>/g, "</p>\n\n<p>");
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .split(/<\/p>/i)
    .map((part) => part.replace(/<p[^>]*>/i, "").trim())
    .filter(Boolean)
    .join("\n\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}
const arr = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export function FieldInput({ field, item, isNew }: { field: Field; item: Item; isNew: boolean }) {
  const value = item[field.name];
  const wide = ("wide" in field && field.wide) || ["textarea", "html", "list", "rows", "icon", "image", "gallery", "slug"].includes(field.type);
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
        <label className={`${className} ${a.toggle}`}>
          <input type="checkbox" name={field.name} defaultChecked={Boolean(value)} />
          <span aria-hidden="true" />
          {field.label}
        </label>
      );
    case "select": {
      const options = typeof field.options === "function" ? field.options() : field.options;
      if (field.onlyNew && !isNew) return null;
      return (
        <div className={className}>
          {label}
          <Select name={field.name} options={options} value={str(value)} placeholder={field.placeholder} />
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
          <SlugInput name={field.name} value={str(value)} prefix={field.prefix} required={field.required} />
          {hint}
        </div>
      );
    case "icon": {
      const current = str(value) || "box";
      return (
        <fieldset className={`${className} ${a.fieldset}`}>
          <legend className={a.label}>{field.label}</legend>
          <div className={a.icons}>
            {SERVICE_GROUP_ICONS.map((name) => (
              <label key={name} className={a.iconOption} title={iconNames[name]}>
                <input type="radio" name={field.name} value={name} defaultChecked={current === name} />
                <span>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {DIRECTION_ICONS[name]}
                  </svg>
                  <small>{iconNames[name]}</small>
                </span>
              </label>
            ))}
          </div>
          {hint}
        </fieldset>
      );
    }
    case "image":
      return (
        <div className={className}>
          {label}
          <ImageUpload name={field.name} value={str(value)} accept={field.accept} />
          {hint}
        </div>
      );
    case "gallery":
      return (
        <div className={className}>
          {label}
          <Gallery name={field.name} value={arr<string>(value)} />
          {hint ?? <small>Перетащите фото, чтобы поменять порядок. Новые фото сохранятся вместе с формой.</small>}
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
    case "textarea":
    case "html":
      return (
        <label className={className}>
          {label}
          <textarea
            className={`${a.textarea} ${field.type === "html" ? a.textareaTall : ""}`}
            name={field.name}
            placeholder={field.placeholder}
            defaultValue={field.type === "html" ? htmlToText(str(value)) : str(value)}
          />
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
          />
          {hint}
        </label>
      );
  }
}
