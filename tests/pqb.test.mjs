// Tests for the blockchain guide's address classifier and data. Run: node --test tests/pqb.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { classify } = require("../site/assets/javascripts/pqb-classify.js");
const guide = require("../site/assets/javascripts/pqb-guide.js");
const read = (f) => JSON.parse(readFileSync(new URL("../site/data/" + f, import.meta.url), "utf8"));
const data = read("pqb.json"), own = read("pqb_sources.json"), pqc = read("pqc_sources.json");

test("address kinds follow BIP 360's table", () => {
  assert.equal(classify("bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297").atRest, "yes");
  assert.equal(classify("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq").atRest, "no");
  assert.equal(classify("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa").name, "Legacy (P2PKH)");
  assert.equal(classify("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy").name, "Script hash (P2SH)");
  assert.equal(classify("bc1z" + "q".repeat(58)).atRest, "proposed");
});

test("Ethereum-style and Solana-style addresses are told apart", () => {
  assert.equal(classify("0x52908400098527886E0F7030069857D2E4169EE7").family, "Ethereum and EVM chains");
  const sol = classify("4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T");
  assert.equal(sol.family, "Solana and other Ed25519 chains");
  assert.equal(sol.atRest, "yes");
});

test("secrets are refused, never classified", () => {
  const phrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
  assert.equal(classify(phrase).kind, "secret");
  assert.equal(classify("0x" + "ab".repeat(32)).kind, "secret");
  assert.equal(classify("5HueCGU8rMjxEXxiPuD5BDku4MkFqeZyd4dZ1jvhTVqvbTLvyTJ").kind, "secret");
  assert.equal(classify("xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi").kind, "secret");
});

test("extended public keys are flagged as sensitive; rubbish is unknown", () => {
  assert.equal(classify("xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8").kind, "xpub");
  for (const junk of ["", "hello", "<script>alert(1)</script>", "bc1!", "0x123"]) assert.ok(["empty", "unknown"].includes(classify(junk).kind));
  assert.equal(classify(null).kind, "empty");
});

test("every source has a link, and every cited or shared id exists", () => {
  const items = own.groups.flatMap((g) => g.items);
  const pqcIds = new Set(pqc.groups.flatMap((g) => g.items.map((i) => i.id)));
  const ids = new Set(items.map((i) => i.id));
  assert.equal(ids.size, items.length, "duplicate id");
  for (const it of items) {
    const links = it.links ? it.links.map((l) => l.url) : [it.url];
    assert.ok(links.length && links.every((u) => typeof u === "string" && u.startsWith("https://")), it.id);
    assert.ok(!pqcIds.has(it.id), it.id + " is already a /pqc/ source");
    assert.ok(["primary", "secondary", "textbook", "reasoning"].includes(it.how), it.id);
  }
  for (const s of data.shared) { assert.ok(pqcIds.has(s), s); ids.add(s); }
  const rows = Object.values(data.tables).flatMap((t) => t.rows);
  const cited = [...data.meters, ...data.outputs, ...data.families, ...data.chains, ...rows].flatMap((r) => r.sources || []);
  for (const c of cited) assert.ok(ids.has(c), c);
});

test("TRON addresses are read as Ethereum-style accounts, not as Solana ones", () => {
  const r = classify("TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL");
  assert.equal(r.family, "TRON");
  assert.equal(r.atRest, "no");
});

test("the toy curve behaves like a group of 19 points", () => {
  assert.deepEqual(guide.mul(1), [5, 1]);
  assert.deepEqual(guide.mul(2), [6, 3]);
  assert.equal(guide.mul(19), null);                       // 19 times the generator is the point at infinity
  const seen = new Set();
  for (let k = 1; k <= 18; k++) { const p = guide.mul(k); assert.ok(guide.onCurve(p)); seen.add(p.join(",")); }
  assert.equal(seen.size, 18);                             // every key gives a different public key
  assert.deepEqual(guide.add(guide.mul(7), guide.mul(5)), guide.mul(12));
});

test("bits of security: square root and cube root of the group size", () => {
  assert.equal(guide.bits(256, "rho"), 128);
  assert.equal(Math.round(guide.bits(256, "cube")), 85);
  assert.equal(guide.bits(384, "cube"), 128);
});

test("every table row has one cell per column", () => {
  for (const [name, t] of Object.entries(data.tables)) for (const r of t.rows) assert.equal(r.c.length, t.cols.length, name);
});
