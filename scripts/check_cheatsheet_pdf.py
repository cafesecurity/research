"""Check the committed cheat sheet PDF against the data it is made from.

    python3 scripts/check_cheatsheet_pdf.py

Fails if site/pages/pqc/pqc-cheat-sheet.pdf is out of date (its recorded input fingerprint no
longer matches site/data/pqc_cheatsheet.json, the dated parts of pqc.json, the renderer or the
print stylesheet), or if it is not two A4 landscape pages, has a font that isn't embedded, or
lacks its title, author, language or tags. The fix for an out-of-date PDF is to run
scripts/pqc_cheatsheet_pdf.py and commit the result. Needs pypdf (site/requirements-check.txt).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pqc_cheatsheet  # noqa: E402

PDF = os.path.join(pqc_cheatsheet.ROOT, "site", "pages", "pqc", "pqc-cheat-sheet.pdf")


def fonts(reader):
    out = {}
    for page in reader.pages:
        for f in (page["/Resources"].get("/Font") or {}).values():
            f = f.get_object()
            desc = f.get("/FontDescriptor")
            if desc is None and "/DescendantFonts" in f:
                desc = f["/DescendantFonts"][0].get_object().get("/FontDescriptor")
            desc = desc.get_object() if desc is not None else {}
            out[str(f.get("/BaseFont"))] = any(k in desc for k in ("/FontFile", "/FontFile2", "/FontFile3"))
    return out


def main():
    from pypdf import PdfReader
    problems = []
    _, _, _, data_problems = pqc_cheatsheet.load()
    problems += data_problems
    if not os.path.exists(PDF):
        print(f"missing {os.path.relpath(PDF, pqc_cheatsheet.ROOT)}: run scripts/pqc_cheatsheet_pdf.py")
        return 1
    r = PdfReader(PDF)
    meta = r.metadata or {}
    if meta.get("/CSRInputs") != pqc_cheatsheet.inputs_hash():
        problems.append("the cheat sheet PDF is out of date: run scripts/pqc_cheatsheet_pdf.py and commit the PDF")
    if len(r.pages) != 2:
        problems.append(f"the PDF has {len(r.pages)} pages; it must have 2")
    for n, page in enumerate(r.pages, 1):
        w, h = float(page.mediabox.width), float(page.mediabox.height)
        if abs(w - 841.9) > 2 or abs(h - 595.3) > 2:
            problems.append(f"page {n} is {w:.0f} x {h:.0f} pt, not A4 landscape")
    for name, embedded in fonts(r).items():
        if not embedded:
            problems.append(f"font {name} is not embedded")
    for key in ("/Title", "/Author"):
        if not meta.get(key):
            problems.append(f"the PDF has no {key[1:].lower()}")
    root = r.trailer["/Root"]
    if "/StructTreeRoot" not in root:
        problems.append("the PDF is not tagged for screen readers")
    if root.get("/Lang") != "en-GB":
        problems.append("the PDF's language is not set to en-GB")
    for p in problems:
        print(p)
    if not problems:
        print("cheat sheet PDF: up to date, 2 A4 pages, fonts embedded, tagged")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
