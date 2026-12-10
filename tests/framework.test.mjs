// Tests for the framework pages' data and scripts. Run: node --test tests/framework.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { matches, blastRadius, sizeWord } = require("../site/assets/javascripts/framework.js");
const data = JSON.parse(readFileSync(new URL("../site/data/framework.json", import.meta.url), "utf8"));
const sources = JSON.parse(readFileSync(new URL("../site/data/framework_sources.json", import.meta.url), "utf8"));
const ids = new Set(sources.groups.flatMap(g => g.items.map(i => i.id)));
const regions = new Set(data.regions.map(r => r.id)), rings = new Set(data.rings.map(r => r.id));
const grades = new Set(data.grades.map(g => g.id));

test("every case has a known region, ring and evidence grade, a date and known sources", () => {
  const seen = new Set();
  for (const c of data.cases) {
    assert.ok(!seen.has(c.id), `duplicate case ${c.id}`); seen.add(c.id);
    assert.ok(regions.has(c.region), `${c.id}: region`);
    assert.ok(rings.has(c.ring), `${c.id}: ring`);
    assert.ok(grades.has(c.grade), `${c.id}: grade`);
    assert.match(c.date, /^\d{4}-\d{2}-\d{2}$/, `${c.id}: date`);
    assert.ok(c.sources.length > 0, `${c.id}: no sources`);
    for (const s of c.sources) assert.ok(ids.has(s), `${c.id}: unknown source ${s}`);
    for (const l of c.fbi || []) assert.ok(["F", "B", "I"].includes(l), `${c.id}: FBI letter ${l}`);
  }
});

test("case ids follow the region they sit in, so a moved case gets a new id", () => {
  const prefix = { weapon: "w-", target: "t-", climate: "c-", wrong: "g-" };
  for (const c of data.cases) assert.ok(c.id.startsWith(prefix[c.region]), `${c.id} is in ${c.region}`);
});

test("recent cases fall between August and December 2026", () => {
  for (const c of data.cases.filter(c => c.recent)) assert.ok(c.date >= "2026-08-01" && c.date <= data.reviewed, c.id);
});

test("the timeline is in date order and links known cases and sources", () => {
  const caseIds = new Set(data.cases.map(c => c.id));
  const dates = data.timeline.map(t => t.date);
  assert.deepEqual(dates, [...dates].sort());
  for (const t of data.timeline) {
    for (const c of t.cases) assert.ok(caseIds.has(c), `${t.when}: ${c}`);
    for (const s of t.sources) assert.ok(ids.has(s), `${t.when}: ${s}`);
  }
});

test("government and critical-infrastructure attacks sit in the country ring (placement rule 4)", () => {
  for (const id of ["w-eu-commission", "w-dwp", "w-canada", "w-swiss", "w-fbi-psa"]) {
    assert.equal(data.cases.find(c => c.id === id).ring, "country", id);
  }
});

test("AI-found flaws: defenders' finds sit in the climate region, attackers' in the weapon region (rule 5)", () => {
  for (const c of data.cases.filter(c => c.bug)) {
    assert.equal(c.region, c.bug.side === "defender" ? "climate" : "weapon", c.id);
  }
});

test("each EchoLeak step keeps the usual CIA checks passing, and data is lost only once all three letters are hit", () => {
  for (const s of data.echoleak.steps) {
    assert.deepEqual(s.cia, ["ok", "ok", "ok"]);
    if (s.lost) assert.deepEqual(s.fbi, ["hit", "hit", "hit"]);
  }
  assert.equal(data.echoleak.steps.filter(s => s.lost).length, 1);
});

test("every source is used somewhere: by a case, the timeline, the step-through or a page", () => {
  const used = new Set([...data.cases.flatMap(c => c.sources), ...data.timeline.flatMap(t => t.sources), ...data.echoleak.sources]);
  const dir = new URL("../site/pages/framework/", import.meta.url);
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".md")) continue;
    for (const m of readFileSync(new URL(f, dir), "utf8").matchAll(/sources\.md#([a-z0-9-]+)/g)) used.add(m[1]);
  }
  for (const id of ids) assert.ok(used.has(id), `${id} is never cited`);
});

test("filters: an empty filter matches all, and each filter narrows", () => {
  const c = { region: "weapon", ring: "country", recent: true };
  assert.ok(matches(c, { region: "", ring: "", recent: false }));
  assert.ok(matches(c, { region: "weapon", ring: "", recent: false }));
  assert.ok(!matches(c, { region: "target", ring: "", recent: false }));
  assert.ok(!matches(c, { region: "", ring: "you", recent: false }));
  assert.ok(!matches({ ...c, recent: false }, { region: "", ring: "", recent: true }));
  const n = data.cases.filter(x => matches(x, { region: "weapon", ring: "country", recent: false })).length;
  assert.ok(n >= 5, "the country ring of AI as a weapon holds the autumn's government cases");
});

test("blast radius: grows with every dial, from the minimum at 1-1-1 to the maximum at 3-3-3", () => {
  assert.equal(blastRadius(1, 1, 1, 14, 92), 14);
  assert.equal(blastRadius(3, 3, 3, 14, 92), 92);
  for (const [a, b] of [[[1, 1, 1], [2, 1, 1]], [[2, 2, 2], [2, 2, 3]], [[1, 3, 3], [2, 3, 3]]]) {
    assert.ok(blastRadius(...a, 14, 92) < blastRadius(...b, 14, 92), `${a} < ${b}`);
  }
  assert.equal(sizeWord(1, 1, 1), "small");
  assert.equal(sizeWord(3, 3, 3), "very large");
});
