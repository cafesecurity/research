"""MkDocs hook: let wide tables stack as cards on phones.

Every table with three or more columns gets a `data-cards` attribute, and each body
cell gets a `data-label` holding its column heading, so the stylesheet can show one
labelled card per row below 45em. Narrow tables stay as tables. Labels are built from
our own headings, stripped of markup and escaped before they go into an attribute.

Licence: MIT. Café Security Research.
"""
import html
import re

TABLE = re.compile(r"<table>(.*?)</table>", re.S)
HEAD_CELL = re.compile(r"<th[^>]*>(.*?)</th>", re.S)
ROW = re.compile(r"<tr>(.*?)</tr>", re.S)
BODY_CELL = re.compile(r"<td(\s[^>]*)?>", re.S)
TAG = re.compile(r"<[^>]+>")
MIN_COLUMNS = 3


def _label(cell_html):
    text = html.unescape(TAG.sub("", cell_html)).strip()
    return html.escape(text, quote=True)


def _cards(match):
    inner = match.group(1)
    head, _, body = inner.partition("</thead>")
    labels = [_label(c) for c in HEAD_CELL.findall(head)]
    if len(labels) < MIN_COLUMNS or not body:
        return match.group(0)

    def row(m):
        cells = iter(labels)

        def cell(c):
            label = next(cells, "")
            attrs = c.group(1) or ""
            return f'<td{attrs} data-label="{label}">' if label else c.group(0)

        return "<tr>" + BODY_CELL.sub(cell, m.group(1)) + "</tr>"

    return f"<table data-cards>{head}</thead>{ROW.sub(row, body)}</table>"


def on_page_content(html_text, **kwargs):
    return TABLE.sub(_cards, html_text)
