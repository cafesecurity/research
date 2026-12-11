// Tests for the /proofs/ demos and data. Run: node --test tests/proofs.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const d = require("../site/assets/javascripts/proofs-demos.js");
const data = JSON.parse(readFileSync(new URL("../site/data/proofs.json", import.meta.url), "utf8"));
const sources = JSON.parse(readFileSync(new URL("../site/data/proofs_sources.json", import.meta.url), "utf8"));

const rule = (id) => d.RULES.find((r) => r.id === id);

test("there are eight cases, each different", () => {
  const cs = d.cases();
  assert.equal(cs.length, 8);
  assert.equal(new Set(cs.map((c) => JSON.stringify(c))).size, 8);
});

test("owner OR admin keeps the promise in every case (the Lean example)", () => {
  const r = d.checkRule(rule("owner-or-admin"));
  assert.equal(r.proved, true);
  assert.equal(r.rows.filter((x) => x.allowed).length, 6, "worked by hand: allowed unless neither owner nor admin");
});

test("a share link is a back door for someone with no role", () => {
  const r = d.checkRule(rule("plus-link"));
  assert.equal(r.proved, false);
  assert.deepEqual(r.counterexamples, [{ owner: false, admin: false, link: true }]);
});

test("admin AND link is stricter, so the promise still holds", () => {
  assert.equal(d.checkRule(rule("admin-and-link")).proved, true);
});

test("the typo lets in people with no role", () => {
  const r = d.checkRule(rule("not-owner"));
  assert.equal(r.proved, false);
  assert.deepEqual(r.counterexamples, [{ owner: false, admin: false, link: false }, { owner: false, admin: false, link: true }]);
});

test("which candidates meet which specification (worked by hand)", () => {
  assert.deepEqual(d.passing(["order"]), ["real", "delete", "first", "dedupe", "zeros"]);
  assert.deepEqual(d.passing(["order", "length"]), ["real", "zeros"]);
  assert.deepEqual(d.passing(["items"]), ["real", "same"]);
  assert.deepEqual(d.passing(["length"]), ["real", "zeros", "same"]);
  assert.deepEqual(d.passing(["order", "items"]), ["real"]);
  assert.deepEqual(d.passing(["order", "length", "items"]), ["real"]);
  assert.equal(d.passing([]).length, d.CANDIDATES.length);
});

test("the failure the page reports is a real counterexample", () => {
  const r = d.meets(d.CANDIDATES.find((c) => c.id === "dedupe"), ["order", "length"]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.input, [2, 2, 1]);
  assert.deepEqual(r.out, [1, 2]);
});

test("helpers agree with independent checks", () => {
  assert.equal(d.inOrder([0, 1, 1, 4]), true);
  assert.equal(d.inOrder([2, 1]), false);
  assert.equal(d.sameItems([3, 1, 3], [3, 3, 1]), true);
  assert.equal(d.sameItems([3, 1, 3], [3, 1, 1]), false);
});

test("the timeline cites only known sources, with known checks", () => {
  const ids = new Set(sources.groups.flatMap((g) => g.items.map((i) => i.id)));
  for (const t of data.timeline) {
    for (const s of t.sources) assert.ok(ids.has(s), `${t.title}: ${s}`);
    for (const c of t.checks) assert.ok(["kernel", "statement", "read"].includes(c), `${t.title}: ${c}`);
  }
});
