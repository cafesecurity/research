// Tests for the post-quantum plan builder and demos. Run: node --test tests/pqc.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const plan = require("../site/assets/javascripts/pqc-plan.js");
const demos = require("../site/assets/javascripts/pqc-demos.js");
const data = JSON.parse(readFileSync(new URL("../site/data/pqc.json", import.meta.url), "utf8"));
const sources = JSON.parse(readFileSync(new URL("../site/data/pqc_sources.json", import.meta.url), "utf8"));

const steps = (p) => plan.buildPlan(p, data).steps.filter((s) => s.needed).map((s) => s.n);

test("roles select the steps the video gives them", () => {
  assert.deepEqual(steps({ roles: ["rent"] }), [2, 5, 6]);
  assert.deepEqual(steps({ roles: ["run"] }), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(steps({ roles: ["provide"] }), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(steps({ roles: ["rent", "provide"] }), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(steps({}), [1, 2, 3, 4, 5, 6, 7, 8], "no role: the full plan");
});

test("the two overrides make steps 5 and 7 urgent", () => {
  const p = plan.buildPlan({ roles: ["rent"], longSecret: true, longLived: true }, data);
  assert.deepEqual(p.steps.filter((s) => s.urgent).map((s) => s.n), [5, 7]);
  assert.deepEqual(p.steps.filter((s) => s.needed).map((s) => s.n), [2, 5, 6, 7], "step 7 is added for a renter with long-lived equipment");
  assert.deepEqual(plan.buildPlan({ roles: ["run"] }, data).steps.filter((s) => s.urgent), []);
});

test("Monday steps are two, five and six", () => {
  assert.deepEqual(plan.buildPlan({ roles: ["run"] }, data).monday, [2, 5, 6]);
});

test("who is making you: requirement beats supervisor beats contract beats guidance", () => {
  const level = (p) => plan.buildPlan(p, data).making.level;
  assert.equal(level({}), "guidance");
  assert.equal(level({ contract: true }), "contract");
  assert.equal(level({ contract: true, financial: true }), "supervisor");
  assert.equal(level({ regimes: ["sg"] }), "supervisor");
  assert.equal(level({ financial: true, regimes: ["us-fed"] }), "required");
  assert.equal(level({ regimes: ["uk", "eu"] }), "guidance");
});

test("dates follow the chosen regimes, sorted, with NIST as the backstop", () => {
  const ids = (p) => plan.buildPlan(p, data).dates.map((d) => d.id);
  assert.deepEqual(ids({}), ["windows-p256", "browsers-p256", "nist"]);
  assert.deepEqual(ids({ regimes: ["uk"] }), ["windows-p256", "browsers-p256", "uk", "nist"]);
  assert.deepEqual(ids({ regimes: ["us-nss"] }), ["us-nss", "windows-p256", "browsers-p256", "us-fed", "nist"]);
  const all = plan.buildPlan({ regimes: plan.REGIMES.map((r) => r.id) }, data).dates;
  assert.equal(all.length, data.deadlines.length, "every deadline in the data file is reachable");
  assert.deepEqual(all.map((d) => d.sort), all.map((d) => d.sort).slice().sort());
});

test("role-specific actions appear only for that role", () => {
  const text = (p) => JSON.stringify(plan.buildPlan(p, data).steps);
  assert.match(text({ roles: ["provide"] }), /products and services you sell/);
  assert.doesNotMatch(text({ roles: ["rent"] }), /products and services you sell/);
  assert.match(text({ roles: ["rent"] }), /provider's upgrade/);
  assert.match(text({ roles: ["provide"] }), /dated roadmap and an upgrade path/);
});

test("the board brief changes with the profile", () => {
  const brief = (p) => plan.buildPlan(p, data).brief;
  assert.match(brief({ roles: ["run"], longSecret: true, regimes: ["uk"], financial: true })[1], /beyond 2030, and we are switching on protection for that this year/);
  assert.match(brief({ roles: ["rent"] })[2], /suppliers' updates/);
  assert.match(brief({ roles: ["run"] })[2], /normal refresh cycles/);
  assert.equal(brief({}).length, 4);
});

test("hostile or malformed profiles are reduced to known values", () => {
  const p = plan.cleanProfile({ org: "<img src=x onerror=alert(1)>‮" + "x".repeat(500), owner: 7, regimes: ["uk", "__proto__", "nope"], roles: "run", financial: "yes", longSecret: 1 });
  assert.equal(p.org.length, 80);
  assert.ok(!p.org.includes("‮"));
  assert.equal(p.owner, "");
  assert.deepEqual(p.regimes, ["uk"]);
  assert.deepEqual(p.roles, []);
  assert.equal(p.financial, false);
  assert.equal(p.longSecret, false);
  for (const bad of [null, 5, "x", [], { regimes: { length: 3 } }]) assert.deepEqual(plan.cleanProfile(bad).regimes, []);
});

test("a profile survives the share link, and bad links are refused", () => {
  const p = { org: "Café Example Ltd", owner: "Ada", regimes: ["eu", "uk"], roles: ["rent", "run"], financial: true, contract: false, longSecret: true, longLived: false };
  const back = plan.decodeProfile(plan.encodeProfile(p));
  assert.deepEqual({ ...back, v: undefined }, { ...plan.cleanProfile(p), v: undefined });
  assert.equal(plan.decodeProfile("not base64 !!"), null);
  assert.equal(plan.decodeProfile("A".repeat(3000)), null);
  assert.deepEqual(plan.decodeProfile("e30").roles, [], '"{}" decodes to a blank profile');
  assert.equal(plan.decodeProfile("bm90IGpzb24"), null);
});

test("Markdown export carries the plan and escapes typed text", () => {
  const md = plan.toMarkdown(plan.buildPlan({ org: "A|B *C*", roles: ["rent"], longLived: true, regimes: ["au"] }, data), "2026-12-03");
  assert.match(md, /^# Post-quantum migration plan: A\\\|B \\\*C\\\*/);
  assert.match(md, /### 7\. Plan the slow part: signatures \(URGENT\)/);
  assert.match(md, /Not needed for our profile: steps 1, 3, 4, 8\./);
  assert.match(md, /Australia/);
  assert.match(md, /Which post-quantum algorithms will you support, and when\?/);
});

test("period finding matches the video's worked examples", () => {
  assert.deepEqual(demos.period(7, 15).cycle, [1, 7, 4, 13]);
  assert.deepEqual(demos.factorsFromPeriod(7, 15), { ok: true, r: 4, half: 4, factors: [3, 5] });
  assert.equal(demos.period(2, 221).r, 24);
  assert.deepEqual(demos.factorsFromPeriod(2, 221).factors, [13, 17]);
  assert.equal(demos.factorsFromPeriod(14, 15).ok, false, "an unlucky base is reported, not hidden");
  assert.equal(demos.period(3, 15), null);
  for (const n of [15, 21, 33, 35, 39, 51, 55, 65, 77, 85, 91, 221]) {
    for (let a = 2; a < n; a++) {
      const f = demos.factorsFromPeriod(a, n);
      if (f.ok) assert.equal(f.factors[0] * f.factors[1], n, `${a}, ${n}`);
    }
  }
});

test("Mosca's test", () => {
  assert.deepEqual(demos.mosca(10, 5, 10), { exposed: true, gap: 5, alreadyLate: false });
  assert.deepEqual(demos.mosca(3, 2, 10), { exposed: false, gap: -5, alreadyLate: false });
  assert.equal(demos.mosca(12, 1, 10).alreadyLate, true);
});

test("both bases describe the same lattice, and rounding fails only with the skewed one", () => {
  const det = (b) => b[0][0] * b[1][1] - b[0][1] * b[1][0];
  assert.equal(det(demos.TIDY), det(demos.SKEWED));
  // each skewed vector is an integer combination of the tidy ones
  for (const v of demos.SKEWED) {
    const c = demos.babai(demos.TIDY[0], demos.TIDY[1], v).coeffs;
    for (const x of c) assert.ok(Math.abs(x - Math.round(x)) < 1e-9);
  }
  let tidyOk = 0, skewOk = 0, n = 0;
  for (let x = -100; x <= 100; x += 7) for (let y = -80; y <= 80; y += 7) {
    const t = [x, y], best = demos.nearest(demos.TIDY[0], demos.TIDY[1], t).point;
    const same = (p) => Math.abs(p[0] - best[0]) < 1e-6 && Math.abs(p[1] - best[1]) < 1e-6;
    n++; if (same(demos.babai(demos.TIDY[0], demos.TIDY[1], t).point)) tidyOk++; if (same(demos.babai(demos.SKEWED[0], demos.SKEWED[1], t).point)) skewOk++;
  }
  assert.ok(tidyOk / n > 0.9, `tidy basis finds the nearest point nearly always (${tidyOk}/${n})`);
  assert.ok(skewOk / n < 0.3, `skewed basis usually fails (${skewOk}/${n})`);
});

test("sizes, packets and the hybrid", () => {
  const size = (list, id) => list.find((o) => o.id === id).bytes;
  assert.equal(size(demos.KEX, "x25519"), 32);
  assert.equal(size(demos.KEX, "mlkem768"), 1184);
  assert.equal(size(demos.KEX, "hybrid"), 1184 + 32);
  assert.equal(size(demos.SIG, "ed25519"), 64);
  assert.equal(size(demos.SIG, "mldsa44"), 2420);
  assert.equal(size(demos.SIG, "slh128s"), 7856);
  assert.equal(demos.packets(32), 1);
  assert.equal(demos.packets(1500), 1);
  assert.equal(demos.packets(2420), 2);
  assert.equal(demos.packets(7856), 6);
  assert.equal(demos.hybridSafe(false, false), true);
  assert.equal(demos.hybridSafe(true, false), true);
  assert.equal(demos.hybridSafe(false, true), true);
  assert.equal(demos.hybridSafe(true, true), false);
});

test("the data files are consistent", () => {
  const known = new Set(sources.groups.flatMap((g) => g.items.map((i) => i.id)));
  assert.equal(known.size, sources.groups.reduce((n, g) => n + g.items.length, 0), "no duplicate source ids");
  for (const m of data.meters) {
    assert.ok(m.zone >= 0 && m.zone <= 3);
    assert.match(m.reviewed, /^\d{4}-\d{2}-\d{2}$/);
    for (const s of m.sources) assert.ok(known.has(s), `${m.id} cites ${s}`);
  }
  for (const d of data.deadlines) for (const s of d.sources) assert.ok(known.has(s), `${d.id} cites ${s}`);
  const reachable = new Set(plan.REGIMES.flatMap((r) => r.deadlines).concat("nist", "windows-p256", "browsers-p256"));
  for (const d of data.deadlines) assert.ok(reachable.has(d.id), `${d.id} is offered by the plan builder`);
  for (const g of sources.groups) for (const i of g.items) if (i.url) assert.match(i.url, /^https:\/\//);
});

test("guidance crosswalk: sources known, regimes real, steps 1 to 8, text ends in a full stop", () => {
  const known = new Set(sources.groups.flatMap((g) => g.items.map((s) => s.id)));
  const regimes = new Set(plan.REGIMES.map((r) => r.id));
  assert.ok(data.guidance.length >= 4);
  for (const g of data.guidance) {
    assert.ok(known.has(g.source), `${g.id} cites ${g.source}`);
    for (const r of g.regimes) assert.ok(regimes.has(r), `${g.id} names regime ${r}`);
    for (const [n, text] of Object.entries(g.steps)) {
      assert.ok(Number(n) >= 1 && Number(n) <= 8, `${g.id} step ${n}`);
      assert.match(text, /\.$/);
    }
  }
});

test("plan lists the guidance for the chosen places, or all of it when none is chosen", () => {
  const slim = { deadlines: data.deadlines, guidance: data.guidance.map((g) => ({ id: g.id, name: g.name, regimes: g.regimes, steps: Object.keys(g.steps).map(Number).sort((a, b) => a - b) })) };
  assert.deepEqual(plan.buildPlan({ regimes: ["uk"], roles: ["run"] }, slim).follows.map((g) => g.id), ["ncsc"]);
  assert.deepEqual(plan.buildPlan({ regimes: ["us-fed", "au"], roles: ["run"] }, slim).follows.map((g) => g.id), ["nsa", "asd"]);
  assert.equal(plan.buildPlan({ regimes: [], roles: ["rent"] }, slim).follows.length, data.guidance.length);
  assert.equal(plan.buildPlan({ regimes: ["sg"], roles: ["run"] }, slim).follows.length, data.guidance.length);
  assert.match(plan.toMarkdown(plan.buildPlan({ regimes: ["uk"], roles: ["run"] }, slim), "3 December 2026"), /NCSC timelines \(steps 1, 3 to 8\)/);
  assert.equal(plan.stepList([1, 2, 4, 5, 6, 8]), "1, 2, 4 to 6, 8");
});

test("every source has a link: one https url, or a list of labelled https links", () => {
  for (const g of sources.groups) {
    for (const s of g.items) {
      const links = s.links ? s.links.map((l) => l.url) : [s.url];
      assert.ok(links.length > 0 && links.every((u) => typeof u === "string" && u.startsWith("https://")), `${s.id} needs a link`);
      if (s.links) for (const l of s.links) assert.ok(l.text && l.text.length > 0, `${s.id} link needs text`);
    }
  }
});
