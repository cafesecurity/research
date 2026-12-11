"""Render the /proofs/ guide's generated parts from site/data/proofs.json and its Lean files.

build_site.py calls expand() on every page under site/pages/proofs/. Pages hold markers such as
<!--proofs:timeline--> which are replaced with static HTML, so the pages work without JavaScript
and each fact has one source of truth.

Markers:
  timeline, sources, reviewed, next-review, lean-version
  lean:NAME      the code of example NAME, cut from site/data/proofs/Examples.lean or Fails.lean
                 between "-- @example NAME" and "-- @end", so readers see exactly what the check compiles
  python:NAME    the Python function NAME from site/data/proofs/payments.py (the "production" code
                 that the differential test compares with Ledger.lean)
  output:NAME    one line of Lean's recorded output, from Examples.expected (checked against real
                 Lean output by scripts/check_lean_examples.py)

Sources in the timeline are written as {src:ID} tokens, which hooks/source_refs.py turns into
numbered circles. check() refuses unknown ids and sources that nothing cites.

Licence: MIT. Café Security Research.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "site", "data", "proofs.json")
SOURCES = os.path.join(ROOT, "site", "data", "proofs_sources.json")
LEAN_DIR = os.path.join(ROOT, "site", "data", "proofs")
LEAN_FILES = ("Examples.lean", "Fails.lean", "Ledger.lean")
EXPECTED = os.path.join(LEAN_DIR, "Examples.expected")
PAGES = os.path.join(ROOT, "site", "pages", "proofs")
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]
CHECKS = ("kernel", "statement", "read")
SRC = re.compile(r"\{src:([a-z0-9][a-z0-9-]{0,63})\}")
BLOCK = re.compile(r"^-- @example ([a-z0-9-]+)\n(.*?)^-- @end$", re.S | re.M)


def esc(s):
    return html.escape(str(s), quote=True)


def long_date(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{d} {MONTHS[m - 1]} {y}"


def lean_blocks():
    """NAME -> code, from the Lean files. A name used twice is an error."""
    blocks, problems = {}, []
    for name in LEAN_FILES:
        with open(os.path.join(LEAN_DIR, name), encoding="utf-8") as f:
            for m in BLOCK.finditer(f.read()):
                if m.group(1) in blocks:
                    problems.append(f"{name}: example {m.group(1)} is defined twice")
                blocks[m.group(1)] = m.group(2).rstrip("\n")
    return blocks, problems


def load():
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    with open(SOURCES, encoding="utf-8") as f:
        sources = json.load(f)
    return data, sources, check(data, sources)


def check(data, sources):
    problems = []
    ids = set()
    for g in sources["groups"]:
        for it in g["items"]:
            if it["id"] in ids:
                problems.append(f"proofs_sources.json: duplicate id {it['id']}")
            ids.add(it["id"])
            if it.get("how") not in ("primary", "secondary", "textbook"):
                problems.append(f"proofs_sources.json {it['id']}: how must be primary, secondary or textbook")
            if it.get("url") and not it["url"].startswith("https://"):
                problems.append(f"proofs_sources.json {it['id']}: links must be https")
    cited = set()
    for t in data["timeline"]:
        for field in ("date", "when", "title", "text", "checks", "sources"):
            if field not in t:
                problems.append(f"proofs.json timeline: an entry has no {field}")
        for c in t.get("checks", []):
            if c not in CHECKS:
                problems.append(f"proofs.json timeline {t.get('title')}: unknown check {c}")
        for s in t.get("sources", []):
            if s not in ids:
                problems.append(f"proofs.json timeline {t.get('title')}: unknown source {s}")
            cited.add(s)
    if os.path.isdir(PAGES):
        for name in sorted(os.listdir(PAGES)):
            if name.endswith(".md"):
                with open(os.path.join(PAGES, name), encoding="utf-8") as f:
                    cited.update(SRC.findall(f.read()))
    for s in sorted(ids - cited):
        problems.append(f"proofs_sources.json: {s} is not cited anywhere; cite it or remove it")
    return problems


def badges(checks, names):
    out = ['<ul class="cs-pf-checks">']
    for c in CHECKS:
        done = c in checks
        mark = "✓" if done else "–"
        state = "is-done" if done else "is-open"
        out.append(f'<li class="{state}"><span aria-hidden="true">{mark}</span> {esc(names[c])}'
                   f'<span class="cs-pf-sr">{": yes" if done else ": not yet"}</span></li>')
    out.append("</ul>")
    return "".join(out)


def timeline(data):
    names = data["check_names"]
    out = ['<ol class="cs-tl cs-pf-tl">']
    for t in sorted(data["timeline"], key=lambda x: x["date"]):
        refs = "".join(f"{{src:{s}}}" for s in t["sources"])
        text = esc(t["text"])
        text = text[:-1] + refs + "." if text.endswith(".") else text + refs
        out.append(f'<li><span class="cs-tl-when">{esc(t["when"])}</span><div class="cs-tl-body">'
                   f'<p><strong>{esc(t["title"])}</strong></p><p>{text}</p>{badges(t["checks"], names)}</div></li>')
    out.append("</ol>")
    return "\n".join(out)


def sources_html(sources):
    out = []
    for g in sources["groups"]:
        out.append(f"<h2>{esc(g['title'])}</h2>\n<ul class=\"cs-pqc-sources\">")
        for it in g["items"]:
            link = f' <a href="{esc(it["url"])}" rel="noopener">Link</a>.' if it.get("url") else ""
            out.append(f'<li id="{esc(it["id"])}">{esc(it["cite"])}{link} <span class="cs-pqc-how">{esc(it["how"])}</span></li>')
        out.append("</ul>")
    return "\n".join(out)


def expected_lines():
    with open(EXPECTED, encoding="utf-8") as f:
        return [l for l in f.read().splitlines() if l.strip()]


def python_function(name):
    """The source of a top-level function in payments.py, from its def line to the next blank-line gap."""
    with open(os.path.join(LEAN_DIR, "payments.py"), encoding="utf-8") as f:
        text = f.read()
    m = re.search(rf"^def {re.escape(name)}\(.*?(?=\n\n\n|\Z)", text, re.S | re.M)
    return m.group(0).rstrip() if m else None


def output_line(name):
    """The recorded output line that mentions the declaration NAME."""
    for line in expected_lines():
        if f"'{name}'" in line:
            return f'```text\n{line}\n```'
    return None


def expand(text, rel):
    """Replace <!--proofs:NAME--> markers in a page under proofs/."""
    if "<!--proofs:" not in text:
        return text, []
    data, sources, problems = load()
    blocks, more = lean_blocks()
    problems += more
    table = {
        "timeline": lambda: timeline(data),
        "sources": lambda: sources_html(sources),
        "reviewed": lambda: long_date(data["reviewed"]),
        "next-review": lambda: long_date(data["next_review"]),
        "lean-version": lambda: esc(data["lean_version"]),
    }

    def sub(m):
        name = m.group(1)
        if name.startswith("lean:"):
            key = name[5:]
            if key in blocks:
                return f"```lean\n{blocks[key]}\n```"
            problems.append(f"{rel}: no Lean example called {key}")
            return m.group(0)
        if name.startswith("python:"):
            code = python_function(name[7:])
            if code:
                return f"```python\n{code}\n```"
            problems.append(f"{rel}: no function {name[7:]} in payments.py")
            return m.group(0)
        if name.startswith("output:"):
            line = output_line(name[7:])
            if line:
                return line
            problems.append(f"{rel}: no recorded Lean output for {name[7:]}")
            return m.group(0)
        if name in table:
            return table[name]()
        problems.append(f"{rel}: unknown marker proofs:{name}")
        return m.group(0)

    return re.sub(r"<!--proofs:([a-z0-9:_-]+)-->", sub, text), problems
