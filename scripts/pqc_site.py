"""Render the dated parts of the guide pages from the JSON under site/data/.

Two guides use this: /pqc/ (pqc.json, pqc_sources.json, markers <!--pqc:NAME-->) and
/pq-blockchain/ (pqb.json, pqb_sources.json, markers <!--pqb:NAME-->). The second guide can
cite sources from the first by the same id, so nothing is cited two ways (see GUIDES).


build_site.py calls expand() on every page under site/pages/pqc/ and write_data() once.
Pages hold markers such as <!--pqc:meters--> which are replaced with static HTML and SVG,
so the meters, deadlines and sources work without JavaScript and have one source of truth.

Markers: meters, meters-brief, deadlines, changes, reviewed, sources, figures (pqc only: deadlines,
figures, crosswalk, sheet-front, sheet-back; pqb only: outputs, families, audiences, chains).
"""
import html
import json
import math
import os
import re

import pqc_cheatsheet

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
        if "class" in t and not re.fullmatch(r"cs-pqb-[a-z]+", str(t["class"])):
            problems.append(f"pqb.json table class must look like cs-pqb-name: {t['class']}")
        for row in t["rows"]:
            cited += row.get("sources", [])
            if len(row["c"]) != len(t["cols"]):
                problems.append(f"pqb.json table row has {len(row['c'])} cells for {len(t['cols'])} columns: {row['c'][0]}")
            if "href" in row and not str(row["href"]).startswith("https://"):
                problems.append(f"pqb.json table row link must start with https://: {row['c'][0]}")
    v = data.get("visuals", {})
    for part in ("blocks", "txs"):
        for side in v.get(part, {}).values():
            cited += side.get("sources", [])
    cited += v.get("addr", {}).get("sources", []) + v.get("life", {}).get("sources", [])
    for c in data.get("landing", {}).get("charts", []):
        cited += c.get("sources", [])
    rows = {r["c"][0] for r in data.get("tables", {}).get("landscape", {}).get("rows", [])}
    eco = data.get("landing", {}).get("eco", {})
    for _, name in eco.get("threats", []):
        if name not in rows:
            problems.append(f"pqb.json threat '{name}' is not a row of the landscape table")
    named = {n for n, _ in eco.get("threats", [])}
    for z in eco.get("zones", []) + ([eco["base"]] if "base" in eco else []):
        for n in z["threats"]:
            if n not in named:
                problems.append(f"pqb.json zone '{z['t']}' pins unknown threat {n}")
    example = v.get("addr", {}).get("example", {})
    for r in v.get("addr", {}).get("routes", []):
        for step in r["steps"]:
            if step[3] not in example:
                problems.append(f"pqb.json address step '{step[0]}' names unknown value '{step[3]}'")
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
    extra = f' {esc(t["class"])}' if t.get("class") else ""
    out = [f'<table class="cs-pqc-deadlines cs-pqb-gen{extra}"><thead><tr>' + "".join(f"<th>{esc(c)}</th>" for c in t["cols"]) + "</tr></thead><tbody>"]
    for r in t["rows"]:
        cells = [esc(c) for c in r["c"]]
        cells[0] = f"<strong>{cells[0]}</strong>"
        if r.get("href"):
            # An optional outside link for the row's subject (the tools page names products).
            cells[0] = f'<a href="{esc(r["href"])}" rel="noopener">{cells[0]}</a>'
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


# ---- Diagrams for the first two pages of the blockchain guide (data in pqb.json "visuals")

KIND_TAG = {"secret": ("secret", "secret"), "curve": ("yes", "elliptic curve"), "hash": ("no", "hash"),
            "encoding": ("enc", "encoding only")}


