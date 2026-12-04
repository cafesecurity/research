"""Render the dated parts of the guide pages from the JSON under site/data/.

Two guides use this: /pqc/ (pqc.json, pqc_sources.json, markers <!--pqc:NAME-->) and
/pq-blockchain/ (pqb.json, pqb_sources.json, markers <!--pqb:NAME-->). The second guide can
cite sources from the first by the same id, so nothing is cited two ways (see GUIDES).


build_site.py calls expand() on every page under site/pages/pqc/ and write_data() once.
Pages hold markers such as <!--pqc:meters--> which are replaced with static HTML and SVG,
so the meters, deadlines and sources work without JavaScript and have one source of truth.

Markers: meters, meters-brief, deadlines, changes, reviewed, sources, figures (pqc only: deadlines,
figures, crosswalk; pqb only: outputs, families, audiences, chains).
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


# Each guide: the marker prefix, the folder its pages live in, its data file, its own sources file.
GUIDES = {
    "pqc": {"dir": "pqc/", "data": DATA, "sources": SOURCES},
    "pqb": {"dir": "pq-blockchain/", "data": os.path.join(ROOT, "site", "data", "pqb.json"),
            "sources": os.path.join(ROOT, "site", "data", "pqb_sources.json")},
}


def load_pqb():
    """The blockchain guide: its own sources plus the /pqc/ sources it names in "shared"."""
    g = GUIDES["pqb"]
    with open(g["data"], encoding="utf-8") as f:
        data = json.load(f)
    with open(g["sources"], encoding="utf-8") as f:
        own = json.load(f)
    with open(SOURCES, encoding="utf-8") as f:
        pqc = json.load(f)
    pqc_index = {it["id"]: it for grp in pqc["groups"] for it in grp["items"]}
    problems = []
    own_ids = [it["id"] for grp in own["groups"] for it in grp["items"]]
    if len(set(own_ids)) != len(own_ids):
        problems.append("pqb_sources.json has a duplicate id")
    for i in own_ids:
        if i in pqc_index:
            problems.append(f"pqb_sources.json repeats '{i}', which pqc_sources.json already has: list it under shared instead")
    shared = []
    for i in data.get("shared", []):
        if i in pqc_index:
            shared.append(pqc_index[i])
        else:
            problems.append(f"pqb.json shares unknown pqc source '{i}'")
    sources = {"groups": own["groups"] + ([{"title": "Shared with the post-quantum migration guide", "items": shared}] if shared else [])}
    index = {it["id"]: it for grp in sources["groups"] for it in grp["items"]}
    cited = []
    for m in data["meters"]:
        cited += m.get("sources", [])
        if not 0 <= m["zone"] <= 3:
            problems.append(f"pqb meter {m['id']}: zone must be 0 to 3")
    for key in ("outputs", "families", "audiences", "chains"):
        for row in data.get(key, []):
            cited += row.get("sources", [])
    for t in data.get("tables", {}).values():
        for row in t["rows"]:
            cited += row.get("sources", [])
            if len(row["c"]) != len(t["cols"]):
                problems.append(f"pqb.json table row has {len(row['c'])} cells for {len(t['cols'])} columns: {row['c'][0]}")
    for s in cited:
        if s not in index:
            problems.append(f"pqb.json cites unknown source '{s}'")
    return data, sources, index, problems


def label_cells(table_html, labels):
    """Give each body cell a data-label so the table can stack into cards on a phone (extra.css)."""
    head, _, body = table_html.partition("<tbody>")
    rows = body.split("<tr")
    out = [rows[0]]
    for r in rows[1:]:
        parts = r.split("<td")
        fixed = parts[0]
        for i, cell in enumerate(parts[1:]):
            fixed += f'<td data-label="{esc(labels[i])}"' + cell
        out.append(fixed)
    return head + "<tbody>" + "<tr".join(out)


def outputs(data, prefix=""):
    """Which kinds of address show their public key while coins sit still."""
    out = ['<table class="cs-pqc-deadlines cs-pqb-outputs"><thead><tr><th>Address starts</th><th>Kind</th>'
           '<th>Public key visible at rest?</th><th>What changes that</th></tr></thead><tbody>']
    for o in data["outputs"]:
        cls = {"yes": "is-yes", "no": "is-no", "proposed": "is-proposed"}[o["at_rest"]]
        out.append(f'<tr><td><code>{esc(o["prefix"])}</code></td><td><strong>{esc(o["name"])}</strong><br>{esc(o["family"])}</td>'
                   f'<td><span class="cs-pqb-flag {cls}">{esc(o["at_rest_label"])}</span></td>'
                   f'<td>{esc(o["note"])} {cites(o.get("sources"), prefix)}</td></tr>')
    out.append("</tbody></table>")
    return label_cells("\n".join(out), ['Address starts', 'Kind', 'Public key visible at rest?', 'What changes that'])


def families(data, prefix=""):
    out = ['<table class="cs-pqc-deadlines cs-pqb-families"><thead><tr><th>Family</th><th>Signs with</th>'
           '<th>When the public key shows</th><th>Chains</th></tr></thead><tbody>']
    for f in data["families"]:
        out.append(f'<tr id="family-{esc(f["id"])}"><td><strong>{esc(f["name"])}</strong></td><td>{esc(f["signs"])}</td>'
                   f'<td>{esc(f["exposure"])} {cites(f.get("sources"), prefix)}</td><td>{esc(f["chains"])}</td></tr>')
    out.append("</tbody></table>")
    return label_cells("\n".join(out), ['Family', 'Signs with', 'When the public key shows', 'Chains'])


def audiences(data, prefix=""):
    out = ['<table class="cs-pqc-deadlines cs-pqb-audiences"><thead><tr><th>If you are</th><th>You hold keys</th>'
           '<th>You can change the rules</th><th>Your main exposure</th></tr></thead><tbody>']
    for a in data["audiences"]:
        out.append(f'<tr id="role-{esc(a["id"])}"><td><strong><a href="{prefix}plan/#{esc(a["id"])}">{esc(a["name"])}</a></strong><br>{esc(a["who"])}</td>'
                   f'<td>{esc(a["keys"])}</td><td>{esc(a["rules"])}</td><td>{esc(a["exposure"])}</td></tr>')
    out.append("</tbody></table>")
    return label_cells("\n".join(out), ['If you are', 'You hold keys', 'You can change the rules', 'Your main exposure'])


def chains(data, prefix=""):
    read = {"primary": "Read in the original", "secondary": "From press reports", "mixed": "Part original, part press"}
    out = ['<table class="cs-pqc-deadlines cs-pqb-chains"><thead><tr><th>Chain</th><th>Accounts</th><th>Consensus</th>'
           '<th>Dates</th><th>Standing</th></tr></thead><tbody>']
    for c in data["chains"]:
        out.append(f'<tr id="chain-{esc(c["id"])}"><td><strong>{esc(c["name"])}</strong><br><span class="cs-pqc-how">{esc(read[c["read"]])}</span></td>'
                   f'<td>{esc(c["accounts"])}</td><td>{esc(c["consensus"])}</td><td>{esc(c["dates"])}</td>'
                   f'<td>{esc(c["standing"])} {cites(c.get("sources"), prefix)}</td></tr>')
    out.append("</tbody></table>")
    return label_cells("\n".join(out), ['Chain', 'Accounts', 'Consensus', 'Dates', 'Standing'])


def _tag(tag):
    if not tag:
        return ""
    kind, label = tag
    return f' <span class="cs-pqb-flag is-{esc(kind)}">{esc(label)}</span>'


def flow(data, name):
    """A row of steps with arrows; stacks on a phone. With "stepper", a script walks through it."""
    f = data["flows"][name]
    stepper = ' data-stepper="1"' if f.get("stepper") else ""
    out = [f'<ol class="cs-flow"{stepper}>']
    for s in f["steps"]:
        out.append(f'<li class="cs-fstep"><strong>{esc(s["t"])}</strong>{_tag(s.get("tag"))}<span>{esc(s["d"])}</span></li>')
    out.append("</ol>")
    if f.get("stepper"):
        out.append('<ol class="cs-flow-details">')
        for s in f["steps"]:
            out.append(f'<li><strong>{esc(s["t"])}.</strong> {esc(s["detail"])}</li>')
        out.append("</ol>")
    return "\n".join(out)


def cards(data, name):
    out = ['<div class="cs-cards">']
    for c in data["cards"][name]:
        out.append(f'<div class="cs-card"><strong>{esc(c["t"])}</strong>{_tag(c.get("tag"))}<span>{esc(c["d"])}</span></div>')
    out.append("</div>")
    return "\n".join(out)


def panels(data, name):
    out = ['<div class="cs-panels">']
    for p in data["panels"][name]:
        out.append(f'<div class="cs-panel"><p class="cs-panel-title">{esc(p["title"])}</p><dl>')
        for field, meaning, tag in p["rows"]:
            out.append(f'<dt>{esc(field)}{_tag(tag)}</dt><dd>{esc(meaning)}</dd>')
        out.append("</dl></div>")
    out.append("</div>")
    return "\n".join(out)


def gen_table(data, name, prefix=""):
    t = data["tables"][name]
    out = ['<table class="cs-pqc-deadlines cs-pqb-gen"><thead><tr>' + "".join(f"<th>{esc(c)}</th>" for c in t["cols"]) + "</tr></thead><tbody>"]
    for r in t["rows"]:
        cells = [esc(c) for c in r["c"]]
        cells[0] = f"<strong>{cells[0]}</strong>"
        if r.get("sources"):
            cells[-1] += " " + cites(r["sources"], prefix)
        out.append("<tr>" + "".join(f"<td>{c}</td>" for c in cells) + "</tr>")
    out.append("</tbody></table>")
    return label_cells("\n".join(out), t["cols"])


def role_picker(data):
    """Large buttons, one per role. Without a script each is a link to its section."""
    out = ['<nav id="pqb-roles" class="cs-roles" aria-label="Pick your role">',
           '<p class="cs-roles-label">Which describes you best? Pick one to see only your advice.</p>', '<div class="cs-roles-grid">']
    for a in data["audiences"]:
        out.append(f'<a class="cs-role" href="#{esc(a["id"])}" data-role="{esc(a["id"])}">'
                   f'<span class="cs-role-name">{esc(a["name"])}</span>'
                   f'<span class="cs-role-who">{esc(a["who"])}</span></a>')
    out.append("</div></nav>")
    return "\n".join(out)


def glance(data, role):
    """A short profile under a role's heading, from the same data as the start page's table."""
    a = next(x for x in data["audiences"] if x["id"] == role)
    rows = [("Keys you hold", a["keys"]), ("Can you change the rules?", a["rules"]), ("What exposes you", a["exposure"])]
    return ('<dl class="cs-glance">' + "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in rows) + "</dl>")


def expand_pqb(text, rel):
    """Replace <!--pqb:NAME--> markers in a page under pq-blockchain/."""
    if "<!--pqb:" not in text:
        return text, []
    data, sources, _, problems = load_pqb()
    prefix = "" if rel.endswith("index.md") else "../"
    table = {
        "meters": lambda: meters(data, False, prefix),
        "outputs": lambda: outputs(data, prefix),
        "families": lambda: families(data, prefix),
        "audiences": lambda: audiences(data, prefix),
        "chains": lambda: chains(data, prefix),
        "changes": lambda: changes(data),
        "reviewed": lambda: long_date(data["reviewed"]),
        "sources": lambda: sources_html(sources),
        "role-picker": lambda: role_picker(data),
    }

    def sub(m):
        name = m.group(1)
        if name in table:
            return table[name]()
        kind, _, key = name.partition("-")
        try:
            if kind == "flow":
                return flow(data, key)
            if kind == "cards":
                return cards(data, key)
            if kind == "panels":
                return panels(data, key)
            if kind == "table":
                return gen_table(data, key, prefix)
            if kind == "glance":
                return glance(data, key)
        except (KeyError, StopIteration):
            pass
        problems.append(f"{rel}: unknown marker pqb:{name}")
        return m.group(0)

    return re.sub(r"<!--pqb:([a-z0-9-]+)-->", sub, text), problems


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
