"""
Builds the translated pages from the English index.html:

    bg/index.html  (Bulgarian, text in _tools/bg.json)
    ru/index.html  (Russian,   text in _tools/ru.json)

Edit the English text in index.html and the translations in the .json files,
then run from the site folder:

    python _tools/build_langs.py

Folders starting with "_" are not published by GitHub Pages.
"""
import json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = {"bg": "bg_BG", "ru": "ru_RU"}          # language -> og:locale
SOURCE = (ROOT / "index.html").read_text(encoding="utf-8")


def build(lang, locale):
    t = json.loads((ROOT / "_tools" / f"{lang}.json").read_text(encoding="utf-8"))
    missing = []
    html = SOURCE

    def text(m):
        key = m.group(3)
        if key not in t:
            missing.append(key); return m.group(0)
        return m.group(1) + t[key] + m.group(5)

    # inner HTML of elements marked data-i18n="key"
    html = re.sub(r'(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)(.*?)(</\2>)', text, html, flags=re.S)

    # attributes: alt, content, src, href
    def attr(name):
        def fn(m):
            tag, key = m.group(0), m.group(1)
            if key not in t:
                missing.append(key); return tag
            val = t[key].replace('"', "&quot;")
            return re.sub(rf'(?<![-\w]){name}="[^"]*"', f'{name}="{val}"', tag)
        return fn
    for name in ("alt", "content", "src", "href"):
        html = re.sub(rf'<[^>]*\bdata-i18n-{name}="([^"]+)"[^>]*>', attr(name), html)

    # language, canonical URL, social locale
    html = html.replace('<html lang="en" data-root="">', f'<html lang="{lang}" data-root="../">')
    html = html.replace('<meta property="og:locale" content="en_GB">', f'<meta property="og:locale" content="{locale}">')
    html = re.sub(r'(<link rel="canonical" href="[^"]*/)(">)', rf'\1{lang}/\2', html)
    html = re.sub(r'(<meta property="og:url" content="[^"]*/)(">)', rf'\1{lang}/\2', html)

    # language switcher: links relative to /<lang>/ and the active language highlighted
    def switch(m):
        code = m.group(1)
        href = "../" if code == "en" else ("./" if code == lang else f"../{code}/")
        active = ' class="is-active" aria-current="true"' if code == lang else ""
        return f'<a href="{href}" hreflang="{code}" lang="{code}"{active}>{code.upper()}</a>'
    html = re.sub(r'<a href="[^"]*" hreflang="(\w+)" lang="\w+"[^>]*>\w+</a>', switch, html)

    # relative paths one folder deeper
    for a in ('src="', 'href="', 'data-src="'):
        html = html.replace(a + "img/", a + "../img/")
    html = re.sub(r'href="styles\.css', 'href="../styles.css', html)
    html = re.sub(r'src="script\.js', 'src="../script.js', html)

    out = ROOT / lang / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"Wrote {out}")
    if missing:
        print(f"  Missing {lang} text for:", ", ".join(sorted(set(missing))))


for lang, locale in LANGS.items():
    build(lang, locale)