def tabs(panels, key):
    """Panels that a script turns into tabs. Without a script every panel shows, under its own heading.
    panels: list of (id, label, html). Tab groups with the same key switch together."""
    out = [f'<div class="cs-tabs" data-key="{esc(key)}">']
    for pid, label, html in panels:
        out.append(f'<section class="cs-tab" data-tab="{esc(pid)}" data-label="{esc(label)}">'
                   f'<p class="cs-tab-title">{esc(label)}</p>{html}</section>')
    out.append("</div>")
    return "\n".join(out)


def sign_diagram(data):
    """Inputs on the left, the operation in the middle, the result on the right; stacks on a phone."""
    def box(item):
        sub = f'<span>{esc(item[2])}</span>' if item[2] else ""
        return f'<span class="cs-sign-box is-{esc(item[0])}"><strong>{esc(item[1])}</strong>{sub}</span>'
    out = ['<div class="cs-sign">']
    for row in data["visuals"]["sign"]:
        items = row["items"]
        k = next(i for i, it in enumerate(items) if it[0] == "fn")
        ins = [box(it) if it[0] != "op" else f'<span class="cs-sign-op" aria-hidden="true">{esc(it[1])}</span>' for it in items[:k]]
        fn = items[k]
        out.append(f'<div class="cs-sign-row"><p class="cs-sign-title">{esc(row["title"])}</p><div class="cs-sign-grid">'
                   f'<div class="cs-sign-in">{"".join(ins)}</div>'
                   f'<div class="cs-sign-fn"><span class="cs-sign-arrow" aria-hidden="true"></span><strong>{esc(fn[1])}</strong>{_tag(("yes", fn[2]))}</div>'
                   f'<div class="cs-sign-res">{"".join(box(it) for it in items[k + 1:])}</div></div></div>')
    out.append("</div>")
    return "\n".join(out)


def _fields(rows):
    out = ['<dl class="cs-blk-fields">']
    for name, size, desc, tag in rows:
        sz = f' <span class="cs-blk-size">{esc(size)}</span>' if size else ""
        out.append(f'<div class="cs-blk-field"><dt>{esc(name)}{sz}{_tag(tag)}</dt><dd>{esc(desc)}</dd></div>')
    out.append("</dl>")
    return "\n".join(out)


def blocks_diagram(data, prefix=""):
    v = data["visuals"]["blocks"]
    panels = []
    b = v["bitcoin"]
    html = [f'<div class="cs-blk"><p class="cs-blk-name">{esc(b["outer"])}</p>',
            f'<div class="cs-blk-part is-header"><p class="cs-blk-label">{esc(b["header"])}</p>{_fields(b["fields"])}</div>',
            f'<div class="cs-blk-part is-body"><p class="cs-blk-label">{esc(b["body"])}</p><ul class="cs-blk-list">']
    for text, tag in b["body_items"]:
        html.append(f"<li>{esc(text)}{_tag(tag)}</li>")
    html.append("</ul></div></div>")
    html.append('<ul class="cs-blk-notes">' + "".join(f"<li>{esc(n)}</li>" for n in b["notes"]) + "</ul>")
    html.append(cites(b["sources"], prefix))
    panels.append(("bitcoin", b["label"], "\n".join(html)))
    e = v["ethereum"]
    s = e["signature"]
    html = [f'<div class="cs-blk"><p class="cs-blk-name">{esc(e["outer"])}</p>',
            f'<div class="cs-blk-part is-header"><p class="cs-blk-label">{esc(e["header"])}</p>{_fields(e["fields"])}',
            f'<div class="cs-blk-part is-body"><p class="cs-blk-label">{esc(e["inner"])}</p>{_fields(e["inner_fields"])}</div></div>',
            f'<div class="cs-blk-part is-sig"><dl class="cs-blk-fields"><div class="cs-blk-field"><dt>{esc(s[0])}{_tag(s[2])}</dt><dd>{esc(s[1])}</dd></div></dl></div></div>']
    html.append('<ul class="cs-blk-notes">' + "".join(f"<li>{esc(n)}</li>" for n in e["notes"]) + "</ul>")
    html.append(cites(e["sources"], prefix))
    panels.append(("ethereum", e["label"], "\n".join(html)))
    return tabs(panels, "chain")


