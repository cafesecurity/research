"""The post-quantum cheat sheet: one A4 sheet, two sides, from site/data/pqc_cheatsheet.json.

The same data makes the web page /pqc/cheatsheets/ (pqc_site.expand calls render() for the
markers <!--pqc:sheet-front--> and <!--pqc:sheet-back-->) and the PDF
(scripts/pqc_cheatsheet_pdf.py calls print_html()). The web version links every line to its
sources; the printed version leaves the links out and points to the page.

Dated parts come from pqc.json: the threat meters, the deadlines and the key figures. The
sheet keeps short versions of the deadlines and of the figures it quotes, each with a
fingerprint ('of', or a 'watch' entry) of the pqc.json text it summarises, so a change to that
text fails the build until someone revisits the summary. The sheet's 'checked' date must not be
older than pqc.json's 'reviewed' date, so the monthly review covers the sheet too.

All text is escaped before any markup is applied. Marks: **bold**, *italic*, `code`, {ok},
{part}, {no}, {dot-enforced}, {dot-guidance}, {dot-tentative}, and {fig:NAME.FIELD} for a
value from pqc.json's figures.
"""
import hashlib
import html
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "site", "data", "pqc_cheatsheet.json")
DATA = os.path.join(ROOT, "site", "data", "pqc.json")
SOURCES = os.path.join(ROOT, "site", "data", "pqc_sources.json")
PRINT_CSS = os.path.join(ROOT, "scripts", "pqc_cheatsheet_print.css")

ZONE_COLOURS = ["#1F8A8A", "#2F6FDB", "#B7791F", "#C8323C"]
ZONE_SHORT = ["None", "On paper", "Weakened", "Broken"]
TONES = ("red", "teal", "amber", "blue", "grey")
KINDS = ("list", "table", "terms", "meters", "deadlines", "bars")
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MAX_WORDS = 32
# Characters the site's IBM Plex subsets cover beyond ASCII. Anything else would fall back to
# another font in the PDF, so the build refuses it; use the icon marks instead.
EXTRA_CHARS = set("\u00a0–—‘’“”•…×−·€£°±²³½¼¾éèêëàâäôöûüçñíóúÉ")

ICONS = {
    "ok": ('<svg class="cs-ico" viewBox="0 0 16 16" role="img" aria-label="Yes"><circle cx="8" cy="8" r="7.5" fill="#1F8A8A"/>'
           '<path d="M4.2 8.3l2.5 2.4 5-5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
    "part": ('<svg class="cs-ico" viewBox="0 0 16 16" role="img" aria-label="Partly"><circle cx="8" cy="8" r="6.8" fill="none" stroke="#B7791F" stroke-width="1.6"/>'
             '<path d="M8 1.2a6.8 6.8 0 0 1 0 13.6z" fill="#B7791F"/></svg>'),
    "no": ('<svg class="cs-ico" viewBox="0 0 16 16" role="img" aria-label="No"><circle cx="8" cy="8" r="7.5" fill="#C8323C"/>'
           '<path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'),
    # How binding a deadline is: filled, hollow, dashed. currentColor follows the text, so they
    # read in light and dark mode on the web.
    "dot-enforced": ('<svg class="cs-ico cs-ico-sm" viewBox="0 0 16 16" role="img" aria-label="Required or enforced">'
                     '<circle cx="8" cy="8" r="5.5" fill="currentColor"/></svg>'),
    "dot-guidance": ('<svg class="cs-ico cs-ico-sm" viewBox="0 0 16 16" role="img" aria-label="Guidance or advice">'
                     '<circle cx="8" cy="8" r="4.8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'),
    "dot-tentative": ('<svg class="cs-ico cs-ico-sm" viewBox="0 0 16 16" role="img" aria-label="Reported or proposed">'
                      '<circle cx="8" cy="8" r="4.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.2 1.8"/></svg>'),
}


def esc(s):
    return html.escape(str(s), quote=True)


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]


def short_date(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MONTHS[m - 1]} {y}"


def load():
    with open(SHEET, encoding="utf-8") as f:
        sheet = json.load(f)
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    with open(SOURCES, encoding="utf-8") as f:
        sources = json.load(f)
    index = {it["id"] for g in sources["groups"] for it in g["items"]}
    return sheet, data, index, check(sheet, data, index)


