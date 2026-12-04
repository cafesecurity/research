"""Render the dated parts of the /pqc/ pages from site/data/pqc.json and pqc_sources.json.

build_site.py calls expand() on every page under site/pages/pqc/ and write_data() once.
Pages hold markers such as <!--pqc:meters--> which are replaced with static HTML and SVG,
so the meters, deadlines and sources work without JavaScript and have one source of truth.

Markers: meters, meters-brief, deadlines, changes, reviewed, sources, figures.
"""
import html
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "site", "data", "pqc.json")
SOURCES = os.path.join(ROOT, "site", "data", "pqc_sources.json")

# Fixed colours, the same in every video and page: teal, blue, amber, red.
ZONE_COLOURS = ["#1F8A8A", "#2F6FDB", "#B7791F", "#C8323C"]
# Text in a zone's colour uses the readable "ink" version for the current colour scheme (extra.css).
ZONE_INK = ["var(--cs-ink-teal)", "var(--cs-ink-blue)", "var(--cs-ink-amber)", "var(--cs-ink-red)"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]


def load():
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    with open(SOURCES, encoding="utf-8") as f:
        sources = json.load(f)
    index = {it["id"]: it for g in sources["groups"] for it in g["items"]}
    problems = []
    cited = []
    for m in data["meters"]:
        cited += m.get("sources", [])
        if not 0 <= m["zone"] <= 3:
            problems.append(f"meter {m['id']}: zone must be 0 to 3")
        if not 0 <= m.get("needle", 0.5) <= 1:
            problems.append(f"meter {m['id']}: needle must be 0 to 1")
    for d in data["deadlines"]:
        cited += d.get("sources", [])
    for s in cited:
        if s not in index:
            problems.append(f"pqc.json cites unknown source '{s}'")
    if len(index) != sum(len(g["items"]) for g in sources["groups"]):
        problems.append("pqc_sources.json has a duplicate id")
    return data, sources, index, problems


def esc(s):
    return html.escape(str(s), quote=True)


def long_date(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MONTHS[m - 1]} {y}"


def cites(ids, prefix=""):
    """Small numbered-free source links to the sources page."""
    if not ids:
        return ""
    links = ", ".join(f'<a href="{prefix}sources/#{esc(i)}">{esc(i)}</a>' for i in ids)
    return f'<span class="cs-pqc-cite">Sources: {links}</span>'


def gauge(zone, unverified=None, label="", within=0.5):
    """A half-dial with four fixed zones. zone 0..3; within (0..1) places the needle inside its zone."""
    cx, cy, r, w = 110, 108, 84, 22

    def pt(a, rad):
        return cx + rad * math.cos(math.radians(a)), cy - rad * math.sin(math.radians(a))

    parts = []
    for i, col in enumerate(ZONE_COLOURS):
        a0, a1 = 180 - i * 45 - 1.2, 180 - (i + 1) * 45 + 1.2
        x0, y0 = pt(a0, r)
        x1, y1 = pt(a1, r)
        parts.append(f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" fill="none" '
                     f'stroke="{col}" stroke-width="{w}" opacity="{1 if i == zone else 0.32}"/>')

    def needle(z, dashed, frac=0.5):
        a = 180 - (z + frac) * 45
        x, y = pt(a, r - 6)
        style = ' stroke-dasharray="5 5" opacity="0.75"' if dashed else ""
        return f'<line x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}" stroke="currentColor" stroke-width="4" stroke-linecap="round"{style}/>'

    if unverified is not None:
        parts.append(needle(unverified, True))
    parts.append(needle(zone, False, min(0.95, max(0.05, within))))
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="7" fill="currentColor"/>')
    return (f'<svg class="cs-pqc-gauge" viewBox="0 0 220 124" role="img" aria-label="{esc(label)}">'
            + "".join(parts) + "</svg>")


def meters(data, brief=False, prefix=""):
    zones = data["zones"]
    out = ['<div class="cs-pqc-meters">']
    for m in data["meters"]:
        if brief and m["id"] in ("mceliece", "sike"):
            continue
        z = m.get("label") or zones[m["zone"]]
        label = f"{m['name']}: {z}"
        out.append(f'<div class="cs-pqc-meter" id="meter-{esc(m["id"])}">')
        out.append(gauge(m["zone"], m.get("unverified"), label, m.get("needle", 0.5)))
        out.append(f'<p class="cs-pqc-zone" style="color:{ZONE_INK[m["zone"]]}">{esc(z)}</p>')
        out.append(f'<p class="cs-pqc-meter-name"><strong>{esc(m["name"])}</strong><br><span>{esc(m["detail"])}</span></p>')
        if not brief:
            out.append(f'<p class="cs-pqc-meter-text">{esc(m["summary"])}</p>')
            out.append(f'<p class="cs-pqc-meter-foot">Reviewed {esc(long_date(m["reviewed"]))}. {cites(m.get("sources"), prefix)}</p>')
        out.append("</div>")
    out.append("</div>")
    return "\n".join(out)