def addr_diagram(data, prefix=""):
    a = data["visuals"]["addr"]
    ex = a["example"]
    panels = []
    for r in a["routes"]:
        out = [f'<ol class="cs-addr" data-steps="1">']
        for title, kind, desc, key in r["steps"]:
            out.append(f'<li class="cs-addr-step is-{esc(kind)}"><p class="cs-addr-head"><strong>{esc(title)}</strong>{_tag(KIND_TAG[kind])}</p>'
                       f'<code class="cs-addr-val">{esc(ex[key])}</code><p class="cs-addr-desc">{esc(desc)}</p></li>')
        out.append("</ol>")
        panels.append((r["id"], r["label"], "\n".join(out)))
    return tabs(panels, "addr") + cites(a["sources"], prefix)


def tx_diagram(data, prefix=""):
    v = data["visuals"]["txs"]
    panels = []
    for key in ("bitcoin", "ethereum"):
        x = v[key]
        out = ['<div class="cs-txv">', '<ul class="cs-txv-legend">'
               '<li><span class="cs-txv-badge is-signed">Signed</span>Covered by the sender\'s signature: change it and the signature fails.</li>'
               f'<li><span class="cs-txv-badge is-id">In the {esc(x["id_name"].lower())}</span>{esc(x["id_how"])}</li>'
               '<li><span class="cs-txv-badge is-key">Elliptic curve</span>A signature or public key: what the threats in this guide aim at.</li></ul>',
               '<ul class="cs-txv-fields">']
        for name, desc, signed, in_id, curve in x["fields"]:
            badges = "".join([
                '<span class="cs-txv-badge is-signed">Signed</span>' if signed else '<span class="cs-txv-badge is-off">Not signed</span>',
                f'<span class="cs-txv-badge is-id">In the {esc(x["id_name"].lower())}</span>' if in_id else f'<span class="cs-txv-badge is-off">Not in the {esc(x["id_name"].lower())}</span>',
                '<span class="cs-txv-badge is-key">Elliptic curve</span>' if curve else ""])
            cls = " is-signed" if signed else ""
            cls += " is-key" if curve else ""
            out.append(f'<li class="cs-txv-field{cls}"><p class="cs-txv-name"><strong>{esc(name)}</strong></p><p class="cs-txv-badges">{badges}</p><p class="cs-txv-desc">{esc(desc)}</p></li>')
        for name, desc in x["outside"]:
            out.append(f'<li class="cs-txv-field is-outside"><p class="cs-txv-name"><strong>{esc(name)}</strong> <span class="cs-txv-out">not in the transaction</span></p><p class="cs-txv-desc">{esc(desc)}</p></li>')
        out.append("</ul>")
        out.append('<ul class="cs-blk-notes">' + "".join(f"<li>{esc(n)}</li>" for n in x["notes"]) + "</ul>")
        out.append(cites(x["sources"], prefix) + "</div>")
        panels.append((key, x["label"], "\n".join(out)))
    return tabs(panels, "chain")


def life_diagram(data, prefix=""):
    v = data["visuals"]["life"]
    panels = []
    for key, label in (("bitcoin", "Bitcoin"), ("ethereum", "Ethereum")):
        f = {"stepper": True, "steps": [{"t": f"{i}. {t}", "d": "", "detail": d} for i, (t, d) in enumerate(v[key], 1)]}
        tagmap = {"Sign": ["yes", "key on view"], "Include": ["amber", "work" if key == "bitcoin" else "BLS"],
                  "Confirm": ["amber", "work"], "Finalise": ["amber", "BLS votes"]}
        for s, (t, _) in zip(f["steps"], v[key]):
            if t in tagmap:
                s["tag"] = tagmap[t]
        data.setdefault("flows", {})["_life_" + key] = f
        panels.append((key, label, flow(data, "_life_" + key)))
    return tabs(panels, "chain") + cites(v["sources"], prefix)


