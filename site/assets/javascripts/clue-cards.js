// Observation cards for /pqc/december-2026/ (and any page with li.cs-clue items), and source
// cards for pages that cite with {src:...} (li.cs-srcitem items, written by hooks/source_refs.py).
// A link such as <a href="#obs-5"> or <a href="#src-5"> shows the matching item as a card when a
// reader hovers over it, focuses it with the keyboard, or taps it on a touch screen. Without this
// script the link simply jumps to the item. The card is a copy of the clue's own markup, made with cloneNode:
// no HTML strings are built from text. Licence: MIT. Café Security Research.
(function () {
  "use strict";
  var card = null, owner = null, hideTimer = null, uid = 0;

  function target(a) {
    var h = a.getAttribute("href") || "";
    var want = /^#obs-\d{1,3}$/.test(h) ? "cs-clue" : /^#src-\d{1,3}$/.test(h) ? "cs-srcitem" : null;
    if (!want) return null;
    var li = document.getElementById(h.slice(1));
    return li && li.classList.contains(want) ? li : null;
  }

  function stripIds(node) {
    if (node.nodeType !== 1) return;
    node.removeAttribute("id");
    for (var i = 0; i < node.children.length; i++) stripIds(node.children[i]);
  }

  function build(li, a) {
    var c = document.createElement("div");
    c.className = "cs-cluecard";
    c.id = "cs-cluecard-" + (++uid);
    c.setAttribute("role", "tooltip");
    var head = document.createElement("p");
    head.className = "cs-cluecard-n";
    var isSrc = li.classList.contains("cs-srcitem");
    head.textContent = (isSrc ? "Source " : "Observation ") + li.id.replace(/^(obs|src)-/, "");
    c.appendChild(head);
    Array.prototype.forEach.call(li.children, function (ch) {
      var k = ch.cloneNode(true);
      stripIds(k);
      c.appendChild(k);
    });
    var go = document.createElement("a");
    go.href = "#" + li.id;
    go.className = "cs-cluecard-go";
    go.textContent = isSrc ? "Go to this source in the list" : "Go to this observation in the list";
    go.addEventListener("click", function () { hide(true); });
    c.appendChild(go);
    c.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") clearTimeout(hideTimer); });
    c.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") hide(); });
    return c;
  }

  function place(c, a) {
    var r = a.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
    c.style.left = "0px"; c.style.top = "0px";
    var w = c.offsetWidth, h = c.offsetHeight;
    var left = Math.min(Math.max(8, r.left + window.scrollX - 12), window.scrollX + vw - w - 8);
    var below = r.bottom + 8, above = r.top - h - 8;
    var top = (below + h > vh && above > 0) ? above : below;
    c.style.left = Math.max(8, left) + "px";
    c.style.top = (top + window.scrollY) + "px";
  }

  function show(a) {
    var li = target(a);
    if (!li) return;
    clearTimeout(hideTimer);
    if (owner === a && card) return;
    hide(true);
    card = build(li, a);
    document.body.appendChild(card);
    a.setAttribute("aria-describedby", card.id);
    a.setAttribute("aria-expanded", "true");
    owner = a;
    a._openedAt = Date.now();
    place(card, a);
  }

  function hide(now) {
    clearTimeout(hideTimer);
    var go = function () {
      if (card && card.parentNode) card.parentNode.removeChild(card);
      if (owner) { owner.removeAttribute("aria-describedby"); owner.setAttribute("aria-expanded", "false"); }
      card = null; owner = null;
    };
    if (now) go(); else hideTimer = setTimeout(go, 180);
  }

  function wire() {
    var links = document.querySelectorAll('.md-typeset a[href^="#obs-"], .md-typeset a[href^="#src-"]');
    Array.prototype.forEach.call(links, function (a) {
      if (a.getAttribute("data-clue-ready") || !target(a)) return;
      a.setAttribute("data-clue-ready", "1");
      a.classList.add("cs-clue-ref");
      a.setAttribute("aria-expanded", "false");
      // Hover is for mice and pens only. A touch fires its own enter and leave events around
      // the tap, and the leave would close the card the tap has just opened.
      a.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") show(a); });
      a.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") hide(); });
      a.addEventListener("focus", function () { show(a); });
      a.addEventListener("blur", function (e) {
        if (card && e.relatedTarget && card.contains(e.relatedTarget)) return;
        hide();
      });
      // A tap on a touch screen opens the card instead of jumping; a second tap, or the
      // link in the card, goes to the clue.
      a.addEventListener("pointerup", function (e) { a._touch = e.pointerType === "touch"; });
      a.addEventListener("click", function (e) {
        // A touch also focuses the link, which may already have opened the card.
        var fresh = owner === a && Date.now() - (a._openedAt || 0) < 800;
        if (a._touch && (owner !== a || fresh)) { e.preventDefault(); show(a); }
        else hide(true);
      });
    });
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && card) { var o = owner; hide(true); if (o) o.focus(); } });
  document.addEventListener("pointerdown", function (e) {
    if (card && !card.contains(e.target) && (!owner || !owner.contains(e.target))) hide(true);
  });
  window.addEventListener("resize", function () { if (card && owner) place(card, owner); });

  if (window.document$ && window.document$.subscribe) window.document$.subscribe(function () { hide(true); wire(); });
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