def _lookup(data, path):
    node = data
    for part in path.split("."):
        node = node[part]
    return node


def _texts(box):
    """Every piece of text in a box, with the sources that go with it."""
    for it in box.get("items", []):
        yield it.get("t", it.get("label", "")), it.get("src", [])
        if "term" in it:
            yield it["term"], []
    for row in box.get("rows", []):
        for c in row.get("cells", row.get("head", [])):
            yield c, row.get("src", [])
    for c in box.get("cols", []):
        yield c, []
    if box.get("note"):
        yield box["note"]["t"], box["note"].get("src", [])
    yield box.get("title", ""), []


def _bad_chars(text):
    return sorted({ch for ch in text if ord(ch) > 126 and ch not in EXTRA_CHARS})


def check(sheet, data, index):
    problems = []
    if sheet.get("checked", "") < data["reviewed"]:
        problems.append(f"pqc_cheatsheet.json: checked {sheet.get('checked')} is older than pqc.json's review "
                        f"({data['reviewed']}); review the sheet and update 'checked'")
    meters = {m["id"] for m in data["meters"]}
    dl = {d["id"]: d for d in data["deadlines"]}
    shorts = sheet.get("deadlines_short", {})
    for i in sorted(set(dl) - set(shorts)):
        problems.append(f"pqc_cheatsheet.json: deadline '{i}' has no short version in deadlines_short")
    for i in sorted(set(shorts) - set(dl)):
        problems.append(f"pqc_cheatsheet.json: deadlines_short '{i}' is not a deadline in pqc.json")
    for i, s in shorts.items():
        if i in dl:
            want = fingerprint({k: dl[i][k] for k in ("who", "date", "what", "kind")})
            if s.get("of") != want:
                problems.append(f"pqc_cheatsheet.json: deadline '{i}' changed in pqc.json; revisit its short version, "
                                f"then set \"of\": \"{want}\"")
            if dl[i].get("kind") not in sheet.get("standing", {}):
                problems.append(f"pqc_cheatsheet.json: no entry in 'standing' for the kind '{dl[i].get('kind')}'")
        if not s.get("milestones"):
            problems.append(f"deadline '{i}': no milestones")
        for year, text in s.get("milestones", []):
            if not 2025 <= int(year) <= 2040:
                problems.append(f"deadline '{i}': milestone year {year} looks wrong")
            if _bad_chars(text):
                problems.append(f"deadline '{i}': characters the sheet's font lacks: {' '.join(_bad_chars(text))}")
    for v in sheet.get("standing", {}).values():
        if "dot-" + v not in ICONS:
            problems.append(f"pqc_cheatsheet.json: standing '{v}' has no icon")
    for i in sorted(meters - set(sheet.get("meters_short", {}))):
        problems.append(f"pqc_cheatsheet.json: meter '{i}' has no short label in meters_short")
    seen_ids = set()
    for side in sheet["sides"]:
        for col in side["columns"]:
            for box in col:
                bid = box.get("id", "?")
                if bid in seen_ids:
                    problems.append(f"box '{bid}': id used twice")
                seen_ids.add(bid)
                if box.get("tone") not in TONES:
                    problems.append(f"box '{bid}': tone must be one of {', '.join(TONES)}")
                if box.get("kind") not in KINDS:
                    problems.append(f"box '{bid}': kind must be one of {', '.join(KINDS)}")
                for m in box.get("order", []):
                    if m not in meters:
                        problems.append(f"box '{bid}': unknown meter '{m}'")
                for it in box.get("items", []) + box.get("rows", []) + ([box["note"]] if box.get("note") else []):
                    for path, want in it.get("watch", {}).items():
                        try:
                            got = fingerprint(_lookup(data, path))
                        except (KeyError, TypeError):
                            problems.append(f"box '{bid}': watches '{path}', which is not in pqc.json")
                            continue
                        if want != got:
                            problems.append(f"box '{bid}': pqc.json '{path}' changed; revisit the line that quotes it, "
                                            f"then set its watch to \"{got}\"")
                for text, srcs in _texts(box):
                    for s in srcs:
                        if s not in index:
                            problems.append(f"box '{bid}': unknown source '{s}'")
                    if _bad_chars(text):
                        problems.append(f"box '{bid}': characters the sheet's font lacks: {' '.join(_bad_chars(text))} "
                                        f"(in “{text[:40]}”)")
                    for name in re.findall(r"\{fig:([a-z_]+)\.([a-z_]+)\}", text):
                        if name[0] not in data["figures"] or name[1] not in data["figures"][name[0]]:
                            problems.append(f"box '{bid}': unknown figure {name[0]}.{name[1]}")
                    for icon in re.findall(r"\{([a-z-]+)\}", text):
                        if icon not in ICONS:
                            problems.append(f"box '{bid}': unknown mark {{{icon}}}")
                for it in box.get("items", []):
                    n = len(re.sub(r"[*`]", "", it.get("t", "")).split())
                    if n > MAX_WORDS:
                        problems.append(f"box '{bid}': an item has {n} words; the limit is {MAX_WORDS}")
    return problems


