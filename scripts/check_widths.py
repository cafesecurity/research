#!/usr/bin/env python3
"""Check every page of the built site for content wider than the text column.

Run after `mkdocs build`:  python3 scripts/check_widths.py [_site] [--pages pq-blockchain/]
Needs Playwright for Python and a Chromium or Chrome (set BROWSER to its path if not bundled).

At phone, tablet and desktop widths it reports tables, diagrams, charts and similar blocks
that stick out past the right edge of the text column or scroll sideways. Code blocks are
left out: scrolling sideways is normal for code. So is a diagram on a phone that shows its
"scroll sideways" hint, as long as the diagram itself stays inside the column.
Exits 1 if anything is found.
"""
import asyncio, os, pathlib, socket, subprocess, sys, time
from playwright.async_api import async_playwright

WIDTHS = (390, 1024, 1280, 1440, 1920)
JS = r"""
() => {
  const col = document.querySelector('.md-content__inner');
  if (!col) return [];
  const right = col.getBoundingClientRect().right + 2;
  // A diagram may scroll sideways on purpose when it shows a visible "scroll" hint.
  const hintedScroll = e => {
    const h = e.matches('figure.diagram') && e.querySelector('.diagram-hint');
    return !!h && getComputedStyle(h).display !== 'none';
  };
  const sel = 'table, figure, .cs-tabs, .cs-chain, .cs-mk, .cs-sign, .cs-flow, .cs-cards, .cs-panels, .cs-eco, .cs-charts, .cs-fast, .track-grid';
  return Array.from(col.querySelectorAll(sel))
    .filter(e => e.offsetParent && !e.closest('[hidden]'))
    .filter(e => e.getBoundingClientRect().right > right ||
                 (e.scrollWidth > e.clientWidth + 8 && !hintedScroll(e)))
    .slice(0, 5)
    .map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ').slice(0, 2).join('.') +
         ' (right edge ' + Math.round(e.getBoundingClientRect().right) + ' of ' + Math.round(right) + ')');
}
"""


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


async def main(root, prefix):
    pages = sorted(p for p in pathlib.Path(root).rglob("index.html") if str(p.relative_to(root)).startswith(prefix))
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--directory", root],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    problems = 0
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            kw = {"executable_path": os.environ["BROWSER"]} if os.environ.get("BROWSER") else {}
            browser = await p.chromium.launch(**kw)
            for w in WIDTHS:
                page = await browser.new_page(viewport={"width": w, "height": 900})
                for f in pages:
                    rel = str(f.parent.relative_to(root)).replace("\\", "/")
                    url = f"http://127.0.0.1:{port}/" + ("" if rel == "." else rel + "/")
                    await page.goto(url, wait_until="load")
                    await page.wait_for_timeout(250)
                    for item in await page.evaluate(JS):
                        problems += 1
                        print(f"{w}px  /{'' if rel == '.' else rel + '/'}  {item}")
                await page.close()
            await browser.close()
    finally:
        srv.terminate()
    print(f"{problems} problem(s) on {len(pages)} page(s) at {', '.join(map(str, WIDTHS))} px.")
    return 1 if problems else 0


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    prefix = sys.argv[sys.argv.index("--pages") + 1] if "--pages" in sys.argv else ""
    if prefix in args:
        args.remove(prefix)
    sys.exit(asyncio.run(main(args[0] if args else "_site", prefix)))