def chain_demo(data):
    c = data["visuals"]["chain"]
    return (f'<div id="pqb-chain" class="cs-pqb-tool cs-chain" data-target="{esc(c["target"])}" '
            f"data-blocks='{esc(json.dumps(c['blocks']))}'><noscript>This demonstration needs JavaScript.</noscript></div>")


def merkle_demo(data):
    return (f"<div id=\"pqb-merkle\" class=\"cs-pqb-tool cs-merkle\" data-txs='{esc(json.dumps(data['visuals']['merkle']))}'>"
            "<noscript>This demonstration needs JavaScript.</noscript></div>")


# ---- Start page of the blockchain guide (data in pqb.json "landing")

def _md_href(href, prefix):
    """'threats.md#x' -> 'threats/#x' relative to the page (index pages sit one level up)."""
    page, _, frag = href.partition("#")
    url = prefix + (page[:-3] + "/" if page != "index.md" else "")
    if prefix == "":  # index.md: links are relative to /pq-blockchain/
        url = page[:-3] + "/"
    return url + ("#" + frag if frag else "")


def fast_track(data, prefix=""):
    out = ['<div class="cs-fast">']
    for c in data["landing"]["fast"]:
        meta = c["meta"].replace("<!--pqb:reviewed-->", long_date(data["reviewed"]))
        out.append(f'<a class="cs-fast-card" href="{esc(_md_href(c["href"], prefix))}"><strong>{esc(c["t"])}</strong>'
                   f'<span>{esc(c["d"])}</span><span class="cs-fast-meta">{esc(meta)}</span></a>')
    out.append("</div>")
    return "\n".join(out)


def _fmt(v, unit):
    if unit == "%":
        return f"{v:g}%"
    return f"${v:g} billion"


def chart(data, cid, prefix=""):
    c = next(x for x in data["landing"]["charts"] if x["id"] == cid)
    approx = set(c.get("approx", []))
    label = lambda name, v: ("about " if name in approx else "") + _fmt(v, c["unit"])
    out = [f'<figure class="cs-chart" id="chart-{esc(cid)}"><figcaption><strong>{esc(c["title"])}</strong>'
           f'<span>{esc(c["total"])}. Figures as of {esc(c["asof"])}.</span></figcaption>']
    if c["kind"] == "share":
        total = sum(p[1] for p in c["parts"])
        out.append('<div class="cs-part" role="img" aria-label="' + esc("; ".join(f"{n}: {label(n, v)}" for n, v, _ in c["parts"])) + '">')
        for name, v, k in c["parts"]:
            out.append(f'<span class="cs-part-seg is-{esc(k)}" style="flex-grow:{v / total * 100:.2f}" title="{esc(name)}: {esc(label(name, v))}"></span>')
        out.append('</div><ul class="cs-part-key">')
        for name, v, k in c["parts"]:
            out.append(f'<li><span class="cs-key-dot is-{esc(k)}" aria-hidden="true"></span>{esc(name)} <strong>{esc(label(name, v))}</strong></li>')
        out.append("</ul>")
    else:
        top = max(p[1] for p in c["parts"])
        out.append('<ul class="cs-hbars">')
        for name, v, k in c["parts"]:
            out.append(f'<li><span class="cs-hbar-name">{esc(name)}</span><span class="cs-hbar-track">'
                       f'<span class="cs-hbar is-{esc(k)}" style="width:{v / top * 100:.1f}%" title="{esc(name)}: {esc(label(name, v))}"></span></span>'
                       f'<span class="cs-hbar-val">{esc(label(name, v))}</span></li>')
        out.append("</ul>")
    out.append(cites(c["sources"], prefix) + "</figure>")
    return "\n".join(out)