def fmt(text, data):
    """Escape, then apply the sheet's marks. Values from pqc.json are escaped too."""
    out = esc(text)
    out = re.sub(r"\{fig:([a-z_]+)\.([a-z_]+)\}", lambda m: esc(data["figures"][m.group(1)][m.group(2)]), out)
    # Keep names such as P-256, ML-KEM-768 and RSA-2048 on one line.
    out = re.sub(r"(?<![\w&#-])([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*-[0-9][0-9A-Za-z]*)", r'<span class="cs-nw">\1</span>', out)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])", r"<em>\1</em>", out)
    out = re.sub(r"`(.+?)`", r"<code>\1</code>", out)
    out = re.sub(r"\{(ok|part|no|dot-[a-z]+)\}", lambda m: ICONS[m.group(1)], out)
    return out


def _src(ids, web, prefix):
    """On the web page, each line's sources as {src:ID} tokens, which hooks/source_refs.py turns
    into small numbered circles. The printed sheet points to the web page instead."""
    if not web or not ids:
        return ""
    return "".join("{src:" + esc(i) + "}" for i in ids)


def _box_body(box, data, sheet, web, prefix):
    kind = box["kind"]
    out = []
    if kind == "list":
        tag = "ol" if box.get("ordered") else "ul"
        out.append(f"<{tag}>")
        for it in box["items"]:
            out.append(f"<li>{fmt(it['t'], data)}{_src(it.get('src'), web, prefix)}</li>")
        out.append(f"</{tag}>")
    elif kind == "terms":
        out.append('<dl class="cs-sheet-terms">')
        for it in box["items"]:
            out.append(f"<dt>{fmt(it['term'], data)}</dt><dd>{fmt(it['t'], data)}{_src(it.get('src'), web, prefix)}</dd>")
        out.append("</dl>")
    elif kind == "table":
        out.append(f'<table class="cs-sheet-table cs-sheet-{esc(box["id"])}"><thead><tr>')
        out.append("".join(f'<th scope="col">{fmt(c, data)}</th>' for c in box["cols"]))
        out.append("</tr></thead><tbody>")
        for row in box["rows"]:
            if "head" in row:
                out.append('<tr class="is-head">' + "".join(f'<th scope="col">{fmt(c, data)}</th>' for c in row["head"]) + "</tr>")
                continue
            cls = ' class="is-dim"' if row.get("dim") else ""
            cells = [fmt(c, data) for c in row["cells"]]
            cells[-1] += _src(row.get("src"), web, prefix)
            out.append(f"<tr{cls}><th scope=\"row\">{cells[0]}</th>" + "".join(f"<td>{c}</td>" for c in cells[1:]) + "</tr>")
        out.append("</tbody></table>")
    elif kind == "meters":
        by_id = {m["id"]: m for m in data["meters"]}
        out.append('<table class="cs-sheet-table cs-sheet-meters"><thead><tr><th scope="col">Family</th>')
        out.append("".join(f'<th scope="col">{esc(z)}</th>' for z in ZONE_SHORT) + "</tr></thead><tbody>")
        for mid in box["order"]:
            m = by_id[mid]
            cells = []
            for z in range(4):
                if z == m["zone"]:
                    dot = (f'<span class="cs-dot is-on" style="background:{ZONE_COLOURS[z]}" role="img" '
                           f'aria-label="{esc(ZONE_SHORT[z])}"></span>')
                elif z == m.get("unverified"):
                    dot = (f'<span class="cs-dot is-unverified" style="border-color:{ZONE_COLOURS[z]}" role="img" '
                           f'aria-label="{esc(ZONE_SHORT[z])}, unverified"></span>')
                else:
                    dot = '<span class="cs-dot"></span>'
                cells.append(f"<td>{dot}</td>")
            label = esc(sheet["meters_short"][mid])
            if web:  # the status page carries the reading, its summary and every source
                label = f'<a href="{prefix}status/#meter-{esc(mid)}">{label}</a>'
            out.append(f'<tr><th scope="row">{label}</th>{"".join(cells)}</tr>')
        out.append("</tbody></table>")
        how = " Each row links to its sources." if web else ""
        out.append(f'<p class="cs-sheet-note">Our reading of the public evidence; dashed: reported, unverified. '
                   f'Reviewed {esc(short_date(data["reviewed"]))}.{how}</p>')
    elif kind == "deadlines":
        # One row per year; each milestone marked by how binding its source is.
        shorts, standing = sheet["deadlines_short"], sheet["standing"]
        years = {}
        for d in sorted(data["deadlines"], key=lambda d: d["sort"]):
            for year, text in shorts[d["id"]]["milestones"]:
                years.setdefault(int(year), []).append((d, text))
        out.append('<table class="cs-sheet-table cs-sheet-deadlines"><tbody>')
        for year in sorted(years):
            items = []
            for d, text in years[year]:
                mark = ICONS["dot-" + standing[d["kind"]]]
                body = fmt(text, data)
                if "</strong>" in body:  # keep the mark with the bold label after it
                    head, tail = body.split("</strong>", 1)
                    if web:  # the label links to the full deadline and its sources on the status page
                        head = f'<a href="{prefix}status/#deadline-{esc(d["id"])}">{head}</strong></a>'
                    else:
                        head += "</strong>"
                    body = f'<span class="cs-nw">{mark}{head}</span>{tail}'
                else:
                    body = mark + body
                items.append(f'<span class="cs-dl">{body}</span>')
            out.append(f'<tr><th scope="row">{year}</th><td>{"; ".join(items)}</td></tr>')
        out.append("</tbody></table>")
    elif kind == "bars":
        out.append(bars_svg(box, web, prefix))
    if box.get("note"):
        out.append(f'<p class="cs-sheet-note">{fmt(box["note"]["t"], data)}{_src(box["note"].get("src"), web, prefix)}</p>')
    return "\n".join(out)


