const DROP = new Set(["SCRIPT", "STYLE", "META", "LINK", "XML", "TITLE", "HEAD"]);
const UNWRAP = new Set(["SPAN", "O:P", "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN"]);
const KEEP = new Set([
  "P", "BR", "DIV", "H1", "H2", "H3", "H4", "H5", "H6",
  "UL", "OL", "LI", "STRONG", "B", "EM", "I", "U", "S", "STRIKE",
  "A", "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TD", "TH",
  "IMG", "IFRAME", "VIDEO", "SOURCE",
]);

const escapeText = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function plainTextToHtml(text: string) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return "";
  return normalized
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeText(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function styleHas(style: string, pattern: RegExp) {
  return pattern.test(style);
}

function isBold(style: string) {
  return styleHas(style, /font-weight\s*:\s*(bold|[6-9]00)/i);
}

function isItalic(style: string) {
  return styleHas(style, /font-style\s*:\s*italic/i);
}

function isUnderline(style: string) {
  return styleHas(style, /text-decoration[^;]*underline/i);
}

function isStrike(style: string) {
  return styleHas(style, /text-decoration[^;]*line-through/i);
}

function wrap(doc: Document, node: Node, tag: string) {
  const el = doc.createElement(tag);
  while (node.firstChild) el.appendChild(node.firstChild);
  node.appendChild(el);
  return el;
}

function safeHref(value: string) {
  const href = value.trim();
  return /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : "";
}

function safeMedia(value: string) {
  const src = value.trim();
  return /^(https?:|\/)/i.test(src) ? src : "";
}

function cleanElement(el: HTMLElement) {
  const doc = el.ownerDocument;
  const style = el.getAttribute("style") || "";
  const children = [...el.childNodes];
  for (const child of children) cleanNode(child);

  if (DROP.has(el.tagName) || el.tagName.includes(":")) {
    el.remove();
    return;
  }

  if (isBold(style) && el.tagName !== "STRONG" && el.tagName !== "B") wrap(doc, el, "strong");
  if (isItalic(style) && el.tagName !== "EM" && el.tagName !== "I") wrap(doc, el, "em");
  if (isUnderline(style) && el.tagName !== "U") wrap(doc, el, "u");
  if (isStrike(style) && el.tagName !== "S" && el.tagName !== "STRIKE") wrap(doc, el, "s");

  const listItem = /mso-list/i.test(style) || /\bMsoListParagraph/i.test(el.className);
  if (listItem && el.tagName !== "LI") {
    const lead = el.firstChild;
    if (lead?.nodeType === Node.TEXT_NODE) {
      lead.textContent = (lead.textContent || "").replace(/^[\s\u00b7\u2022\u25cf\u25cb\u006f\u2013\u2014-]+/, "");
    }
    const li = doc.createElement("li");
    while (el.firstChild) li.appendChild(el.firstChild);
    el.replaceWith(li);
    return;
  }

  if (el.tagName === "A") {
    const href = safeHref(el.getAttribute("href") || "");
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    if (href) {
      el.setAttribute("href", href);
      if (/^https?:/i.test(href)) {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    } else {
      el.replaceWith(...el.childNodes);
    }
    return;
  }

  if (el.tagName === "FONT") {
    const size = el.getAttribute("size") || "";
    const color = el.getAttribute("color") || "";
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    if (/^[1-7]$/.test(size)) el.setAttribute("size", size);
    if (/^#[0-9a-f]{3,8}$/i.test(color)) el.setAttribute("color", color);
    if (!el.hasAttribute("size") && !el.hasAttribute("color")) el.replaceWith(...el.childNodes);
    return;
  }

  if (el.tagName === "IMG" || el.tagName === "IFRAME" || el.tagName === "VIDEO" || el.tagName === "SOURCE") {
    const src = safeMedia(el.getAttribute("src") || "");
    const alt = el.getAttribute("alt") || "";
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    if (!src) {
      el.remove();
      return;
    }
    el.setAttribute("src", src);
    if (el.tagName === "IMG" && alt) el.setAttribute("alt", alt);
    return;
  }

  for (const attr of [...el.attributes]) el.removeAttribute(attr.name);

  if (el.tagName === "DIV" || /^H[1-6]$/.test(el.tagName)) {
    const p = doc.createElement(el.tagName === "DIV" || el.tagName === "H1" ? "P" : el.tagName);
    while (el.firstChild) p.appendChild(el.firstChild);
    el.replaceWith(p);
    return;
  }

  if (UNWRAP.has(el.tagName) || !KEEP.has(el.tagName)) {
    el.replaceWith(...el.childNodes);
  }
}

function cleanNode(node: Node) {
  if (node.nodeType === Node.COMMENT_NODE) {
    node.parentNode?.removeChild(node);
    return;
  }
  if (node.nodeType === Node.TEXT_NODE) {
    node.textContent = (node.textContent || "").replace(/\u00a0/g, " ");
    return;
  }
  if (node.nodeType === Node.ELEMENT_NODE) cleanElement(node as HTMLElement);
}

function groupLists(root: HTMLElement) {
  const doc = root.ownerDocument;
  let node = root.firstChild;
  while (node) {
    const next = node.nextSibling;
    if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).tagName === "LI") {
      const list = doc.createElement("ul");
      root.insertBefore(list, node);
      let item: ChildNode | null = node;
      while (item && item.nodeType === Node.ELEMENT_NODE && (item as HTMLElement).tagName === "LI") {
        const following: ChildNode | null = item.nextSibling;
        list.appendChild(item);
        item = following;
      }
      node = item;
      continue;
    }
    if (node.nodeType === Node.ELEMENT_NODE) groupLists(node as HTMLElement);
    node = next;
  }
}

function dropEmpty(root: HTMLElement) {
  for (const el of [...root.querySelectorAll("p, li, h2, h3, h4, h5, h6")]) {
    if (!el.textContent?.trim() && !el.querySelector("img, iframe, video, br")) el.remove();
  }
}

export function cleanEditorHtml(html: string) {
  if (!html.trim()) return "";
  if (typeof DOMParser === "undefined") return stripPresentation(html);
  const doc = new DOMParser().parseFromString(`<div id="ivs-clean">${html}</div>`, "text/html");
  const root = doc.getElementById("ivs-clean");
  if (!root) return stripPresentation(html);
  for (const child of [...root.childNodes]) cleanNode(child);
  groupLists(root);
  dropEmpty(root);
  return root.innerHTML;
}

export function stripPresentation(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s(?:style|class|lang|face|align|valign|border|cellpadding|cellspacing)=("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/<\/?(?:span|o:p)(?:\s[^>]*)?>/gi, "");
}

const TEXT_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Карточки и поиск показывают описание обычным текстом, без HTML-тегов редактора. */
export function htmlToPlainText(html: string) {
  if (!html) return "";
  return html
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/(?:p|div|li|h[1-6]|tr|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (_, entity: string) => {
      if (entity[0] === "#") {
        const code = entity[1] === "x" || entity[1] === "X" ? Number.parseInt(entity.slice(2), 16) : Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : "";
      }
      return TEXT_ENTITIES[entity.toLowerCase()] ?? " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Отзывы показывают текст с переносами. HTML редактора превращаем в обычные абзацы. */
export function htmlToPlainLines(html: string) {
  if (!html || !/<\w+/.test(html)) return html;
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
