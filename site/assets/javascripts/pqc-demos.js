// Post-quantum migration: interactive demos (research.cafesecurity.com/pqc/how-it-works/).
// Six small demos, each mounted on <div class="cs-pqc-demo" data-demo="NAME">. Everything is
// computed in the page; nothing is sent anywhere. The arithmetic is exported for tests.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  // ---------- arithmetic ----------
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function powmod(a, e, n) { var r = 1; a %= n; while (e > 0) { if (e & 1) r = (r * a) % n; a = (a * a) % n; e >>= 1; } return r; }
  // The remainders of a^x mod n for x = 0, 1, 2, ... and the length of the cycle.
  function period(a, n) {
    if (gcd(a, n) !== 1) return null;
    var seq = [1], v = a % n, r = 1;
    while (v !== 1) { seq.push(v); v = (v * a) % n; r++; if (r > n) return null; }
    return { r: r, cycle: seq };
  }
  // The last step of Shor's algorithm: from the period to the factors, when the base is a lucky one.
  function factorsFromPeriod(a, n) {
    var p = period(a, n);
    if (!p) return { ok: false, why: "shares a factor" };
    if (p.r % 2) return { ok: false, r: p.r, why: "odd" };
    var half = powmod(a, p.r / 2, n);
    if (half === n - 1) return { ok: false, r: p.r, half: half, why: "minus-one" };
    var f1 = gcd(half - 1, n), f2 = gcd(half + 1, n);
    return { ok: f1 > 1 && f1 < n, r: p.r, half: half, factors: [Math.min(f1, f2), Math.max(f1, f2)] };
  }
  // Mosca's test. x: years the data must stay secret; y: years to migrate; z: years until a machine exists.
  function mosca(x, y, z) {
    return { exposed: x + y > z, gap: x + y - z, alreadyLate: x > z };
  }
  // Babai's rounding: write the target in the basis, round each coefficient, map back.
  function babai(b1, b2, t) {
    var det = b1[0] * b2[1] - b1[1] * b2[0];
    var c1 = (t[0] * b2[1] - t[1] * b2[0]) / det, c2 = (b1[0] * t[1] - b1[1] * t[0]) / det;
    var r1 = Math.round(c1), r2 = Math.round(c2);
    return { point: [r1 * b1[0] + r2 * b2[0], r1 * b1[1] + r2 * b2[1]], coeffs: [c1, c2] };
  }
  // The true nearest lattice point, by trying every point near the target (fine in two dimensions).
  function nearest(b1, b2, t, span) {
    var c = babai(b1, b2, t).coeffs, best = null, bd = Infinity, s = span || 6;
    for (var i = Math.round(c[0]) - s; i <= Math.round(c[0]) + s; i++) {
      for (var j = Math.round(c[1]) - s; j <= Math.round(c[1]) + s; j++) {
        var p = [i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]], d = (p[0] - t[0]) * (p[0] - t[0]) + (p[1] - t[1]) * (p[1] - t[1]);
        if (d < bd) { bd = d; best = p; }
      }
    }
    return { point: best, dist: Math.sqrt(bd) };
  }
  function packets(bytes, mtu) { return Math.max(1, Math.ceil(bytes / (mtu || 1500))); }
  function hybridSafe(oldBroken, newBroken) { return !(oldBroken && newBroken); }

  // Two descriptions of the same lattice (equal determinants): a tidy basis and a skewed one.
  var TIDY = [[29, 4], [-7, 26]];
  var SKEWED = [[73, 64], [95, 94]];

  // Bytes on the wire. Sources: RFC 7748 and 8032; FIPS 203, 204 and 205; FN-DSA's standard (FIPS 206) is not yet published; its sizes come from the Falcon specification.
  var KEX = [
    { id: "x25519", name: "X25519 (elliptic curve)", bytes: 32, old: true },
    { id: "mlkem512", name: "ML-KEM-512", bytes: 800 },
    { id: "mlkem768", name: "ML-KEM-768", bytes: 1184 },
    { id: "mlkem1024", name: "ML-KEM-1024", bytes: 1568 },
    { id: "hybrid", name: "X25519MLKEM768 (the hybrid browsers use)", bytes: 1216 }
  ];
  var SIG = [
    { id: "ed25519", name: "Ed25519 (elliptic curve)", bytes: 64, old: true },
    { id: "rsa2048", name: "RSA-2048", bytes: 256, old: true },
    { id: "mldsa44", name: "ML-DSA-44", bytes: 2420 },
    { id: "mldsa65", name: "ML-DSA-65", bytes: 3309 },
    { id: "mldsa87", name: "ML-DSA-87", bytes: 4627 },
    { id: "slh128s", name: "SLH-DSA-SHA2-128s", bytes: 7856 },
    { id: "slh128f", name: "SLH-DSA-SHA2-128f", bytes: 17088 },
    { id: "fndsa512", name: "FN-DSA-512 (standard not yet published)", bytes: 666 }
  ];
  // Rough strength in bits of work, before and after a large quantum computer.
  var GAIN = [
    { name: "RSA-2048", classical: 112, quantum: 0, how: "Shor's algorithm" },
    { name: "Elliptic curves (P-256, X25519)", classical: 128, quantum: 0, how: "Shor's algorithm" },
    { name: "AES-128", classical: 128, quantum: 64, how: "Grover's search, on paper; far more in practice" },
    { name: "AES-256", classical: 256, quantum: 128, how: "Grover's search, on paper" },
    { name: "ML-KEM-512", classical: 118, quantum: 107, how: "best known lattice attack" },
    { name: "ML-KEM-768", classical: 183, quantum: 166, how: "best known lattice attack" },
    { name: "ML-KEM-1024", classical: 256, quantum: 232, how: "best known lattice attack" }
  ];

  var api = { gcd: gcd, powmod: powmod, period: period, factorsFromPeriod: factorsFromPeriod, mosca: mosca, babai: babai,
              nearest: nearest, packets: packets, hybridSafe: hybridSafe, TIDY: TIDY, SKEWED: SKEWED, KEX: KEX, SIG: SIG, GAIN: GAIN };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.CSR_PQC_DEMOS = api;

  // ---------- drawing helpers ----------
  var NS = "http://www.w3.org/2000/svg";
  var C = { teal: "#1F8A8A", blue: "#2F6FDB", amber: "#B7791F", red: "#C8323C", grey: "#8A97A8" };
  // Text in a colour uses the readable "ink" version for the current colour scheme (extra.css).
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
  function slider(label, min, max, value, unit, onInput) {
    var out = h("output", { text: value + " " + unit });
    var input = h("input", { type: "range", min: min, max: max, value: value, on: { input: function () { out.textContent = input.value + " " + unit; onInput(+input.value); } } });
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

  // ---------- 1. harvest now, decrypt later ----------
  function demoMosca(host) {
    var st = { x: 10, y: 5, z: 10 };
    var out = h("div", {});
    function draw() {
      var m = mosca(st.x, st.y, st.z), span = Math.max(st.x + st.y, st.z) + 2, W = 640, px = function (yrs) { return 20 + (yrs / span) * (W - 40); };
      var year = new Date().getFullYear();
      var svg = s("svg", { viewBox: "0 0 640 190", class: "cs-pqc-svg", role: "img", "aria-label": "Timeline of migration, secrecy and the arrival of a quantum computer" }, [
        s("line", { x1: 20, y1: 150, x2: W - 20, y2: 150, stroke: C.grey, "stroke-width": 2 }),
        s("text", { x: 20, y: 172, class: "cs-pqc-svgtext", text: String(year) }),
        s("text", { x: W - 20, y: 172, class: "cs-pqc-svgtext", "text-anchor": "end", text: String(year + span) }),
        s("rect", { x: px(0), y: 34, width: px(st.y) - px(0), height: 26, rx: 5, fill: C.amber }),
        s("text", { x: px(0) + 6, y: 28, class: "cs-pqc-svgtext", text: "migrating: " + st.y + " years" }),
        s("rect", { x: px(st.y), y: 86, width: px(st.y + st.x) - px(st.y), height: 26, rx: 5, fill: C.blue }),
        s("text", { x: px(st.y) + 6, y: 80, class: "cs-pqc-svgtext", text: "the last old-style traffic must stay secret: " + st.x + " years" }),
        s("line", { x1: px(st.z), y1: 12, x2: px(st.z), y2: 150, stroke: C.red, "stroke-width": 3, "stroke-dasharray": "7 5" }),
        s("text", { x: px(st.z) + (st.z > span * 0.7 ? -6 : 6), y: 140, class: "cs-pqc-svgtext", style: "fill:" + INK.red, "text-anchor": st.z > span * 0.7 ? "end" : "start", text: "a machine exists" })
      ]);
      var lines = [svg];
      lines.push(verdict(!m.exposed, m.exposed
        ? "Exposed. Traffic from the last " + m.gap + " year" + (m.gap === 1 ? "" : "s") + " of your migration can be read while it still matters."
        : "In time, with " + (-m.gap) + " year" + (m.gap === -1 ? "" : "s") + " to spare."));
      if (m.alreadyLate) lines.push(verdict(false, "And traffic recorded today is already beyond help: it will still matter when the machine arrives. That is the case for starting now."));
      out.replaceChildren.apply(out, lines);
    }
    host.replaceChildren(
      slider("How long must the data stay secret?", 1, 30, st.x, "years", function (v) { st.x = v; draw(); }),
      slider("How long will your migration take?", 1, 15, st.y, "years", function (v) { st.y = v; draw(); }),
      slider("A code-breaking quantum computer arrives in…", 3, 30, st.z, "years", function (v) { st.z = v; draw(); }),
      h("p", { class: "cs-pqc-hint", text: "Nobody knows the third number. The experts' answers run from about 2029 to never, so try several." }),
      out,
      curious(["This is Mosca's test: if the years the data must stay secret plus the years the migration takes come to more than the years until the machine exists, you are late.",
        "It applies to key exchange. Signatures can't be forged in the past, so for them only the migration time counts."])
    );
    draw();
  }

  // ---------- 2. the lattice, described two ways ----------
  function demoLattice(host) {
    var W = 300, H = 260, cx = W / 2, cy = H / 2, target = [37, -21];
    var points = [];
    for (var i = -12; i <= 12; i++) for (var j = -12; j <= 12; j++) {
      var p = [i * TIDY[0][0] + j * TIDY[1][0], i * TIDY[0][1] + j * TIDY[1][1]];
      if (Math.abs(p[0]) < W / 2 - 6 && Math.abs(p[1]) < H / 2 - 6) points.push(p);
    }
    var panels = h("div", { class: "cs-pqc-pair" }), text = h("div", {});
    function panel(title, basis, col) {
      var true_ = nearest(TIDY[0], TIDY[1], target), got = babai(basis[0], basis[1], target).point;
      var ok = Math.abs(got[0] - true_.point[0]) < 1e-6 && Math.abs(got[1] - true_.point[1]) < 1e-6;
      var X = function (v) { return cx + v; }, Y = function (v) { return cy - v; };
      var inView = Math.abs(got[0]) < W / 2 && Math.abs(got[1]) < H / 2;
      var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "cs-pqc-svg cs-pqc-lattice", role: "img", "aria-label": title + ": rounding " + (ok ? "finds the nearest point" : "picks the wrong point"), tabindex: 0 },
        points.map(function (q) { return s("circle", { cx: X(q[0]), cy: Y(q[1]), r: 3.2, fill: C.grey }); }).concat([
          s("line", { x1: X(0), y1: Y(0), x2: X(basis[0][0]), y2: Y(basis[0][1]), stroke: col, "stroke-width": 3 }),
          s("line", { x1: X(0), y1: Y(0), x2: X(basis[1][0]), y2: Y(basis[1][1]), stroke: col, "stroke-width": 3 }),
          s("circle", { cx: X(true_.point[0]), cy: Y(true_.point[1]), r: 9, fill: "none", stroke: C.teal, "stroke-width": 2.5 }),
          inView ? s("circle", { cx: X(got[0]), cy: Y(got[1]), r: 6, fill: ok ? C.teal : C.red }) : null,
          s("line", { x1: X(target[0]), y1: Y(target[1]), x2: inView ? X(got[0]) : X(target[0]), y2: inView ? Y(got[1]) : Y(target[1]), stroke: ok ? C.teal : C.red, "stroke-width": 2, "stroke-dasharray": "4 4" }),
          s("path", { d: "M" + (X(target[0]) - 6) + " " + (Y(target[1]) - 6) + " l12 12 m0 -12 l-12 12", stroke: C.amber, "stroke-width": 3.5, "stroke-linecap": "round" })
        ]));
      function move(ev) {
        var r = svg.getBoundingClientRect(), pt = ev.touches ? ev.touches[0] : ev;
        target = [Math.round(((pt.clientX - r.left) / r.width) * W - cx), Math.round(cy - ((pt.clientY - r.top) / r.height) * H)];
        draw();
      }
      svg.addEventListener("pointerdown", function (ev) { move(ev); });
      svg.addEventListener("pointermove", function (ev) { if (ev.buttons) move(ev); });
      svg.addEventListener("keydown", function (ev) {
        var d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[ev.key];
        if (d) { ev.preventDefault(); target = [target[0] + d[0], target[1] + d[1]]; draw(); var again = panels.querySelectorAll("svg")[title.indexOf("Tidy") === 0 ? 0 : 1]; if (again) again.focus(); }
      });
      return { node: h("figure", { class: "cs-pqc-fig" }, [svg, h("figcaption", { text: title })]), ok: ok, inView: inView };
    }
    function draw() {
      var a = panel("Tidy basis: the private key", TIDY, C.teal), b = panel("Skewed basis: the public key", SKEWED, C.red);
      panels.replaceChildren(a.node, b.node);
      text.replaceChildren(
        verdict(a.ok, a.ok ? "With the tidy basis, rounding finds the nearest point." : "Even the tidy basis missed this one: the target sits almost exactly between two points."),
        verdict(b.ok, b.ok ? "The skewed basis got lucky this time. Move the target and try again." : "With the skewed basis, the same rounding picks a point that is nowhere near" + (b.inView ? "." : ": it is off the picture."))
      );
    }
    host.replaceChildren(
      h("p", { class: "cs-pqc-hint", text: "Click or drag in either picture to move the target (the amber cross). Arrow keys work too. The ring marks the true nearest point." }),
      panels, text,
      h("button", { type: "button", class: "md-button", text: "Move the target somewhere random", on: { click: function () { target = [Math.round((Math.random() - 0.5) * 220), Math.round((Math.random() - 0.5) * 180)]; draw(); } } }),
      curious(["Both pictures show the same grid of points. The tidy basis is (29, 4) and (-7, 26); the skewed one is (73, 64) and (95, 94). The rounding method is Babai's, from 1986.",
        "In two dimensions you could simply look. ML-KEM-768 works in 768 dimensions, where nobody knows how to find the nearest point without the tidy description.",
        "This picture is a simplification. It shows a trapdoor of the kind used by an early scheme called GGH. ML-KEM is built differently: its public key hides a short secret s inside b = A·s + e, and the small error e is what makes working back hard."])
    );
    draw();
  }

  // ---------- 3. period finding ----------
  function demoPeriod(host) {
    var NUMBERS = [15, 21, 33, 35, 39, 51, 55, 65, 77, 85, 91, 221];
    var st = { n: 15, a: 7 };
    var out = h("div", {}), baseSel = h("span", {});
    function bases(n) { var b = []; for (var a = 2; a < n && b.length < 14; a++) if (gcd(a, n) === 1) b.push(a); return b; }
    function draw() {
      var p = period(st.a, st.n), f = factorsFromPeriod(st.a, st.n);
      var shown = Math.min(Math.max(p.r * 2 + 1, 12), 60), W = 640, H = 170, bw = (W - 40) / shown;
      var bars = [];
      for (var x = 0; x < shown; x++) {
        var v = p.cycle[x % p.r], hh = (v / st.n) * (H - 50);
        bars.push(s("rect", { x: 20 + x * bw + 1, y: H - 24 - hh, width: Math.max(2, bw - 2), height: hh, rx: 2, fill: x % p.r === 0 ? C.amber : C.blue }));
        if (shown <= 26) bars.push(s("text", { x: 20 + x * bw + bw / 2, y: H - 28 - hh, class: "cs-pqc-svgtext cs-pqc-small", "text-anchor": "middle", text: String(v) }));
      }
      bars.push(s("line", { x1: 20, y1: H - 24, x2: W - 20, y2: H - 24, stroke: C.grey, "stroke-width": 2 }));
      bars.push(s("text", { x: 20, y: H - 6, class: "cs-pqc-svgtext cs-pqc-small", text: "remainders of " + st.a + "^x divided by " + st.n + ", for x = 0, 1, 2, … (amber: back to 1)" }));
      var lines = [s("svg", { viewBox: "0 0 " + W + " " + H, class: "cs-pqc-svg", role: "img", "aria-label": "The remainders repeat every " + p.r + " steps" }, bars)];
      lines.push(h("p", {}, [h("strong", { text: "The cycle repeats every " + p.r + " steps. " }), "That number is the period."]));
      if (f.ok) {
        lines.push(h("p", { text: "Half-way round the cycle the remainder is " + f.half + ". The numbers either side of it are " + (f.half - 1) + " and " + (f.half + 1) + ", and each shares a factor with " + st.n + "." }));
        lines.push(verdict(true, st.n + " = " + f.factors[0] + " × " + f.factors[1]));
      } else if (f.why === "odd") {
        lines.push(verdict(false, "The period is odd, so there is no half-way point. This base is unlucky: pick another. Shor's algorithm does the same."));
      } else {
        lines.push(verdict(false, "Half-way round, the remainder is " + st.n + " − 1, which gives nothing away. This base is unlucky: pick another. Shor's algorithm does the same."));
      }
      out.replaceChildren.apply(out, lines);
    }
    function setN(n) {
      st.n = +n; var b = bases(st.n); st.a = b.indexOf(7) !== -1 && st.n === 15 ? 7 : b[0];
      baseSel.replaceChildren(select("multiply by", b.map(function (a) { return { id: String(a), name: String(a) }; }), String(st.a), function (v) { st.a = +v; draw(); }));
      draw();
    }
    host.replaceChildren(
      h("div", { class: "cs-pqc-controls" }, [select("Number to factor", NUMBERS.map(function (n) { return { id: String(n), name: String(n) }; }), "15", setN), baseSel]),
      out,
      curious(["A classical computer has to walk the cycle to find its length. For a real 2,048-bit key the cycle is astronomically long.",
        "A quantum computer holds every step in superposition and uses interference so that only the rhythm of the repetition survives. Measuring then reveals the period, and the arithmetic above does the rest.",
        "The last step: with period r and half-way remainder h, the factors are the greatest common divisors of h − 1 and h + 1 with the number."])
    );
    setN(15);
  }

  // ---------- 4. sizes to scale ----------
  function demoSizes(host) {
    var st = { kex: "hybrid", sig: "mldsa44" }, out = h("div", {});
    function row(label, item, col) {
      var MTU = 1500, n = packets(item.bytes, MTU), show = Math.min(n, 12), W = 640, pw = Math.min(150, (W - 40) / Math.max(show, 4));
      var kids = [];
      for (var i = 0; i < show; i++) {
        var filled = Math.min(MTU, item.bytes - i * MTU) / MTU;
        kids.push(s("rect", { x: 20 + i * pw, y: 22, width: pw - 6, height: 30, rx: 4, fill: "none", stroke: C.grey, "stroke-dasharray": "4 4" }));
        kids.push(s("rect", { x: 20 + i * pw, y: 22, width: Math.max(1.5, (pw - 6) * filled), height: 30, rx: 4, fill: col }));
      }
      kids.push(s("text", { x: 20, y: 14, class: "cs-pqc-svgtext", text: label + ": " + item.name + ", " + item.bytes.toLocaleString("en-GB") + " bytes" }));
      kids.push(s("text", { x: 20, y: 72, class: "cs-pqc-svgtext cs-pqc-small", text: n === 1 ? "fits in one network packet" : "needs " + n + " packets" }));
      return s("svg", { viewBox: "0 0 640 80", class: "cs-pqc-svg", role: "img", "aria-label": item.name + ": " + item.bytes + " bytes, " + n + " packet" + (n === 1 ? "" : "s") }, kids);
    }
    function find(list, id) { return list.filter(function (o) { return o.id === id; })[0]; }
    function draw() {
      out.replaceChildren(row("Key exchange", find(KEX, st.kex), C.blue), row("Signature", find(SIG, st.sig), C.amber),
        h("p", { class: "cs-pqc-hint", text: "Each dashed box is one network packet of about 1,500 bytes. A connection carries several signatures, so their size counts several times." }));
    }
    host.replaceChildren(
      h("div", { class: "cs-pqc-controls" }, [select("Key exchange", KEX, st.kex, function (v) { st.kex = v; draw(); }), select("Signature", SIG, st.sig, function (v) { st.sig = v; draw(); })]),
      out,
      curious(["Key exchange figures are the public value each side sends. The hybrid's 1,216 bytes are an ML-KEM-768 key (1,184) plus an X25519 value (32).",
        "With the hybrid, the first message of a browser's connection no longer fits in one packet. Equipment that assumed it always would is where early deployments failed."])
    );
    draw();
  }

  // ---------- 5. the hybrid ----------
  function demoHybrid(host) {
    var st = { old: false, neu: false }, out = h("div", {});
    function box(label, broken) { return h("div", { class: "cs-pqc-box" + (broken ? " is-broken" : "") }, [h("strong", { text: label }), h("span", { text: broken ? "broken" : "holding" })]); }
    function draw() {
      var safe = hybridSafe(st.old, st.neu);
      out.replaceChildren(
        h("div", { class: "cs-pqc-hybrid" }, [
          h("div", { class: "cs-pqc-stack" }, [box("X25519, the old algorithm", st.old), box("ML-KEM-768, the new one", st.neu)]),
          h("div", { class: "cs-pqc-arrow", text: "→" }),
          h("div", { class: "cs-pqc-box is-combine" }, [h("strong", { text: "combine both secrets" })]),
          h("div", { class: "cs-pqc-arrow", text: "→" }),
          h("div", { class: "cs-pqc-box " + (safe ? "is-safe" : "is-broken") }, [h("strong", { text: "session key" }), h("span", { text: safe ? "safe" : "exposed" })])
        ]),
        verdict(safe, safe
          ? (st.old ? "The old algorithm has fallen, to a quantum computer or to anything else. The new one still protects the key."
            : st.neu ? "A flaw has turned up in the new mathematics. The old algorithm still protects the key."
              : "Both are holding. An attacker has to break both to learn the key.")
          : "Both have fallen, so the key is exposed. A hybrid is as strong as the stronger of its two parts, and no stronger.")
      );
    }
    function toggle(label, key) {
      var b = h("button", { type: "button", class: "md-button", "aria-pressed": "false", text: label, on: { click: function () { st[key] = !st[key]; b.setAttribute("aria-pressed", String(st[key])); draw(); } } });
      return b;
    }
    host.replaceChildren(h("div", { class: "cs-pqc-controls" }, [toggle("Break the old algorithm", "old"), toggle("Break the new algorithm", "neu")]), out,
      curious(["Each algorithm produces its own shared secret. The two are fed into one key derivation step, so the session key depends on both.",
        "France and Germany recommend hybrids and the main browsers use one. The NSA accepts them where needed and prefers the new algorithms alone for national security systems, on the grounds that extra complexity brings its own mistakes."]));
    draw();
  }

  // ---------- 6. what a quantum computer gains ----------
  function demoGain(host) {
    var st = { q: false }, out = h("div", {});
    function draw() {
      var W = 640, rowH = 44, max = 256, x0 = 250, kids = [];
      GAIN.forEach(function (g, i) {
        var y = 10 + i * rowH, v = st.q ? g.quantum : g.classical, w = (v / max) * (W - x0 - 70);
        var hue = !st.q ? "blue" : g.quantum === 0 ? "red" : g.quantum < 100 ? "amber" : "teal", col = C[hue];
        kids.push(s("text", { x: 0, y: y + 18, class: "cs-pqc-svgtext", text: g.name }));
        kids.push(s("rect", { x: x0, y: y, width: (g.classical / max) * (W - x0 - 70), height: 26, rx: 4, fill: "none", stroke: C.grey, "stroke-dasharray": "4 4" }));
        kids.push(s("rect", { x: x0, y: y, width: Math.max(v ? w : 0, 0), height: 26, rx: 4, fill: col }));
        kids.push(s("text", { x: x0 + (g.classical / max) * (W - x0 - 70) + 8, y: y + 18, class: "cs-pqc-svgtext", style: "fill:" + INK[hue], text: st.q && g.quantum === 0 ? "broken" : "about 2^" + v }));
        if (st.q) kids.push(s("text", { x: 0, y: y + 34, class: "cs-pqc-svgtext cs-pqc-small", text: g.how }));
      });
      out.replaceChildren(s("svg", { viewBox: "0 0 640 " + (20 + GAIN.length * rowH), class: "cs-pqc-svg", role: "img", "aria-label": "Work needed to break each algorithm, " + (st.q ? "with" : "without") + " a large quantum computer" }, kids),
        verdict(!st.q, st.q
          ? "The public-key algorithms of today collapse. AES loses half its exponent on paper. The lattice standards lose about a tenth."
          : "Without a quantum computer, all of these are out of reach. Each bar is the work the best known attack needs, as a power of two."));
    }
    var b = h("button", { type: "button", class: "md-button md-button--primary", "aria-pressed": "false", text: "Add a large quantum computer", on: { click: function () {
      st.q = !st.q; b.setAttribute("aria-pressed", String(st.q)); b.textContent = st.q ? "Take the quantum computer away" : "Add a large quantum computer"; draw();
    } } });
    host.replaceChildren(h("div", { class: "cs-pqc-controls" }, [b]), out,
      curious(["Why the difference? Shor's algorithm works because factoring and elliptic curves hide an exact rhythm: the cycle in the period-finding demo. A quantum computer can make everything cancel except that rhythm.",
        "Nobody has found a rhythm of that kind in the lattice problems behind ML-KEM. The best known quantum attacks are the classical ones with a search speed-up, which lowers the exponent from about 0.292 to about 0.265 per dimension.",
        "That is an observation about the attacks known today and not a proof. Lattice problems have been studied for decades, and new results still arrive: an attack found by an AI model was published on 30 November 2026, and sits at ON PAPER on our status page.",
        "The figures are rough. RSA and elliptic curve strengths are the usual classical estimates. The ML-KEM figures are core-SVP estimates for Kyber. The AES quantum figures ignore that Grover's steps run one after another and can't be shared out efficiently."]));
    draw();
  }

  var DEMOS = { mosca: demoMosca, lattice: demoLattice, period: demoPeriod, sizes: demoSizes, hybrid: demoHybrid, gain: demoGain };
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