def timeline(data, prefix=""):
    t = data["tables"]["history"]
    out = ['<ol class="cs-tl">']
    for r in t["rows"]:
        when, what, why = r["c"]
        out.append(f'<li><span class="cs-tl-when">{esc(when)}</span><div class="cs-tl-body"><p>{esc(what)}</p>'
                   f'<p class="cs-tl-why">{esc(why)} {cites(r.get("sources"), prefix)}</p></div></li>')
    out.append("</ol>")
    return "\n".join(out)


def threat_map(data, prefix=""):
    """An ecosystem diagram: four zones a payment passes through, resting on the cryptography,
    with a numbered pin where each kind of loss happens, and a key below."""
    eco = data["landing"]["eco"]
    rows = {r["c"][0]: r for r in data["tables"]["landscape"]["rows"]}
    kinds = {}
    for n, name in eco["threats"]:
        cov = rows[name]["c"][2]
        kinds[n] = "yes" if cov.startswith("Yes") else "no" if cov.startswith("No") else "part"

    def pins(ns):
        return "".join(f'<span class="cs-pin is-{kinds[n]}" aria-label="Threat {n}">{n}</span>' for n in ns)

    out = ['<figure class="cs-eco" aria-label="Where funds are lost: four zones resting on the cryptography">', '<ol class="cs-eco-zones">']
    for z in eco["zones"]:
        items = "".join(f"<li>{esc(i)}</li>" for i in z["items"])
        out.append(f'<li class="cs-eco-zone"><p class="cs-eco-head"><strong>{esc(z["t"])}</strong>{pins(z["threats"])}</p>'
                   f'<ul class="cs-eco-items">{items}</ul><p class="cs-eco-uses"><span aria-hidden="true">↓</span> {esc(z["uses"])}</p></li>')
    out.append("</ol>")
    b = eco["base"]
    items = " · ".join(esc(i) for i in b["items"])
    out.append(f'<div class="cs-eco-base"><p class="cs-eco-head"><strong>{esc(b["t"])}</strong>{pins(b["threats"])}'
               f'<span class="cs-layer-chip is-yes">The subject of this guide</span></p><p class="cs-eco-base-items">{items}</p>'
               f'<p class="cs-eco-base-d">{esc(b["d"])}</p></div>')
    out.append('<ol class="cs-eco-key">')
    for n, name in eco["threats"]:
        r = rows[name]
        _, what, covered = r["c"]
        chip = {"yes": "This guide", "no": "Not covered", "part": "Touched on"}[kinds[n]]
        out.append(f'<li><span class="cs-pin is-{kinds[n]}" aria-hidden="true">{n}</span><div><p><strong>{esc(name)}</strong> '
                   f'<span class="cs-layer-chip is-{kinds[n]}">{chip}</span></p><p class="cs-eco-what">{esc(what)} '
                   f'{cites(r.get("sources"), prefix)}</p></div></li>')
    out.append("</ol></figure>")
    return "\n".join(out)


def role_cards(data, prefix=""):
    out = ['<div class="cs-roles-grid cs-roles-links">']
    for a in data["audiences"]:
        out.append(f'<a class="cs-role" href="{prefix}plan/#{esc(a["id"])}"><span class="cs-role-name">{esc(a["name"])}</span>'
                   f'<span class="cs-role-who">{esc(a["who"])}</span></a>')
    out.append("</div>")
    return "\n".join(out)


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
        "fast": lambda: fast_track(data, prefix),
        "timeline": lambda: timeline(data, prefix),
        "threat-map": lambda: threat_map(data, prefix),
        "role-cards": lambda: role_cards(data, prefix),
        "sign": lambda: sign_diagram(data),
        "blocks": lambda: blocks_diagram(data, prefix),
        "addr": lambda: addr_diagram(data, prefix),
        "txs": lambda: tx_diagram(data, prefix),
        "life": lambda: life_diagram(data, prefix),
        "chain-demo": lambda: chain_demo(data),
        "merkle-demo": lambda: merkle_demo(data),
        "hash-demo": lambda: '<div id="pqb-hash" class="cs-pqb-tool cs-hashdemo"><noscript>This demonstration needs JavaScript.</noscript></div>',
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
            if kind == "chart":
                return chart(data, key, prefix)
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
    for k, c in enumerate(data.get("clues", []), 1):
        if c.get("n") != k:
            problems.append(f"clue {c.get('n')}: clues must be numbered 1, 2, 3 ... in order")
        if c.get("how") not in ("primary", "secondary", "textbook"):
            problems.append(f"clue {k}: how must be primary, secondary or textbook")
        if c.get("kind") not in CLUE_KINDS:
            problems.append(f"clue {k}: kind must be one of {', '.join(CLUE_KINDS)}")
        if c.get("quote") and len(c["quote"].split()) > 15:
            problems.append(f"clue {k}: quotations stay under 15 words")
        for s_ in c.get("sources", []):
            if s_ not in index:
                problems.append(f"clue {k} cites unknown source '{s_}'")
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


