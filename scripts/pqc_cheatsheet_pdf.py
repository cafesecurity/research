"""Make the post-quantum cheat sheet PDF: one A4 landscape sheet, two sides.

    python3 scripts/pqc_cheatsheet_pdf.py [--browser PATH] [--html OUT.html]

Writes site/pages/pqc/pqc-cheat-sheet.pdf, which is committed: Cloudflare's build has no
browser. Run it whenever site/data/pqc_cheatsheet.json, the dated parts of pqc.json, this
script, scripts/pqc_cheatsheet.py or scripts/pqc_cheatsheet_print.css change;
scripts/check_cheatsheet_pdf.py (run on every pull request) fails if the PDF is out of date.

Needs Playwright with Chromium (site/requirements-check.txt), pypdf and segno
(scripts/requirements.txt). The PDF is tagged for screen readers and has a document outline.
It fails if any column overflows its page or the PDF is not exactly two pages.
"""
import argparse
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pqc_cheatsheet  # noqa: E402

ROOT = pqc_cheatsheet.ROOT
OUT = os.path.join(ROOT, "site", "pages", "pqc", "pqc-cheat-sheet.pdf")
FONTS = os.path.join(ROOT, "site", "assets", "fonts")


def qr_svg(url):
    import segno
    q = segno.make(url, error="m")
    return q.svg_inline(dark="#0E2A4E", light=None, border=0, scale=1, omitsize=True,
                        title="QR code: " + url)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--browser", default=os.environ.get("CHROME_PATH", ""),
                    help="a Chrome or Chromium executable; default: Playwright's own Chromium")
    ap.add_argument("--html", help="also write the print HTML here, for inspection")
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()

    sheet, _, _, problems = pqc_cheatsheet.load()
    if problems:
        print("\n".join(problems))
        return 1
    doc, problems = pqc_cheatsheet.print_html(qr_svg(sheet["url"]), "file://" + FONTS + "/")
    if args.html:
        with open(args.html, "w", encoding="utf-8") as f:
            f.write(doc)

    from playwright.sync_api import sync_playwright
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "sheet.html")
        raw = os.path.join(tmp, "sheet.pdf")
        with open(src, "w", encoding="utf-8") as f:
            f.write(doc)
        with sync_playwright() as p:
            launch = {"executable_path": args.browser} if args.browser else {}
            browser = p.chromium.launch(**launch)
            page = browser.new_page()
            page.goto("file://" + src)
            page.evaluate("document.fonts.ready")
            missing = page.evaluate("""() => ['400','600','700'].filter(w => !document.fonts.check(w + ' 8pt Plex'))""")
            if missing:
                print(f"fonts did not load: weights {missing}")
                return 1
            over = page.evaluate("""() => [...document.querySelectorAll('.cs-sheet-col')]
                .map((c, i) => ({i, over: c.scrollHeight - c.clientHeight, first: c.querySelector('h3')?.textContent}))
                .filter(c => c.over > 1)""")
            if over:
                for o in over:
                    print(f"column starting '{o['first']}' overflows by {o['over']} px")
                return 1
            page.pdf(path=raw, format="A4", landscape=True, print_background=True,
                     margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                     tagged=True, outline=True, prefer_css_page_size=True)
            browser.close()

        from pypdf import PdfReader, PdfWriter
        reader = PdfReader(raw)
        if len(reader.pages) != 2:
            print(f"the PDF has {len(reader.pages)} pages; it must have exactly 2")
            return 1
        writer = PdfWriter(clone_from=reader)
        writer.add_metadata({
            "/Title": sheet["title"],
            "/Author": "Café Security Research",
            "/Subject": "Post-quantum cryptography on one sheet: what changes, the new algorithms, "
                        "deadlines, first steps, sizes, settings and protocol status.",
            "/Keywords": "post-quantum cryptography, PQC, ML-KEM, ML-DSA, SLH-DSA, FN-DSA, cheat sheet",
            "/CSRInputs": pqc_cheatsheet.inputs_hash(),
        })
        with open(args.out, "wb") as f:
            writer.write(f)
    print(f"wrote {os.path.relpath(args.out, ROOT)} ({os.path.getsize(args.out) // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
