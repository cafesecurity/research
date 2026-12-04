/* Diagrams for the blockchain guide's first two pages: tabs, step-through address derivation,
   a live hash, a chain of blocks you can tamper with and rebuild, and a Merkle tree.
   Hashing uses the browser's own SHA-256 (Web Crypto). Nothing here touches real keys. */
(function (root) {
  "use strict";

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, cls) { var b = el("button", "md-button cs-pqb-btn" + (cls ? " " + cls : ""), text); b.type = "button"; b.addEventListener("click", fn); return b; }
  var enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;

  function hex(buf) {
    var a = new Uint8Array(buf), s = "";
    for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? "0" : "") + a[i].toString(16);
    return s;
  }
  function sha256(text) {
    var c = root.crypto && root.crypto.subtle;
    if (!c || !enc) return Promise.reject(new Error("no Web Crypto"));
    return c.digest("SHA-256", enc.encode(text)).then(hex);
  }
  function short(h) { return h.slice(0, 8) + "…" + h.slice(-4); }

  /* ---------- Tabs: groups with the same data-key switch together ---------- */
  var groups = {};
  function tabs(box) {
    if (box.getAttribute("data-ready")) return; box.setAttribute("data-ready", "1");
    var key = box.getAttribute("data-key") || "", panels = box.querySelectorAll(":scope > .cs-tab");
    var bar = el("div", "cs-tabbar"); bar.setAttribute("role", "tablist");
    var buttons = [];
    Array.prototype.forEach.call(panels, function (p, i) {
      var id = p.getAttribute("data-tab"), b = el("button", "cs-tabbtn", p.getAttribute("data-label"));
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("data-tab", id);
      b.addEventListener("click", function () { choose(key, id); });
      b.addEventListener("keydown", function (ev) {
        var d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
        if (!d) return; ev.preventDefault();
        var n = buttons[(i + d + buttons.length) % buttons.length]; n.click(); n.focus();
      });
      p.setAttribute("role", "tabpanel"); p.classList.add("is-tabbed");
      buttons.push(b); bar.appendChild(b);
    });
    box.insertBefore(bar, box.firstChild);
    (groups[key] = groups[key] || []).push({ panels: panels, buttons: buttons });
    show(groups[key][groups[key].length - 1], current[key] || panels[0].getAttribute("data-tab"));
  }
  var current = {};
  function show(g, id) {
    var found = false;
    Array.prototype.forEach.call(g.panels, function (p) { if (p.getAttribute("data-tab") === id) found = true; });
    if (!found) id = g.panels[0].getAttribute("data-tab");
    Array.prototype.forEach.call(g.panels, function (p) { p.hidden = p.getAttribute("data-tab") !== id; });
    g.buttons.forEach(function (b) {
      var on = b.getAttribute("data-tab") === id;
      b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
    });
  }
  function choose(key, id) { current[key] = id; (groups[key] || []).forEach(function (g) { show(g, id); }); }

  /* ---------- Address derivation: reveal one step at a time ---------- */
  function addrSteps(list) {
    if (list.getAttribute("data-ready")) return; list.setAttribute("data-ready", "1");
    var steps = list.querySelectorAll(":scope > li"), shown = steps.length;
    var bar = el("div", "cs-pqb-bar");
    var back = btn("Back", function () { set(shown - 1); }), next = btn("Next step", function () { set(shown + 1); });
    var all = btn("Show every step", function () { set(steps.length); }), label = el("span", "cs-pqb-small");
    function set(n) {
      shown = Math.max(1, Math.min(steps.length, n));
      Array.prototype.forEach.call(steps, function (s, i) { s.hidden = i >= shown; s.classList.toggle("is-new", i === shown - 1 && shown < steps.length); });
      back.disabled = shown <= 1; next.disabled = all.disabled = shown >= steps.length;
      label.textContent = "Step " + shown + " of " + steps.length;
    }
    bar.appendChild(back); bar.appendChild(next); bar.appendChild(all); bar.appendChild(label);
    list.parentNode.insertBefore(bar, list);
    set(1);
  }

  /* ---------- A hash, live ---------- */
  function hashDemo(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    host.innerHTML = "";
    var rows = [], pairs = [["Pay Bob 10", "First message"], ["Pay Bob 19", "One character different"]];
    host.appendChild(el("p", "cs-pqb-label", "Type in either box. Each fingerprint is SHA-256, worked out by your browser."));
    var diff = el("p", "cs-pqb-small cs-hash-diff");
    pairs.forEach(function (p, i) {
      var row = el("div", "cs-hash-row"), lab = el("label", "cs-pqb-small", p[1]), inp = el("input", "cs-pqb-input");
      inp.type = "text"; inp.value = p[0]; inp.id = "pqb-hash-in-" + i; lab.htmlFor = inp.id;
      inp.setAttribute("autocomplete", "off"); inp.setAttribute("spellcheck", "false");
      var out = el("code", "cs-hash-out");
      row.appendChild(lab); row.appendChild(inp); row.appendChild(out); host.appendChild(row);
      rows.push({ inp: inp, out: out });
      inp.addEventListener("input", run);
    });
    host.appendChild(diff);
    function run() {
      Promise.all(rows.map(function (r) { return sha256(r.inp.value); })).then(function (h) {
        var same = 0;
        for (var i = 0; i < 64; i++) if (h[0][i] === h[1][i]) same++;
        rows.forEach(function (r, k) {
          r.out.innerHTML = "";
          for (var i = 0; i < 64; i++) {
            var s = el("span", h[0][i] === h[1][i] ? "" : "is-diff", h[k][i]); r.out.appendChild(s);
          }
        });
        diff.textContent = h[0] === h[1] ? "Same input, same fingerprint." :
          (64 - same) + " of the 64 characters differ. A change anywhere in the input scrambles the whole fingerprint, so nobody can steer it.";
      }).catch(function () { diff.textContent = "Your browser did not allow the hash to be computed here."; });
    }
    run();
  }

  /* ---------- A chain of blocks you can tamper with ---------- */
  function chainDemo(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    var target = host.getAttribute("data-target") || "000", start = JSON.parse(host.getAttribute("data-blocks"));
    var blocks = [], busy = false;
    host.innerHTML = "";
    var intro = el("p", "cs-pqb-label", "Four blocks. Each is valid when its hash starts with " + target + " and its 'previous' field matches the block before. Edit any transaction to see what breaks.");
    var row = el("ol", "cs-chain-row"), status = el("p", "cs-chain-status"); status.setAttribute("aria-live", "polite");
    var reset = btn("Start again", function () { if (!busy) build(); });
    host.appendChild(intro); host.appendChild(row); host.appendChild(status); host.appendChild(reset);

    function text(b, prev) { return b.n + "\n" + prev + "\n" + b.fp + "\n" + b.nonce; }
    function build() {
      row.innerHTML = ""; blocks = [];
      var prev = "0".repeat(64);
      start.forEach(function (s, i) {
        var li = el("li", "cs-chain-block"), b = { n: i + 1, txs: s.txs, nonce: s.nonce, prev: null, fp: "", hash: "", li: li };
        li.appendChild(el("p", "cs-chain-title", "Block " + (i + 1)));
        var f = el("dl", "cs-chain-fields");
        function field(name, node) { var d = el("div"); d.appendChild(el("dt", "", name)); var dd = el("dd"); dd.appendChild(node); d.appendChild(dd); f.appendChild(d); return dd; }
        b.prevOut = el("code"); field("Previous hash", b.prevOut);
        b.ta = el("textarea", "cs-chain-tx"); b.ta.rows = 3; b.ta.value = s.txs; b.ta.setAttribute("aria-label", "Transactions in block " + (i + 1)); b.ta.spellcheck = false;
        field("Transactions", b.ta);
        b.fpOut = el("code"); field("Transactions' fingerprint", b.fpOut);
        b.nonceOut = el("code"); field("Nonce", b.nonceOut);
        b.hashOut = el("code", "cs-chain-hash"); field("This block's hash", b.hashOut);
        li.appendChild(f);
        b.state = el("p", "cs-chain-state"); li.appendChild(b.state);
        b.mine = btn("Rebuild this block", function () { rebuild(i); }, "cs-chain-mine"); li.appendChild(b.mine);
        b.ta.addEventListener("input", function () { b.txs = b.ta.value; refresh(); });
        row.appendChild(li); blocks.push(b);
      });
      // stored previous hashes come from the valid starting chain
      var chainPrev = "0".repeat(64), p = Promise.resolve();
      blocks.forEach(function (b) {
        p = p.then(function () { return sha256(b.txs); }).then(function (fp) {
          b.fp = fp; b.prev = chainPrev; return sha256(text(b, b.prev));
        }).then(function (h) { chainPrev = h; });
      });
      p.then(refresh).catch(function () { status.textContent = "Your browser did not allow hashing here, so the demonstration cannot run."; });
    }
    function refresh() {
      var p = Promise.resolve();
      blocks.forEach(function (b) {
        p = p.then(function () { return sha256(b.txs); }).then(function (fp) { b.fp = fp; return sha256(text(b, b.prev)); })
          .then(function (h) { b.hash = h; });
      });
      return p.then(paint);
    }
    function paint() {
      var broken = 0;
      blocks.forEach(function (b, i) {
        var linkOk = i === 0 ? b.prev === "0".repeat(64) : b.prev === blocks[i - 1].hash;
        var workOk = b.hash.indexOf(target) === 0;
        b.prevOut.textContent = short(b.prev); b.prevOut.title = b.prev;
        b.fpOut.textContent = short(b.fp); b.fpOut.title = b.fp;
        b.nonceOut.textContent = String(b.nonce);
        b.hashOut.textContent = short(b.hash); b.hashOut.title = b.hash;
        b.prevOut.classList.toggle("is-bad", !linkOk);
        b.hashOut.classList.toggle("is-bad", !workOk);
        var ok = linkOk && workOk;
        b.li.classList.toggle("is-bad", !ok);
        b.state.textContent = ok ? "Valid" : !workOk && !linkOk ? "Broken: wrong link, and the hash misses the target" :
          !workOk ? "Broken: the hash no longer starts with " + target : "Broken: 'previous' no longer matches block " + i;
        b.mine.hidden = ok;
        if (!ok) broken++;
      });
      status.textContent = broken ? broken + (broken === 1 ? " block is" : " blocks are") +
        " now invalid. Every node would reject this chain. To make the change stick you would have to rebuild each broken block, in order, and do it faster than the rest of the network adds new ones." :
        "Every block is valid and every link matches.";
    }
    function rebuild(i) {
      if (busy) return; busy = true;
      var b = blocks[i];
      b.prev = i === 0 ? "0".repeat(64) : blocks[i - 1].hash;
      b.state.textContent = "Searching for a nonce…";
      var nonce = 0, tries = 0;
      sha256(b.txs).then(function (fp) {
        b.fp = fp;
        function batch() {
          var jobs = [];
          for (var k = 0; k < 200; k++) jobs.push(sha256(b.n + "\n" + b.prev + "\n" + fp + "\n" + (nonce + k)));
          return Promise.all(jobs).then(function (hs) {
            for (var k = 0; k < hs.length; k++) if (hs[k].indexOf(target) === 0) { b.nonce = nonce + k; tries += k + 1; return true; }
            nonce += hs.length; tries += hs.length; b.state.textContent = "Tried " + tries.toLocaleString("en-GB") + " nonces…"; return batch();
          });
        }
        return batch();
      }).then(function () { busy = false; return refresh(); }).then(function () {
        status.textContent = "Block " + (i + 1) + " rebuilt after " + tries.toLocaleString("en-GB") + " tries. " + status.textContent +
          " Bitcoin's real target is so much harder that the whole mining network, working together, takes about ten minutes to hit it once.";
      }).catch(function () { busy = false; });
    }
    build();
  }

  /* ---------- A Merkle tree ---------- */
  function merkleDemo(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    var txs = JSON.parse(host.getAttribute("data-txs")), picked = null;
    host.innerHTML = "";
    host.appendChild(el("p", "cs-pqb-label", "Four transactions, hashed in pairs up to one root. Pick a transaction to see the proof that it is in the block. Edit one to see the root change."));
    var tree = el("div", "cs-mk"), rootRow = el("div", "cs-mk-row is-root"), midRow = el("div", "cs-mk-row is-mid"),
      leafRow = el("div", "cs-mk-row is-leaf"), txRow = el("div", "cs-mk-row is-tx"), note = el("p", "cs-pqb-small");
    note.setAttribute("aria-live", "polite");
    var nodes = { root: node("Root", rootRow), m: [node("Hash 1+2", midRow), node("Hash 3+4", midRow)], l: [], t: [] };
    txs.forEach(function (t, i) {
      nodes.l.push(node("Hash " + (i + 1), leafRow));
      var box = el("div", "cs-mk-tx"), inp = el("input", "cs-pqb-input"), pick = el("button", "cs-mk-pick", "Prove it");
      inp.type = "text"; inp.value = t; inp.setAttribute("aria-label", "Transaction " + (i + 1)); inp.spellcheck = false;
      pick.type = "button"; pick.setAttribute("aria-pressed", "false");
      pick.addEventListener("click", function () { picked = picked === i ? null : i; calc(); });
      inp.addEventListener("input", calc);
      box.appendChild(el("span", "cs-mk-num", "Transaction " + (i + 1))); box.appendChild(inp); box.appendChild(pick); txRow.appendChild(box); nodes.t.push({ inp: inp, pick: pick, box: box });
    });
    tree.appendChild(rootRow); tree.appendChild(midRow); tree.appendChild(leafRow); tree.appendChild(txRow);
    host.appendChild(tree); host.appendChild(note);
    function node(label, row) {
      var d = el("div", "cs-mk-node"); d.appendChild(el("span", "cs-mk-label", label)); var c = el("code"); d.appendChild(c); row.appendChild(d);
      return { box: d, code: c };
    }
    function calc() {
      Promise.all(nodes.t.map(function (t) { return sha256(t.inp.value); })).then(function (l) {
        return Promise.all([sha256(l[0] + l[1]), sha256(l[2] + l[3])]).then(function (m) {
          return sha256(m[0] + m[1]).then(function (r) { return { l: l, m: m, r: r }; });
        });
      }).then(function (h) {
        h.l.forEach(function (x, i) { nodes.l[i].code.textContent = x.slice(0, 6) + "…"; nodes.l[i].code.title = x; });
        h.m.forEach(function (x, i) { nodes.m[i].code.textContent = x.slice(0, 10) + "…"; nodes.m[i].code.title = x; });
        nodes.root.code.textContent = h.r.slice(0, 16) + "…"; nodes.root.code.title = h.r;
        var all = [nodes.root].concat(nodes.m, nodes.l);
        all.forEach(function (n) { n.box.classList.remove("is-path", "is-proof"); });
        nodes.t.forEach(function (t, i) { t.pick.setAttribute("aria-pressed", picked === i ? "true" : "false"); t.box.classList.toggle("is-path", picked === i); });
        if (picked === null) { note.textContent = "The root goes in the block header. Change any transaction and the root changes."; return; }
        var sib = picked ^ 1, half = picked < 2 ? 0 : 1;
        nodes.l[picked].box.classList.add("is-path"); nodes.m[half].box.classList.add("is-path"); nodes.root.box.classList.add("is-path");
        nodes.l[sib].box.classList.add("is-proof"); nodes.m[1 - half].box.classList.add("is-proof");
        note.textContent = "To prove transaction " + (picked + 1) + " is in the block, you need only the two outlined hashes: Hash " + (sib + 1) +
          " and Hash " + (half ? "1+2" : "3+4") + ". With a million transactions you would need about twenty.";
      }).catch(function () { note.textContent = "Your browser did not allow hashing here."; });
    }
    calc();
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll(".cs-tabs"), tabs);
    Array.prototype.forEach.call(document.querySelectorAll("ol.cs-addr[data-steps]"), addrSteps);
    var h = document.getElementById("pqb-hash"); if (h) hashDemo(h);
    var c = document.getElementById("pqb-chain"); if (c) chainDemo(c);
    var m = document.getElementById("pqb-merkle"); if (m) merkleDemo(m);
  }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(function () { groups = {}; start(); });
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : this);