def refs(ids):
    """Source references for the /pqc/ pages, as {src:ID} tokens. hooks/source_refs.py turns
    each into a small numbered circle and lists the sources at the foot of the page."""
    return "".join("{src:" + esc(i) + "}" for i in ids or [])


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


def meters(data, brief=False, prefix="", circles=False):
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
            if circles:
                out.append(f'<p class="cs-pqc-meter-foot">Reviewed {esc(long_date(m["reviewed"]))}. Sources{refs(m.get("sources"))}</p>')
            else:
                out.append(f'<p class="cs-pqc-meter-foot">Reviewed {esc(long_date(m["reviewed"]))}. {cites(m.get("sources"), prefix)}</p>')
        out.append("</div>")
    out.append("</div>")
    return "\n".join(out)


def deadlines(data, prefix=""):
    rows = sorted(data["deadlines"], key=lambda d: d["sort"])
    out = ['<table class="cs-pqc-deadlines"><thead><tr><th>Who</th><th>When</th><th>What</th><th>Standing</th></tr></thead><tbody>']
    for d in rows:
        out.append(f'<tr id="deadline-{esc(d["id"])}"><td><strong>{esc(d["who"])}</strong></td><td>{esc(d["date"])}</td>'
                   f'<td>{esc(d["what"])}{refs(d.get("sources"))}</td><td>{esc(d["kind"].capitalize())}</td></tr>')
    out.append("</tbody></table>")
    return "\n".join(out)


def changes(data):
    rows = sorted(data["changes"], key=lambda c: c["date"], reverse=True)
    return "<ul>" + "".join(f"<li><strong>{esc(long_date(c['date']))}:</strong> {esc(c['text'])}</li>" for c in rows) + "</ul>"


