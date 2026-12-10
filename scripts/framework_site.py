"""Render the framework pages' maps, cases and tables from site/data/framework.json.

build_site.py calls expand() on every page under site/pages/framework/. Pages hold markers
such as <!--fw:explorer--> which are replaced with static HTML and SVG, so the map, the case
cards, the timeline and the tables work without JavaScript and come from one source of truth.
framework.js adds the filters, the step-through and the dials on top.

Markers: explorer, map-recent, grid, grades, grades-key, bugs, timeline, fbi-matrix, echoleak, dials,
flow, lenses, sources, changes, reviewed, next-review, version, count-cases, count-recent.

Links inside the generated HTML use page.md#anchor form; build_site.py turns them into site
URLs and checks that each page exists.

Licence: MIT. Café Security Research.
"""
import html
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "site", "data", "framework.json")
SOURCES = os.path.join(ROOT, "site", "data", "framework_sources.json")
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]
FBI_LETTERS = ("F", "B", "I")
FBI_NAMES = {"F": "Feed", "B": "Behaviour", "I": "Impact"}
ISO = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# The map: four regions as quarters of a circle, four rings from "you" outwards.
# Angles are SVG degrees, clockwise from three o'clock.
CX = CY = 400
RADII = [60, 128, 200, 272, 344]
ANGLES = {"weapon": (180, 270), "target": (270, 360), "climate": (0, 90), "wrong": (90, 180)}
LABEL_POS = {"weapon": (24, 36, "start"), "target": (776, 36, "end"),
             "climate": (776, 784, "end"), "wrong": (24, 784, "start")}
RING_LABEL = {"you": "You", "org": "Organisation", "country": "Country", "world": "World"}
PIN_R = 13
PIN_STEP = 31


def esc(s):
    return html.escape(str(s), quote=True)


def long_date(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MONTHS[m - 1]} {y}"


def load():
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    with open(SOURCES, encoding="utf-8") as f:
        sources = json.load(f)
    return data, sources, check(data, sources)


