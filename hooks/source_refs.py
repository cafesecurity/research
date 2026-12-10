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
# Guide folder -> its sources file. A page outside these folders can't use {src:...}.
GUIDES = {"pqc/": os.path.join(ROOT, "site", "data", "pqc_sources.json")}
TOKEN = re.compile(r"[ \t]*\{src:([a-z0-9][a-z0-9-]{0,63})\}")
MARK = "<!--page-sources-->"
_cache = {}


def _esc(text):
    return html.escape(str(text), quote=True)


def _index(path):
    if path not in _cache:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        _cache[path] = {it["id"]: it for g in data["groups"] for it in g["items"]}
    return _cache[path]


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
    index = _index(GUIDES[guide])
    order = []

    def ref(match):
        sid = match.group(1)
        if sid not in index:
            raise PluginError(f"{src}: {{src:{sid}}} is not in {os.path.basename(GUIDES[guide])}")
        if sid not in order:
            order.append(sid)
        n = order.index(sid) + 1
        return f'<a class="cs-src" href="#src-{n}" aria-label="Source {n}">{n}</a>'

    body = TOKEN.sub(ref, markdown)
    base = posixpath.relpath(guide + "sources", page.url or guide) + "/"
    rows = []
    for n, sid in enumerate(order, 1):
        it = index[sid]
        rows.append(
            f'<li id="src-{n}" class="cs-srcitem"><p>{_esc(it["cite"])} '
            f'<span class="cs-pqc-how">{_esc(it.get("how", ""))}</span></p>'
            f'<p class="cs-src-links">{_links(it, base + "#" + sid)}</p></li>'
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
