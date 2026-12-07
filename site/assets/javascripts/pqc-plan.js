// Post-quantum migration: profile and one-page plan builder (research.cafesecurity.com/pqc/plan/).
// Everything runs in the browser: nothing typed here is sent anywhere. The profile is kept in
// this browser's local storage and can be shared as a link whose data stays after the "#".
// Dated facts (deadlines) come from site/data/pqc.json through pqc-data.js.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  var CONTENT_VERSION = "2026-12-03";
  var STORE_KEY = "csr-pqc-plan";
  var CONTACT_URL = "https://cafesecurity.com/?topic=pqc#contact";

  // ---------- content ----------
  var REGIMES = [
    { id: "us-nss", label: "We supply or run US national security systems", deadlines: ["us-nss", "us-fed"], force: "required" },
    { id: "us-fed", label: "We supply or run other US federal systems", deadlines: ["us-fed", "nist"], force: "required" },
    { id: "eu", label: "We operate in the European Union", deadlines: ["eu"], force: "guidance" },
    { id: "uk", label: "We operate in the United Kingdom", deadlines: ["uk"], force: "guidance" },
    { id: "au", label: "We operate in Australia", deadlines: ["au"], force: "guidance" },
    { id: "fr", label: "We sell security products certified in France", deadlines: ["fr"], force: "guidance" },
    { id: "sg", label: "We are a financial institution in Singapore", deadlines: ["sg"], force: "supervisor" }
  ];
  var ROLES = [
    { id: "rent", label: "We rent it", detail: "Standard laptops, cloud services, software as a service. Most of the change arrives in updates.", steps: [2, 5, 6] },
    { id: "run", label: "We run or build it", detail: "Custom applications, our own servers, our own certificates.", steps: [1, 2, 3, 4, 5, 6, 7, 8] },
    { id: "provide", label: "We provide it to others", detail: "A service or a product that customers depend on. Their deadlines become ours.", steps: [1, 2, 3, 4, 5, 6, 7, 8] }
  ];
  // who: which roles an action is for ("all" or a list). Wording follows the video's plan.
  var STEPS = [
    { n: 1, title: "Own it", actions: [
      { who: "all", text: "Name one accountable person, find a board sponsor and get a budget." },
      { who: "all", text: "Take your target dates from whoever regulates you (see Our dates)." },
      { who: "all", text: "Price the first year now; estimate the rest once you have the inventory." },
      { who: "all", text: "Buy equipment that supports post-quantum algorithms at your next scheduled refresh. Replacing early to meet a deadline is where the cost multiplies." }
    ] },
    { n: 2, title: "Stop creating new exposure", actions: [
      { who: "all", text: "Change your cryptography standard: every new system must support post-quantum or hybrid algorithms." },
      { who: ["rent", "run"], text: "Put the same requirement into every new purchase." },
      { who: ["run"], text: "Put it into every internal project." },
      { who: ["provide"], text: "Put it into the products and services you sell: your customers will be asking you the vendor questions in step 6." }
    ] },
    { n: 3, title: "Find where your cryptography is", actions: [
      { who: "all", text: "Cover web traffic, VPNs, remote access, certificates and code signing first." },
      { who: "all", text: "Include your AI systems: agent identities, signed tool calls, model downloads, and the prompts and data you send to a model." },
      { who: "all", text: "Work in waves. You don't need a complete inventory before you act." }
    ] },
    { n: 4, title: "Rank what you've found", actions: [
      { who: "all", text: "Score each system on how serious and long-lived the exposure is, and on how long the fix will take (Europol's Quantum Safe Financial Forum has published a method)." },
      { who: "all", text: "Expect long-lived equipment such as payment terminals to rank high, and public websites to be an easy early win." }
    ] },
    { n: 5, title: "Take the quick wins", actions: [
      { who: "all", text: "Turn on hybrid key exchange wherever it is just a setting: websites, load balancers, remote access." },
      { who: ["rent"], text: "Check your own settings and certificates on rented services: a provider's upgrade doesn't change those for you." },
      { who: "all", text: "Test the whole path from end to end. Failures tend to turn up in load balancers and content delivery networks, not in the cryptography." },
      { who: "all", text: "Once everything works, switch the old defaults off." }
    ] },
    { n: 6, title: "Bring your vendors with you", actions: [
      { who: "all", text: "Ask the three questions below at every renewal." },
      { who: "all", text: "Treat an answer with no dates in it as a red flag." },
      { who: "all", text: "Where a supplier isn't ready, get a written commitment to deliver the update, with a date." }
    ] },
    { n: 7, title: "Plan the slow part: signatures", actions: [
      { who: "all", text: "Line up certificates, code signing, firmware and the hardware that protects your keys with your refresh cycles." },
      { who: "all", text: "Start with firmware signing: it is often fixed for the life of a device and has to be right on the day you buy it." },
      { who: ["provide"], text: "For products already in customers' hands, publish a dated roadmap and an upgrade path." },
      { who: "all", text: "For anything that cannot be upgraded, contain it and watch it: isolate the system, and monitor live traffic for old cryptography still in use." }
    ] },
    { n: 8, title: "Make it swappable, and measure", actions: [
      { who: "all", text: "Put cryptography in shared libraries, automate key rotation, and make changing an algorithm a setting and not a project." },
      { who: "all", text: "Report the five numbers below to your board every quarter." }
    ] }
  ];
  var MONDAY = [2, 5, 6];
  var VENDOR_QUESTIONS = [
    "Which post-quantum algorithms will you support, and when?",
    "Can your firmware be updated to post-quantum signatures?",
    "Which of our data flows still depend on the old algorithms?"
  ];
  var FIVE_NUMBERS = [
    "How much of the estate is inventoried",
    "How many connections use hybrid key exchange",
    "How many critical vendors have given a dated roadmap",
    "How many new keys are issued post-quantum",
    "How many systems have reached each level of readiness"
  ];
  var ONE_SENTENCE = "Start with what has to stay secret longest, stop creating new exposure, and make changing algorithms a setting.";

  // ---------- profile ----------
  function blankProfile() {
    return { v: 1, org: "", owner: "", regimes: [], financial: false, contract: false, roles: [], longSecret: false, longLived: false };
  }
  function ids(list) { return list.map(function (x) { return x.id; }); }
  // Accept only known values: profiles also arrive from links and storage.
  function cleanProfile(raw) {
    var p = blankProfile();
    if (!raw || typeof raw !== "object") return p;
    var str = function (v) { return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "").slice(0, 80) : ""; };
    var pick = function (v, allowed) {
      if (!Array.isArray(v)) return [];
      return allowed.filter(function (a) { return v.indexOf(a) !== -1; });
    };
    p.org = str(raw.org); p.owner = str(raw.owner);
    p.regimes = pick(raw.regimes, ids(REGIMES));
    p.roles = pick(raw.roles, ids(ROLES));
    p.financial = raw.financial === true; p.contract = raw.contract === true;
    p.longSecret = raw.longSecret === true; p.longLived = raw.longLived === true;
    return p;
  }

  // [1,3,4,5] -> "1, 3 to 5"
  function stepList(ns) {
    var out = [], i = 0;
    while (i < ns.length) {
      var j = i; while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
      out.push(j - i >= 2 ? ns[i] + " to " + ns[j] : ns.slice(i, j + 1).join(", "));
      i = j + 1;
    }
    return out.join(", ");
  }
  function followsText(plan) {
    return plan.follows.map(function (g) { return g.name + " (steps " + stepList(g.steps) + ")"; }).join("; ") + ".";
  }

  // ---------- the plan ----------
  function buildPlan(rawProfile, data) {
    var p = cleanProfile(rawProfile);
    var roles = p.roles.length ? p.roles : ["run"];           // nothing chosen: show the full plan
    var deadlines = (data && data.deadlines) || [];
    var byId = {}; deadlines.forEach(function (d) { byId[d.id] = d; });

    // who is making you
    var forces = REGIMES.filter(function (r) { return p.regimes.indexOf(r.id) !== -1; }).map(function (r) { return r.force; });
    var making;
    if (forces.indexOf("required") !== -1) making = { level: "required", text: "Yes, with dates attached: you supply or run US government systems." };
    else if (p.financial || forces.indexOf("supervisor") !== -1) making = { level: "supervisor", text: "Your supervisor either expects it already or soon will." };
    else if (p.contract) making = { level: "contract", text: "A customer has made it a requirement by writing it into your contract." };
    else making = { level: "guidance", text: "It is guidance, at least for now. A large customer can turn it into a requirement by contract." };

    // dates
    var want = [];
    REGIMES.forEach(function (r) { if (p.regimes.indexOf(r.id) !== -1) r.deadlines.forEach(function (d) { if (want.indexOf(d) === -1) want.push(d); }); });
    if (want.indexOf("nist") === -1) want.push("nist");     // the backstop for everyone who buys products
    if (want.indexOf("windows-p256") === -1) want.push("windows-p256");    // anyone with a public website:
    if (want.indexOf("browsers-p256") === -1) want.push("browsers-p256");  // Windows drops P-256 roots first, then the browsers
    var dates = want.map(function (id) { return byId[id]; }).filter(Boolean)
      .sort(function (a, b) { return a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0; });

    // which official guidance the plan lines up with
    var guidance = ((data && data.guidance) || []);
    var chosen = guidance.filter(function (g) { return g.regimes.some(function (r) { return p.regimes.indexOf(r) !== -1; }); });
    var follows = (chosen.length ? chosen : guidance).map(function (g) { 
      var ns = Array.isArray(g.steps) ? g.steps.slice() : Object.keys(g.steps).map(Number);   // built data file, or pqc.json as it is
      return { id: g.id, name: g.name, steps: ns.sort(function (a, b) { return a - b; }) }; });

    // steps
    var needed = {};
    ROLES.forEach(function (r) { if (roles.indexOf(r.id) !== -1) r.steps.forEach(function (n) { needed[n] = true; }); });
    var urgent = {};
    if (p.longSecret) { needed[5] = true; urgent[5] = "Your data has to stay secret into the 2030s, and traffic recorded today can be decrypted later."; }
    if (p.longLived) { needed[7] = true; urgent[7] = "You depend on equipment that will still be in service after 2035."; }
    var steps = STEPS.map(function (s) {
      var actions = s.actions.filter(function (a) {
        return a.who === "all" || a.who.some(function (w) { return roles.indexOf(w) !== -1; });
      }).map(function (a) { return a.text; });
      return { n: s.n, title: s.title, needed: !!needed[s.n], urgent: urgent[s.n] || "", monday: MONDAY.indexOf(s.n) !== -1 && !!needed[s.n], actions: actions };
    });

    // board brief
    var brief = [
      "Nothing we rely on has been shown to be broken, and " + (making.level === "guidance" ? "governments have now set dates that our customers and suppliers are working to." : "our regulators have now set dates."),
      p.longSecret
        ? "Our exposure today is confidential data in transit that has to stay secret beyond 2030, and we are switching on protection for that this year."
        : "Little of our data has to stay secret beyond 2030, so our exposure today is limited, and we are switching on protection wherever it is only a setting.",
      (p.longLived || roles.indexOf("run") !== -1 || roles.indexOf("provide") !== -1)
        ? "The larger cost is in hardware and suppliers, and we can absorb it through our normal refresh cycles provided we start now."
        : "Most of the change will arrive in our suppliers' updates, and we are asking each of them for dates.",
      "You will see five numbers from us every quarter, so you can hold us to it."
    ];

    var notes = [];
    if (roles.indexOf("provide") !== -1) notes.push("The part of the business that provides to others should move first: your customers' deadlines become your deadlines.");
    if (roles.length === 1 && roles[0] === "rent") notes.push("For rented services the rest of the plan arrives in your providers' updates. Use step 6 to confirm that it does.");
    if (!p.roles.length) notes.push("No role chosen, so this is the full plan for systems you run or build yourself.");

    return { profile: p, roles: roles, making: making, dates: dates, steps: steps, follows: follows, notes: notes, brief: brief,
             monday: steps.filter(function (s) { return s.monday; }).map(function (s) { return s.n; }),
             vendorQuestions: needed[6] ? VENDOR_QUESTIONS.slice() : [], fiveNumbers: FIVE_NUMBERS.slice(), oneSentence: ONE_SENTENCE };
  }

  // ---------- exports ----------
  function mdEscape(s) { return String(s).replace(/([\\`*_{}\[\]<>|])/g, "\\$1"); }
  function toMarkdown(plan, todayIso) {
    var p = plan.profile, out = [];
    out.push("# Post-quantum migration plan" + (p.org ? ": " + mdEscape(p.org) : ""));
    out.push("");
    out.push((p.owner ? "Owner: " + mdEscape(p.owner) + " · " : "") + "Prepared " + todayIso + " · research.cafesecurity.com/pqc/");
    out.push("");
    out.push("**In one sentence:** " + plan.oneSentence);
    out.push("");
    out.push("## Is anyone making us do this?");
    out.push(plan.making.text);
    out.push("");
    out.push("## Our dates");
    out.push("| Who | When | What |"); out.push("| --- | --- | --- |");
    plan.dates.forEach(function (d) { out.push("| " + mdEscape(d.who) + " | " + mdEscape(d.date) + " | " + mdEscape(d.what) + " |"); });
    out.push("");
    if (plan.monday.length) { out.push("**Start on Monday:** steps " + plan.monday.join(", ") + "."); out.push(""); }
    plan.notes.forEach(function (n) { out.push("> " + n); out.push(""); });
    if (plan.follows.length) { out.push("**Guidance this lines up with:** " + followsText(plan) + " The step-by-step mapping is at https://research.cafesecurity.com/pqc/plan/#which-guidance-this-follows"); out.push(""); }
    out.push("## The steps");
    plan.steps.forEach(function (s) {
      if (!s.needed) return;
      out.push("### " + s.n + ". " + s.title + (s.urgent ? " (URGENT)" : ""));
      if (s.urgent) out.push("*" + s.urgent + "*");
      s.actions.forEach(function (a) { out.push("- [ ] " + a); });
      out.push("");
    });
    var skipped = plan.steps.filter(function (s) { return !s.needed; });
    if (skipped.length) { out.push("Not needed for our profile: steps " + skipped.map(function (s) { return s.n; }).join(", ") + "."); out.push(""); }
    if (plan.vendorQuestions.length) {
      out.push("## Three questions for every vendor");
      plan.vendorQuestions.forEach(function (q, i) { out.push((i + 1) + ". " + q); });
      out.push("");
    }
    out.push("## Four sentences for the board");
    plan.brief.forEach(function (b, i) { out.push((i + 1) + ". " + b); });
    out.push("");
    out.push("## Five numbers to report every quarter");
    plan.fiveNumbers.forEach(function (n, i) { out.push((i + 1) + ". " + n + ": ____"); });
    out.push("");
    return out.join("\n");
  }
  function encodeProfile(p) {
    var json = JSON.stringify(cleanProfile(p));
    var b64 = typeof btoa === "function" ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, "utf8").toString("base64");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeProfile(s) {
    try {
      if (typeof s !== "string" || s.length > 2000 || !/^[A-Za-z0-9_-]*$/.test(s)) return null;
      var b64 = s.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var json = typeof atob === "function" ? decodeURIComponent(escape(atob(b64))) : Buffer.from(b64, "base64").toString("utf8");
      return cleanProfile(JSON.parse(json));
    } catch (e) { return null; }
  }

  var api = { stepList: stepList, buildPlan: buildPlan, toMarkdown: toMarkdown, cleanProfile: cleanProfile, encodeProfile: encodeProfile,
              decodeProfile: decodeProfile, REGIMES: REGIMES, ROLES: ROLES, STEPS: STEPS, CONTENT_VERSION: CONTENT_VERSION };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.CSR_PQC_PLAN = api;

  // ---------- page ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") el.textContent = attrs[k];
      else if (k === "on") Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] === true) el.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function load() {
    var fromLink = null;
    var m = /^#p=([A-Za-z0-9_-]+)$/.exec(root.location.hash || "");
    if (m) fromLink = decodeProfile(m[1]);
    if (fromLink) return fromLink;
    try { return cleanProfile(JSON.parse(root.localStorage.getItem(STORE_KEY))); } catch (e) { return blankProfile(); }
  }
  function save(p) { try { root.localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (e) { /* private mode: the page still works */ } }

  function mount(host) {
    var data = root.CSR_PQC_DATA || { deadlines: [] };
    var profile = load();
    var out = h("div", { class: "cs-pqc-out", "aria-live": "polite" });
    var status = h("p", { class: "cs-pqc-status", role: "status" });

    function toggle(list, id, on) {
      var i = list.indexOf(id);
      if (on && i === -1) list.push(id);
      if (!on && i !== -1) list.splice(i, 1);
    }
    function check(label, checked, onChange, detail) {
      var input = h("input", { type: "checkbox", on: { change: function () { onChange(input.checked); update(); } } });
      input.checked = checked;
      return h("label", { class: "cs-pqc-check" }, [input, h("span", {}, [h("strong", { text: label }), detail ? h("small", { text: detail }) : null])]);
    }
    function field(label, key) {
      var input = h("input", { type: "text", maxlength: "80", autocomplete: "off", on: { input: function () { profile[key] = input.value; update(); } } });
      input.value = profile[key];
      return h("label", { class: "cs-pqc-field" }, [h("span", { text: label }), input]);
    }
    function group(title, hint, kids) {
      return h("fieldset", { class: "cs-pqc-group" }, [h("legend", { text: title }), hint ? h("p", { class: "cs-pqc-hint", text: hint }) : null].concat(kids));
    }

    var form = h("form", { class: "cs-pqc-form cs-pqc-noprint", on: { submit: function (e) { e.preventDefault(); } } }, [
      group("1. Is anyone making you do this?", "Tick all that apply. None is a fine answer.", REGIMES.map(function (r) {
        return check(r.label, profile.regimes.indexOf(r.id) !== -1, function (on) { toggle(profile.regimes, r.id, on); });
      }).concat([
        check("We are a regulated financial firm", profile.financial, function (on) { profile.financial = on; }),
        check("A customer requires it in our contract", profile.contract, function (on) { profile.contract = on; })
      ])),
      group("2. How much of the cryptography is yours to change?", "Most organisations hold more than one role.", ROLES.map(function (r) {
        return check(r.label, profile.roles.indexOf(r.id) !== -1, function (on) { toggle(profile.roles, r.id, on); }, r.detail);
      })),
      group("3. Two things that make it more urgent", "", [
        check("Some of our data has to stay secret into the 2030s", profile.longSecret, function (on) { profile.longSecret = on; }, "Makes step 5 urgent."),
        check("We depend on equipment that will still be in service after 2035", profile.longLived, function (on) { profile.longLived = on; }, "Industrial control systems, medical devices, payment terminals. Makes step 7 urgent.")
      ]),
      group("Optional: for the heading of the plan", "Stays in this browser.", [field("Organisation", "org"), field("Plan owner", "owner")])
    ]);

    function render(plan) {
      var p = plan.profile;
      var kids = [];
      kids.push(h("h2", { class: "cs-pqc-plan-title", text: "Post-quantum migration plan" + (p.org ? ": " + p.org : "") }));
      kids.push(h("p", { class: "cs-pqc-plan-meta", text: (p.owner ? "Owner: " + p.owner + " · " : "") + "Prepared " + today() + " · research.cafesecurity.com/pqc/" }));
      kids.push(h("p", { class: "cs-pqc-one" }, [h("strong", { text: "In one sentence: " }), plan.oneSentence]));
      kids.push(h("div", { class: "cs-pqc-cols" }, [
        h("div", {}, [h("h3", { text: "Is anyone making us do this?" }), h("p", { text: plan.making.text }),
          plan.monday.length ? h("p", { class: "cs-pqc-monday" }, [h("strong", { text: "Start on Monday: " }), "steps " + plan.monday.join(", ") + "."]) : null
        ].concat(plan.notes.map(function (n) { return h("p", { class: "cs-pqc-note", text: n }); }))),
        h("div", {}, [h("h3", { text: "Our dates" }), h("table", { class: "cs-pqc-dates" }, [h("tbody", {}, plan.dates.map(function (d) {
          return h("tr", {}, [h("th", { scope: "row", text: d.date }), h("td", {}, [h("strong", { text: d.who + ". " }), d.what])]);
        }))]),
          plan.follows.length ? h("p", { class: "cs-pqc-follows" }, [h("strong", { text: "Guidance this lines up with: " }), followsText(plan)]) : null])
      ]));
      kids.push(h("h3", { text: "The steps" }));
      kids.push(h("ol", { class: "cs-pqc-steps" }, plan.steps.map(function (s) {
        var cls = "cs-pqc-step" + (s.needed ? "" : " is-off") + (s.urgent ? " is-urgent" : "") + (s.monday ? " is-monday" : "");
        return h("li", { class: cls, value: String(s.n) }, [
          h("p", { class: "cs-pqc-step-title" }, [h("strong", { text: s.title }),
            s.urgent ? h("span", { class: "cs-pqc-tag is-urgent", text: "Urgent" }) : null,
            s.monday ? h("span", { class: "cs-pqc-tag is-monday", text: "Monday" }) : null,
            s.needed ? null : h("span", { class: "cs-pqc-tag", text: "Not needed for your profile" })]),
          s.urgent ? h("p", { class: "cs-pqc-why", text: s.urgent }) : null,
          s.needed ? h("ul", {}, s.actions.map(function (a) { return h("li", { text: a }); })) : null
        ]);
      })));
      var lower = [];
      if (plan.vendorQuestions.length) lower.push(h("div", {}, [h("h3", { text: "Three questions for every vendor" }), h("ol", {}, plan.vendorQuestions.map(function (q) { return h("li", { text: q }); }))]));
      lower.push(h("div", {}, [h("h3", { text: "Four sentences for the board" }), h("ol", {}, plan.brief.map(function (b) { return h("li", { text: b }); }))]));
      lower.push(h("div", {}, [h("h3", { text: "Five numbers, every quarter" }), h("ol", {}, plan.fiveNumbers.map(function (n) { return h("li", { text: n }); }))]));
      kids.push(h("div", { class: "cs-pqc-cols cs-pqc-lower" }, lower));
      out.replaceChildren.apply(out, kids);
    }

    function flash(msg) { status.textContent = msg; root.setTimeout(function () { if (status.textContent === msg) status.textContent = ""; }, 4000); }
    function copy(text, done) {
      if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(text).then(function () { flash(done); }, function () { flash("Copying was blocked by the browser."); });
      else flash("Copying isn't available in this browser.");
    }
    function download(name, text) {
      var a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" })), download: name });
      document.body.appendChild(a); a.click(); a.remove();
      root.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
    var plan;
    var tools = h("div", { class: "cs-pqc-tools cs-pqc-noprint" }, [
      h("button", { type: "button", class: "md-button md-button--primary", text: "Print or save as PDF", on: { click: function () {
        document.documentElement.classList.add("cs-pqc-printing"); root.print();
      } } }),
      h("button", { type: "button", class: "md-button", text: "Copy as Markdown", on: { click: function () { copy(toMarkdown(plan, today()), "Copied."); } } }),
      h("button", { type: "button", class: "md-button", text: "Download Markdown", on: { click: function () { download("post-quantum-plan.md", toMarkdown(plan, today())); } } }),
      h("button", { type: "button", class: "md-button", text: "Copy a link to this profile", on: { click: function () {
        copy(root.location.origin + root.location.pathname + "#p=" + encodeProfile(profile), "Link copied. Anyone with the link can read the profile.");
      } } }),
      h("button", { type: "button", class: "md-button", text: "Start again", on: { click: function () {
        profile = blankProfile(); save(profile); host.replaceChildren(); mount(host);
      } } }),
      status
    ]);
    root.addEventListener("afterprint", function () { document.documentElement.classList.remove("cs-pqc-printing"); });

    var talk = h("p", { class: "cs-pqc-talk cs-pqc-noprint" }, [
      "Want a second pair of eyes on your plan? ",
      h("a", { href: CONTACT_URL, rel: "noopener", text: "Talk to us at Café Security" }), "."
    ]);

    function update() { save(profile); plan = buildPlan(profile, data); render(plan); }
    host.replaceChildren(form, tools, out, talk);
    update();
  }

  function start() { var host = document.getElementById("pqc-plan"); if (host) mount(host); }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);   // Material's instant navigation
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);
