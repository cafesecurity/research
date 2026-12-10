// Static checks on the clue cards script. Run: node --test tests/clue_cards.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("clue cards build the DOM without HTML strings and store nothing", () => {
  const js = readFileSync(new URL("../site/assets/javascripts/clue-cards.js", import.meta.url), "utf8");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(js));
  assert.ok(!/localStorage|sessionStorage|document\.cookie|fetch\(/.test(js));
  assert.match(js, /\^#obs-\\d\{1,3\}\$/);
  assert.match(js, /\^#src-\\d\{1,3\}\$/);
});

test("pages that cite with {src:...} name only sources we hold, and don't mix link styles", () => {
  const src = JSON.parse(readFileSync(new URL("../site/data/pqc_sources.json", import.meta.url), "utf8"));
  const pqb = JSON.parse(readFileSync(new URL("../site/data/pqb_sources.json", import.meta.url), "utf8"));
  const ids = new Set([...src.groups, ...pqb.groups].flatMap(g => (g.items || []).map(i => i.id)));
  const dir = new URL("../site/pages/pqc/", import.meta.url);
  let pages = 0;
  for (const name of readdirSync(dir).filter(n => n.endsWith(".md"))) {
    const md = readFileSync(new URL(name, dir), "utf8");
    assert.ok(!/\]\((\.\.\/pq-blockchain\/)?sources\.md#|href="(\.\.\/pq-blockchain\/)?sources\.md#/.test(md), `${name} still links to a sources page entry; use {src:...}`);
    const refs = [...md.matchAll(/\{src:([^}]*)\}/g)].map(m => m[1]);
    if (!refs.length) continue;
    pages++;
    refs.forEach(id => assert.ok(ids.has(id), `${name}: {src:${id}}`));
    assert.ok(!/\]\(sources\.md#|\/sources\/#/.test(md), `${name} mixes {src:...} with links to the sources page`);
  }
  assert.ok(pages >= 7);
});

test("the source hook escapes what it writes and emits only https links", () => {
  const py = readFileSync(new URL("../hooks/source_refs.py", import.meta.url), "utf8");
  assert.match(py, /html\.escape/);
  assert.match(py, /startswith\("https:\/\/"\)/);
  assert.match(py, /raise PluginError/);
});

test("every clue is numbered in order, cites sources and keeps quotations short", () => {
  const d = JSON.parse(readFileSync(new URL("../site/data/pqc.json", import.meta.url), "utf8"));
  const src = JSON.parse(readFileSync(new URL("../site/data/pqc_sources.json", import.meta.url), "utf8"));
  const ids = new Set(src.groups.flatMap(g => g.items.map(i => i.id)));
  d.clues.forEach((c, i) => {
    assert.equal(c.n, i + 1);
    assert.ok(c.sources.length && c.sources.every(s => ids.has(s)), `clue ${c.n}`);
    if (c.quote) assert.ok(c.quote.split(/\s+/).length < 15, `clue ${c.n} quote`);
  });
});
