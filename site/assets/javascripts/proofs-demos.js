// Machine-checked proofs: two small demos (research.cafesecurity.com/proofs/examples/).
// Each is mounted on <div class="cs-pqc-demo" data-proofs-demo="NAME">. Everything is computed in
// the page; nothing is sent anywhere or stored. The logic is exported for tests.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  // ---------- 1. an access rule, checked in every case ----------
  // Three facts about a request, each true or false, give eight cases. The promise to check:
  // "only an owner or an admin can read".
  var RULES = [
    { id: "owner-or-admin", name: "owner OR admin", code: "isOwner || isAdmin",
      fn: function (c) { return c.owner || c.admin; } },
    { id: "plus-link", name: "owner OR admin OR has a share link", code: "isOwner || isAdmin || hasLink",
      fn: function (c) { return c.owner || c.admin || c.link; } },
    { id: "admin-and-link", name: "owner OR (admin AND has a share link)", code: "isOwner || (isAdmin && hasLink)",
      fn: function (c) { return c.owner || (c.admin && c.link); } },
    { id: "not-owner", name: "admin OR NOT owner (a typo)", code: "isAdmin || !isOwner",
      fn: function (c) { return c.admin || !c.owner; } }
  ];
  function cases() {
    var out = [];
    [false, true].forEach(function (owner) {
      [false, true].forEach(function (admin) {
        [false, true].forEach(function (link) { out.push({ owner: owner, admin: admin, link: link }); });
      });
    });
    return out;
  }
  // The promise: reading is allowed only when the person is an owner or an admin.
  function promiseHolds(c, allowed) { return !allowed || c.owner || c.admin; }
  function checkRule(rule) {
    var rows = cases().map(function (c) {
      var allowed = !!rule.fn(c);
      return { c: c, allowed: allowed, ok: promiseHolds(c, allowed) };
    });
    var bad = rows.filter(function (r) { return !r.ok; });
    return { rows: rows, proved: bad.length === 0, counterexamples: bad.map(function (r) { return r.c; }) };
  }

  // ---------- 2. spot the bad specification ----------
  // Candidate "sorting" functions, and the clauses a specification can demand of the output.
  function sorted(xs) { return xs.slice().sort(function (a, b) { return a - b; }); }
  var CANDIDATES = [
    { id: "real", name: "A real sort", fn: sorted },
    { id: "delete", name: "Delete everything", fn: function () { return []; } },
    { id: "first", name: "Keep only the first item", fn: function (xs) { return xs.slice(0, 1); } },
    { id: "dedupe", name: "Sort, then drop repeats", fn: function (xs) {
      return sorted(xs).filter(function (x, i, a) { return i === 0 || a[i - 1] !== x; }); } },
    { id: "zeros", name: "Replace every item with 0", fn: function (xs) { return xs.map(function () { return 0; }); } },
    { id: "same", name: "Return the input unchanged", fn: function (xs) { return xs.slice(); } }
  ];
  function inOrder(out) { for (var i = 1; i < out.length; i++) if (out[i - 1] > out[i]) return false; return true; }
  function sameLength(input, out) { return input.length === out.length; }
  // Same items with the same counts: the output is a rearrangement (permutation) of the input.
  function sameItems(input, out) {
    var a = sorted(input), b = sorted(out);
    return a.length === b.length && a.every(function (x, i) { return x === b[i]; });
  }
  var CLAUSES = [
    { id: "order", name: "The output is in order", lean: "isSorted (f xs)", test: function (i, o) { return inOrder(o); } },
    { id: "length", name: "The output is as long as the input", lean: "(f xs).length = xs.length", test: sameLength },
    { id: "items", name: "The output has the same items as the input, as often", lean: "f xs ~ xs", test: sameItems }
  ];
  // Sample inputs. A proof covers every list; the page can only try some.
  var SAMPLES = [[], [5], [3, 1, 2], [2, 2, 1], [4, 3, 2, 1, 0], [7, 0, 7, 3]];
  function meets(candidate, clauseIds) {
    var clauses = CLAUSES.filter(function (c) { return clauseIds.indexOf(c.id) !== -1; });
    for (var k = 0; k < SAMPLES.length; k++) {
      var input = SAMPLES[k], out = candidate.fn(input.slice());
      for (var j = 0; j < clauses.length; j++) {
        if (!clauses[j].test(input, out)) return { ok: false, input: input, out: out, clause: clauses[j].id };
      }
    }
    return { ok: true };
  }
  function passing(clauseIds) {
    return CANDIDATES.filter(function (c) { return meets(c, clauseIds).ok; }).map(function (c) { return c.id; });
  }

  var api = { RULES: RULES, cases: cases, checkRule: checkRule, CANDIDATES: CANDIDATES, CLAUSES: CLAUSES,
              SAMPLES: SAMPLES, meets: meets, passing: passing, inOrder: inOrder, sameItems: sameItems };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.CSR_PROOFS_DEMOS = api;

  // ---------- drawing helpers (DOM only; no HTML strings) ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") el.textContent = attrs[k];
      else if (k === "on") Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function verdict(ok, text) { return h("p", { class: "cs-pqc-verdict " + (ok ? "is-ok" : "is-bad"), role: "status", text: text }); }
  function curious(lines) {
    return h("details", { class: "cs-pqc-curious" }, [h("summary", { text: "For the curious" })].concat(lines.map(function (l) { return h("p", { text: l }); })));
  }
  var WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];
  function yn(b) { return b ? "yes" : "no"; }
  function describe(c) { return "owner " + yn(c.owner) + ", admin " + yn(c.admin) + ", share link " + yn(c.link); }

  function demoAccess(host) {
    var current = RULES[0].id;
    var out = h("div", {});
    function draw() {
      var rule = RULES.filter(function (r) { return r.id === current; })[0], res = checkRule(rule);
      var head = h("tr", {}, ["Owner", "Admin", "Link", "Can read", "Promise kept"].map(function (t) { return h("th", { scope: "col", text: t }); }));
      var body = h("tbody", {}, res.rows.map(function (r) {
        return h("tr", { class: r.ok ? "" : "is-bad" }, [
          h("td", { text: yn(r.c.owner) }), h("td", { text: yn(r.c.admin) }), h("td", { text: yn(r.c.link) }),
          h("td", { text: yn(r.allowed) }), h("td", { text: r.ok ? "✓ yes" : "✗ no" })
        ]);
      }));
      out.replaceChildren(
        h("p", { class: "cs-pf-code" }, [h("code", { text: "canRead = " + rule.code })]),
        h("div", { class: "cs-pf-tablewrap" }, [h("table", { class: "cs-pf-cases" }, [h("thead", {}, [head]), body])]),
        res.proved
          ? verdict(true, "Proved: the promise holds in all eight cases, so nobody without a role can read.")
          : verdict(false, "Not proved. Counterexample: " + describe(res.counterexamples[0]) + ". " +
              (res.counterexamples.length > 1 ? "There are " + res.counterexamples.length + " such cases." : "That is the only such case."))
      );
    }
    var group = h("fieldset", { class: "cs-pf-choices" }, [h("legend", { text: "Pick the rule the code implements" })].concat(RULES.map(function (r, i) {
      var input = h("input", { type: "radio", name: "cs-pf-rule", value: r.id, checked: i === 0 ? "checked" : null,
        on: { change: function () { current = r.id; draw(); } } });
      return h("label", {}, [input, " " + r.name]);
    })));
    host.replaceChildren(
      group,
      h("p", { class: "cs-pqc-hint", text: "The promise to check: only an owner or an admin can read." }),
      out,
      curious(["With three yes-or-no facts there are only eight cases, so trying them all is a complete proof. Lean's cases tactic does exactly this in the example above.",
        "Real policies depend on numbers, strings and lists, with more cases than any computer could try. That is where a proof by reasoning, checked by Lean, replaces trying every case."])
    );
    draw();
  }

  function demoSpec(host) {
    var chosen = ["order"];
    var out = h("div", {});
    function draw() {
      var pass = passing(chosen);
      var list = h("ul", { class: "cs-pf-cands" }, CANDIDATES.map(function (c) {
        var r = meets(c, chosen);
        var why = r.ok ? "meets the specification" : "fails: for " + JSON.stringify(r.input) + " it returns " + JSON.stringify(r.out);
        return h("li", { class: r.ok ? "is-pass" : "is-fail" }, [
          h("span", { class: "cs-pf-mark", "aria-hidden": "true", text: r.ok ? "✓" : "✗" }),
          h("strong", { text: c.name }), h("span", { class: "cs-pf-why", text: " " + why })
        ]);
      }));
      var wrong = pass.filter(function (id) { return id !== "real"; }).length;
      var msg = chosen.length === 0
        ? verdict(false, "With no clauses, the specification promises nothing, and every function meets it.")
        : wrong === 0
          ? verdict(true, "Only the real sort meets this specification. This is the one to prove.")
          : verdict(false, (wrong === 1 ? "One wrong function also meets" : WORDS[wrong] + " wrong functions also meet") +
              " this specification. A proof of it would be valid and worthless.");
      out.replaceChildren(list, msg);
    }
    var group = h("fieldset", { class: "cs-pf-choices" }, [h("legend", { text: "What must a sort promise?" })].concat(CLAUSES.map(function (c) {
      var input = h("input", { type: "checkbox", value: c.id, checked: chosen.indexOf(c.id) !== -1 ? "checked" : null,
        on: { change: function () {
          chosen = CLAUSES.map(function (x) { return x.id; }).filter(function (id) {
            var el = group.querySelector('input[value="' + id + '"]'); return el && el.checked; });
          draw(); } } });
      return h("label", {}, [input, " " + c.name + " ", h("code", { text: c.lean })]);
    })));
    host.replaceChildren(
      group,
      h("p", { class: "cs-pqc-hint", text: "Each function is tried on six sample lists: " + SAMPLES.map(function (s) { return JSON.stringify(s); }).join(", ") + "." }),
      out,
      curious(["The page can only try sample lists. A Lean proof covers every list, which is why the specification has to be right: Lean will faithfully prove whatever you asked for.",
        "In Lean, \"same items, as often\" is the permutation relation, written xs ~ ys. \"In order\" plus \"a permutation of the input\" is the standard specification of sorting."])
    );
    draw();
  }

  var DEMOS = { access: demoAccess, spec: demoSpec };
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-proofs-demo]"), function (host) {
      var fn = DEMOS[host.getAttribute("data-proofs-demo")];
      if (fn && !host.hasAttribute("data-ready")) { host.setAttribute("data-ready", ""); fn(host); }
    });
  }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);
