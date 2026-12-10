/* Framework pages (/framework/): filters for the AI risk map, the EchoLeak step-through and the
   three Impact dials. Everything here reads what the page already holds: no storage, no network,
   and text goes in with textContent only. Without JavaScript the pages show the full map, every
   case, every step and the dials as a table.
   Licence: MIT. Café Security Research. */
(function (root) {
  "use strict";

  /* ---------- Pure helpers (tested in tests/framework.test.mjs) ---------- */

  // Does a case with this region and ring pass the filters? An empty filter matches everything.
  function matches(item, f) {
    if (f.region && item.region !== f.region) return false;
    if (f.ring && item.ring !== f.ring) return false;
    if (f.recent && !item.recent) return false;
    return true;
  }

  // Radius of the illustrated blast circle for breadth, depth and time, each 1 to 3. The circle's
  // area grows with breadth x depth x time, so the radius grows with its square root.
  function blastRadius(b, d, t, rMin, rMax) {
    var v = Math.max(1, Math.min(27, b * d * t));
    var f = (Math.sqrt(v) - 1) / (Math.sqrt(27) - 1);
    return rMin + (rMax - rMin) * f;
  }

  function sizeWord(b, d, t) {
    var v = b * d * t;
    return v <= 2 ? "small" : v <= 8 ? "moderate" : v <= 18 ? "large" : "very large";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { matches: matches, blastRadius: blastRadius, sizeWord: sizeWord };
  }
  if (typeof document === "undefined") return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function parse(attr) {
    try { var v = JSON.parse(attr || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- The map: filter by region, ring and date ---------- */
  function explorer(box) {
    if (box.getAttribute("data-ready")) return;
    box.setAttribute("data-ready", "1");
    var regions = parse(box.getAttribute("data-regions")), rings = parse(box.getAttribute("data-rings"));
    var bar = box.querySelector(".cs-fw-filters"), showing = box.querySelector(".cs-fw-showing");
    if (!bar || !showing || !regions.length || !rings.length) return;
    var cards = box.querySelectorAll("li.cs-fw-case"), pins = box.querySelectorAll(".fw-pin");
    var secs = box.querySelectorAll(".fw-sec"), groups = box.querySelectorAll(".cs-fw-group");
    var f = { region: "", ring: "", recent: false }, buttons = [];

    function item(node) {
      return { region: node.getAttribute("data-region"), ring: node.getAttribute("data-ring"),
               recent: node.getAttribute("data-recent") === "1" };
    }
    var recentPins = {};
    each(cards, function (c) { if (c.getAttribute("data-recent") === "1") recentPins["case-" + c.id.slice(5)] = true; });

    function group(title, key, options) {
      var g = el("div", "cs-fw-fgroup");
      g.setAttribute("role", "group");
      g.setAttribute("aria-label", title);
      g.appendChild(el("span", "cs-fw-fgroup-t", title));
      options.forEach(function (o) {
        var b = el("button", "cs-chip", o[1]);
        b.type = "button";
        b.addEventListener("click", function () { f[key] = o[0]; apply(); });
        buttons.push({ b: b, key: key, value: o[0] });
        g.appendChild(b);
      });
      bar.appendChild(g);
    }
    group("Who is driving it", "region", [["", "All"]].concat(regions.map(function (r) { return [r[0], r[2]]; })));
    group("Who is harmed first", "ring", [["", "All"]].concat(rings.map(function (r) { return [r[0], r[1]]; })));
    group("When", "recent", [[false, "All cases"], [true, "Autumn 2026"]]);
    bar.hidden = false;
    box.classList.add("is-js");

    function name(list, id) { for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i]; return null; }

    function apply() {
      var shown = 0;
      each(cards, function (c) { var ok = matches(item(c), f); c.hidden = !ok; if (ok) shown++; });
      each(groups, function (g) { g.hidden = !g.querySelector("li.cs-fw-case:not([hidden])"); });
      each(pins, function (p) {
        var it = item(p);
        it.recent = !!recentPins["case-" + p.getAttribute("data-case")];
        p.classList.toggle("is-dim", !matches(it, f));
      });
      each(secs, function (s) {
        var it = item(s);
        s.classList.toggle("is-dim", !!((f.region && it.region !== f.region) || (f.ring && it.ring !== f.ring)));
      });
      buttons.forEach(function (x) { x.b.setAttribute("aria-pressed", f[x.key] === x.value ? "true" : "false"); });
      var parts = [];
      var r = name(regions, f.region), g = name(rings, f.ring);
      if (r) parts.push(r[1] + ": " + r[3].charAt(0).toLowerCase() + r[3].slice(1));
      if (g) parts.push(g[1] + ": " + g[2].charAt(0).toLowerCase() + g[2].slice(1));
      var head = "Showing " + shown + " of " + cards.length + " cases" + (f.recent ? " from autumn 2026" : "") + ".";
      showing.textContent = head + (shown ? "" : " We have no case here yet, which does not mean the risk is absent.") +
        (parts.length ? " " + parts.join(" ") : "");
    }

    // Choosing a sector filters to that region and ring; choosing a hidden case's pin shows everything.
    each(secs, function (s) {
      s.addEventListener("click", function () { f.region = s.getAttribute("data-region"); f.ring = s.getAttribute("data-ring"); apply(); });
    });
    each(pins, function (p) {
      p.addEventListener("click", function () {
        var card = document.getElementById("case-" + p.getAttribute("data-case"));
        if (card && card.hidden) { f.region = ""; f.ring = ""; f.recent = false; apply(); }
      });
    });
    apply();
  }

  /* ---------- EchoLeak: one step at a time ---------- */
  function stepper(box) {
    if (box.getAttribute("data-ready")) return;
    box.setAttribute("data-ready", "1");
    var list = box.querySelector("ol.cs-fw-steps");
    var steps = box.querySelectorAll("li.cs-fw-step");
    if (!list || steps.length < 2) return;
    var nav = el("div", "cs-fw-stepnav");
    var prev = el("button", "md-button", "Previous step"), next = el("button", "md-button md-button--primary", "Next step");
    prev.type = next.type = "button";
    var pos = el("span", "cs-fw-pos");
    pos.setAttribute("aria-live", "polite");
    nav.appendChild(prev); nav.appendChild(next); nav.appendChild(pos);
    box.insertBefore(nav, list);
    var i = 0;
    function show() {
      each(steps, function (s, k) { s.classList.toggle("is-current", k === i); });
      prev.hidden = i === 0;
      next.textContent = i === steps.length - 1 ? "Start again" : "Next step";
      pos.textContent = "Step " + (i + 1) + " of " + steps.length;
    }
    prev.addEventListener("click", function () { if (i > 0) { i--; show(); } });
    next.addEventListener("click", function () { i = i === steps.length - 1 ? 0 : i + 1; show(); });
    box.classList.add("is-js");
    show();
  }

  /* ---------- Impact: three dials and an illustrated blast radius ---------- */
  function dials(box) {
    if (box.getAttribute("data-ready")) return;
    box.setAttribute("data-ready", "1");
    var spec = parse(box.getAttribute("data-dials"));
    if (spec.length !== 3) return;
    var left = el("div", "cs-fw-dial-list"), right = el("div", "cs-fw-blast");
    var svg = svgEl("svg", { viewBox: "0 0 200 200", role: "img", "aria-hidden": "true" });
    svg.appendChild(svgEl("circle", { "class": "fw-ref", cx: 100, cy: 100, r: 92 }));
    var blast = svgEl("circle", { "class": "fw-blast", cx: 100, cy: 100, r: 40 });
    svg.appendChild(blast);
    svg.appendChild(svgEl("circle", { "class": "fw-agent", cx: 100, cy: 100, r: 9 }));
    var summary = el("p");
    summary.setAttribute("aria-live", "polite");
    right.appendChild(svg); right.appendChild(summary);
    right.appendChild(el("p", null, "Our illustration, not a measurement."));
    var inputs = [];
    spec.forEach(function (d, k) {
      var wrap = el("div", "cs-fw-dial"), id = "fw-dial-" + String(d.id).replace(/[^a-z0-9-]/gi, "");
      var label = el("label", null, d.name);
      label.setAttribute("for", id);
      label.appendChild(el("span", null, d.q));
      var input = el("input");
      input.type = "range"; input.min = "1"; input.max = "3"; input.step = "1"; input.value = String(k === 0 ? 2 : k === 1 ? 2 : 3);
      input.id = id;
      var level = el("p"), ctl = el("p", "cs-fw-ctl");
      input.addEventListener("input", update);
      wrap.appendChild(label); wrap.appendChild(input); wrap.appendChild(level); wrap.appendChild(ctl);
      left.appendChild(wrap);
      inputs.push({ d: d, input: input, level: level, ctl: ctl });
    });
    box.appendChild(left); box.appendChild(right);
    function update() {
      var v = inputs.map(function (x) {
        var n = Math.max(1, Math.min(3, parseInt(x.input.value, 10) || 1)), lv = x.d.levels[n - 1];
        x.level.textContent = lv[0];
        x.ctl.textContent = "Control: " + lv[1];
        x.input.setAttribute("aria-valuetext", lv[0]);
        return n;
      });
      blast.setAttribute("r", blastRadius(v[0], v[1], v[2], 14, 92).toFixed(1));
      summary.textContent = "Blast radius: " + sizeWord(v[0], v[1], v[2]) + ".";
    }
    update();
  }

  function start() {
    var e = document.getElementById("fw-explorer"); if (e) explorer(e);
    var s = document.getElementById("fw-echoleak"); if (s) stepper(s);
    var d = document.getElementById("fw-dials"); if (d) dials(d);
  }
  if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(typeof window !== "undefined" ? window : this);