def figures(data):
    f = data["figures"]
    est = "; ".join(f"{esc(e['label'])} ({esc(e['year'])}){refs(e.get('sources'))}" for e in f["rsa_estimates"])
    prog = "".join(f"<li><strong>{esc(s['name'])}:</strong> {esc(s['status'])}{refs(s.get('sources'))}</li>"
                   for s in f["standards_in_progress"])
    cf, lq = f["cloudflare_share"], f["logical_qubits"]
    return ("<ul>"
            f"<li><strong>Post-quantum key exchange on the web:</strong> {esc(cf['value'])} "
            f"({esc(cf['as_of'])}). {esc(cf['note'])}{refs(cf.get('sources'))}</li>"
            f"<li><strong>Physical qubits estimated to break RSA-2048:</strong> {est}. All on paper.</li>"
            f"<li><strong>Logical qubits that exist:</strong> {esc(lq['value'])}. {esc(lq['note'])}{refs(lq.get('sources'))}</li>"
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
        out.append(f'<th scope="col">{esc(g["name"])}{refs([g["source"]])}</th>')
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


# What kind of evidence an observation is, shown as a tag on each card so readers can tell
# statements on the record from reports passed on second-hand.
CLUE_KINDS = {"record": "On the record", "action": "Action", "relayed": "Relayed", "background": "Background"}


SOURCE_HREF = re.compile(r"sources/#([a-z0-9-]+)$")


def clues(data, prefix=""):
    """The numbered clues on /pqc/december-2026/. Each item has id obs-N, which the page's
    links point at; clue-cards.js shows the item as a card when a reader hovers over or taps a link."""
    out = ['<ol class="cs-clues-list">']
    for c in data.get("clues", []):
        srcs = refs(c.get("sources", []))
        # An "also" link to an entry on a sources page becomes a circle too; others stay links.
        also_src = [m.group(1) for _, href in c.get("also", []) if (m := SOURCE_HREF.search(href))]
        srcs += refs(also_src)
        also = ", ".join(f'<a href="{esc(href)}">{esc(text)}</a>' for text, href in c.get("also", [])
                         if not SOURCE_HREF.search(href))
        if also:
            srcs += f"; see also {also}"
        if c.get("quote"):
            q = (f'<blockquote class="cs-clue-quote"><p>"{esc(c["quote"])}"</p>'
                 f'<p class="cs-clue-who">{esc(c["who"])}</p></blockquote>')
        else:
            q = f'<p class="cs-clue-who">No short quotation; {esc(c["who"])}.</p>'
        kind = c.get("kind", "")
        tag = f'<span class="cs-clue-kind cs-kind-{esc(kind)}">{esc(CLUE_KINDS.get(kind, kind))}</span> '
        out.append(f'<li id="obs-{c["n"]}" class="cs-clue"><p>{tag}<strong>{esc(c["title"])}</strong> {esc(c["text"])}</p>{q}'
                   f'<p class="cs-clue-src">Sources{srcs} <span class="cs-pqc-how">{esc(c["how"])}</span></p></li>')
    out.append("</ol>")
    return "\n".join(out)


STEP_TITLES = [(1, "Own it"), (2, "Stop creating new exposure"), (3, "Find where your cryptography is"),
               (4, "Rank what you've found"), (5, "Take the quick wins"), (6, "Bring your vendors with you"),
               (7, "Plan the slow part: signatures"), (8, "Make it swappable, and measure")]


def sheet(side, prefix, problems):
    """One side of the cheat sheet (scripts/pqc_cheatsheet.py), with its problems added once."""
    out, probs = pqc_cheatsheet.render(side, web=True, prefix=prefix)
    problems.extend(p for p in probs if p not in problems)
    return out


def expand(text, rel):
    """Replace <!--pqc:NAME--> markers in a page under pqc/. rel is the page's site path."""
    if "<!--pqc:" not in text:
        return text, []
    data, sources, _, problems = load()
    prefix = "" if rel.endswith("index.md") else "../"
    table = {
        "meters": lambda: meters(data, False, prefix, circles=True),
        "meters-brief": lambda: meters(data, True, prefix, circles=True),
        "deadlines": lambda: deadlines(data, prefix),
        "changes": lambda: changes(data),
        "crosswalk": lambda: crosswalk(data, prefix),
        "figures": lambda: figures(data),
        "reviewed": lambda: long_date(data["reviewed"]),
        "sources": lambda: sources_html(sources),
        "clues": lambda: clues(data, prefix),
        "sheet-front": lambda: sheet("front", prefix, problems),
        "sheet-back": lambda: sheet("back", prefix, problems),
    }

    def sub(m):
        name = m.group(1)
        if name not in table:
            problems.append(f"{rel}: unknown marker pqc:{name}")
            return m.group(0)
        return table[name]()

    out = re.sub(r"<!--pqc:([a-z-]+)-->", sub, text)
    if "<!--pqc:clues-->" in text:
        have = {c["n"] for c in data.get("clues", [])}
        for n in sorted({int(x) for x in re.findall(r"\(#obs-(\d+)\)", text)} - have):
            problems.append(f"{rel}: links to observation {n}, which does not exist")
    return out, problems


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