def bars_svg(box, web, prefix):
    """A small horizontal bar chart on a log scale (10 to 10,000), with a dashed reference line."""
    lo, hi = 1.0, 4.0
    x0, x1, row, top = 104, 238, 14, 11
    items = box["items"]
    h = top + row * len(items) + 11

    def x(v):
        return x0 + (min(max(math.log10(v), lo), hi) - lo) / (hi - lo) * (x1 - x0)
    out = [f'<svg class="cs-sheet-bars" viewBox="0 0 270 {h}" role="img" aria-labelledby="{esc(box["id"])}-t">',
           f'<title id="{esc(box["id"])}-t">' + esc("; ".join(f'{it["label"]}: {it["value"]:,} bytes' for it in items)) + "</title>"]
    for k in range(int(lo), int(hi) + 1):
        out.append(f'<line x1="{x(10 ** k):.1f}" y1="{top}" x2="{x(10 ** k):.1f}" y2="{h - 9}" class="cs-bars-grid"/>'
                   f'<text x="{x(10 ** k):.1f}" y="{h - 1.5}" text-anchor="middle" class="cs-bars-axis">{10 ** k:,}</text>')
    if box.get("line"):
        lx = x(box["line"]["value"])
        out.append(f'<line x1="{lx:.1f}" y1="{top - 3}" x2="{lx:.1f}" y2="{h - 9}" class="cs-bars-line"/>'
                   f'<text x="{lx - 2:.1f}" y="{top - 4}" text-anchor="end" class="cs-bars-linelabel">{esc(box["line"]["label"])}</text>')
    for n, it in enumerate(items):
        y = top + n * row
        cls = "cs-bars-bar is-dim" if it.get("dim") else "cs-bars-bar"
        vx, vw = x(it["value"]) + 2.5, len(f'{it["value"]:,}') * 3.9 + 1
        # Where the reference line would run through a value, a patch behind the value keeps it legible.
        patch = (f'<rect x="{vx - 1:.1f}" y="{y + 2.5}" width="{vw + 1:.1f}" height="{row - 5}" class="cs-bars-valuebg"/>'
                 if box.get("line") and vx - 1 <= x(box["line"]["value"]) <= vx + vw else "")
        out.append(f'<text x="{x0 - 3}" y="{y + 9}" text-anchor="end" class="cs-bars-label">{esc(it["label"])}</text>'
                   f'<rect x="{x0}" y="{y + 2}" width="{x(it["value"]) - x0:.1f}" height="{row - 4}" rx="1.5" class="{cls}"/>'
                   f'{patch}<text x="{vx:.1f}" y="{y + 9}" class="cs-bars-value">{it["value"]:,}</text>')
    out.append("</svg>")
    if web:
        srcs = sorted({s for it in items for s in it.get("src", [])})
        out.append(f'<p class="cs-sheet-note">Sources for the chart{_src(srcs, web, prefix)}</p>')
    return "".join(out)