def deadlines(data, prefix=""):
    rows = sorted(data["deadlines"], key=lambda d: d["sort"])
    out = ['<table class="cs-pqc-deadlines"><thead><tr><th>Who</th><th>When</th><th>What</th><th>Standing</th></tr></thead><tbody>']
    for d in rows:
        out.append(f'<tr id="deadline-{esc(d["id"])}"><td><strong>{esc(d["who"])}</strong></td><td>{esc(d["date"])}</td>'
                   f'<td>{esc(d["what"])} {cites(d.get("sources"), prefix)}</td><td>{esc(d["kind"].capitalize())}</td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def changes(data):
    rows = sorted(data["changes"], key=lambda c: c["date"], reverse=True)
    return "<ul>" + "".join(f"<li><strong>{esc(long_date(c['date']))}:</strong> {esc(c['text'])}</li>" for c in rows) + "</ul>"


def figures(data):
    f = data["figures"]
    est = "; ".join(f"{e['label']} ({e['year']})" for e in f["rsa_estimates"])
    prog = "".join(f"<li><strong>{esc(s['name'])}:</strong> {esc(s['status'])}</li>" for s in f["standards_in_progress"])
    return ("<ul>"
            f"<li><strong>Post-quantum key exchange on the web:</strong> {esc(f['cloudflare_share']['value'])} "
            f"({esc(f['cloudflare_share']['as_of'])}). {esc(f['cloudflare_share']['note'])}</li>"
            f"<li><strong>Physical qubits estimated to break RSA-2048:</strong> {esc(est)}. All on paper.</li>"
            f"<li><strong>Logical qubits that exist:</strong> {esc(f['logical_qubits']['value'])}. {esc(f['logical_qubits']['note'])}</li>"
            f"{prog}</ul>")


def sources_html(sources):
    out = []
    for g in sources["groups"]:
        out.append(f"<h2>{esc(g['title'])}</h2>\n<ul class=\"cs-pqc-sources\">")
        for it in g["items"]:
            cite = esc(it["cite"])
            if it.get("links"):
                link = " " + ", ".join(f'<a href="{esc(l["url"])}" rel="noopener">{esc(l["text"])}</a>' for l in it["links"]) + "."
            else:
                link = f' <a href="{esc(it["url"])}" rel="noopener">Link</a>.' if it.get("url") else ""
            out.append(f'<li id="{esc(it["id"])}">{cite}{link} <span class="cs-pqc-how">{esc(it["how"])}</span></li>')
        out.append("</ul>")
    return "\n".join(out)


def crosswalk(data, prefix=""):
    """The eight steps against the official guidance. An empty cell is rendered as a dash."""
    gs = data.get("guidance", [])
    out = ['<div class="cs-pqc-crosswalk-wrap"><table class="cs-pqc-crosswalk">', "<thead><tr><th scope=\"col\">Step</th>"]
    for g in gs:
        out.append(f'<th scope="col"><a href="{prefix}sources/#{esc(g["source"])}">{esc(g["name"])}</a></th>')
    out.append("</tr></thead><tbody>")
    for n, title in STEP_TITLES:
        out.append(f'<tr><th scope="row">{n}. {esc(title)}</th>')
        for g in gs:
            cell = g["steps"].get(str(n))
            out.append(f"<td>{esc(cell)}</td>" if cell else '<td class="is-none"><span aria-label="Not addressed directly">&ndash;</span></td>')
        out.append("</tr>")
    out.append("</tbody></table></div>")
    out.append('<ul class="cs-pqc-crosswalk-notes">')
    for g in gs:
        out.append(f"<li><strong>{esc(g['full'])}.</strong> {esc(g['note'])}</li>")
    out.append("</ul>")
    return "\n".join(out)


STEP_TITLES = [(1, "Own it"), (2, "Stop creating new exposure"), (3, "Find where your cryptography is"),
               (4, "Rank what you've found"), (5, "Take the quick wins"), (6, "Bring your vendors with you"),
               (7, "Plan the slow part: signatures"), (8, "Make it swappable, and measure")]


def expand(text, rel):
    """Replace <!--pqc:NAME--> markers in a page under pqc/. rel is the page's site path."""
    if "<!--pqc:" not in text:
        return text, []
    data, sources, _, problems = load()
    prefix = "" if rel.endswith("index.md") else "../"
    table = {
        "meters": lambda: meters(data, False, prefix),
        "meters-brief": lambda: meters(data, True, prefix),
        "deadlines": lambda: deadlines(data, prefix),
        "changes": lambda: changes(data),
        "crosswalk": lambda: crosswalk(data, prefix),
        "figures": lambda: figures(data),
        "reviewed": lambda: long_date(data["reviewed"]),
        "sources": lambda: sources_html(sources),
    }

    def sub(m):
        name = m.group(1)
        if name not in table:
            problems.append(f"{rel}: unknown marker pqc:{name}")
            return m.group(0)
        return table[name]()

    return re.sub(r"<!--pqc:([a-z-]+)-->", sub, text), problems


def write_data(out_dir):
    """Write the data the plan builder needs as a script the page loads."""
    data, _, _, problems = load()
    slim = {"reviewed": data["reviewed"],
            "deadlines": [{k: d[k] for k in ("id", "who", "date", "sort", "what", "kind")} for d in data["deadlines"]],
            "guidance": [{"id": g["id"], "name": g["name"], "regimes": g["regimes"],
                          "steps": sorted(int(k) for k in g["steps"])} for g in data.get("guidance", [])]}
    path = os.path.join(out_dir, "assets", "javascripts", "pqc-data.js")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write("// Generated from site/data/pqc.json by scripts/pqc_site.py. Do not edit.\n"
                "window.CSR_PQC_DATA = " + json.dumps(slim, ensure_ascii=False) + ";\n")
    return problems
