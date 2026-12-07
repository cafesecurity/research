// Post-quantum algorithms from the inside: interactive demos (research.cafesecurity.com/pqc/inside/).
// Each demo mounts on <div class="cs-pqc-demo" data-demo="NAME">. Everything is computed in the page with
// real arithmetic; nothing is sent anywhere. The arithmetic is exported for tests (tests/pqc-inside.test.mjs).
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  // ---------- shared arithmetic ----------
  function mod(a, q) { var r = a % q; return r < 0 ? r + q : r + 0; } // + 0 turns -0 into 0
  // The representative of a mod q closest to zero, in (-q/2, q/2].
  function centred(a, q) { var r = mod(a, q); return r > q / 2 ? r - q : r; }
  // A small seeded generator (mulberry32), so a worked example can be reproduced and tested.
  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t = (t + 0x6D2B79F5) >>> 0;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function uniform(rand, q) { return Math.floor(rand() * q); }
  // Centred binomial distribution with parameter eta, as in FIPS 203: a sum of eta coin flips minus another.
  function cbd(rand, eta) { var a = 0, b = 0; for (var i = 0; i < eta; i++) { a += rand() < 0.5 ? 1 : 0; b += rand() < 0.5 ? 1 : 0; } return a - b; }
  function powmod(a, e, q) { var r = 1; a = mod(a, q); while (e > 0) { if (e & 1) r = (r * a) % q; a = (a * a) % q; e >>= 1; } return r; }

  // ---------- 1. learning with errors, small enough to see ----------
  var LWE = { q: 97, n: 4, m: 8, eta: 2 };
  function lweSample(rand, withErrors, p) {
    p = p || LWE;
    var A = [], s = [], e = [], b = [], i, j;
    for (j = 0; j < p.n; j++) s.push(uniform(rand, p.q));
    for (i = 0; i < p.m; i++) {
      var row = []; for (j = 0; j < p.n; j++) row.push(uniform(rand, p.q));
      A.push(row);
      e.push(withErrors ? cbd(rand, p.eta) : 0);
      var acc = e[i]; for (j = 0; j < p.n; j++) acc += row[j] * s[j];
      b.push(mod(acc, p.q));
    }
    return { A: A, s: s, e: e, b: b, q: p.q };
  }
  // Solve the square system M x = v mod a prime q by Gaussian elimination. Returns null if M is singular.
  function solveMod(M, v, q) {
    var n = M.length, a = M.map(function (r, i) { return r.slice().concat([v[i]]); }), i, j, k;
    for (k = 0; k < n; k++) {
      var piv = -1; for (i = k; i < n; i++) if (mod(a[i][k], q) !== 0) { piv = i; break; }
      if (piv < 0) return null;
      var tmp = a[k]; a[k] = a[piv]; a[piv] = tmp;
      var inv = powmod(a[k][k], q - 2, q);
      for (j = k; j <= n; j++) a[k][j] = mod(a[k][j] * inv, q);
      for (i = 0; i < n; i++) if (i !== k && a[i][k] !== 0) {
        var f = a[i][k]; for (j = k; j <= n; j++) a[i][j] = mod(a[i][j] - f * a[k][j], q);
      }
    }
    return a.map(function (r) { return r[n]; });
  }
  // What is left over in each equation, b - A x, as a number near zero.
  function residuals(A, b, x, q) {
    return A.map(function (row, i) { var acc = b[i]; for (var j = 0; j < x.length; j++) acc -= row[j] * x[j]; return centred(acc, q); });
  }
  // The attack that works without errors: solve the first n equations, then test the rest.
  function lweAttack(sample) {
    var n = sample.s.length, x = solveMod(sample.A.slice(0, n), sample.b.slice(0, n), sample.q);
    if (!x) return null;
    return { x: x, res: residuals(sample.A, sample.b, x, sample.q) };
  }

  // ---------- 2. rings: one polynomial stands for a whole matrix ----------
  // Multiplication in Z_q[X]/(X^n + 1): powers of X past n - 1 wrap round with a change of sign.
  function negacyclicMul(a, b, q) {
    var n = a.length, c = new Array(n).fill(0), i, j;
    for (i = 0; i < n; i++) if (a[i]) for (j = 0; j < n; j++) {
      var k = i + j, v = a[i] * b[j];
      if (k < n) c[k] += v; else c[k - n] -= v;
    }
    return c.map(function (x) { return mod(x, q); });
  }
  // The n x n matrix that multiplies by a: column j holds a shifted down j places, with wrapped entries negated.
  function negacyclicMatrix(a) {
    var n = a.length, M = [], i, j;
    for (i = 0; i < n; i++) { var row = []; for (j = 0; j < n; j++) row.push(j <= i ? a[i - j] : -a[n + i - j]); M.push(row); }
    return M;
  }
  function matVec(M, v, q) { return M.map(function (r) { var acc = 0; for (var j = 0; j < v.length; j++) acc += r[j] * v[j]; return mod(acc, q); }); }

  // ---------- 3. ML-KEM's inner encryption (K-PKE), with FIPS 203's real sizes ----------
  // Simplified only in ways that don't change the arithmetic: schoolbook multiplication instead of the NTT, and a
  // seeded generator instead of SHAKE for A and the noise. Parameters from FIPS 203, Table 2.
  var Q = 3329, N = 256, HALF = 1665; // HALF = Decompress_1(1) = round(q/2)
  var MLKEM = {
    "512": { name: "ML-KEM-512", k: 2, eta1: 3, eta2: 2, du: 10, dv: 4 },
    "768": { name: "ML-KEM-768", k: 3, eta1: 2, eta2: 2, du: 10, dv: 4 },
    "1024": { name: "ML-KEM-1024", k: 4, eta1: 2, eta2: 2, du: 11, dv: 5 }
  };
  // Compress_d and Decompress_d from FIPS 203: round to nearest, ties upwards, using integers only.
  function compress(x, d) { return Math.floor((mod(x, Q) * (1 << (d + 1)) + Q) / (2 * Q)) % (1 << d); }
  function decompress(y, d) { return Math.floor((y * Q * 2 + (1 << d)) / (1 << (d + 1))); }
  function polyAdd(a, b) { return a.map(function (x, i) { return mod(x + b[i], Q); }); }
  function polySub(a, b) { return a.map(function (x, i) { return mod(x - b[i], Q); }); }
  function noisePoly(rand, eta) { var p = []; for (var i = 0; i < N; i++) p.push(mod(cbd(rand, eta), Q)); return p; }
  function randPoly(rand) { var p = []; for (var i = 0; i < N; i++) p.push(uniform(rand, Q)); return p; }
  function dotPolys(xs, ys) { var acc = new Array(N).fill(0); for (var i = 0; i < xs.length; i++) acc = polyAdd(acc, negacyclicMul(xs[i], ys[i], Q)); return acc; }
  function pkeKeyGen(rand, p) {
    var A = [], s = [], e = [], t = [], i, j;
    for (i = 0; i < p.k; i++) { var row = []; for (j = 0; j < p.k; j++) row.push(randPoly(rand)); A.push(row); }
    for (i = 0; i < p.k; i++) s.push(noisePoly(rand, p.eta1));
    for (i = 0; i < p.k; i++) e.push(noisePoly(rand, p.eta1));
    for (i = 0; i < p.k; i++) t.push(polyAdd(dotPolys(A[i], s), e[i]));
    return { A: A, t: t, s: s };
  }
  function pkeEncrypt(key, bits, rand, p, squash) {
    var r = [], e1 = [], u = [], i, j;
    for (i = 0; i < p.k; i++) r.push(noisePoly(rand, p.eta1));
    for (i = 0; i < p.k; i++) e1.push(noisePoly(rand, p.eta2));
    var e2 = noisePoly(rand, p.eta2);
    for (i = 0; i < p.k; i++) { var col = []; for (j = 0; j < p.k; j++) col.push(key.A[j][i]); u.push(polyAdd(dotPolys(col, r), e1[i])); }
    var mu = bits.map(function (b) { return b ? HALF : 0; });
    var v = polyAdd(polyAdd(dotPolys(key.t, r), e2), mu);
    if (squash) {
      u = u.map(function (poly) { return poly.map(function (x) { return decompress(compress(x, p.du), p.du); }); });
      v = v.map(function (x) { return decompress(compress(x, p.dv), p.dv); });
    }
    return { u: u, v: v };
  }
  function pkeDecrypt(key, ct) {
    var w = polySub(ct.v, dotPolys(key.s, ct.u));
    return { w: w, bits: w.map(function (x) { return compress(x, 1); }) };
  }
  // One full round trip: returns the bits sent, the bits recovered and the noise left in each coefficient.
  function kemRound(seed, p, squash) {
    var rand = rng(seed), key = pkeKeyGen(rand, p), bits = [];
    for (var i = 0; i < N; i++) bits.push(rand() < 0.5 ? 1 : 0);
    var ct = pkeEncrypt(key, bits, rand, p, squash), dec = pkeDecrypt(key, ct);
    var noise = dec.w.map(function (x, i) { return centred(x - (bits[i] ? HALF : 0), Q); });
    var wrong = 0; for (i = 0; i < N; i++) if (dec.bits[i] !== bits[i]) wrong++;
    return { bits: bits, got: dec.bits, w: dec.w, noise: noise, wrong: wrong, maxNoise: Math.max.apply(null, noise.map(Math.abs)) };
  }

  // ---------- 4. ML-DSA's rejection step, in one dimension ----------
  // The signer sends z = y + shift, where y is uniform on [-gamma, gamma] and shift = c*s depends on the secret.
  // Rejecting every z outside [-(gamma - beta), gamma - beta] makes z's distribution the same whatever the secret.
  function abortDist(gamma, beta, shift, reject) {
    var out = {}, total = 0, y;
    for (y = -gamma; y <= gamma; y++) {
      var z = y + shift;
      if (reject && Math.abs(z) > gamma - beta) continue;
      out[z] = (out[z] || 0) + 1; total++;
    }
    Object.keys(out).forEach(function (z) { out[z] /= total; });
    return { p: out, accept: total / (2 * gamma + 1) };
  }
  // Chance that a single z gives the secret away, when the two possible shifts are +beta and -beta.
  function revealChance(gamma, beta, reject) {
    var a = abortDist(gamma, beta, beta, reject).p, b = abortDist(gamma, beta, -beta, reject).p, t = 0;
    Object.keys(a).forEach(function (z) { if (!(z in b)) t += a[z]; });
    return t;
  }

  // ---------- 5. Winternitz chains (the building block of SLH-DSA), with a checksum ----------
  // A compact SHA-256 (FIPS 180-4), synchronous so the demo and its tests share one code path.
  var K256 = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
    0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
    0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70,
    0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var len = bytes.length, padLen = ((len + 9 + 63) >> 6) << 6, m = new Uint8Array(padLen), i, j;
    m.set(bytes); m[len] = 0x80;
    var bits = len * 8; m[padLen - 4] = (bits >>> 24) & 255; m[padLen - 3] = (bits >>> 16) & 255; m[padLen - 2] = (bits >>> 8) & 255; m[padLen - 1] = bits & 255;
    m[padLen - 5] = Math.floor(len / 0x20000000) & 255;
    var W = new Array(64);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < padLen; off += 64) {
      for (i = 0; i < 16; i++) W[i] = (m[off + 4 * i] << 24) | (m[off + 4 * i + 1] << 16) | (m[off + 4 * i + 2] << 8) | m[off + 4 * i + 3];
      for (i = 16; i < 64; i++) {
        var s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + W[i]) | 0;
        var t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) for (j = 0; j < 4; j++) out[4 * i + j] = (H[i] >>> (24 - 8 * j)) & 255;
    return out;
  }
  function utf8(str) { return new TextEncoder().encode(str); }
  function hex(bytes) { return Array.prototype.map.call(bytes, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
  var WOTS = { w: 16, len1: 4, len2: 2, bytes: 8 }; // a miniature: real SLH-DSA at 128 bits uses len1 = 32, len2 = 3
  // The digits a message selects: four hexadecimal digits of its hash, then two digits of the checksum.
  function wotsDigits(message) {
    var h = sha256(utf8(message)), d = [h[0] >> 4, h[0] & 15, h[1] >> 4, h[1] & 15];
    var csum = d.reduce(function (acc, x) { return acc + (WOTS.w - 1 - x); }, 0);
    return { msg: d, csum: csum, all: d.concat([csum >> 4, csum & 15]) };
  }
  function chainStep(x) { return sha256(x).slice(0, WOTS.bytes); }
  function chain(x, steps) { for (var i = 0; i < steps; i++) x = chainStep(x); return x; }
  // A forger holding a signature on one message can only walk chains forwards.
  function forgeable(signed, wanted) { return wanted.map(function (d, i) { return d >= signed[i]; }); }

  var api = { mod: mod, centred: centred, rng: rng, cbd: cbd, LWE: LWE, lweSample: lweSample, solveMod: solveMod, residuals: residuals, lweAttack: lweAttack,
    negacyclicMul: negacyclicMul, negacyclicMatrix: negacyclicMatrix, matVec: matVec,
    Q: Q, N: N, HALF: HALF, MLKEM: MLKEM, compress: compress, decompress: decompress, pkeKeyGen: pkeKeyGen, pkeEncrypt: pkeEncrypt, pkeDecrypt: pkeDecrypt, kemRound: kemRound,
    abortDist: abortDist, revealChance: revealChance, sha256: sha256, hex: hex, utf8: utf8, WOTS: WOTS, wotsDigits: wotsDigits, chain: chain, forgeable: forgeable };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.CSR_PQC_INSIDE = api;

  // ---------- drawing helpers ----------
  var NS = "http://www.w3.org/2000/svg";
  var C = { teal: "#1F8A8A", blue: "#2F6FDB", amber: "#B7791F", red: "#C8323C", grey: "#8A97A8" };
  var INK = { teal: "var(--cs-ink-teal)", blue: "var(--cs-ink-blue)", amber: "var(--cs-ink-amber)", red: "var(--cs-ink-red)", grey: "var(--cs-muted)" };
  function make(ns, tag, attrs, kids) {
    var el = ns ? document.createElementNS(NS, tag) : document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") el.textContent = attrs[k];
      else if (k === "on") Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function h(tag, attrs, kids) { return make(false, tag, attrs, kids); }
  function s(tag, attrs, kids) { return make(true, tag, attrs, kids); }
  function button(label, onClick, primary) { return h("button", { type: "button", class: "md-button" + (primary ? " md-button--primary" : ""), text: label, on: { click: onClick } }); }
  function toggle(label, value, onChange) {
    var input = h("input", { type: "checkbox", checked: value ? "checked" : null, on: { change: function () { onChange(input.checked); } } });
    return h("label", { class: "cs-pqc-check cs-pqc-inline" }, [input, h("span", { text: label })]);
  }
  function slider(label, min, max, value, unit, onInput) {
    var out = h("output", { text: value + (unit ? " " + unit : "") });
    var input = h("input", { type: "range", min: min, max: max, value: value, on: { input: function () { out.textContent = input.value + (unit ? " " + unit : ""); onInput(+input.value); } } });
    return h("label", { class: "cs-pqc-slider" }, [h("span", { text: label }), input, out]);
  }
  function select(label, options, value, onChange) {
    var sel = h("select", { on: { change: function () { onChange(sel.value); } } }, options.map(function (o) {
      return h("option", { value: o.id, text: o.name, selected: o.id === value ? "selected" : null });
    }));
    return h("label", { class: "cs-pqc-select" }, [h("span", { text: label }), sel]);
  }
  function verdict(ok, text) { return h("p", { class: "cs-pqc-verdict " + (ok ? "is-ok" : "is-bad"), text: text }); }
  function curious(lines) {
    return h("details", { class: "cs-pqc-curious" }, [h("summary", { text: "For the curious" })].concat(lines.map(function (l) { return h("p", { text: l }); })));
  }
  function seed() { return Math.floor(Math.random() * 4294967296); }
  function signed(x) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x); }

  // ---------- demo: LWE ----------
  function demoLwe(host) {
    var st = { seed: 20261207, errors: true, reveal: false }, out = h("div", {});
    function draw() {
      var smp = lweSample(rng(st.seed), st.errors), att = lweAttack(smp), n = LWE.n;
      while (!att) { st.seed++; smp = lweSample(rng(st.seed), st.errors); att = lweAttack(smp); }
      var rows = smp.A.map(function (r, i) {
        var res = att.res[i], used = i < n, ok = Math.abs(res) <= LWE.eta;
        return h("tr", { class: used ? "is-used" : "" }, [
          h("td", { text: String(i + 1) }),
          h("td", { class: "cs-pqc-mono", text: r.map(function (a, j) { return a + "·s" + (j + 1); }).join(" + ") + " ≈ " + smp.b[i] }),
          h("td", { class: "cs-pqc-mono" + (used ? "" : ok ? " is-good" : " is-off"), text: used ? "used to solve" : signed(res) }),
          h("td", { class: "cs-pqc-mono", text: st.reveal ? signed(smp.e[i]) || "0" : "?" })
        ]);
      });
      var tail = att.res.slice(n), consistent = tail.every(function (r) { return Math.abs(r) <= LWE.eta; });
      var right = att.x.every(function (v, j) { return v === smp.s[j]; });
      out.replaceChildren(
        h("div", { class: "cs-pqc-tablewrap" }, [h("table", { class: "cs-pqc-eqs" }, [
          h("thead", {}, [h("tr", {}, [h("th", { text: "#" }), h("th", { text: "Equation (mod 97)" }), h("th", { text: "Left over with the attacker's answer" }), h("th", { text: "The error that was added" })])]),
          h("tbody", {}, rows)])]),
        h("p", {}, [h("strong", { text: "The attacker solves equations 1 to 4 exactly and gets s = (" + att.x.join(", ") + "). " }),
          st.reveal ? "The real secret is (" + smp.s.join(", ") + ")." : "Reveal the errors to see the real secret."]),
        consistent
          ? verdict(true, st.errors ? "Lucky: equations 5 to 8 happen to fit. Try another example." : "With no errors, the answer from four equations fits all eight. This is school algebra, and the secret is " + (right ? "found." : "not found."))
          : verdict(false, "The answer fails equations 5 to 8 by large amounts, all over the range. The small errors in equations 1 to 4 have been scrambled into a wrong answer, and the attacker has no way to tell which small errors would put it right."),
        st.reveal && st.errors ? h("p", { class: "cs-pqc-hint", text: "The key holder's check: with the real secret, what is left over in every equation is the small error in the last column, never more than 2 either way." }) : h("span", {})
      );
    }
    host.replaceChildren(
      h("div", { class: "cs-pqc-controls" }, [
        toggle("Add a small error to every equation", st.errors, function (v) { st.errors = v; draw(); }),
        toggle("Show the errors and the secret", st.reveal, function (v) { st.reveal = v; draw(); }),
        button("New example", function () { st.seed = seed(); draw(); })]),
      out,
      curious(["Each row is one equation in four unknowns, worked modulo 97. The error added to each is between −2 and 2, drawn the way ML-KEM draws its errors (a centred binomial distribution).",
        "Errors on their own aren't the protection; their size is. The secret holder can tell a small leftover from a large one, and an attacker who guesses wrong sees only large ones. Real schemes use hundreds of unknowns, where trying all the small errors is hopeless.",
        "This is Regev's learning-with-errors problem (2005). Regev also showed that solving random instances is at least as hard, for a quantum computer, as solving certain lattice problems in the worst case."])
    );
    draw();
  }

  // ---------- demo: the ring ----------
  function demoRing(host) {
    var n = 8, q = 17, st = { seed: 7 }, out = h("div", {});
    function draw() {
      var rand = rng(st.seed), a = [], x = [], i;
      for (i = 0; i < n; i++) { a.push(uniform(rand, q)); x.push(mod(cbd(rand, 2), q)); }
      var M = negacyclicMatrix(a), viaMatrix = matVec(M, x, q), viaPoly = negacyclicMul(a, x, q);
      var same = viaMatrix.every(function (v, j) { return v === viaPoly[j]; });
      var grid = h("div", { class: "cs-pqc-matrix", style: "--cols:" + n, role: "img", "aria-label": "An 8 by 8 matrix built from the 8 coefficients of a, each column shifted one place, wrapped entries negated" },
        [].concat.apply([], M.map(function (r) { return r.map(function (v, j) {
          return h("span", { class: "cs-pqc-cell" + (v < 0 ? " is-neg" : "") + (j === 0 ? " is-first" : ""), text: v < 0 ? "−" + (-v) : String(v) });
        }); })));
      out.replaceChildren(
        h("p", { class: "cs-pqc-mono", text: "a = (" + a.join(", ") + ")" }),
        grid,
        h("p", { class: "cs-pqc-hint", text: "The first column is a itself. Each later column is the one before shifted down a place; whatever falls off the bottom comes back at the top with its sign changed (the shaded cells). That is what multiplying by X does when X⁸ = −1." }),
        h("p", { class: "cs-pqc-mono", text: "matrix × s = (" + viaMatrix.join(", ") + ")    a(X)·s(X) = (" + viaPoly.join(", ") + ")" }),
        verdict(same, same ? "The same answer both ways: 8 numbers stand for all 64 entries of the matrix." : "Mismatch: please report this."));
    }
    host.replaceChildren(h("div", { class: "cs-pqc-controls" }, [button("New example", function () { st.seed = seed(); draw(); })]), out,
      curious(["The ring is Z_q[X]/(X^n + 1): polynomials with coefficients mod q, where X^n counts as −1. Here n = 8 and q = 17; ML-KEM uses n = 256 and q = 3329.",
        "In ML-KEM-768 the public matrix A is 3 × 3 such polynomials, which stands for a 768 × 768 matrix of 589,824 numbers. It isn't even sent: both sides expand it from a 32-byte seed. The structure is what makes keys a kilobyte rather than hundreds.",
        "The same structure is what an attacker hopes to exploit. Anthropic's lattice result of 30 November 2026 is a quantum attack on structured lattices of this kind; it does not help against unstructured ones, and at the standards' sizes it remains far out of reach."]));
    draw();
  }

  // ---------- demo: ML-KEM's decryption noise ----------
  function demoNoise(host) {
    var st = { set: "512", eta: 3, squash: true, seed: 3329 }, out = h("div", {}), etaBox = h("div", {});
    function params() { var p = Object.assign({}, MLKEM[st.set === "custom" ? "512" : st.set]); if (st.set === "custom") { p.eta1 = st.eta; p.eta2 = st.eta; p.name = "ML-KEM-512 sizes with noise of width " + st.eta; } return p; }
    function draw() {
      var p = params(), r = kemRound(st.seed, p, st.squash), R = 110, cx = 160, cy = 150, kids = [], hk = [];
      // the circle of residues mod q: 0 at the top, q/2 at the bottom; arcs show where each bit decodes
      function pt(x, rad) { var t = (x / Q) * 2 * Math.PI; return [cx + rad * Math.sin(t), cy - rad * Math.cos(t)]; }
      function arc(from, to, col) {
        var a = pt(from, R), b = pt(to, R), large = mod(to - from, Q) > Q / 2 ? 1 : 0;
        return s("path", { d: "M" + a[0] + " " + a[1] + " A" + R + " " + R + " 0 " + large + " 1 " + b[0] + " " + b[1], fill: "none", stroke: col, "stroke-width": 14, "stroke-opacity": 0.35 });
      }
      var quarter = Math.round(Q / 4);
      kids.push(arc(Q - quarter, quarter, C.blue), arc(quarter, Q - quarter, C.amber));
      r.w.forEach(function (x, i) {
        var bad = r.got[i] !== r.bits[i], rr = R + (bad ? 0 : (i % 5 - 2) * 3), p2 = pt(x, rr);
        kids.push(s("circle", { cx: p2[0], cy: p2[1], r: bad ? 5 : 2.6, fill: bad ? C.red : r.bits[i] ? C.amber : C.blue, stroke: bad ? "currentColor" : "none" }));
      });
      kids.push(s("text", { x: cx, y: cy - R - 18, class: "cs-pqc-svgtext", "text-anchor": "middle", text: "0: read as bit 0" }));
      kids.push(s("text", { x: cx, y: cy + R + 30, class: "cs-pqc-svgtext", "text-anchor": "middle", text: "about q/2 (1665): read as bit 1" }));
      // histogram of the noise
      var HW = 300, HX = 10, HY = 30, HH = 200, bins = 41, lim = Math.max(900, r.maxNoise + 20), counts = new Array(bins).fill(0);
      r.noise.forEach(function (v) { var b = Math.min(bins - 1, Math.max(0, Math.floor(((v + lim) / (2 * lim)) * bins))); counts[b]++; });
      var mx = Math.max.apply(null, counts) || 1;
      counts.forEach(function (c, b) { var hh = (c / mx) * (HH - 30); hk.push(s("rect", { x: HX + b * (HW / bins), y: HY + HH - 20 - hh, width: HW / bins - 1, height: hh, fill: C.teal })); });
      [-quarter, quarter].forEach(function (lv) { var xx = HX + ((lv + lim) / (2 * lim)) * HW; hk.push(s("line", { x1: xx, y1: HY, x2: xx, y2: HY + HH - 20, stroke: C.red, "stroke-width": 2, "stroke-dasharray": "5 4" })); });
      hk.push(s("line", { x1: HX, y1: HY + HH - 20, x2: HX + HW, y2: HY + HH - 20, stroke: C.grey, "stroke-width": 1.5 }));
      hk.push(s("text", { x: HX, y: HY - 12, class: "cs-pqc-svgtext", text: "Noise left in each of the 256 coefficients" }));
      hk.push(s("text", { x: HX + HW / 2, y: HY + HH, class: "cs-pqc-svgtext cs-pqc-small", "text-anchor": "middle", text: "−" + lim + " to +" + lim + "; red lines at ±832, where a bit flips" }));
      out.replaceChildren(
        h("div", { class: "cs-pqc-pair" }, [
          s("svg", { viewBox: "0 0 320 300", class: "cs-pqc-svg", role: "img", "aria-label": r.wrong + " of 256 bits decrypted wrongly" }, kids),
          s("svg", { viewBox: "0 0 320 240", class: "cs-pqc-svg", role: "img", "aria-label": "Largest noise " + r.maxNoise + " against a limit of 832" }, hk)]),
        r.wrong === 0
          ? verdict(true, "All 256 bits decrypted correctly. The largest noise was " + r.maxNoise + ", against the 832 that would flip a bit.")
          : verdict(false, r.wrong + " of 256 bits came out wrong. The noise reached " + r.maxNoise + ", past the 832 that flips a bit. ML-KEM's parameters are chosen so this almost never happens."));
    }
    function setEta() {
      etaBox.replaceChildren(st.set === "custom" ? slider("Width of the noise (η)", 1, 24, st.eta, "", function (v) { st.eta = v; draw(); }) : h("p", { class: "cs-pqc-hint", text: "Choose \"turn up the noise\" to vary it yourself." }));
    }
    host.replaceChildren(
      h("div", { class: "cs-pqc-controls" }, [
        select("Parameter set", [{ id: "512", name: "ML-KEM-512" }, { id: "768", name: "ML-KEM-768" }, { id: "1024", name: "ML-KEM-1024" }, { id: "custom", name: "Turn up the noise" }], st.set, function (v) { st.set = v; if (v === "custom") st.eta = 12; setEta(); draw(); }),
        toggle("Compress the ciphertext, as ML-KEM does", st.squash, function (v) { st.squash = v; draw(); }),
        button("Encrypt another 256 bits", function () { st.seed = seed(); draw(); }, true)]),
      etaBox, out,
      curious(["This runs ML-KEM's inner encryption with the real sizes from FIPS 203: polynomials of degree 256 with coefficients mod 3329, k = 2, 3 or 4, and the standard's noise widths and compression. Two shortcuts don't change the arithmetic: the multiplications are done the slow way instead of with the number-theoretic transform, and the random numbers come from a seeded generator instead of SHAKE.",
        "Each dot is one coefficient of w = v − sᵀu, which equals the message bit times 1665 plus eᵀr + e₂ − sᵀe₁ and the rounding from compression. Blue dots carry a 0 and amber dots a 1.",
        "FIPS 203 gives the chance that a ciphertext fails to decrypt as about 2^−139 for ML-KEM-512, 2^−165 for ML-KEM-768 and 2^−175 for ML-KEM-1024. You won't see one here; turn up the noise to see what the margin protects against."]));
    setEta(); draw();
  }

  // ---------- demo: rejection sampling ----------
  function demoAbort(host) {
    var G = 12, B = 4, st = { reject: false }, out = h("div", {});
    function draw() {
      var plus = abortDist(G, B, B, st.reject), minus = abortDist(G, B, -B, st.reject), lo = -G - B, hi = G + B, W = 640, H = 200, bw = (W - 40) / (hi - lo + 1), kids = [];
      var mx = 1 / (2 * (G - B) + 1);
      for (var z = lo; z <= hi; z++) {
        var x = 20 + (z - lo) * bw, a = plus.p[z] || 0, b = minus.p[z] || 0;
        kids.push(s("rect", { x: x + 1, y: H - 40 - (a / mx) * 60, width: bw / 2 - 1, height: (a / mx) * 60, fill: C.blue }));
        kids.push(s("rect", { x: x + bw / 2, y: H - 40 - (b / mx) * 60, width: bw / 2 - 1, height: (b / mx) * 60, fill: C.amber }));
        if (z % 4 === 0) kids.push(s("text", { x: x + bw / 2, y: H - 22, class: "cs-pqc-svgtext cs-pqc-small", "text-anchor": "middle", text: String(z) }));
      }
      kids.push(s("line", { x1: 20, y1: H - 40, x2: W - 20, y2: H - 40, stroke: C.grey, "stroke-width": 1.5 }));
      if (st.reject) [-(G - B) - 0.5, G - B + 0.5].forEach(function (lim) { var xx = 20 + (lim - lo) * bw + bw / 2; kids.push(s("line", { x1: xx, y1: 20, x2: xx, y2: H - 40, stroke: C.red, "stroke-width": 2, "stroke-dasharray": "5 4" })); });
      kids.push(s("text", { x: 20, y: 16, class: "cs-pqc-svgtext", text: "Chance of each value of z (blue: secret +1, amber: secret −1)" }));
      kids.push(s("text", { x: W / 2, y: H - 4, class: "cs-pqc-svgtext cs-pqc-small", "text-anchor": "middle", text: "z = y + c·s, with y random between −12 and 12 and c·s = ±4" }));
      var leak = revealChance(G, B, st.reject);
      out.replaceChildren(s("svg", { viewBox: "0 0 " + W + " " + H, class: "cs-pqc-svg", role: "img", "aria-label": st.reject ? "With rejection, both secrets give the same flat distribution" : "Without rejection, the two distributions are shifted apart" }, kids),
        st.reject
          ? verdict(true, "With rejection both secrets give exactly the same picture, so z reveals nothing. The price: " + Math.round(plus.accept * 100) + "% of attempts pass, and the signer starts again otherwise.")
          : verdict(false, "Without rejection the two pictures are shifted apart. A value of z above 8 or below −8 gives the secret away outright, and that happens on " + Math.round(leak * 100) + "% of signatures."));
    }
    var b = button("Turn on rejection", function () { st.reject = !st.reject; b.textContent = st.reject ? "Turn off rejection" : "Turn on rejection"; draw(); }, true);
    host.replaceChildren(h("div", { class: "cs-pqc-controls" }, [b]), out,
      curious(["This is one coefficient. ML-DSA-44 sends 1,024 of them per signature, each with y between −131,071 and 131,072 and c·s1 at most 78 either way, and rejects the whole attempt if any coefficient strays past 131,072 − 78. By our arithmetic that check alone passes about 54% of the time.",
        "A second check, on the low bits of w − c·s2, removes a similar leak through the hint. With both, FIPS 204 gives the average number of attempts as 4.25 for ML-DSA-44, 5.1 for ML-DSA-65 and 3.85 for ML-DSA-87.",
        "This is Lyubashevsky's \"Fiat-Shamir with aborts\" (2009). Rejected attempts must not leak either: FIPS 204 requires that the results of unsuccessful attempts be destroyed."]));
    draw();
  }

  // ---------- demo: Winternitz chains ----------
  function demoWots(host) {
    var st = { m1: "Pay Alice £10", m2: "Pay Alice £99" }, out = h("div", {});
    var rand = rng(205), sk = [];
    for (var i = 0; i < WOTS.len1 + WOTS.len2; i++) { var x = new Uint8Array(WOTS.bytes); for (var j = 0; j < WOTS.bytes; j++) x[j] = uniform(rand, 256); sk.push(x); }
    var pk = sk.map(function (x) { return chain(x, WOTS.w - 1); });
    function draw() {
      var d1 = wotsDigits(st.m1), d2 = wotsDigits(st.m2), sig = sk.map(function (x, i) { return chain(x, d1.all[i]); }), can = forgeable(d1.all, d2.all);
      var ok = sig.every(function (v, i) { return hex(chain(v, WOTS.w - 1 - d1.all[i])) === hex(pk[i]); }), same = st.m1 === st.m2;
      var rows = d1.all.map(function (d, i) {
        var cells = [];
        for (var k = 0; k < WOTS.w; k++) {
          var cls = "cs-pqc-link";
          if (k === 0) cls += " is-secret"; if (k === WOTS.w - 1) cls += " is-public";
          if (k === d) cls += " is-sig"; if (k === d2.all[i] && !same) cls += can[i] ? " is-reach" : " is-blocked";
          cells.push(h("span", { class: cls, title: "step " + k }));
        }
        return h("div", { class: "cs-pqc-chainrow" }, [h("span", { class: "cs-pqc-chainlabel", text: (i < WOTS.len1 ? "digit " + (i + 1) : "checksum " + (i - WOTS.len1 + 1)) + ": " + d.toString(16) + (same ? "" : " → " + d2.all[i].toString(16)) }), h("span", { class: "cs-pqc-chain" }, cells)]);
      });
      var blocked = can.filter(function (c) { return !c; }).length;
      out.replaceChildren(
        h("p", { class: "cs-pqc-mono", text: "hash digits " + d1.msg.map(function (x) { return x.toString(16); }).join("") + ", checksum " + d1.csum + " = 0x" + (d1.csum < 16 ? "0" : "") + d1.csum.toString(16) + (same ? "" : ";   second message: " + d2.msg.map(function (x) { return x.toString(16); }).join("") + ", checksum " + d2.csum) }),
        h("div", { class: "cs-pqc-chains", role: "img", "aria-label": "Six hash chains of sixteen steps, with the signature's position marked on each" }, rows),
        h("p", { class: "cs-pqc-hint", text: "Each row is a chain of 15 hashes from a secret (left) to a published value (right). The signature reveals the outlined step on each chain; anyone can hash forwards from there and check that they reach the published end. For the second message, striped steps can be reached by hashing forwards; red steps lie behind the signed one." }),
        verdict(ok, ok ? "The signature on the first message verifies: every chain hashes forward to the public key." : "Verification failed: please report this."),
        same ? h("p", { text: "Change the second message to see what a forger could do with this signature." })
          : blocked === 0 ? verdict(false, "Every chain can be walked forwards: this would be a forgery. It can't happen when the messages' digits differ, because of the checksum; it only happens if the two hashes agree.")
            : verdict(true, "A forger would need to go backwards on " + blocked + " chain" + (blocked === 1 ? "" : "s") + " (red), which means reversing the hash. Raising any message digit lowers the checksum, so at least one red chain is guaranteed."));
    }
    function field(label, key) {
      var inp = h("input", { type: "text", value: st[key], maxlength: 60, autocomplete: "off", spellcheck: "false", on: { input: function () { st[key] = inp.value; draw(); } } });
      return h("label", { class: "cs-pqc-field" }, [h("span", { text: label }), inp]);
    }
    host.replaceChildren(h("div", { class: "cs-pqc-cols" }, [field("Message that was signed", "m1"), field("Message a forger wants", "m2")]), out,
      curious(["This is a miniature Winternitz one-time signature: four hexadecimal digits of SHA-256 of the message, plus two checksum digits, each signed on a chain of 15 hashes. The checksum adds up how far each digit is from the top, so raising a digit always lowers it.",
        "SLH-DSA at its 128-bit level uses the same idea with 35 chains (32 for the message digest and 3 for the checksum), 16-byte values and a keyed hash that also mixes in the chain's address, so values can't be reused across positions.",
        "Each Winternitz key must sign once. Signing two different messages reveals two points on each chain, and a forger can use whichever is lower. SLH-DSA handles this with a large tree of one-time keys and a few-time scheme at the bottom; LMS and XMSS do it by keeping count, which is why they are called stateful."]));
    draw();
  }

  var DEMOS = { lwe: demoLwe, ring: demoRing, noise: demoNoise, abort: demoAbort, wots: demoWots };
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll(".cs-pqc-demo[data-demo]"), function (host) {
      var fn = DEMOS[host.getAttribute("data-demo")];
      if (fn && !host.hasAttribute("data-ready")) { host.setAttribute("data-ready", ""); fn(host); }
    });
  }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);
