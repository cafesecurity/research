"""MkDocs hook: source references as small numbered circles.

A page cites a source by writing {src:ID} straight after the words it supports, where ID is
an id in the guide's sources file. This hook numbers the sources in the order they first
appear on the page, replaces each token with a small numbered link, and adds a "Sources on
this page" list that the links point to. Each entry gives the citation, how we know it, a
link to the original and a link to the entry on the guide's full sources page.

Without JavaScript a circle jumps to its entry in the list. With it, clue-cards.js shows the
entry as a card on hover, focus or tap.

An id that the sources file doesn't have stops the build, so a page can't cite something we
don't hold. Everything written into the page is escaped, and only https links are emitted.

Licence: MIT. Café Security Research.
"""
import html
import json
import os
import posixpath
import re

from mkdocs.exceptions import PluginError

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "site", "data")
# Guide folder -> the sources it may cite, as (sources file, folder of the sources page that
# lists them), searched in order. The /pqc/ pages may also cite the blockchain guide's own
# sources; build_site.py already refuses an id that is in both files. A page outside these
# folders can't use {src:...}.
GUIDES = {
    "pqc/": [(os.path.join(DATA, "pqc_sources.json"), "pqc/"),
             (os.path.join(DATA, "pqb_sources.json"), "pq-blockchain/")],
    "proofs/": [(os.path.join(DATA, "proofs_sources.json"), "proofs/")],
}
TOKEN = re.compile(r"[ \t]*\{src:([a-z0-9][a-z0-9-]{0,63})\}")
# A run of circles written after a full stop moves in front of it, so generated lines that
# end "...is the default.{src:x}" follow the house rule (circle before the full stop).
AFTER_STOP = re.compile(r"\.((?:[ \t]*\{src:[a-z0-9][a-z0-9-]{0,63}\})+)")
MARK = "<!--page-sources-->"
_cache = {}


def _esc(text):
    return html.escape(str(text), quote=True)


def _index(guide):
    """id -> (item, folder of the sources page that lists it), for one guide."""
    if guide not in _cache:
        index = {}
        for path, folder in GUIDES[guide]:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            for g in data["groups"]:
                for it in g.get("items", []):
                    index.setdefault(it["id"], (it, folder))
        _cache[guide] = index
    return _cache[guide]


def _links(item, full):
    out = []
    pairs = [(l.get("text", "Open the source"), l.get("url", "")) for l in item.get("links", [])]
    if item.get("url"):
        pairs.append(("Open the source", item["url"]))
    for text, url in pairs:
        if url.startswith("https://"):
            out.append(f'<a href="{_esc(url)}" rel="noopener">{_esc(text)}</a>')
    out.append(f'<a href="{_esc(full)}">In the full list</a>')
    return " · ".join(out)


def on_page_markdown(markdown, page, **kwargs):
    if "{src:" not in markdown:
        return markdown
    src = page.file.src_uri
    guide = next((g for g in GUIDES if src.startswith(g)), None)
    if guide is None:
        raise PluginError(f"{src}: {{src:...}} is only available in {', '.join(GUIDES)}")
    index = _index(guide)
    order = []

    def ref(match):
        sid = match.group(1)
        if sid not in index:
            names = " or ".join(os.path.basename(path) for path, _ in GUIDES[guide])
            raise PluginError(f"{src}: {{src:{sid}}} is not in {names}")
        if sid not in order:
            order.append(sid)
        n = order.index(sid) + 1
        return f'<a class="cs-src" href="#src-{n}" aria-label="Source {n}">{n}</a>'

    body = TOKEN.sub(ref, AFTER_STOP.sub(lambda m: m.group(1) + ".", markdown))
    here = page.url or guide

    def sources_page(folder):
        return posixpath.relpath(folder + "sources", here) + "/"

    base = sources_page(guide)
    rows = []
    for n, sid in enumerate(order, 1):
        it, folder = index[sid]
        rows.append(
            f'<li id="src-{n}" class="cs-srcitem"><p>{_esc(it["cite"])} '
            f'<span class="cs-pqc-how">{_esc(it.get("how", ""))}</span></p>'
            f'<p class="cs-src-links">{_links(it, sources_page(folder) + "#" + sid)}</p></li>'
        )
    block = (
        "## Sources on this page { #page-sources }\n\n"
        '<p class="cs-src-intro">The numbered circles in the text point to these entries, in the order '
        f'they first appear. <a href="{_esc(base)}">All the sources for this guide</a> explains how '
        "each one is marked.</p>\n\n"
        '<ol class="cs-srclist">\n' + "\n".join(rows) + "\n</ol>\n"
    )
    if MARK in body:
        return body.replace(MARK, block, 1)
    return body.rstrip() + "\n\n" + block