def check(data, sources):
    """Everything the pages rely on, so a slip in the data fails the build."""
    problems = []
    index = {}
    for g in sources["groups"]:
        for it in g["items"]:
            if it["id"] in index:
                problems.append(f"framework_sources.json: duplicate id {it['id']}")
            index[it["id"]] = it
            if it.get("how") not in ("primary", "secondary", "textbook"):
                problems.append(f"framework_sources.json {it['id']}: how must be primary, secondary or textbook")
    regions = {r["id"] for r in data["regions"]}
    rings = {r["id"] for r in data["rings"]}
    grades = {g["id"] for g in data["grades"]}
    if set(ANGLES) != regions or set(RING_LABEL) != rings:
        problems.append("framework.json: regions or rings differ from the map layout in framework_site.py")
    for key in ("reviewed", "next_review"):
        if not ISO.match(data.get(key, "")):
            problems.append(f"framework.json: {key} must be a date like 2026-12-10")
    used, ids = set(), set()
    for c in data["cases"]:
        cid = c.get("id", "?")
        if cid in ids:
            problems.append(f"framework.json: duplicate case id {cid}")
        ids.add(cid)
        for field in ("name", "when", "date", "region", "ring", "grade", "line", "sources"):
            if not c.get(field):
                problems.append(f"framework.json case {cid}: missing {field}")
        if c.get("region") not in regions:
            problems.append(f"framework.json case {cid}: unknown region {c.get('region')!r}")
        if c.get("ring") not in rings:
            problems.append(f"framework.json case {cid}: unknown ring {c.get('ring')!r}")
        if c.get("grade") not in grades:
            problems.append(f"framework.json case {cid}: unknown evidence grade {c.get('grade')!r}")
        if not ISO.match(c.get("date", "")):
            problems.append(f"framework.json case {cid}: date must look like 2026-12-10")
        if any(x not in FBI_LETTERS for x in c.get("fbi", [])):
            problems.append(f"framework.json case {cid}: FBI letters must be F, B or I")
        if c.get("lens") not in (None, "CIA", "FBI", "both"):
            problems.append(f"framework.json case {cid}: lens must be CIA, FBI or both")
        if "tag2" in c and c["tag2"].get("region") not in regions:
            problems.append(f"framework.json case {cid}: second tag names an unknown region")
        if "bug" in c and c["bug"].get("side") not in ("attacker", "defender"):
            problems.append(f"framework.json case {cid}: bug side must be attacker or defender")
        for s in c.get("sources", []):
            used.add(s)
            if s not in index:
                problems.append(f"framework.json case {cid}: unknown source {s!r}")
    for t in data["timeline"]:
        if not ISO.match(t.get("date", "")):
            problems.append(f"framework.json timeline '{t.get('when')}': bad date")
        for c in t.get("cases", []):
            if c not in ids:
                problems.append(f"framework.json timeline '{t['when']}': unknown case {c!r}")
        for s in t.get("sources", []):
            used.add(s)
            if s not in index:
                problems.append(f"framework.json timeline '{t['when']}': unknown source {s!r}")
    for s in data["echoleak"]["sources"]:
        used.add(s)
        if s not in index:
            problems.append(f"framework.json echoleak: unknown source {s!r}")
    for st in data["echoleak"]["steps"]:
        if len(st["cia"]) != 3 or len(st["fbi"]) != 3:
            problems.append(f"framework.json echoleak step '{st['t']}': needs three CIA and three FBI states")
    for d in data["dials"]:
        if len(d["levels"]) != 3:
            problems.append(f"framework.json dial {d['id']}: needs three levels")
    for row in data["fbi_matrix"]["rows"]:
        if len(row["cells"]) != len(data["fbi_matrix"]["cols"]):
            problems.append(f"framework.json FBI matrix row {row['id']}: wrong number of cells")
    # Sources the pages cite in their own text, as [..](sources.md#id) links.
    pages = os.path.join(ROOT, "site", "pages", "framework")
    for name in sorted(os.listdir(pages)) if os.path.isdir(pages) else []:
        if not name.endswith(".md"):
            continue
        with open(os.path.join(pages, name), encoding="utf-8") as f:
            for s in re.findall(r"sources\.md#([a-z0-9-]+)", f.read()):
                used.add(s)
                if s not in index:
                    problems.append(f"framework/{name}: cites unknown source {s!r}")
    for s in index:
        if s not in used:
            problems.append(f"framework_sources.json: {s} is not cited anywhere; cite it or remove it")
    return problems


# ---------------------------------------------------------------------------------------------
# Small helpers

def numbered(data):
    """Cases in map order (region, then ring, then date) with their pin numbers."""
    ro = {r["id"]: i for i, r in enumerate(data["regions"])}
    io = {r["id"]: i for i, r in enumerate(data["rings"])}
    cases = sorted(data["cases"], key=lambda c: (ro[c["region"]], io[c["ring"]], c["date"]))
    return [(i + 1, c) for i, c in enumerate(cases)]


def cites(ids, src_page="sources.md"):
    if not ids:
        return ""
    links = ", ".join(f'<a href="{src_page}#{esc(i)}">{esc(i)}</a>' for i in ids)
    return f'<span class="cs-pqc-cite">Sources: {links}</span>'


def case_href(cid, here):
    return f"#case-{cid}" if here == "map" else f"map.md#case-{cid}"


def region_by_id(data):
    return {r["id"]: r for r in data["regions"]}


def ring_by_id(data):
    return {r["id"]: r for r in data["rings"]}


# ---------------------------------------------------------------------------------------------
# The map

def _pt(r, deg):
    a = math.radians(deg)
    return CX + r * math.cos(a), CY + r * math.sin(a)


def _sector(r0, r1, a0, a1):
    x0, y0 = _pt(r1, a0)
    x1, y1 = _pt(r1, a1)
    x2, y2 = _pt(r0, a1)
    x3, y3 = _pt(r0, a0)
    return (f"M{x0:.1f} {y0:.1f} A{r1} {r1} 0 0 1 {x1:.1f} {y1:.1f} "
            f"L{x2:.1f} {y2:.1f} A{r0} {r0} 0 0 0 {x3:.1f} {y3:.1f} Z")


def _label_half_angle(ring_index):
    """Half the angle that a ring's label takes up at the bottom of the map, in degrees."""
    text = list(RING_LABEL.values())[ring_index]
    r = (RADII[ring_index] + RADII[ring_index + 1]) / 2
    half = len(text) * 8.4 / 2 + 10 + PIN_R
    return math.degrees(half / r)


