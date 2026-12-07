// Blockchain guide: the small interactive pieces (research.cafesecurity.com/pq-blockchain/).
// Everything runs in the browser; nothing typed or chosen here is sent anywhere or stored.
//  - a step-through for flow diagrams
//  - a toy key explorer on a tiny textbook curve (y^2 = x^3 + 2x + 2 over the integers mod 17)
//  - a calculator that turns a curve size and a kind of attack into bits of security
//  - a role picker for the "what to do" page
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  // ---- Toy curve. 19 points including the point at infinity; G = (5, 1) generates all of them.
  var P = 17, A = 2, G = [5, 1], ORDER = 19;
  function mod(a, m) { return ((a % m) + m) % m; }
  function inv(a) { a = mod(a, P); for (var i = 1; i < P; i++) if ((a * i) % P === 1) return i; return 0; }
  function add(p, q) {
    if (!p) return q; if (!q) return p;
    if (p[0] === q[0] && mod(p[1] + q[1], P) === 0) return null;          // p + (-p) = infinity
    var s = (p[0] === q[0] && p[1] === q[1])
      ? mod((3 * p[0] * p[0] + A) * inv(2 * p[1]), P)                     // tangent (doubling)
      : mod((q[1] - p[1]) * inv(q[0] - p[0]), P);                         // chord
    var x = mod(s * s - p[0] - q[0], P);
    return [x, mod(s * (p[0] - x) - p[1], P)];
  }
  function mul(k) { var r = null; for (var i = 0; i < k; i++) r = add(r, G); return r; }
  function onCurve(p) { return mod(p[1] * p[1] - (p[0] * p[0] * p[0] + A * p[0] + 2), P) === 0; }

  // ---- Bits of security for a group of about 2^n elements.
  // "rho": the best published attack (Pollard's rho), about the square root of the group size.
  // "cube": what a cube-root attack would give. No such attack has been published.
  function bits(n, kind) { return kind === "rho" ? n / 2 : kind === "cube" ? n / 3 : NaN; }
  var CURVES = [
    { id: "secp256k1", name: "secp256k1 (Bitcoin, Ethereum, TRON)", n: 256 },
    { id: "ed25519", name: "Ed25519 (Solana)", n: 252.6 },
    { id: "p256", name: "P-256 (web certificates, passkeys)", n: 256 },
    { id: "p384", name: "P-384 (kept in the NSA's guidance)", n: 384 }
  ];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(text, fn) { var b = el("button", "md-button cs-pqb-btn", text); b.type = "button"; b.addEventListener("click", fn); return b; }

  function stepper(flow) {
    if (flow.getAttribute("data-ready")) return; flow.setAttribute("data-ready", "1");
    var details = flow.nextElementSibling;
    if (!details || !details.classList.contains("cs-flow-details")) return;
    var steps = flow.children, notes = details.children, i = 0;
    details.classList.add("is-stepping");
    var bar = el("div", "cs-pqb-bar"), count = el("span", "cs-pqb-small");
    function show() {
      for (var k = 0; k < steps.length; k++) { steps[k].classList.toggle("is-on", k === i); notes[k].hidden = k !== i; }
      count.textContent = "Step " + (i + 1) + " of " + steps.length;
      back.disabled = i === 0; next.disabled = i === steps.length - 1;
    }
    var back = button("Back", function () { if (i > 0) { i--; show(); } });
    var next = button("Next", function () { if (i < steps.length - 1) { i++; show(); } });
    bar.appendChild(back); bar.appendChild(next); bar.appendChild(count);
    details.parentNode.insertBefore(bar, details);
    details.setAttribute("aria-live", "polite");
    show();
  }

  function sha(text) {
    if (!(root.crypto && root.crypto.subtle)) return Promise.resolve("");
    return root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf).slice(0, 4), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    });
  }

  function toy(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    var k = 7;
    var bar = el("div", "cs-pqb-bar"), kOut = el("strong", "cs-pqb-num");
    var out = el("dl", "cs-pqb-toy"), search = el("p");
    function row(label, cls) { var dt = el("dt", null, label), dd = el("dd", cls); out.appendChild(dt); out.appendChild(dd); return dd; }
    var dPriv = row("Private key (you choose it, and keep it secret)"), dPub = row("Public key (the curve step)"), dAddr = row("Address (a hash of the public key)");
    function show() {
      var pt = mul(k);
      kOut.textContent = String(k);
      dPriv.textContent = k + ", a number from 1 to " + (ORDER - 1);
      dPub.textContent = "The point (" + pt[0] + ", " + pt[1] + "): the starting point (5, 1) added to itself " + k + " times";
      sha(pt[0] + "," + pt[1]).then(function (h) { dAddr.textContent = h ? "0x" + h + "… (the first bytes of SHA-256 of the point)" : "Your browser cannot compute this here."; });
      search.textContent = "Going backwards from (" + pt[0] + ", " + pt[1] + ") means trying keys until one fits. Here that takes at most " + (ORDER - 1) + " tries. On a real curve there are about 2^256 keys, and the best published method still needs about 2^128 steps.";
    }
    bar.appendChild(button("−", function () { k = k > 1 ? k - 1 : ORDER - 1; show(); }));
    bar.appendChild(kOut);
    bar.appendChild(button("+", function () { k = k < ORDER - 1 ? k + 1 : 1; show(); }));
    host.appendChild(el("p", "cs-pqb-label", "Choose a private key"));
    host.appendChild(bar); host.appendChild(out); host.appendChild(search);
    host.appendChild(el("p", "cs-pqb-small", "Toy numbers: the curve y² = x³ + 2x + 2 over the whole numbers mod 17, which has 19 points. Real curves work the same way with numbers 77 digits long."));
    show();
  }

  function calc(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    var label = el("label", "cs-pqb-label", "Choose a curve"), sel = el("select", "cs-pqb-input");
    sel.id = "pqb-curve"; label.htmlFor = sel.id;
    CURVES.forEach(function (c) { var o = el("option", null, c.name); o.value = c.id; sel.appendChild(o); });
    var out = el("dl", "cs-pqb-toy");
    function row(label) { var dt = el("dt", null, label), dd = el("dd"); out.appendChild(dt); out.appendChild(dd); return dd; }
    var a = row("Best published attack on classical computers"), b = row("If a cube-root attack existed (claimed, not shown)"), c = row("With a large quantum computer");
    function fmt(x) { return "about 2^" + Math.round(x) + " steps"; }
    function show() {
      var cv = CURVES.filter(function (x) { return x.id === sel.value; })[0];
      a.textContent = fmt(bits(cv.n, "rho")) + ": far out of reach";
      var cube = bits(cv.n, "cube");
      b.textContent = fmt(cube) + (cube < 100 ? ": enormous, yet in our reading no longer out of reach for the best-funded attacker" : ": still far out of reach");
      c.textContent = "Broken. The work grows only modestly with the size of the curve, so a bigger curve buys little.";
    }
    sel.addEventListener("change", show);
    host.appendChild(label); host.appendChild(sel); host.appendChild(out);
    host.appendChild(el("p", "cs-pqb-small", "This is arithmetic, and says nothing about whether such an attack exists. The square-root figure is Pollard's rho method; the cube-root line shows what the unverified claim of December 2026 would mean if true."));
    show();
  }

  function roles(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    function section(h) {
      var nodes = [h], n = h.nextElementSibling;
      while (n && n.tagName !== "H2" && !n.classList.contains("cs-page-nav")) { nodes.push(n); n = n.nextElementSibling; }
      return nodes;
    }
    var links = host.querySelectorAll("a.cs-role"), groups = {}, extras = [], current = null;
    Array.prototype.forEach.call(links, function (a) {
      var id = a.getAttribute("data-role"), h = document.getElementById(id);
      if (h) groups[id] = { link: a, title: a.querySelector(".cs-role-name").textContent, nodes: section(h) };
    });
    Array.prototype.forEach.call(document.querySelectorAll("h2[data-for]"), function (h) {
      extras.push({ roles: h.getAttribute("data-for").split(" "), nodes: section(h) });
    });
    var summary = document.querySelector(".md-content .admonition.abstract");
    var grid = host.querySelector(".cs-roles-grid"), label = host.querySelector(".cs-roles-label");
    var bar = el("div", "cs-roles-bar"); bar.setAttribute("aria-live", "polite"); bar.hidden = true;
    var said = el("p", "cs-roles-now"), change = el("button", "md-button cs-pqb-btn", "Change role"), all = el("button", "md-button cs-pqb-btn", "Show every role");
    change.type = all.type = "button";
    bar.appendChild(said); bar.appendChild(change); bar.appendChild(all); host.appendChild(bar);
    var again = el("p", "cs-roles-again"), againBtn = el("button", "md-button cs-pqb-btn", "Pick another role");
    againBtn.type = "button"; again.appendChild(againBtn); again.hidden = true;
    var foot = document.querySelector(".md-content .cs-page-nav");
    if (foot) foot.parentNode.insertBefore(again, foot);

    function setHash(id) {
      try { history.replaceState(null, "", id ? "#" + id : location.pathname + location.search); } catch (err) { /* ignore */ }
    }
    function show(id, scroll) {
      current = id && groups[id] ? id : null;
      Object.keys(groups).forEach(function (k) {
        groups[k].nodes.forEach(function (n) { n.hidden = !!current && k !== current; });
        groups[k].link.setAttribute("aria-current", k === current ? "true" : "false");
      });
      extras.forEach(function (x) { x.nodes.forEach(function (n) { n.hidden = !!current && x.roles.indexOf(current) < 0; }); });
      if (summary) summary.hidden = !!current;
      grid.hidden = label.hidden = !!current; bar.hidden = again.hidden = !current;
      said.innerHTML = "";
      if (current) { said.appendChild(document.createTextNode("Showing advice for ")); said.appendChild(el("strong", "", groups[current].title)); }
      if (scroll && current) host.scrollIntoView({ block: "start" });
    }
    Object.keys(groups).forEach(function (id) {
      groups[id].link.addEventListener("click", function (ev) { ev.preventDefault(); show(id, true); setHash(id); });
    });
    change.addEventListener("click", function () { grid.hidden = label.hidden = false; bar.hidden = true; var a = groups[current] && groups[current].link; if (a) a.focus(); });
    againBtn.addEventListener("click", function () { grid.hidden = label.hidden = false; bar.hidden = true; host.scrollIntoView({ block: "start" }); });
    all.addEventListener("click", function () { show(null); setHash(null); host.scrollIntoView({ block: "start" }); });
    function fromHash() {
      var id = decodeURIComponent((location.hash || "").slice(1));
      if (groups[id]) { show(id, true); return; }
      var target = id && document.getElementById(id);
      if (target && current) { var n = target; while (n && n !== document.body) { if (n.hidden) { show(null); target.scrollIntoView(); return; } n = n.parentElement; } }
    }
    window.addEventListener("hashchange", fromHash);
    show(null); fromHash();
  }

  var api = { add: add, mul: mul, onCurve: onCurve, bits: bits, ORDER: ORDER, G: G, CURVES: CURVES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CSR_PQB_GUIDE = api;

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("ol.cs-flow[data-stepper]"), stepper);
    var t = document.getElementById("pqb-toy"); if (t) toy(t);
    var c = document.getElementById("pqb-calc"); if (c) calc(c);
    var r = document.getElementById("pqb-roles"); if (r) roles(r);
  }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);