def _box(box, data, sheet, web, prefix):
    bid = box.get("anchor") or box["id"]
    title = box["title"]
    if box.get("dated"):
        title += f", {short_date(sheet['checked'])}"
    return (f'<section class="cs-sheet-box tone-{esc(box["tone"])}" id="{esc(bid)}">'
            f'<h3>{fmt(title, data)}</h3>\n{_box_body(box, data, sheet, web, prefix)}</section>')


def render(side_id, web=True, prefix="../"):
    """HTML for one side of the sheet. Returns (html, problems)."""
    sheet, data, _, problems = load()
    side = next((s for s in sheet["sides"] if s["id"] == side_id), None)
    if side is None:
        return "", problems + [f"no side '{side_id}' in pqc_cheatsheet.json"]
    cols = []
    for col in side["columns"]:
        cols.append('<div class="cs-sheet-col">' + "\n".join(_box(b, data, sheet, web, prefix) for b in col) + "</div>")
    return f'<div class="cs-sheet cs-sheet-{esc(side_id)}">' + "\n".join(cols) + "</div>", problems


def inputs_hash():
    """Fingerprint of everything the PDF is made from, stored in the PDF and checked in CI."""
    sheet, data, _, _ = load()
    parts = {"sheet": sheet, "data": {k: data[k] for k in ("reviewed", "meters", "deadlines", "figures")}}
    for path in (os.path.abspath(__file__), PRINT_CSS):
        with open(path, encoding="utf-8") as f:
            parts[os.path.basename(path)] = f.read()
    return fingerprint(parts)


def print_html(qr_svg="", font_dir=""):
    """The whole sheet as one printable HTML document: two A4 landscape pages."""
    sheet, data, _, problems = load()
    with open(PRINT_CSS, encoding="utf-8") as f:
        css = f.read().replace("FONT_DIR/", font_dir)
    pages = []
    for n, side in enumerate(sheet["sides"], 1):
        body, _ = render(side["id"], web=False)
        pages.append(
            f'<div class="page"><header><div class="brand">{esc(sheet["title"])}</div>'
            f'<div class="side">Side {n} of 2 · <strong>{esc(side["title"])}</strong> · {esc(side["for"])}</div></header>'
            f'{body}<footer><div class="foot">Café Security Research · Sources for every line, and the latest version: '
            f'<strong>{esc(sheet["url"].replace("https://", ""))}</strong> · Facts as of {esc(short_date(data["reviewed"]))} · '
            f'Version {esc(sheet["version"])} · Text CC BY 4.0</div><div class="qr">{qr_svg}</div></footer></div>')
    doc = (f'<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>{esc(sheet["title"])}</title>'
           f'<style>{css}</style></head><body>{"".join(pages)}</body></html>')
    return doc, problems


if __name__ == "__main__":
    s, d, i, probs = load()
    for p in probs:
        print(p)
    raise SystemExit(1 if probs else 0)