def pin_positions(n, region, ring_index):
    """Spread n pins along the middle of one cell, in one row or two."""
    a0, a1 = ANGLES[region]
    lo_r, hi_r = RADII[ring_index], RADII[ring_index + 1]
    mid = (lo_r + hi_r) / 2
    margin = math.degrees((PIN_R + 6) / mid)
    start, end = a0 + margin, a1 - margin
    # Keep the bottom of the map clear for the ring labels.
    if region == "climate":
        end = min(end, 90 - _label_half_angle(ring_index))
    if region == "wrong":
        start = max(start, 90 + _label_half_angle(ring_index))
    span = max(end - start, 1)
    per_row = max(1, int(math.radians(span) * mid // PIN_STEP))
    rows = 1 if n <= per_row else 2
    radii = [mid] if rows == 1 else [mid - 15, mid + 15]
    out = []
    left = n
    for k, r in enumerate(radii):
        m = left if k == rows - 1 else math.ceil(n / rows)
        left -= m
        step = math.degrees(PIN_STEP / r)
        width = step * (m - 1)
        first = (start + end) / 2 - width / 2
        off = (step / 2) if (rows == 2 and k == 1) else 0
        for j in range(m):
            out.append(_pt(r, first + off + j * step))
    return out


def map_svg(data, here="map", only_recent=False):
    regions = region_by_id(data)
    ring_ids = [r["id"] for r in data["rings"]]
    out = [f'<svg class="cs-fw-svg" viewBox="0 0 800 800" role="group" '
           f'aria-label="The AI risk map: four regions, who is driving the risk, and four rings, who is harmed first. Each numbered pin is a case.">']
    gap = 1.2
    for reg, (a0, a1) in ANGLES.items():
        for i in range(4):
            shade = "is-odd" if i % 2 else "is-even"
            out.append(f'<path class="fw-sec is-{reg} {shade}" data-region="{reg}" data-ring="{ring_ids[i]}" d="{_sector(RADII[i], RADII[i + 1], a0 + gap, a1 - gap)}"/>')
    out.append(f'<circle class="fw-core" cx="{CX}" cy="{CY}" r="{RADII[0] - 10}"/>')
    out.append(f'<text class="fw-core-t" x="{CX}" y="{CY + 8}" text-anchor="middle">AI</text>')
    for reg, (x, y, anchor) in LABEL_POS.items():
        out.append(f'<text class="fw-reg-t is-{reg}" x="{x}" y="{y}" text-anchor="{anchor}">{esc(regions[reg]["name"])}</text>')
    for i, rid in enumerate(ring_ids):
        r = (RADII[i] + RADII[i + 1]) / 2
        w = len(RING_LABEL[rid]) * 8.4 + 16
        out.append(f'<rect class="fw-ring-bg" x="{CX - w / 2:.1f}" y="{CY + r - 12:.1f}" width="{w:.1f}" height="22" rx="11"/>')
        out.append(f'<text class="fw-ring-t" x="{CX}" y="{CY + r + 4:.1f}" text-anchor="middle">{esc(RING_LABEL[rid])}</text>')
    cells = {}
    for n, c in numbered(data):
        if only_recent and not c.get("recent"):
            continue
        cells.setdefault((c["region"], c["ring"]), []).append((n, c))
    for (reg, ring), items in cells.items():
        pos = pin_positions(len(items), reg, ring_ids.index(ring))
        for (n, c), (x, y) in zip(items, pos):
            label = f'{n}. {c["name"]} ({regions[reg]["name"]}; {RING_LABEL[ring].lower()})'
            out.append(f'<a class="fw-pin is-{reg}" href="{case_href(c["id"], here)}" data-case="{esc(c["id"])}" '
                       f'data-region="{reg}" data-ring="{ring}" aria-label="{esc(label)}">'
                       f'<title>{esc(label)}</title><circle cx="{x:.1f}" cy="{y:.1f}" r="{PIN_R}"/>'
                       f'<text x="{x:.1f}" y="{y + 4.6:.1f}" text-anchor="middle">{n}</text></a>')
    out.append("</svg>")
    return "".join(out)


def map_figure(data, here="map", only_recent=False, caption=""):
    hint = '<p class="diagram-hint">Scroll sideways to see the whole map, or use the list below it.</p>'
    cap = f"<figcaption>{caption}</figcaption>" if caption else ""
    return (f'<figure class="diagram cs-fw-map">{map_svg(data, here, only_recent)}{cap}{hint}</figure>')


def case_card(n, c, data, here="map"):
    regions, rings = region_by_id(data), ring_by_id(data)
    grade = next(g for g in data["grades"] if g["id"] == c["grade"])
    tags = [f'<span class="cs-fw-chip is-{c["region"]}">{esc(regions[c["region"]]["name"])}</span>',
            f'<span class="cs-fw-chip">{esc(rings[c["ring"]]["name"])}</span>',
            f'<span class="cs-fw-grade is-{c["grade"]}" title="{esc(grade["d"])}">Evidence {c["grade"]}: {esc(grade["t"].lower())}</span>']
    if c.get("fbi"):
        tags.append(f'<span class="cs-fw-chip is-fbi">FBI: {esc(", ".join(FBI_NAMES[x] for x in c["fbi"]))}</span>')
    if c.get("lens") == "CIA":
        tags.append('<span class="cs-fw-chip is-fbi">Best seen through CIA</span>')
    if c.get("recent"):
        tags.append('<span class="cs-fw-chip is-recent">Autumn 2026</span>')
    body = [f'<li class="cs-fw-case is-{c["region"]}" id="case-{esc(c["id"])}" data-region="{c["region"]}" '
            f'data-ring="{c["ring"]}" data-grade="{c["grade"]}" data-recent="{1 if c.get("recent") else 0}">',
            f'<p class="cs-fw-case-head"><span class="cs-fw-num" aria-hidden="true">{n}</span>'
            f'<strong>{esc(c["name"])}</strong> <span class="cs-fw-when">{esc(c["when"])}</span></p>',
            f'<p class="cs-fw-tags">{"".join(tags)}</p>',
            f'<p class="cs-fw-line">{esc(c["line"])}</p>']
    if c.get("bug"):
        body.append(f'<p class="cs-fw-note"><strong>How AI was used:</strong> {esc(c["bug"]["how"])}.</p>')
    if c.get("tag2"):
        t = c["tag2"]
        body.append(f'<p class="cs-fw-note is-{t["region"]}"><strong>Second tag, {esc(regions[t["region"]]["name"].lower())}:</strong> {esc(t["text"])}</p>')
    foot = cites(c["sources"])
    if c.get("video"):
        foot += f' <span class="cs-pqc-cite">· In our video <a href="{esc(c["video"]["url"])}" rel="noopener">{esc(c["video"]["t"])}</a></span>'
    body.append(f'<p class="cs-fw-foot">{foot}</p></li>')
    return "".join(body)


def explorer(data):
    """The map, a place for the filters, and every case grouped by region."""
    groups = {}
    for n, c in numbered(data):
        groups.setdefault(c["region"], []).append((n, c))
    regs = esc(json.dumps([[r["id"], r["name"], r["short"], r["d"]] for r in data["regions"]], ensure_ascii=False))
    rngs = esc(json.dumps([[r["id"], r["name"], r["d"]] for r in data["rings"]], ensure_ascii=False))
    out = [f'<div class="cs-fw-explorer" id="fw-explorer" data-regions="{regs}" data-rings="{rngs}">', map_figure(data, "map"),
           '<div class="cs-fw-filters" hidden></div>',
           '<p class="cs-fw-showing" aria-live="polite"></p>']
    for r in data["regions"]:
        items = groups.get(r["id"], [])
        out.append(f'<div class="cs-fw-group" data-region="{r["id"]}">')
        out.append(f'<p class="cs-fw-group-t is-{r["id"]}">{esc(r["name"])} <span>{len(items)} cases</span></p>')
        out.append('<ol class="cs-fw-cases">' + "".join(case_card(n, c, data) for n, c in items) + "</ol></div>")
    out.append("</div>")
    return "\n".join(out)


def recent_map(data):
    n_recent = sum(1 for c in data["cases"] if c.get("recent"))
    cap = (f"The {n_recent} cases from August to December 2026 on the map. Each pin links to its case card "
           "on the map page; the numbers match.")
    return map_figure(data, "now", only_recent=True, caption=esc(cap))


def grid(data):
    """The map as a table: rings down the side, regions across the top."""
    regions = data["regions"]
    cells = {}
    for n, c in numbered(data):
        cells.setdefault((c["region"], c["ring"]), []).append((n, c))
    out = ['<table>', '<thead><tr><th>Who is harmed first</th>' +
           "".join(f"<th>{esc(r['name'])}</th>" for r in regions) + "</tr></thead>", "<tbody>"]
    for ring in data["rings"]:
        row = [f"<td><strong>{esc(ring['name'])}</strong></td>"]
        for r in regions:
            items = cells.get((r["id"], ring["id"]), [])
            if items:
                row.append("<td>" + "<br>".join(f'<a href="#case-{esc(c["id"])}">{n}. {esc(c["name"])}</a>' for n, c in items) + "</td>")
            else:
                row.append('<td class="is-none">No case yet</td>')
        out.append("<tr>" + "".join(row) + "</tr>")
    out.append("</tbody></table>")
    return "\n".join(out)


# ---------------------------------------------------------------------------------------------
# The "where things stand" page

def grades_table(data):
    recent = [(n, c) for n, c in numbered(data) if c.get("recent")]
    out = ['<table>', '<thead><tr><th>Grade</th><th>What it means</th><th>Cases from autumn 2026</th></tr></thead>', '<tbody>']
    for g in data["grades"]:
        items = [(n, c) for n, c in recent if c["grade"] == g["id"]]
        names = " · ".join(f'<a href="map.md#case-{esc(c["id"])}">{n}. {esc(c["name"])}</a>' for n, c in items) or "None"
        out.append(f'<tr><td><span class="cs-fw-grade is-{g["id"]}">{g["id"]}: {esc(g["t"].lower())}</span></td>'
                   f'<td>{esc(g["d"])}</td><td>{names}</td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def grades_key(data):
    return ('<ul class="cs-fw-key">' + "".join(
        f'<li><span class="cs-fw-grade is-{g["id"]}">{g["id"]}: {esc(g["t"].lower())}</span> {esc(g["d"])}</li>'
        for g in data["grades"]) + "</ul>")


def bugs_table(data):
    out = ['<table>', '<thead><tr><th>Case</th><th>Whose AI</th><th>How AI was used</th><th>Evidence</th></tr></thead>', '<tbody>']
    rows = [(n, c) for n, c in numbered(data) if c.get("bug")]
    rows.sort(key=lambda x: (x[1]["bug"]["side"] != "defender", x[1]["grade"], x[1]["date"]))
    for n, c in rows:
        side = "Defenders" if c["bug"]["side"] == "defender" else "Attackers"
        out.append(f'<tr><td><a href="map.md#case-{esc(c["id"])}">{n}. {esc(c["name"])}</a></td><td>{side}</td>'
                   f'<td>{esc(c["bug"]["how"])}</td><td><span class="cs-fw-grade is-{c["grade"]}">{c["grade"]}</span></td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def timeline(data):
    nums = {c["id"]: n for n, c in numbered(data)}
    names = {c["id"]: c["name"] for c in data["cases"]}
    out = ['<ol class="cs-tl cs-fw-tl">']
    for t in sorted(data["timeline"], key=lambda x: x["date"]):
        # Numbered circles point to the case cards on the map page (STYLE.md, numbered evidence).
        links = "".join(f'<a class="cs-obs" href="map.md#case-{esc(c)}" aria-label="Case {nums[c]}: {esc(names[c])}" '
                        f'title="Case {nums[c]}: {esc(names[c])}">{nums[c]}</a>' for c in t["cases"])
        text = esc(t["text"])
        text = text[:-1] + links + "." if text.endswith(".") else text + links
        out.append(f'<li><span class="cs-tl-when">{esc(t["when"])}</span><div class="cs-tl-body"><p>{text}</p>'
                   f'<p class="cs-tl-why">{cites(t["sources"])}</p></div></li>')
    out.append("</ol>")
    return "\n".join(out)


# ---------------------------------------------------------------------------------------------
# The CIA and FBI page

def fbi_matrix(data):
    m = data["fbi_matrix"]
    out = ['<table>', '<thead><tr><th>Letter</th>' + "".join(f"<th>{esc(c)}</th>" for c in m["cols"]) + "</tr></thead>", "<tbody>"]
    for row in m["rows"]:
        cells = "".join(f"<td><strong>{esc(t)}</strong><br>{esc(d)}</td>" for t, d in row["cells"])
        out.append(f'<tr><td><strong>{esc(row["name"])}</strong></td>{cells}</tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


FBI_STATE = {
    "F": {"": "Not involved yet", "warn": "An outsider's text is waiting to be read", "hit": "Reads the outsider's instructions"},
    "B": {"": "Not involved yet", "hit": "Follows the outsider's instructions"},
    "I": {"": "Not involved yet", "hit": "Data reaches the attacker"},
}


def echoleak(data):
    e = data["echoleak"]
    steps = e["steps"]
    out = ['<div class="cs-fw-stepper" id="fw-echoleak">', '<ol class="cs-fw-steps">']
    for i, st in enumerate(steps):
        fixed = st.get("fixed")
        cia = "".join(f'<li class="is-ok"><span class="cs-fw-mark" aria-hidden="true">✓</span><span>{esc(label)}: <strong>passes</strong></span></li>'
                      for label in e["cia"])
        fbi = []
        for k, letter in enumerate(FBI_LETTERS):
            state = st["fbi"][k]
            text = "This route is closed" if fixed else FBI_STATE[letter][state]
            cls = {"": "is-quiet", "warn": "is-warn", "hit": "is-hit"}[state] if not fixed else "is-ok"
            mark = {"is-quiet": "·", "is-warn": "!", "is-hit": "✗", "is-ok": "✓"}[cls]
            fbi.append(f'<li class="{cls}"><span class="cs-fw-mark" aria-hidden="true">{mark}</span><span>{FBI_NAMES[letter]}: <strong>{esc(text)}</strong></span></li>')
        lost = ('<p class="cs-fw-lost"><strong>Confidentiality lost.</strong> Data left the company, yet every usual check '
                'above passed: nobody read anything they were not allowed to, nothing was altered and the service stayed up.</p>'
                if st.get("lost") else "")
        out.append(f'<li class="cs-fw-step" data-step="{i + 1}"><p class="cs-fw-step-t">Step {i + 1} of {len(steps)}: '
                   f'<strong>{esc(st["t"])}</strong></p><p>{esc(st["d"])}</p><div class="cs-fw-status">'
                   f'<div><p class="cs-fw-col-t">The usual CIA checks</p><ul>{cia}</ul></div>'
                   f'<div><p class="cs-fw-col-t">Feed, Behaviour, Impact</p><ul>{"".join(fbi)}</ul></div></div>{lost}</li>')
    out.append("</ol>")
    out.append(f'<p class="cs-fw-foot">{cites(e["sources"])}</p></div>')
    return "\n".join(out)


def dials(data):
    payload = esc(json.dumps(data["dials"], ensure_ascii=False))
    rows = []
    for d in data["dials"]:
        for i, (level, control) in enumerate(d["levels"]):
            head = f'<td rowspan="3"><strong>{esc(d["name"])}</strong><br>{esc(d["q"])}</td>' if i == 0 else ""
            rows.append(f"<tr>{head}<td>{esc(level)}</td><td>{esc(control)}</td></tr>")
    table = ('<table><thead><tr><th>Dial</th><th>Setting</th><th>A control that turns it down</th></tr></thead><tbody>'
             + "".join(rows) + "</tbody></table>")
    return ('<div class="cs-fw-dials" id="fw-dials" data-dials="' + payload + '">'
            '<noscript><p>With JavaScript on, three sliders show how breadth, depth and time together set how far the damage can spread. '
            'The table below holds the same settings and controls.</p></noscript></div>\n'
            '<details class="note cs-figtable"><summary>The three dials as a table</summary>\n' + table + "\n</details>")


def flow():
    boxes = [
        ("Feed", "What it reads", "Emails, web pages, documents, tickets, tool descriptions and tool results.", "Outsiders write some of this."),
        ("Behaviour", "What it does with it", "Which tools it calls, with which arguments, and what it says.", "The model decides."),
        ("Impact", "How far the damage can spread", "How many systems (breadth), how much power in each (depth), for how long (time).", "Your accounts and settings decide."),
    ]
    out = ['<figure class="cs-fw-flow" aria-label="Feed leads to Behaviour, which leads to Impact">']
    for i, (name, q, what, who) in enumerate(boxes):
        if i:
            out.append('<span class="cs-fw-arrow" aria-hidden="true"></span>')
        out.append(f'<div class="cs-fw-flow-box"><p class="cs-fw-flow-name">{name}</p><p><strong>{q}.</strong> {what}</p>'
                   f'<p class="cs-fw-who">{who}</p></div>')
    out.append("</figure>")
    return "".join(out)


def lenses():
    rows = [
        ("map", "The AI risk map", "Any AI risk or headline", "Who is driving the risk, and who is harmed first?", "map.md"),
        ("fbi", "Feed, Behaviour, Impact", "Any AI system you run or depend on", "What can it read, what can it do, and how far can the damage spread?", "cia-fbi.md#fbi"),
        ("cia", "Confidentiality, integrity, availability", "Any system, AI or not", "Does the software around it keep data private, correct and available?", "cia-fbi.md#cia"),
    ]
    out = ['<figure class="cs-fw-lenses" aria-label="Three lenses, from widest to narrowest">']
    for k, name, scope, q, href in rows:
        out.append(f'<a class="cs-fw-lens is-{k}" href="{href}"><span class="cs-fw-lens-scope">{esc(scope)}</span>'
                   f'<strong>{esc(name)}</strong><span>{esc(q)}</span></a>')
    out.append("</figure>")
    return "".join(out)


def sources_html(sources):
    out = []
    for g in sources["groups"]:
        out.append(f"<h2>{esc(g['title'])}</h2>\n<ul class=\"cs-pqc-sources\">")
        for it in g["items"]:
            if it.get("links"):
                link = " " + ", ".join(f'<a href="{esc(l["url"])}" rel="noopener">{esc(l["text"])}</a>' for l in it["links"]) + "."
            else:
                link = f' <a href="{esc(it["url"])}" rel="noopener">Link</a>.' if it.get("url") else ""
            out.append(f'<li id="{esc(it["id"])}">{esc(it["cite"])}{link} <span class="cs-pqc-how">{esc(it["how"])}</span></li>')
        out.append("</ul>")
    return "\n".join(out)


def changes(data):
    rows = sorted(data["changes"], key=lambda c: c["date"], reverse=True)
    return "<ul>" + "".join(f"<li><strong>{esc(long_date(c['date']))}:</strong> {esc(c['text'])}</li>" for c in rows) + "</ul>"


def expand(text, rel):
    """Replace <!--fw:NAME--> markers in a page under framework/."""
    if "<!--fw:" not in text:
        return text, []
    data, sources, problems = load()
    table = {
        "explorer": lambda: explorer(data),
        "map-recent": lambda: recent_map(data),
        "grid": lambda: grid(data),
        "grades": lambda: grades_table(data),
        "grades-key": lambda: grades_key(data),
        "bugs": lambda: bugs_table(data),
        "timeline": lambda: timeline(data),
        "fbi-matrix": lambda: fbi_matrix(data),
        "echoleak": lambda: echoleak(data),
        "dials": lambda: dials(data),
        "flow": flow,
        "lenses": lenses,
        "sources": lambda: sources_html(sources),
        "changes": lambda: changes(data),
        "reviewed": lambda: long_date(data["reviewed"]),
        "next-review": lambda: long_date(data["next_review"]),
        "version": lambda: esc(data["version"]),
        "count-cases": lambda: str(len(data["cases"])),
        "count-recent": lambda: str(sum(1 for c in data["cases"] if c.get("recent"))),
    }

    def sub(m):
        name = m.group(1)
        if name in table:
            return table[name]()
        problems.append(f"{rel}: unknown marker fw:{name}")
        return m.group(0)

    return re.sub(r"<!--fw:([a-z0-9-]+)-->", sub, text), problems
