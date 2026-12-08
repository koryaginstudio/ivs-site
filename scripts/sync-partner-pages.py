"""Перенос страниц партнёров со старого сайта https://ivs-corp.ru/company/partners/.

На старом сайте часть логотипов кликабельна и ведёт на страницу с текстом о вендоре.
Скрипт скачивает эти страницы и пишет components/partner-pages-data.ts.
Запуск: python3 scripts/sync-partner-pages.py
"""
from html import unescape
import json
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "components" / "partner-pages-data.ts"
BASE = "https://ivs-corp.ru"
SOURCE = BASE + "/company/partners/"
# Названия на старом сайте, которые в нашем списке логотипов записаны иначе.
RENAME = {"Астра": "Astra Linux"}


def fetch(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (IVS website design)"})
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read().decode("utf-8")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", "", text)).replace("\xa0", " ")).strip()


def parse(html: str) -> dict:
    title = clean(re.search(r'<h1 id="pagetitle">(.*?)</h1>', html, re.S).group(1))
    match = re.search(r'<div class="text">(.*?)</div>\s*</div>\s*</div>\s*</article>', html, re.S)
    body = match.group(1) if match else ""
    site = re.search(r'сайт[^<]{0,20}<a [^>]*href="([^"]+)"', body)
    body = re.sub(r"<br\s*/?>", "\n", body)
    blocks = []
    for chunk in re.split(r"</?(?:p|li|ul|ol|div|h\d)[^>]*>", body):
        for line in clean(chunk.replace("\n", "\x01")).split("\x01"):
            line = line.strip()
            if not line or re.match(r"^Официальный сайт", line, re.I) or line == title:
                continue
            blocks.append(re.sub(r"^[-–—•·]\s*", "• ", line))
    return {
        "name": RENAME.get(title, title),
        "site": site.group(1).replace("%20", "").strip() if site else None,
        "blocks": blocks,
    }


def main() -> None:
    listing = fetch(SOURCE)
    slugs = sorted(set(re.findall(r'href="/company/partners/([^"/]+)/"', listing)))
    pages = []
    for raw in slugs:
        page = parse(fetch(SOURCE + raw + "/"))
        if not page["blocks"] and not page["site"]:
            continue
        pages.append({"slug": raw.strip("-"), **page})
    pages.sort(key=lambda page: page["slug"])
    OUT.write_text(
        "// Сгенерировано scripts/sync-partner-pages.py со страниц партнёров ivs-corp.ru.\n"
        "// Строка с «• » в начале выводится как пункт списка.\n"
        "export type PartnerPage = { slug: string; name: string; site: string | null; blocks: string[] };\n\n"
        "export const partnerPages: PartnerPage[] = "
        + json.dumps(pages, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )
    print(f"Страниц партнёров: {len(pages)}")


if __name__ == "__main__":
    main()
