// Post-quantum and blockchains: what kind of address is this, and is its public key visible?
// (research.cafesecurity.com/pq-blockchain/exposed/). Everything runs in the browser: nothing typed
// here is sent anywhere or stored. It looks only at the form of an address. It cannot see balances
// or history, so it cannot tell whether a particular address has been spent from.
// It refuses anything that looks like a secret (seed phrase, private key) and clears the box.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  var B58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
  var BECH = /^[02-9ac-hj-np-z]+$/;   // bech32 data characters

  // Returns {kind:"secret"} for anything that must never be typed here, otherwise null.
  function secret(raw) {
    var s = String(raw).trim();
    // Seed phrases are pasted with numbers, commas or line breaks ("1. abandon 2. ability…"), so look at the words alone.
    // No address contains a space or a comma, so only text that has them is read as words.
    if (/[\s,;]/.test(s)) {
      var words = s.replace(/[^A-Za-z]+/g, " ").trim().split(" ").filter(Boolean);
      if (words.length >= 12) return { kind: "secret", what: "a seed phrase" };
      if (words.length >= 3 && words.every(function (w) { return /^[a-z]{3,8}$/i.test(w); })) return { kind: "secret", what: "part of a seed phrase" };
    }
    if (/^(0x)?[0-9a-fA-F]{64}$/.test(s)) return { kind: "secret", what: "a private key" };
    if (/^[5KL9c][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(s)) return { kind: "secret", what: "a private key" };
    if (/^[xyztuv]prv[1-9A-HJ-NP-Za-km-z]{50,}$/.test(s)) return { kind: "secret", what: "an extended private key" };
    if (B58.test(s) && s.length >= 86 && s.length <= 88) return { kind: "secret", what: "a private key" };
    return null;
  }

  // Classify an address by its form alone. atRest: "yes", "no", "proposed" or "unknown".
  function classify(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return { kind: "empty" };
    if (s.length > 200) s = s.slice(0, 200);
    var sec = secret(s);
    if (sec) return sec;
    if (/^[xyztuv]pub[1-9A-HJ-NP-Za-km-z]{50,}$/.test(s)) {
      return { kind: "xpub", family: "Bitcoin", name: "Extended public key", atRest: "yes",
        text: "This is an extended public key, not an address. Whoever holds it can work out every public key and address in that wallet, so treat it as sensitive and share it only where you must." };
    }
    var low = s.toLowerCase();
    if (/^bc1/.test(low) && (s === low || s === s.toUpperCase()) && BECH.test(low.slice(3))) {
      var v = low.charAt(3);
      if (v === "z") return { kind: "address", family: "Bitcoin", name: "P2MR (proposed in BIP 360)", atRest: "proposed",
        text: "This format is a draft proposal and is not in use on Bitcoin. It would keep the public key hidden while coins sit still." };
      if (v === "p") return { kind: "address", family: "Bitcoin", name: "Taproot (P2TR)", atRest: "yes",
        text: "A Taproot output carries a public key, so the key is visible whether or not you have spent from this address." };
      if (v === "q") return { kind: "address", family: "Bitcoin", name: low.length === 42 ? "SegWit (P2WPKH)" : "SegWit (P2WPKH or P2WSH)", atRest: "no",
        text: "The address is a hash of the key, so the key stays hidden until you spend. If you have ever spent from this address and coins remain on it or return to it, the key is exposed: use a fresh address for each payment." };
      return { kind: "address", family: "Bitcoin", name: "A newer SegWit version", atRest: "unknown", text: "We don't recognise this version." };
    }
    if (/^0x[0-9a-fA-F]{40}$/.test(s)) return { kind: "address", family: "Ethereum and EVM chains", name: "Account", atRest: "no",
      text: "The address is a hash of the key, but anyone can recover the key from a signature the account has published, and the account keeps that key for life. If this account has ever sent a transaction, its key is exposed, and avoiding reuse changes nothing. A smart-contract address has no key of its own: look at the keys that control the contract." };
    if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return { kind: "address", family: "TRON", name: "Account", atRest: "no",
      text: "A TRON account is built the same way as an Ethereum one, so the same rule applies: the key is hidden until the account first sends a transaction, and visible for good after that." };
    if (B58.test(s)) {
      if (s.length >= 26 && s.length <= 35 && s.charAt(0) === "1") return { kind: "address", family: "Bitcoin", name: "Legacy (P2PKH)", atRest: "no",
        text: "The address is a hash of the key, so the key stays hidden until you spend. If you have ever spent from this address and coins remain on it or return to it, the key is exposed: use a fresh address for each payment." };
      if (s.length >= 26 && s.length <= 35 && s.charAt(0) === "3") return { kind: "address", family: "Bitcoin", name: "Script hash (P2SH)", atRest: "no",
        text: "The address is a hash of a script, so its keys stay hidden until you spend. After a spend, anything left at or returning to this address is exposed." };
      if (s.length >= 32 && s.length <= 44) return { kind: "address", family: "Solana and other Ed25519 chains", name: "Account", atRest: "yes",
        text: "On Solana the address is the public key itself, so it is visible from the moment the address is used. Addresses that belong to programs have no private key at all." };
    }
    return { kind: "unknown" };
  }

  var LABEL = { yes: "Public key visible", no: "Hidden until first spend", proposed: "Proposed, not in use", unknown: "Not recognised" };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function mount(host) {
    if (host.getAttribute("data-ready")) return;
    host.setAttribute("data-ready", "1");
    var label = el("label", "cs-pqb-label", "Paste an address (never a seed phrase or a private key)");
    var input = el("input", "cs-pqb-input");
    input.type = "text"; input.autocomplete = "off"; input.spellcheck = false; input.setAttribute("autocapitalize", "off");
    input.id = "pqb-address"; label.htmlFor = input.id; input.maxLength = 200;
    var out = el("div", "cs-pqb-result"); out.setAttribute("role", "status"); out.setAttribute("aria-live", "polite");
    var note = el("p", "cs-pqb-small", "This looks only at the form of what you paste. Nothing leaves your browser, and nothing is saved. It cannot see balances or history.");
    host.appendChild(label); host.appendChild(input); host.appendChild(out); host.appendChild(note);
    input.addEventListener("input", function () {
      var r = classify(input.value);
      out.textContent = "";
      if (r.kind === "empty") return;
      if (r.kind === "secret") {
        input.value = "";
        out.appendChild(el("p", "cs-pqb-flag is-yes", "Stop: that looked like " + r.what));
        out.appendChild(el("p", null, "We have cleared the box and nothing was sent. Never type a seed phrase or private key into a web page, this one included. If you have pasted it anywhere else today, treat it as compromised and move your funds to a new wallet."));
        return;
      }
      if (r.kind === "unknown") { out.appendChild(el("p", null, "We don't recognise that as a Bitcoin, Ethereum-style, TRON or Solana-style address.")); return; }
      out.appendChild(el("p", "cs-pqb-flag is-" + r.atRest, LABEL[r.atRest]));
      out.appendChild(el("p", "cs-pqb-kind", r.family + ": " + r.name));
      out.appendChild(el("p", null, r.text));
    });
  }

  var api = { classify: classify };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CSR_PQB = api;

  function start() { var host = document.getElementById("pqb-classify"); if (host) mount(host); }
  if (typeof document !== "undefined") {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof window !== "undefined" ? window : globalThis);
