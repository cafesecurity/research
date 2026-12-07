// Tests for the "Inside the algorithms" demos. Run: node --test tests/pqc-inside.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const require = createRequire(import.meta.url);
const d = require("../site/assets/javascripts/pqc-inside.js");

test("LWE: elimination finds the secret without errors and fails with them", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const clean = d.lweSample(d.rng(seed), false);
    const att = d.lweAttack(clean);
    if (!att) continue; // singular first block: the page tries the next seed
    assert.deepEqual(att.x, clean.s);
    assert.ok(att.res.every((r) => r === 0));
  }
  let failures = 0, tried = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const noisy = d.lweSample(d.rng(seed), true);
    assert.deepEqual(d.residuals(noisy.A, noisy.b, noisy.s, noisy.q), noisy.e, "the key holder sees exactly the errors");
    assert.ok(noisy.e.every((e) => Math.abs(e) <= 2));
    const att = d.lweAttack(noisy);
    if (!att) continue;
    tried++;
    if (att.res.slice(4).some((r) => Math.abs(r) > 2)) failures++;
  }
  assert.ok(failures / tried > 0.9, `attack exposed by large leftovers in ${failures} of ${tried}`);
  // the default example on the page
  const page = d.lweSample(d.rng(20261207), true), att = d.lweAttack(page);
  assert.ok(att && att.res.slice(4).some((r) => Math.abs(r) > 2));
});

test("solveMod solves square systems mod a prime", () => {
  const r = d.rng(99);
  for (let t = 0; t < 30; t++) {
    const M = [...Array(4)].map(() => [...Array(4)].map(() => Math.floor(r() * 97)));
    const v = [...Array(4)].map(() => Math.floor(r() * 97));
    const x = d.solveMod(M, v, 97);
    if (!x) continue;
    assert.deepEqual(M.map((row) => d.mod(row.reduce((a, m, j) => a + m * x[j], 0), 97)), v);
  }
});

test("negacyclic multiplication equals the matrix it stands for", () => {
  const r = d.rng(5);
  for (const [n, q] of [[8, 17], [16, 97], [256, 3329]]) {
    const a = [...Array(n)].map(() => Math.floor(r() * q)), x = [...Array(n)].map(() => Math.floor(r() * q));
    assert.deepEqual(d.matVec(d.negacyclicMatrix(a), x, q), d.negacyclicMul(a, x, q));
  }
  const X = [0, 1, 0, 0, 0, 0, 0, 0], X7 = [0, 0, 0, 0, 0, 0, 0, 1];
  assert.deepEqual(d.negacyclicMul(X, X7, 17), [16, 0, 0, 0, 0, 0, 0, 0], "X^8 = -1");
});

test("Compress and Decompress behave as FIPS 203 says", () => {
  for (const dd of [1, 4, 5, 10, 11]) {
    for (let y = 0; y < 1 << dd; y++) assert.equal(d.compress(d.decompress(y, dd), dd), y);
    const bound = Math.round(d.Q / (1 << (dd + 1)));
    for (let x = 0; x < d.Q; x++) assert.ok(Math.abs(d.centred(d.decompress(d.compress(x, dd), dd) - x, d.Q)) <= bound);
  }
  assert.equal(d.decompress(1, 1), 1665);
});

test("toy ML-KEM decrypts correctly at every real parameter set, and fails when the noise is turned up", () => {
  for (const set of ["512", "768", "1024"]) for (const seed of [1, 2, 3]) for (const squash of [false, true]) {
    const r = d.kemRound(seed, d.MLKEM[set], squash);
    assert.equal(r.wrong, 0, `${set} seed ${seed}`);
    assert.ok(r.maxNoise < 832);
  }
  const loud = Object.assign({}, d.MLKEM["512"], { eta1: 24, eta2: 24 });
  assert.ok([1, 2, 3].some((seed) => d.kemRound(seed, loud, true).wrong > 0));
});

test("rejection sampling hides the secret, at the advertised cost", () => {
  const a = d.abortDist(12, 4, 4, true), b = d.abortDist(12, 4, -4, true);
  assert.deepEqual(a.p, b.p);
  assert.equal(a.accept, 17 / 25);
  assert.equal(d.revealChance(12, 4, false), 8 / 25);
  assert.equal(d.revealChance(12, 4, true), 0);
  // ML-DSA-44 (FIPS 204 Table 1): z check over 1,024 coefficients, then the r0 check; compare 4.25 attempts.
  const q = 8380417, g1 = 2 ** 17, g2 = (q - 1) / 88, beta = 78;
  const pz = ((2 * (g1 - beta) - 1) / (2 * g1)) ** 1024, pr = ((2 * (g2 - beta) - 1) / (2 * g2)) ** 1024;
  assert.ok(Math.abs(pz - 0.54) < 0.01, `z check passes ${pz}`);
  assert.ok(Math.abs(1 / (pz * pr) - 4.25) < 0.1, `expected attempts ${1 / (pz * pr)}`);
});

test("SHA-256 matches Node's", () => {
  for (const len of [0, 1, 55, 56, 63, 64, 65, 119, 1000]) {
    const buf = new Uint8Array(len).map((_, i) => (i * 31 + 7) & 255);
    assert.equal(d.hex(d.sha256(buf)), createHash("sha256").update(buf).digest("hex"));
  }
  assert.equal(d.hex(d.sha256(d.utf8("Pay Alice £10"))), createHash("sha256").update("Pay Alice £10").digest("hex"));
});

test("Winternitz: the checksum always blocks a forgery from different digits", () => {
  const digits = (m) => { const csum = m.reduce((a, x) => a + 15 - x, 0); return m.concat([csum >> 4, csum & 15]); };
  const r = d.rng(42);
  for (let t = 0; t < 6; t++) {
    const m1 = [0, 1, 2, 3].map(() => Math.floor(r() * 16)), s1 = digits(m1);
    for (let v = 0; v < 65536; v++) {
      const m2 = [v >> 12, (v >> 8) & 15, (v >> 4) & 15, v & 15];
      if (m2.every((x, i) => x === m1[i])) continue;
      assert.ok(d.forgeable(s1, digits(m2)).includes(false));
    }
  }
  const w = d.wotsDigits("Pay Alice £10");
  assert.equal(w.all.length, 6);
  assert.equal(w.csum, w.msg.reduce((a, x) => a + 15 - x, 0));
});
