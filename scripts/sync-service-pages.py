"""Перенос описаний компетенций (услуг) со старого сайта https://ivs-corp.ru/services/.

У каждой подуслуги на старом сайте есть текстовое описание. Скрипт забирает его
и пишет components/service-pages-data.ts: заголовки, абзацы и пункты списков.
Запуск: python3 scripts/sync-service-pages.py
"""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "components" / "ivs-content.ts"
OUT = ROOT / "components" / "service-pages-data.ts"
BASE = "https://ivs-corp.ru"
BLOCK_TAGS = {"p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "table", "tr", "br"}


def fetch(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (IVS website design)"})
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read().decode("utf-8")


class Description(HTMLParser):
    """Собирает текст из <div itemprop="description"> с пометкой жирных фрагментов."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.bold = 0
        self.lines: list[list[tuple[str, bool]]] = [[]]

    def newline(self) -> None:
        if self.lines[-1]:
            self.lines.append([])

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.depth == 0:
            if tag == "div" and attrs.get("itemprop") == "description":
                self.depth = 1
            return
        if tag == "div":
            self.depth += 1
        if tag in ("b", "strong") or (tag in ("h2", "h3", "h4")):
            self.bold += 1
        if tag in BLOCK_TAGS:
            self.newline()

    def handle_startendtag(self, tag, attrs):
        if self.depth and tag == "br":
            self.newline()

    def handle_endtag(self, tag):
        if not self.depth:
            return
        if tag in ("b", "strong", "h2", "h3", "h4"):
            self.bold = max(0, self.bold - 1)
        if tag in BLOCK_TAGS:
            self.newline()
        if tag == "div":
            self.depth -= 1

    def handle_data(self, data):
        if self.depth and data:
            self.lines[-1].append((data, self.bold > 0))


def blocks_from(html: str) -> list[dict]:
    parser = Description()
    parser.feed(html)
    blocks: list[dict] = []
    for parts in parser.lines:
        text = re.sub(r"\s+", " ", "".join(part for part, _ in parts).replace("\xa0", " ")).strip()
        if not text or text in {"*", "•"}:
            continue
        visible = [bold for part, bold in parts if part.strip()]
        is_heading = bool(visible) and all(visible) and len(text) < 140
        list_match = re.match(r"^(?:[•·–—-]|\d{1,2}[).])\s*(.+)$", text)
        if is_heading:
            blocks.append({"type": "h", "text": text.rstrip(":")})
        elif list_match:
            kind = "ol" if re.match(r"^\d", text) else "ul"
            blocks.append({"type": kind, "text": list_match.group(1).strip()})
        else:
            blocks.append({"type": "p", "text": text})
    return blocks


def main() -> None:
    source = CONTENT.read_text(encoding="utf-8")
    paths = sorted(set(re.findall(r'href: S \+ "([^"]+)"', source)))
    pages: dict[str, list[dict]] = {}
    for path in paths:
        href = "/services/" + path
        blocks = blocks_from(fetch(BASE + href))
        if blocks:
            pages[href] = blocks
    OUT.write_text(
        "// Сгенерировано scripts/sync-service-pages.py: описания компетенций со страниц ivs-corp.ru/services/.\n"
        "// h - подзаголовок, p - абзац, ul/ol - пункт маркированного или нумерованного списка.\n"
        'export type ServiceBlock = { type: "h" | "p" | "ul" | "ol"; text: string };\n\n'
        "export const servicePages: Record<string, ServiceBlock[]> = "
        + json.dumps(pages, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )
    print(f"Описаний: {len(pages)} из {len(paths)}")


if __name__ == "__main__":
    main()
