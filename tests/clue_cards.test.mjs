// Static checks on the clue cards script. Run: node --test tests/clue_cards.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("clue cards build the DOM without HTML strings and store nothing", () => {
  const js = readFileSync(new URL("../site/assets/javascripts/clue-cards.js", import.meta.url), "utf8");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(js));
  assert.ok(!/localStorage|sessionStorage|document\.cookie|fetch\(/.test(js));
  assert.match(js, /\^#clue-\\d\{1,3\}\$/);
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
