import type { Field } from "@/lib/admin/collections";
import type { Item } from "@/lib/admin/data";
import { DIRECTION_ICONS, SERVICE_GROUP_ICONS } from "@/components/direction-icons";
import a from "@/app/admin/admin.module.css";

const iconNames: Record<string, string> = {
  building: "Стройка", code: "Код", server: "Сервер", shield: "Защита", network: "Сеть", bolt: "Энергия", support: "Поддержка", box: "Поставка",
};

/** Значение записи → текст поля формы. */
function asText(field: Field, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (field.type === "lines") return Array.isArray(value) ? value.join("\n") : String(value);
  if (field.type === "pairs") {
    return Array.isArray(value) ? value.map((row: Record<string, unknown>) => [row[field.keys[0]], row[field.keys[1]]].filter((part) => part !== undefined && part !== "").join(" | ")).join("\n") : "";
  }
  if (field.type === "json") return Array.isArray(value) && value.length === 0 ? "" : JSON.stringify(value, null, 2);
  return String(value);
}

export function FieldInput({ field, item }: { field: Field; item: Item }) {
  const value = item[field.name];
  const text = asText(field, value);
  const wide = ("wide" in field && field.wide) || ["textarea", "html", "lines", "pairs", "json", "icon", "image"].includes(field.type);
  const className = `${a.field} ${wide ? a.fieldWide : ""}`;
  const hint = field.hint ? <small>{field.hint}</small> : null;

  switch (field.type) {
    case "checkbox":
      return (
        <label className={`${className} ${a.check}`}>
          <input type="checkbox" name={field.name} defaultChecked={Boolean(value)} />
          <span>{field.label}</span>
        </label>
      );
    case "select":
      return (
        <label className={className}>
          <span>{field.label}</span>
          <select className={a.select} name={field.name} defaultValue={text}>
            <option value="">— не выбрано —</option>
            {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          {hint}
        </label>
      );
    case "icon":
      return (
        <fieldset className={className} style={{ border: 0, padding: 0, margin: 0 }}>
          <span style={{ font: "600 14px/1.3 var(--font-sans)" }}>{field.label}</span>
          <div className={a.icons}>
            {SERVICE_GROUP_ICONS.map((name) => (
              <label key={name} className={a.iconOption} title={iconNames[name]}>
                <input type="radio" name={field.name} value={name} defaultChecked={(text || "box") === name} />
                <span>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-label={iconNames[name]}>
                    {DIRECTION_ICONS[name]}
                  </svg>
                </span>
              </label>
            ))}
          </div>
          {hint}
        </fieldset>
      );
    case "image": {
      const video = /\.(webm|mp4|mov)$/i.test(text);
      return (
        <div className={className}>
          <span>{field.label}</span>
          <div className={a.image}>
            {text && !video ? <img className={a.imagePreview} src={text} alt="" /> : <span className={a.imagePreview} />}
            <div className={a.imageInputs}>
              <input className={a.input} name={field.name} defaultValue={text} placeholder="/путь/к/файлу.jpg" />
              <input className={a.file} type="file" name={`${field.name}__file`} accept={field.folder === "services" ? "image/*,video/*" : "image/*,application/pdf"} />
            </div>
          </div>
          {hint}
        </div>
      );
    }
    case "textarea":
    case "html":
    case "lines":
    case "pairs":
    case "json":
      return (
        <label className={className}>
          <span>{field.label}</span>
          <textarea
            className={`${a.textarea} ${field.type === "html" || field.type === "json" ? a.textareaTall : ""} ${field.type === "json" ? a.mono : ""}`}
            name={field.name}
            defaultValue={field.type === "html" ? text.replace(/<\/p>\s*<p>/g, "</p>\n\n<p>") : text}
          />
          {hint}
        </label>
      );
    default:
      return (
        <label className={className}>
          <span>{field.label}</span>
          <input
            className={a.input}
            name={field.name}
            type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "url" ? "text" : "text"}
            defaultValue={text}
            required={"required" in field && field.required}
          />
          {hint}
        </label>
      );
  }
}
