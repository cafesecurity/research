#!/usr/bin/env python3
"""Check every page of the built site for text that can't be read, in light and dark mode.

Run after `mkdocs build`:  python3 scripts/check_contrast.py [_site] [--pages pqc/]
Needs Playwright for Python and a Chromium or Chrome (set BROWSER to its path if not bundled).

For each page and colour scheme it reports:
  - text whose contrast with what is behind it is below WCAG AA
    (4.5:1, or 3:1 for large text), allowing for opacity;
  - buttons whose outline or fill can't be told from the page (below 3:1);
  - tables with no visible outline.
Exits 1 if anything is found.
"""
import asyncio, os, socket, subprocess, sys, time, pathlib, json
from playwright.async_api import async_playwright

JS = r"""
() => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return [0,0,0,0];
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]; };
  const over = (top, bot) => { const a = top[3] + bot[3]*(1-top[3]); if (!a) return [0,0,0,0];
    return [0,1,2].map(i => (top[i]*top[3] + bot[i]*bot[3]*(1-top[3]))/a).concat([a]); };
  const lum = c => { const f = v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
    return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]); };
  const ratio = (a,b) => { const x=lum(a), y=lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const page = parse(getComputedStyle(document.body).backgroundColor);
  const pageBg = page[3] ? page : [255,255,255,1];
  const bgOf = el => { const stack=[]; for (let e=el; e && e.nodeType===1; e=e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor); if (c[3]) stack.push(c); if (c[3]>=1) break; }
    let b = pageBg; for (let i=stack.length-1;i>=0;i--) b = over(stack[i], b); return b; };
  const opac = el => { let o=1; for (let e=el; e && e.nodeType===1; e=e.parentElement) o*=parseFloat(getComputedStyle(e).opacity); return o; };
  const visible = el => { const r=el.getBoundingClientRect(); const s=getComputedStyle(el);
    return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='none' && !el.closest('[hidden],.md-sidebar--secondary .md-nav__link--passed,.md-search,.md-dialog'); };
  const tag = el => el.tagName.toLowerCase() + [...(el.classList||[])].map(c=>'.'+c).join('');
  const hex = c => '#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const where = el => { const h = el.closest('section,article,div[id],table,form')||el; return (h.id?('#'+h.id):h.tagName.toLowerCase()); };
  const out = [];
  for (const el of document.querySelectorAll('main *, header *, footer *')) {
    if (!visible(el)) continue;
    const own = [...el.childNodes].some(n => n.nodeType===3 && n.textContent.trim());
    const s = getComputedStyle(el);
    const o = opac(el);
    if (o < 0.01) continue;   // deliberately hidden until hover or scroll
    if (own) {
      const svg = el instanceof SVGElement;
      let fg = parse(svg ? s.fill : s.color); fg[3]*=o;
      const bg = bgOf(el); const shown = over(fg, bg); const r = ratio(shown, bg);
      const size = parseFloat(s.fontSize), bold = parseInt(s.fontWeight)>=700;
      const need = (size>=24 || (bold && size>=18.66)) ? 3 : 4.5;
      if (r < need - 0.05) out.push({kind:'text', ratio:+r.toFixed(2), need, text: el.textContent.trim().slice(0,60), where: where(el) + ' ' + tag(el) + ' ' + hex(fg) + ' on ' + hex(bg)});
    }
    if (el.matches('button, .md-button, input[type=button], input[type=submit]') && !el.matches('.md-code__button, .md-clipboard')) {
      const bg = bgOf(el.parentElement); const fill = parse(s.backgroundColor); const border = parse(s.borderTopColor);
      const bw = parseFloat(s.borderTopWidth);
      if (!fill[3] && !(bw > 0 && border[3])) continue;   // a text-only button: its text is checked above
      const edge = Math.max(fill[3] ? ratio(over(fill,bg), bg) : 1, bw>0 && border[3] ? ratio(over(border,bg), bg) : 1);
      if (edge < 3) out.push({kind:'button', ratio:+edge.toFixed(2), need:3, text: el.textContent.trim().slice(0,60), where: where(el) + ' ' + tag(el)});
    }
    if (el.tagName==='TABLE') {
      const bw = ['Top','Right','Bottom','Left'].map(k=>parseFloat(s['border'+k+'Width'])||0);
      const shadow = s.boxShadow && s.boxShadow!=='none';
      if (!bw.some(w=>w>0) && !shadow) out.push({kind:'table', ratio:0, need:0, text: (el.querySelector('th,td')||el).textContent.trim().slice(0,60), where: where(el) + ' ' + tag(el)});
    }
  }
  return out;
}
"""

def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p

async def main(root, prefix):
    pages = sorted(p for p in pathlib.Path(root).rglob("index.html") if str(p.relative_to(root)).startswith(prefix))
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--directory", root], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    problems = 0
    try:
        async with async_playwright() as pw:
            kw = {"executable_path": os.environ["BROWSER"]} if os.environ.get("BROWSER") else {}
            b = await pw.chromium.launch(**kw)
            for scheme in ("light", "dark"):
                ctx = await b.new_context(color_scheme=scheme, viewport={"width": 1280, "height": 900})
                page = await ctx.new_page()
                for p in pages:
                    url = f"http://127.0.0.1:{port}/" + str(p.relative_to(root).parent).replace(".", "") + "/"
                    url = url.replace("//", "/").replace("http:/", "http://")
                    await page.goto(url, wait_until="networkidle")
                    found = await page.evaluate(JS)
                    seen = set()
                    for f in found:
                        key = (f["kind"], f["where"], f["text"][:30])
                        if key in seen: continue
                        seen.add(key); problems += 1
                        print(f"{scheme:5} {url[len(f'http://127.0.0.1:{port}'):]:28} {f['kind']:6} {f['ratio']:>5} (needs {f['need']}) {f['where']}: {f['text']!r}")
                await ctx.close()
            await b.close()
    finally:
        srv.terminate()
    print(f"{problems} problem(s) on {len(pages)} page(s) in light and dark mode.")
    return 1 if problems else 0

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    prefix = sys.argv[sys.argv.index("--pages")+1] if "--pages" in sys.argv else ""
    if prefix: args = [a for a in args if a != prefix]
    sys.exit(asyncio.run(main(args[0] if args else "_site", prefix)))
