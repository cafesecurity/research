// "Is my coin at risk?" for research.cafesecurity.com/pq-blockchain/check/.
// Works offline from the reader's answers. Looks an address up on a public service only when the
// reader presses the button, after a notice saying where the address goes. Nothing is stored.
//
// Security: every input is checked against a strict pattern and, where the format has one, its
// checksum before it is used. Anything else is rejected, so no reader text ever reaches a URL, a
// request body or the page. Results are written with textContent only, never as HTML. Network
// responses are size-limited, parsed as JSON inside try/catch and type-checked field by field.
// Licence: MIT. Café Security Research.
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory(require("./pqb-classify.js"), root);
  else root.CSR_PQB_CHECK = factory(root.CSR_PQB, root);
})(typeof window !== "undefined" ? window : globalThis, function (C, root) {
  "use strict";

  var MAX_LEN = 100;
  var SAFE_CHARS = /^[0-9A-Za-z]+$/;           // every address format below uses only these
  var B58_ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  var BECH_ALPHA = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

  var ENDPOINTS = {
    btc: "https://mempool.space/api/address/",
    eth: "https://ethereum-rpc.publicnode.com"
  };
  var TOKENS = {
    usdt: { name: "Tether (USDT)", contract: "0xdac17f958d2ee523a2206206994597c13d831ec7", decimals: 6 },
    usdc: { name: "USD Coin (USDC)", contract: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", decimals: 6 },
    wbtc: { name: "Wrapped Bitcoin (WBTC)", contract: "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599", decimals: 8 }
  };

  // ---------------------------------------------------------------- validation

  function bechPolymod(values) {
    var G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3], chk = 1;
    for (var i = 0; i < values.length; i++) {
      var top = chk >>> 25;
      chk = ((chk & 0x1ffffff) << 5) ^ values[i];
      for (var j = 0; j < 5; j++) if ((top >>> j) & 1) chk ^= G[j];
    }
    return chk >>> 0;
  }
  function hrpExpand(h) {
    var out = [], i;
    for (i = 0; i < h.length; i++) out.push(h.charCodeAt(i) >> 5);
    out.push(0);
    for (i = 0; i < h.length; i++) out.push(h.charCodeAt(i) & 31);
    return out;
  }
  function convertBits(data, from, to) {
    var acc = 0, bits = 0, out = [], maxv = (1 << to) - 1;
    for (var i = 0; i < data.length; i++) {
      acc = (acc << from) | data[i]; bits += from;
      while (bits >= to) { bits -= to; out.push((acc >> bits) & maxv); }
    }
    if (bits >= from || ((acc << (to - bits)) & maxv)) return null;   // padding rules of BIP 173
    return out;
  }
  // Bitcoin bech32 (BIP 173) and bech32m (BIP 350) mainnet addresses.
  function decodeSegwit(s) {
    if (s !== s.toLowerCase() && s !== s.toUpperCase()) return null;
    var a = s.toLowerCase();
    if (a.slice(0, 3) !== "bc1" || a.length < 14 || a.length > 90) return null;
    var data = [];
    for (var i = 3; i < a.length; i++) { var v = BECH_ALPHA.indexOf(a.charAt(i)); if (v < 0) return null; data.push(v); }
    var ver = data[0], poly = bechPolymod(hrpExpand("bc").concat(data));
    if (poly !== (ver === 0 ? 1 : 0x2bc830a3)) return null;
    if (ver > 16) return null;
    var prog = convertBits(data.slice(1, -6), 5, 8);
    if (!prog || prog.length < 2 || prog.length > 40) return null;
    if (ver === 0 && prog.length !== 20 && prog.length !== 32) return null;
    var type = ver === 0 ? (prog.length === 20 ? "p2wpkh" : "p2wsh") : ver === 1 && prog.length === 32 ? "p2tr" : "segwit-other";
    return { chain: "btc", type: type, address: a };
  }
  function base58Decode(s) {
    var n = BigInt(0), i;
    for (i = 0; i < s.length; i++) {
      var v = B58_ALPHA.indexOf(s.charAt(i));
      if (v < 0) return null;
      n = n * BigInt(58) + BigInt(v);
    }
    var bytes = [];
    while (n > BigInt(0)) { bytes.unshift(Number(n % BigInt(256))); n = n / BigInt(256); }
    for (i = 0; i < s.length && s.charAt(i) === "1"; i++) bytes.unshift(0);
    return new Uint8Array(bytes);
  }
  function sha256(bytes) {
    var c = root.crypto && root.crypto.subtle;
    if (!c) return Promise.reject(new Error("no Web Crypto"));
    return c.digest("SHA-256", bytes).then(function (b) { return new Uint8Array(b); });
  }
  // Base58Check with a one-byte version: Bitcoin 1… (0x00) and 3… (0x05), TRON T… (0x41).
  function checkBase58(s, versions) {
    var b = base58Decode(s);
    if (!b || b.length !== 25 || versions.indexOf(b[0]) < 0) return Promise.resolve(null);
    return sha256(b.slice(0, 21)).then(sha256).then(function (h) {
      for (var i = 0; i < 4; i++) if (h[i] !== b[21 + i]) return null;
      return b[0];
    });
  }

  // Keccak-256 (the original Keccak padding that Ethereum uses, not SHA3-256), for EIP-55 checksums.
  // Each 64-bit lane is held as two 32-bit halves: [lo, hi].
  var RC = [1, 0, 32898, 0, 32906, 2147483648, 2147516416, 2147483648, 32907, 0, 2147483649, 0, 2147516545, 2147483648, 32777, 2147483648,
    138, 0, 136, 0, 2147516425, 0, 2147483658, 0, 2147516555, 0, 139, 2147483648, 32905, 2147483648, 32771, 2147483648, 32770, 2147483648,
    128, 2147483648, 32778, 0, 2147483658, 2147483648, 2147516545, 2147483648, 32896, 2147483648, 2147483649, 0, 2147516424, 2147483648];
  var ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
  function keccakF(s) {
    var C = new Array(10), B = new Array(50), x, y, i, r, lo, hi;
    for (r = 0; r < 24; r++) {
      for (x = 0; x < 5; x++) {
        C[2 * x] = s[2 * x] ^ s[2 * x + 10] ^ s[2 * x + 20] ^ s[2 * x + 30] ^ s[2 * x + 40];
        C[2 * x + 1] = s[2 * x + 1] ^ s[2 * x + 11] ^ s[2 * x + 21] ^ s[2 * x + 31] ^ s[2 * x + 41];
      }
      for (x = 0; x < 5; x++) {
        var x1 = (x + 1) % 5, x4 = (x + 4) % 5;
        lo = C[2 * x4] ^ ((C[2 * x1] << 1) | (C[2 * x1 + 1] >>> 31));
        hi = C[2 * x4 + 1] ^ ((C[2 * x1 + 1] << 1) | (C[2 * x1] >>> 31));
        for (y = 0; y < 25; y += 5) { s[2 * (x + y)] ^= lo; s[2 * (x + y) + 1] ^= hi; }
      }
      for (x = 0; x < 5; x++) for (y = 0; y < 5; y++) {   // rho and pi
        i = x + 5 * y; var n = ROT[i], a = s[2 * i], b = s[2 * i + 1], j = y + 5 * ((2 * x + 3 * y) % 5);
        if (n >= 32) { var t = a; a = b; b = t; n -= 32; }
        B[2 * j] = n ? (a << n) | (b >>> (32 - n)) : a;
        B[2 * j + 1] = n ? (b << n) | (a >>> (32 - n)) : b;
      }
      for (y = 0; y < 25; y += 5) for (x = 0; x < 5; x++) {   // chi
        i = 2 * (x + y); var i1 = 2 * ((x + 1) % 5 + y), i2 = 2 * ((x + 2) % 5 + y);
        s[i] = B[i] ^ (~B[i1] & B[i2]); s[i + 1] = B[i + 1] ^ (~B[i1 + 1] & B[i2 + 1]);
      }
      s[0] ^= RC[2 * r]; s[1] ^= RC[2 * r + 1];   // iota
    }
  }
  function keccak256(bytes) {
    var rate = 136, s = new Array(50).fill(0), p = new Uint8Array(Math.floor(bytes.length / rate) * rate + rate), i, k;
    p.set(bytes); p[bytes.length] ^= 0x01; p[p.length - 1] ^= 0x80;
    for (k = 0; k < p.length; k += rate) {
      for (i = 0; i < rate / 4; i++) s[i] ^= p[k + 4 * i] | (p[k + 4 * i + 1] << 8) | (p[k + 4 * i + 2] << 16) | (p[k + 4 * i + 3] << 24);
      keccakF(s);
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 32; i++) out[i] = (s[i >> 2] >>> (8 * (i & 3))) & 255;
    return out;
  }
  function hex(bytes) { var h = ""; for (var i = 0; i < bytes.length; i++) h += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16); return h; }
  // EIP-55: the address with each letter upper-cased where the matching nibble of keccak256(lower-case hex) is 8 or more.
  function eip55(lowerHex40) {
    var h = hex(keccak256(new TextEncoder().encode(lowerHex40))), out = "0x";
    for (var i = 0; i < 40; i++) { var c = lowerHex40.charAt(i); out += parseInt(h.charAt(i), 16) >= 8 ? c.toUpperCase() : c; }
    return out;
  }

  // Things people paste that are not a single mainnet address, each with its own explanation.
  function explainNonAddress(s) {
    if (/\s/.test(s)) return "spaces";
    if (/^(bitcoin|ethereum|tron|solana):/i.test(s)) return "uri";
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(eth|sol|crypto|x)$/i.test(s)) return "name";
    if (/^ln(bc|tb)/i.test(s) || /^lnurl/i.test(s)) return "lightning";
    if (/^(tb1|bcrt1)/i.test(s) || /^[mn2][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(s)) return "testnet";
    return null;
  }

  // Validate one pasted value. Resolves to {ok:true, chain, type, address, checksum, note?} or {ok:false, reason, secret?}.
  // checksum: "valid" (checked and correct), "none" (the format has none) or "unchecked" (all-one-case Ethereum address).
  function validate(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return Promise.resolve({ ok: false, reason: "empty" });
    var sec = C && C.classify ? C.classify(s) : null;
    if (sec && sec.kind === "secret") return Promise.resolve({ ok: false, reason: "secret", secret: sec.what });
    if (sec && sec.kind === "xpub") return Promise.resolve({ ok: false, reason: "xpub" });
    if (s.length > MAX_LEN) return Promise.resolve({ ok: false, reason: "long" });
    var why = explainNonAddress(s);
    if (why) return Promise.resolve({ ok: false, reason: why });
    if (!SAFE_CHARS.test(s.replace(/^0x/, "0"))) return Promise.resolve({ ok: false, reason: "chars" });
    if (/^0x/i.test(s)) {
      if (!/^0x[0-9a-fA-F]{40}$/.test(s)) return Promise.resolve({ ok: false, reason: /^0[xX][0-9a-fA-F]*$/.test(s) ? "length" : "chars" });
      var body = s.slice(2), low = body.toLowerCase(), oneCase = body === low || body === body.toUpperCase();
      if (!oneCase && eip55(low) !== "0x" + body) return Promise.resolve({ ok: false, reason: "checksum", chain: "eth" });
      return Promise.resolve({ ok: true, chain: "eth", type: "account", address: "0x" + low, display: s, checksum: oneCase ? "unchecked" : "valid",
        note: oneCase ? "It is written in one case, so it carries no checksum to check. Make sure you copied it exactly." : null });
    }
    if (/^bc1/i.test(s)) {
      var sw = decodeSegwit(s);
      return Promise.resolve(sw ? { ok: true, chain: sw.chain, type: sw.type, address: sw.address, display: sw.address, checksum: "valid" } : { ok: false, reason: "checksum", chain: "btc" });
    }
    if (/^[13]/.test(s) && s.length >= 26 && s.length <= 35) {
      return checkBase58(s, [0x00, 0x05]).then(function (v) {
        if (v === null) return { ok: false, reason: "checksum", chain: "btc" };
        return { ok: true, chain: "btc", type: v === 0 ? "p2pkh" : "p2sh", address: s, display: s, checksum: "valid" };
      });
    }
    if (/^T/.test(s) && s.length === 34) {
      return checkBase58(s, [0x41]).then(function (v) {
        return v === null ? { ok: false, reason: "checksum", chain: "tron" } : { ok: true, chain: "tron", type: "account", address: s, display: s, checksum: "valid" };
      });
    }
    if (/^41[0-9a-fA-F]{40}$/.test(s)) return Promise.resolve({ ok: false, reason: "tronhex" });
    if (s.length >= 32 && s.length <= 44) {
      var b = base58Decode(s);
      if (b && b.length === 32) return Promise.resolve({ ok: true, chain: "sol", type: "account", address: s, display: s, checksum: "none",
        note: "Solana addresses carry no checksum, so only the form can be checked. Make sure you copied it exactly." });
    }
    return Promise.resolve({ ok: false, reason: "unknown" });
  }

  // ---------------------------------------------------------------- reading lookup results

  function isCount(x) { return typeof x === "number" && Number.isSafeInteger(x) && x >= 0; }
  function stats(o) {
    if (!o || typeof o !== "object") return null;
    var k = ["tx_count", "funded_txo_count", "funded_txo_sum", "spent_txo_count", "spent_txo_sum"];
    for (var i = 0; i < k.length; i++) if (!isCount(o[k[i]])) return null;
    return o;
  }
  // mempool.space /api/address/:address
  function readBtc(json, address) {
    if (!json || typeof json !== "object" || json.address !== address) return null;
    var c = stats(json.chain_stats), m = stats(json.mempool_stats);
    if (!c || !m) return null;
    var bal = BigInt(c.funded_txo_sum) - BigInt(c.spent_txo_sum);
    var pendingIn = BigInt(m.funded_txo_sum), pendingOut = BigInt(m.spent_txo_sum);
    return {
      received: c.funded_txo_count, spends: c.spent_txo_count, txs: c.tx_count, balanceSats: bal,
      pendingSpend: m.spent_txo_count > 0, pendingIn: pendingIn, pendingOut: pendingOut,
      spent: c.spent_txo_count > 0 || m.spent_txo_count > 0 ? "yes" : "no",
      funds: bal + pendingIn - pendingOut > BigInt(0) ? "yes" : "no"
    };
  }
  function hexQuantity(x) {
    if (typeof x !== "string" || !/^0x[0-9a-fA-F]{1,64}$/.test(x)) return null;
    return BigInt(x);
  }
  function readCode(x) {
    if (typeof x !== "string" || !/^0x[0-9a-fA-F]*$/.test(x) || x.length > 60000) return null;
    if (x === "0x") return "none";
    if (/^0xef0100[0-9a-fA-F]{40}$/.test(x)) return "delegated";   // EIP-7702 delegation
    return "contract";
  }
  // results of eth_getTransactionCount, eth_getCode, eth_getBalance and balanceOf for each token
  function readEth(r) {
    var nonce = hexQuantity(r.nonce), code = readCode(r.code), bal = hexQuantity(r.balance);
    if (nonce === null || code === null || bal === null) return null;
    var tokens = {};
    Object.keys(TOKENS).forEach(function (k) { var v = r[k] === undefined ? null : hexQuantity(r[k]); tokens[k] = v; });
    return { nonce: nonce, code: code, balanceWei: bal, tokens: tokens,
      sent: nonce > BigInt(0) && code !== "contract" ? "yes" : code === "contract" ? "unknown" : "no" };
  }
  function units(v, decimals) {
    var neg = v < BigInt(0); if (neg) v = -v;
    var base = BigInt(10) ** BigInt(decimals), whole = v / base, frac = (v % base).toString().padStart(decimals, "0").replace(/0+$/, "");
    return (neg ? "-" : "") + whole.toLocaleString("en-GB") + (frac ? "." + frac : "");
  }

  // ---------------------------------------------------------------- the analysis

  var NAMES = {
    p2pkh: "a legacy address (P2PKH): a 20-byte hash of one public key",
    p2sh: "a script-hash address (P2SH): a 20-byte hash of a script, often one holding several public keys",
    p2wpkh: "a SegWit address (P2WPKH): a 20-byte hash of one public key",
    p2wsh: "a SegWit script address (P2WSH): a 32-byte hash of a script, often a multi-signature one",
    p2tr: "a Taproot address (P2TR): a 32-byte public key, written out in full",
    "segwit-other": "a SegWit address of a version not yet used on Bitcoin"
  };
  var CONDITIONS = "the public key is visible; someone can derive the private key from it; and they can do so while the funds are still there";

  function yn(x) { return x === "yes" || x === "no" ? x : "unknown"; }

  // state: {holding, token, addr (validated or null), btcType (if no address), hist {...}, source, lookup}
  function assess(st) {
    var steps = [], v = null, todo = [], issuer = null;
    var a = st.addr, h = st.hist || {}, src = st.source === "lookup" ? "lookup" : "answers";
    var holding = st.holding;

    if (holding === "exchange") {
      steps.push({ t: "Who holds the key", body: ["The exchange, broker or fund does. You hold a claim on it, and the coins sit at its addresses, under its keys. Your own wallet's addresses play no part."] });
      steps.push({ t: "What decides the risk", body: ["Whether the custodian keeps its holdings at addresses whose public keys are hidden, how it signs, and whether it has a plan for new signatures. You cannot check that from outside, so the useful step is to ask."] });
      v = { level: "custodial", title: "Depends on your custodian's keys", text: "An attack on signatures would aim at the custodian's keys, not yours. Coinbase, for one, has said that most of the bitcoin it holds for customers is at addresses whose public keys have not been disclosed." };
      todo = [{ pre: "Put the ", link: ["questions for a custodian", "../plan/#questions-for-a-custodian"], post: " to whoever holds your coins, in writing." }, "Nothing here asks you to move coins. Be wary of any message that tells you to."];
      return { steps: steps, verdict: v, todo: todo, issuer: null, conditions: [],
        assumptions: ["Nobody can yet derive a private key from a public key, as far as anyone has published (December 2026).", "What the custodian does with its keys can't be seen from outside; Coinbase's statement is its own claim, not checked."],
        summary: { status: "caution", headline: "Depends on your custodian's keys", basis: "answers" } };
    }

    var chain = a ? a.chain : holding === "btc" ? "btc" : "eth";
    var type = a ? a.type : chain === "btc" ? (st.btcType || null) : "account";

    // Step 1: what the address is
    if (a) {
      var what = chain === "btc" ? "A Bitcoin address. Specifically, " + NAMES[type] + "."
        : chain === "eth" ? "An Ethereum-style account address: the last 20 bytes of a Keccak-256 hash of a public key. The same address is used on Ethereum, its rollups and other EVM chains."
        : chain === "tron" ? "A TRON account address. TRON accounts are built like Ethereum ones and written in a different alphabet."
        : "A Solana-style address. On Solana the address is the public key itself.";
      var checked = chain === "btc" ? " Its checksum is valid." : chain === "tron" ? " Its checksum is valid." : chain === "eth" && a.note ? " " + a.note : "";
      steps.push({ t: "What the address is", body: [what + checked] });
    } else if (chain === "btc") {
      steps.push({ t: "What the address is", body: [type ? "You said the address is " + NAMES[type] + "." : "No address given, and you are not sure of its type. The analysis below covers the common types."] });
    } else {
      steps.push({ t: "What the address is", body: ["No address given. An Ethereum account address is the last 20 bytes of a Keccak-256 hash of its public key."] });
    }

    // Step 2: what the chain shows before any use
    var byDesign = chain === "sol" || type === "p2tr";
    if (chain === "btc") {
      steps.push({ t: "What the chain shows before you spend", body: [
        type === "p2tr" ? "The public key itself. A Taproot output carries a (tweaked) public key, so anyone can read it from the address, whether or not you have spent."
          : type === "segwit-other" ? "We can't say: this version has no agreed meaning yet."
          : type ? "Only the hash. The public key itself appears only when coins at this address are spent."
          : "For addresses beginning 1, 3 or bc1q, only a hash. For Taproot addresses (bc1p), the public key itself."], tag: type === "p2tr" ? ["yes", "key on view"] : type && type !== "segwit-other" ? ["no", "key hidden"] : null });
    } else if (chain === "sol") {
      steps.push({ t: "What the chain shows", body: ["The public key, because it is the address."], tag: ["yes", "key on view"] });
    } else {
      steps.push({ t: "What the chain shows before the account is used", body: ["Only the hash. But every signature the account makes lets anyone who sees it recover the public key, and an account keeps the same key for life."], tag: ["no", "key hidden at first"] });
    }

    // Step 3: history
    var visible = "unknown", funds = yn(h.funds), histLines = [];
    var from = src === "lookup" ? "From " + (chain === "btc" ? "mempool.space" : "PublicNode") + (st.lookedUpAt ? " at " + st.lookedUpAt : "") + ": " : "From your answers: ";
    if (chain === "btc" && type !== "segwit-other") {
      var L = st.lookup && st.lookup.btc;
      if (src === "lookup" && L) {
        histLines.push(from + "this address has received " + L.received + " payment" + (L.received === 1 ? "" : "s") + " and been spent from " + L.spends + " time" + (L.spends === 1 ? "" : "s") + ". It holds " + units(L.balanceSats, 8) + " BTC in confirmed payments.");
        if (L.pendingSpend) histLines.push("A spend from it is waiting to be confirmed right now, so its public key is on view in that pending transaction.");
        else if (L.pendingIn > BigInt(0)) histLines.push("A payment to it of " + units(L.pendingIn, 8) + " BTC is waiting to be confirmed.");
      } else {
        histLines.push(from + (h.spent === "yes" ? "it has been spent from" : h.spent === "no" ? "it has never been spent from" : "you are not sure whether it has been spent from") + ", and " +
          (funds === "yes" ? "it holds coins or will receive more." : funds === "no" ? "it is empty and will not be used again." : "you are not sure whether it holds coins."));
      }
      if (byDesign) visible = "yes";
      else visible = yn(h.spent);
    } else if (chain === "eth" || chain === "tron") {
      var E = st.lookup && st.lookup.eth;
      if (src === "lookup" && E) {
        if (E.code === "contract") histLines.push(from + "this address holds contract code. A contract has no private key of its own.");
        else if (E.nonce === BigInt(0)) histLines.push(from + "this account has never sent a transaction. A lookup can't see messages signed off the chain, so the question about them still applies.");
        else histLines.push(from + "this account has sent " + E.nonce.toString() + " transaction" + (E.nonce === BigInt(1) ? "" : "s") + (E.code === "delegated" ? ", and it has delegated its control to contract code (EIP-7702), which it did by signing an authorisation." : "."));
        var held = ["It holds " + units(E.balanceWei, 18) + " ETH"];
        Object.keys(TOKENS).forEach(function (k) { if (E.tokens[k] !== null && E.tokens[k] > BigInt(0)) held.push(units(E.tokens[k], TOKENS[k].decimals) + " " + TOKENS[k].name.replace(/.*\((.*)\)/, "$1")); });
        histLines.push(held.join(", ") + " (other tokens not checked).");
      } else {
        histLines.push(from + (h.sent === "yes" ? "it has sent at least one transaction" : h.sent === "no" ? "it has never sent a transaction" : "you are not sure whether it has sent a transaction") +
          (h.sent !== "yes" ? (h.signed === "yes" ? ", but it has signed a message for a website or a token permit." : h.signed === "no" ? ", and it has never signed a message for a website or a permit." : ", and you are not sure whether it has signed a message for a website or a permit.") : "."));
      }
      if (st.lookup && st.lookup.eth && src === "lookup" && st.lookup.eth.code === "contract") visible = "contract";
      else if (st.lookup && st.lookup.eth && src === "lookup" && st.lookup.eth.code === "delegated") visible = "yes";
      else if (h.sent === "yes") visible = "yes";
      else if (h.signed === "yes") visible = "partly";
      else if (h.sent === "no" && h.signed === "no") visible = "no";
      else if (h.sent === "no") visible = "chainno";
      else visible = "unknown";
      if (funds === "unknown") funds = "yes";
    } else if (chain === "sol") {
      histLines.push("No history is needed: the key is on view from the start.");
      visible = "yes"; if (funds === "unknown") funds = "yes";
    } else {
      histLines.push("We can't assess this address type.");
    }
    steps.push({ t: "What has happened at this address", body: histLines });

    // Step 4: is the key visible now?
    var vis = {
      yes: byDesign ? "Yes, by design of the address type." : chain === "btc" ? "Yes. Spending from it published the public key, and it stays on the chain for good." : "Yes. The account's signatures have published its public key, and the account keeps that key for life.",
      no: chain === "btc" ? "No. Only the hash is on the chain." : "No. The account has never signed anything that others can see.",
      partly: "Only to whoever received the signed message. They could recover the public key from it; the chain itself does not show it yet.",
      unknown: chain === "btc" ? "That depends on whether it has been spent from. A block explorer, or the lookup, will show it." : "That depends on whether the account has sent a transaction. A block explorer, or the lookup, will show it.",
      chainno: "Not on the chain, because the account has never sent a transaction. Whether anyone has seen it off the chain depends on whether the account has signed a message.",
      contract: "There is no public key to see: contracts have no private key. Control lies with whatever keys the contract trusts."
    }[visible];
    var timeLine = visible === "yes" ? (funds === "no" ? "Nothing is left here now. Coins sent here later would sit behind the visible key." : funds === "yes" ? "Yes. With the key on view, an attacker could take as long as they need." : "Not known.")
      : visible === "no" ? (funds === "no" ? "No." : chain === "btc" ? "The key would appear only while a spend waits to confirm, which gives an attacker minutes." : "Yes, behind a key that is not on view. Its first transaction will show the key for good.")
      : funds === "no" ? "No." : funds === "yes" ? "Yes." : "Not known.";
    // The three conditions for loss, as rows the reader can scan. state: bad, ok, warn or unknown.
    var conditions = [
      { label: "Public key visible", text: vis.replace(/^(Yes|No)[,.] (\w)/, function (m, w, c) { return c.toUpperCase(); }), state: visible === "yes" ? "bad" : visible === "no" ? "ok" : visible === "partly" ? "warn" : visible === "contract" ? "na" : "unknown",
        short: { yes: "Yes", no: "No", partly: "To some", unknown: "Not known", chainno: "Not on chain", contract: "No key" }[visible] },
      { label: "Someone able to derive the private key", short: "Not yet", state: "ok",
        text: "Nobody is publicly known to be able to, with a quantum computer or a faster classical attack (December 2026)." },
      { label: "Funds there to take", text: timeLine.replace(/^(Yes|No)\. ?/, "") || (funds === "no" ? "Nothing to take at this address." : "Coins are at this address, or will be."), state: funds === "no" ? "ok" : funds === "yes" ? "bad" : "unknown",
        short: funds === "no" ? "No" : funds === "yes" ? "Yes" : "Not known" }
    ];

    // Verdict and what to do
    if (visible === "contract") {
      v = { level: "contract", title: "A contract: look at the keys that control it", text: "A contract account cannot be attacked through its own signature, because it has none. Its risk is the keys it trusts: owners of a multi-signature wallet, an admin or upgrade key, or the account that delegated to it." };
      todo = ["Find out which keys can move funds from this contract, and check those accounts the same way."];
    } else if (visible === "yes" && funds === "no") {
      v = { level: "exposed-empty", title: "Key on view, but nothing at this address now", text: "The public key is public for good. Nothing is at risk here unless more funds arrive." };
      todo = chain === "btc" ? ["Don't send or receive anything more to this address.", "Use a fresh address for each payment, as most wallets do by default."] : ["Treat this account as exposed if you use it again."];
    } else if (visible === "yes") {
      v = { level: "exposed", title: "Its public key is on view", text: "If anyone becomes able to derive private keys from public keys, the funds here could be taken without waiting for you to act. Nobody is known to be able to yet, so this is a weakness to fix in good time, not a loss." };
      if (chain === "btc" && !byDesign) todo = ["Move the coins to a fresh address of the hashed kind (beginning bc1q) that has never been spent from. That hides the key again.", "Then use a fresh address for each payment."];
      else if (type === "p2tr") todo = ["Taproot addresses always show a key. For coins you will hold for years, a fresh SegWit address (bc1q) keeps the key hidden until you spend.", "Bitcoin developers intend to draft proposals for a new output type by the end of January 2027; watch for wallets adopting it."];
      else if (chain === "sol") todo = ["Solana plans backup keys that holders register, with a target of 31 March 2027. Watch for your wallet adding them."];
      else todo = ["You can't hide the key again by changing habits. Moving funds you won't touch for years to a new account that never sends does hide them, at the cost of a fee for each asset.", "The lasting fix will come from the chain, through smart accounts that can switch to a new signature. Ethereum's plan is gradual and has no cut-off date."];
      todo.push("No chain has asked holders to move coins to a \"quantum-safe\" address. Treat any message that says so as a scam.");
    } else if (visible === "no") {
      v = { level: "hidden", title: "Its public key is not on view", text: chain === "btc" ? "This is the best position a Bitcoin address can be in against both threats. It lasts until you spend: then the key appears for the minutes the payment takes to confirm." : "The account has never revealed its key. That lasts until it first sends a transaction or signs a message." };
      todo = chain === "btc" ? ["When you spend, send any change to a fresh address, and don't receive to this one again."] : ["Keep long-term funds in an account like this one that only receives.", "Remember that signing in to a website or approving a token with it reveals the key to whoever receives the signature."];
    } else if (visible === "partly") {
      v = { level: "exposed", title: "Its key has been shown to whoever received a signed message", text: "Whoever received the signed message can recover the public key. The chain does not show it yet, but you can't take the message back." };
      todo = ["Treat this account as exposed for long-term holdings, and keep those in an account that has never signed anything."];
    } else if (chain !== "btc" && h.sent === "no") {
      v = { level: "unknown", title: "Hidden on the chain, unless it has signed a message", text: "The account has never sent a transaction, so the chain does not show its key. A message signed for a website, or a token permit, would show the key to whoever received it, and no lookup can see that." };
      todo = ["Answer whether the account has signed a message to finish the analysis."];
    } else {
      v = { level: "unknown", title: "It depends on the address's history", text: chain === "btc" ? "If the address has ever been spent from and still holds coins, they sit behind a visible key. If not, the key is hidden." : "If the account has ever sent a transaction, its key is on view. If not, it is hidden." };
      todo = [a && (chain === "btc" || chain === "eth") ? "Answer the history questions, or look the address up, to finish the analysis." : "Answer the history questions to finish the analysis. A block explorer shows an address's history."];
    }

    // Tokens: the issuer's keys
    if (holding === "token") {
      var T = {
        usdt: { t: "Tether (USDT): the issuer's keys", body: ["The source of Tether's contract on Ethereum is published and verified. It reserves to a single owner address the powers to issue and redeem tokens, pause transfers, block an address, destroy the tokens held by a blocked address, and point the token at a replacement contract. Tether controls that owner address.", "So your USDT also depends on the keys behind that address, whatever happens to yours."], src: "tether-contract" },
        usdc: { t: "USD Coin (USDC): the issuer's keys", body: ["Circle's contract can be upgraded. An admin address can replace its code; an owner reassigns the other roles; minters create tokens within limits; a pauser can halt transfers; a blacklister can block an address from sending or receiving. Circle's design document says Circle controls the addresses of all these roles.", "So your USDC also depends on Circle's keys, whatever happens to yours."], src: "circle-fiattoken" },
        wbtc: { t: "Wrapped Bitcoin (WBTC): three sets of keys", body: ["Each WBTC is backed by bitcoin held by custodians, BitGo and since 2024 BiT Global, in cold storage protected by multi-signature wallets in several jurisdictions. Only approved merchants can mint and burn it.", "So your WBTC depends on your Ethereum account's key, on the keys that control the token contract, and on the custodians' bitcoin keys. We can't check from here whether the custodians' bitcoin sits behind visible keys."], src: "wbtc-docs" },
        other: { t: "Your token: the issuer's keys", body: ["Most tokens have keys that can mint, pause, freeze or upgrade them. Look the token contract up on a block explorer and find out who holds those powers: one key, a multi-signature wallet, or a contract with a time delay.", "Your tokens depend on those keys as well as on yours."], src: null }
      }[st.token || "other"];
      issuer = T;
      todo.push("Your tokens also depend on the issuer's keys, which you can't change. Prefer issuers that publish a plan for new signatures.");
    }

    // How sure the verdict is, and what it rests on.
    var lk = src === "lookup" && st.lookup;
    var basis = byDesign ? "address" : lk ? "lookup" : st.example ? "example" : "answers";
    var assumptions = [
      "Nobody can yet derive a private key from a public key, as far as anyone has published (December 2026). If that changes, an exposed key becomes a live risk.",
      basis === "lookup" ? "The history comes from " + (chain === "btc" ? "mempool.space" : "PublicNode") + (st.lookedUpAt ? " at " + st.lookedUpAt : "") + ". It can change with the next transaction."
        : basis === "address" ? "The verdict follows from the address type alone; its history does not change it."
        : basis === "example" ? "The history is made up for illustration."
        : "The history comes from your answers, not from the chain." + (a && (chain === "btc" || chain === "eth") ? " The lookup can confirm it." : "")
    ];
    if (!a && chain === "btc") assumptions.push(type ? "The address type comes from what you said it starts with." : "No address type given, so the type is assumed to be one of the common ones.");
    if ((chain === "eth" || chain === "tron") && visible !== "contract") assumptions.push("No lookup can see messages signed away from the chain, so whether the account has signed one comes from you.");
    if (chain === "eth" && lk && funds === "yes" && !(h.funds)) assumptions.push("The account is assumed to hold something: only its ether, USDT, USDC and WBTC balances are read.");
    if (type === "p2sh" || type === "p2wsh") assumptions.push("A script address can hold several keys. Spending shows all the keys in its script.");
    assumptions.push("It covers attacks on signatures at this one address. Other addresses in the same wallet, and theft by phishing or malware, are outside it.");

    var status = v.level === "exposed" ? "exposed" : v.level === "hidden" ? "clear" : v.level === "unknown" ? "unknown" : "caution";
    var sure = basis === "address" || basis === "lookup";
    var headline = {
      exposed: sure ? "Exposure confirmed" : "Exposed, from your answers",
      clear: basis === "lookup" ? "No exposure found" : "No exposure, from your answers",
      unknown: "Can't tell yet",
      caution: v.level === "exposed-empty" ? "Key exposed, nothing here to take" : "Depends on other keys"
    }[status];
    if (status === "clear" && chain === "eth" && basis === "lookup") headline = "No exposure found";
    return { steps: steps, verdict: v, todo: todo, issuer: issuer, conditions: conditions, assumptions: assumptions,
      summary: { status: status, headline: headline, basis: basis } };
  }

  // ---------------------------------------------------------------- network (opt-in only)

  function fetchJson(url, opts) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    var o = { method: "GET", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", mode: "cors", redirect: "error" };
    if (opts) Object.keys(opts).forEach(function (k) { o[k] = opts[k]; });
    if (ctrl) o.signal = ctrl.signal;
    return root.fetch(url, o).then(function (res) {
      if (!res.ok) throw new Error(res.status === 429 ? "The service is busy (rate limit). Try again in a minute." : "The service answered with an error (" + res.status + ").");
      return res.text();
    }).then(function (t) {
      if (t.length > 200000) throw new Error("The answer was unexpectedly large.");
      try { return JSON.parse(t); } catch (e) { throw new Error("The answer could not be read."); }
    }).finally(function () { if (timer) clearTimeout(timer); });
  }
  function lookupBtc(address) {
    // address has passed validate(): only [0-9a-z] for bech32 or base58 characters, no separators
    return fetchJson(ENDPOINTS.btc + encodeURIComponent(address)).then(function (j) {
      var r = readBtc(j, address);
      if (!r) throw new Error("The answer did not have the expected form.");
      return r;
    });
  }
  function rpc(method, params, id) {
    return fetchJson(ENDPOINTS.eth, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: id, method: method, params: params }) }).then(function (j) {
      if (!j || typeof j !== "object" || j.id !== id || j.error || typeof j.result !== "string") throw new Error("The Ethereum node returned an error.");
      return j.result;
    });
  }
  function lookupEth(address) {
    if (!/^0x[0-9a-f]{40}$/.test(address)) return Promise.reject(new Error("Invalid address."));
    var pad = "000000000000000000000000" + address.slice(2);
    var calls = [rpc("eth_getTransactionCount", [address, "latest"], 1), rpc("eth_getCode", [address, "latest"], 2), rpc("eth_getBalance", [address, "latest"], 3)];
    var keys = Object.keys(TOKENS);
    keys.forEach(function (k, i) { calls.push(rpc("eth_call", [{ to: TOKENS[k].contract, data: "0x70a08231" + pad }, "latest"], 10 + i)); });
    return Promise.all(calls).then(function (r) {
      var o = { nonce: r[0], code: r[1], balance: r[2] };
      keys.forEach(function (k, i) { o[k] = r[3 + i]; });
      var e = readEth(o);
      if (!e) throw new Error("The answer did not have the expected form.");
      return e;
    });
  }

  // ---------------------------------------------------------------- user interface

  function el(tag, cls, text) { var e = root.document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(text, href) { var a = el("a", null, text); a.href = href; return a; }

  var EXAMPLES = [
    { id: "segwit-new", label: "SegWit, never spent", holding: "btc", address: "bc1qdtyadv9qqt9qlukd9m6ryt8cyqu7m3cdkn6faw", hist: { spent: "no", funds: "yes" } },
    { id: "segwit-reused", label: "SegWit, spent and still holding coins", holding: "btc", address: "bc1qdtyadv9qqt9qlukd9m6ryt8cyqu7m3cdkn6faw", hist: { spent: "yes", funds: "yes" } },
    { id: "taproot", label: "Taproot, holding coins", holding: "btc", address: "bc1p4k8mnawjkm96ykkx55vl4gwyxy4xg37r7eangtpt04uwgg7jsz0q7fyf68", hist: { spent: "no", funds: "yes" } },
    { id: "eth-used", label: "Ethereum account that has sent, holding USDC", holding: "token", token: "usdc", address: "0x461e32677EBcDE761C2Cb5C24c78551f6b14890B", hist: { sent: "yes", signed: "unknown" } },
    { id: "eth-fresh", label: "Ethereum account that only receives", holding: "eth", address: "0x461e32677EBcDE761C2Cb5C24c78551f6b14890B", hist: { sent: "no", signed: "no" } }
  ];

  function radios(name, legend, options, onChange) {
    // A labelled radio group laid out as one row of the form: label on the left, options on the right.
    var fs = el("div", "cs-chk-row cs-chk-q"), lg = el("span", "cs-chk-rl", legend), wrap = el("div", "cs-chk-opts");
    lg.id = "chk-" + name + "-label"; wrap.setAttribute("role", "radiogroup"); wrap.setAttribute("aria-labelledby", lg.id);
    fs.appendChild(lg);
    options.forEach(function (o) {
      var id = "chk-" + name + "-" + o[0], lab = el("label", "cs-chk-opt"), inp = el("input");
      inp.type = "radio"; inp.name = "chk-" + name; inp.value = o[0]; inp.id = id;
      inp.addEventListener("change", function () { onChange(o[0]); });
      lab.htmlFor = id; lab.appendChild(inp); lab.appendChild(el("span", null, o[1]));
      wrap.appendChild(lab);
    });
    fs.appendChild(wrap);
    fs.set = function (val) { Array.prototype.forEach.call(fs.querySelectorAll("input"), function (i) { i.checked = i.value === val; }); };
    return fs;
  }

  var CHAIN_NAME = { btc: "Bitcoin", eth: "Ethereum-style", tron: "TRON", sol: "Solana-style" };
  var TYPE_NAME = { p2pkh: "legacy (P2PKH)", p2sh: "script hash (P2SH)", p2wpkh: "SegWit (P2WPKH)", p2wsh: "SegWit script (P2WSH)", p2tr: "Taproot (P2TR)", "segwit-other": "SegWit, unused version", account: "account" };
  // What the reader sees for each rejected input.
  function reasonText(r) {
    switch (r.reason) {
      case "secret": return "Stop: that looked like " + r.secret + ". We cleared the box and nothing was sent. Never type a seed phrase or private key into a web page. If you have pasted it anywhere else, treat it as compromised.";
      case "xpub": return "That is an extended public key, which reveals every address in a wallet. Paste one address instead.";
      case "long": return "That is too long to be an address. Check you copied just the address.";
      case "spaces": return "Addresses have no spaces or line breaks. Check you copied just the address.";
      case "chars": return "Addresses contain only letters and digits. Check you copied just the address.";
      case "uri": return "Paste the address alone, without \"bitcoin:\" or \"ethereum:\" in front of it.";
      case "name": return "That is a name, not an address. Paste the address it points to.";
      case "lightning": return "That is a Lightning invoice or link, not an address on the chain.";
      case "testnet": return "That is a test-network address. This check covers the main networks only.";
      case "length": return "That starts like an Ethereum address but doesn't have 40 hexadecimal characters after 0x. Check it is complete.";
      case "tronhex": return "That is a TRON address in hexadecimal. Paste the form beginning with T, which carries a checksum.";
      case "checksum": return r.chain === "eth"
        ? "Its capital letters don't match the address's checksum (EIP-55), so a character is wrong. Copy the address again rather than typing it."
        : "That looks like a " + (r.chain === "tron" ? "TRON" : "Bitcoin") + " address, but its checksum doesn't match, so a character is wrong. Copy it again rather than typing it.";
      default: return "We don't recognise that as a Bitcoin, Ethereum-style, TRON or Solana address.";
    }
  }
  function okText(r) {
    var t = "Valid " + CHAIN_NAME[r.chain] + " address" + (r.chain === "btc" ? ", " + TYPE_NAME[r.type] : "") + ".";
    if (r.checksum === "valid") t += " Checksum correct.";
    return r.note ? t + " " + r.note : t;
  }

  function mount(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    host.textContent = "";
    var st = { holding: null, token: null, addr: null, btcType: null, hist: {}, source: "answers", lookup: null, lookedUpAt: null, example: false };
    var seq = 0;

    var exBox = el("div", "cs-chk-examples");
    exBox.appendChild(el("span", "cs-chk-exlabel", "Try an example:"));
    EXAMPLES.forEach(function (x) {
      var b = el("button", "cs-chk-ex", x.label); b.type = "button";
      b.addEventListener("click", function () { loadExample(x); });
      exBox.appendChild(b);
    });

    var form = el("div", "cs-chk-form");
    var qHolding = radios("holding", "What do you hold?", [["btc", "Bitcoin"], ["eth", "Ether or another Ethereum-style coin"], ["token", "A token on Ethereum (ERC-20)"], ["exchange", "Coins an exchange or fund holds for me"]], function (v) { st.holding = v; st.example = false; render(); });
    var qToken = radios("token", "Which token?", [["usdt", "USDT"], ["usdc", "USDC"], ["wbtc", "WBTC"], ["other", "Another"]], function (v) { st.token = v; render(); });

    var addrBox = el("div", "cs-chk-row cs-chk-addr");
    var lab = el("label", "cs-chk-rl", "Address (optional)");
    var field = el("div", "cs-chk-field");
    var inp = el("input", "cs-pqb-input"); inp.type = "text"; inp.id = "chk-address"; lab.htmlFor = inp.id;
    inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.setAttribute("autocorrect", "off"); inp.maxLength = 200;
    inp.placeholder = "bc1q…, 1…, 3…, 0x…, T…";
    inp.setAttribute("aria-describedby", "chk-address-msg");
    var addrMsg = el("p", "cs-chk-msg"); addrMsg.id = "chk-address-msg"; addrMsg.setAttribute("aria-live", "polite");
    var addrHint = el("p", "cs-pqb-small", "Never a seed phrase or a private key. The address is checked in your browser and sent nowhere.");
    field.appendChild(inp); field.appendChild(addrMsg); field.appendChild(addrHint);
    addrBox.appendChild(lab); addrBox.appendChild(field);

    var qType = radios("btctype", "It starts with", [["p2pkh", "1"], ["p2sh", "3"], ["p2wpkh", "bc1q"], ["p2tr", "bc1p"], ["unsure", "Not sure"]], function (v) { st.btcType = v === "unsure" ? null : v; render(); });

    var look = el("div", "cs-chk-row cs-chk-look");
    var lookField = el("div", "cs-chk-field");
    var lookBtn = el("button", "md-button cs-pqb-btn", "Look up its history");
    lookBtn.type = "button";
    var lookNote = el("p", "cs-pqb-small");
    var lookMsg = el("p", "cs-chk-msg"); lookMsg.setAttribute("aria-live", "polite");
    lookField.appendChild(lookBtn); lookField.appendChild(lookNote); lookField.appendChild(lookMsg);
    look.appendChild(el("span", "cs-chk-rl", "History")); look.appendChild(lookField);

    var yn3 = [["yes", "Yes"], ["no", "No"], ["unknown", "Not sure"]];
    var qSpent = radios("spent", "Ever spent from?", yn3, function (v) { st.hist.spent = v; st.source = "answers"; render(); });
    var qFunds = radios("funds", "Holds bitcoin now, or will again?", [["yes", "Yes"], ["no", "No, empty for good"], ["unknown", "Not sure"]], function (v) { st.hist.funds = v; st.source = "answers"; render(); });
    var qSent = radios("sent", "Ever sent a transaction? (Transfers and approvals count.)", yn3, function (v) { st.hist.sent = v; st.source = "answers"; render(); });
    var qSigned = radios("signed", "Ever signed a message, such as a website login or permit?", yn3, function (v) { st.hist.signed = v; st.source = "answers"; render(); });

    [qHolding, qToken, addrBox, qType, look, qSpent, qFunds, qSent, qSigned].forEach(function (n) { form.appendChild(n); });

    var out = el("section", "cs-chk-out"); out.setAttribute("aria-live", "polite"); out.setAttribute("aria-label", "Result");

    host.appendChild(exBox); host.appendChild(form); host.appendChild(out);

    function loadExample(x) {
      st.holding = x.holding; st.token = x.token || null; st.hist = JSON.parse(JSON.stringify(x.hist)); st.source = "answers"; st.lookup = null; st.example = x.label;
      qHolding.set(x.holding); qToken.set(st.token);
      inp.value = x.address; qSpent.set(st.hist.spent); qFunds.set(st.hist.funds); qSent.set(st.hist.sent); qSigned.set(st.hist.signed);
      checkAddress(true).then(function () { out.scrollIntoView({ block: "start", behavior: "smooth" }); });
    }

    function setInputState(state) {
      inp.classList.toggle("is-bad", state === "bad"); inp.classList.toggle("is-ok", state === "ok");
      if (state === "bad") inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    }

    function checkAddress(keepExample) {
      var my = ++seq;
      if (!keepExample) st.example = false;
      st.lookup = null; st.source = "answers"; lookMsg.textContent = "";
      return validate(inp.value).then(function (r) {
        if (my !== seq) return;
        addrMsg.className = "cs-chk-msg";
        if (!r.ok) {
          st.addr = null;
          if (r.reason === "empty") { addrMsg.textContent = ""; setInputState(null); }
          else {
            if (r.reason === "secret") inp.value = "";
            addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = reasonText(r); setInputState("bad");
          }
        } else {
          st.addr = r;
          addrMsg.className = "cs-chk-msg is-ok"; addrMsg.textContent = okText(r); setInputState("ok");
          if (r.chain === "btc" && st.holding !== "btc") { st.holding = "btc"; qHolding.set("btc"); }
          if (r.chain !== "btc" && st.holding !== "eth" && st.holding !== "token") { st.holding = "eth"; qHolding.set("eth"); }
        }
        render();
      });
    }
    var debounce = null;
    inp.addEventListener("input", function () { clearTimeout(debounce); debounce = setTimeout(function () { checkAddress(false); }, 150); });
    // A secret is wiped the moment it is pasted, before the debounce.
    inp.addEventListener("paste", function () { setTimeout(function () { clearTimeout(debounce); checkAddress(false); }, 0); });

    lookBtn.addEventListener("click", function () {
      var a = st.addr; if (!a || (a.chain !== "btc" && a.chain !== "eth")) return;
      var my = ++seq;
      lookBtn.disabled = true; lookMsg.className = "cs-chk-msg"; lookMsg.textContent = "Looking it up…";
      var p = a.chain === "btc" ? lookupBtc(a.address) : lookupEth(a.address);
      p.then(function (r) {
        if (my !== seq) return;
        st.lookup = a.chain === "btc" ? { btc: r } : { eth: r };
        st.lookedUpAt = new Date().toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", year: "numeric" });
        st.source = "lookup";
        if (a.chain === "btc") { st.hist.spent = r.spent; st.hist.funds = r.funds; qSpent.set(r.spent); qFunds.set(r.funds); }
        else { st.hist.sent = r.sent; qSent.set(r.sent); }
        lookMsg.className = "cs-chk-msg is-ok"; lookMsg.textContent = "Done: the answers below are filled in from the chain.";
        render();
      }).catch(function (e) {
        if (my !== seq) return;
        lookMsg.className = "cs-chk-msg is-bad";
        lookMsg.textContent = (e && e.name === "AbortError" ? "The lookup took too long." : e && e.message ? e.message : "The lookup failed.") + " You can answer the questions instead.";
      }).finally(function () { lookBtn.disabled = false; });
    });

    function render() {
      var h = st.holding, a = st.addr;
      qToken.hidden = h !== "token";
      addrBox.hidden = !h || h === "exchange";
      var chain = a ? a.chain : h === "btc" ? "btc" : h ? "eth" : null;
      qType.hidden = !(h === "btc" && !a);
      var hist = !!h && h !== "exchange" && chain !== "sol";
      var btcHashed = chain === "btc" && (a ? a.type !== "p2tr" && a.type !== "segwit-other" : st.btcType !== "p2tr");
      qSpent.hidden = !hist || !btcHashed;
      qFunds.hidden = !hist || chain !== "btc";
      qSent.hidden = !hist || !(chain === "eth" || chain === "tron");
      qSigned.hidden = !hist || !(chain === "eth" || chain === "tron") || st.hist.sent === "yes";
      var canLook = hist && a && (a.chain === "btc" || a.chain === "eth") && !st.example;
      look.hidden = !canLook;
      if (canLook) {
        lookNote.textContent = "Optional. This sends the address to " + (a.chain === "btc" ? "mempool.space, a public Bitcoin explorer" : "PublicNode, a free Ethereum node service run by Allnodes") +
          ", which sees it with your internet address. Café Security Research receives nothing. Or answer the questions yourself.";
      }
      draw();
    }

    var PILL = { exposed: "Exposed", clear: "No exposure found", unknown: "Can't tell yet", caution: "Caution" };
    var MARK = { bad: "✕", ok: "✓", warn: "!", unknown: "?", na: "–" };

    function draw() {
      out.textContent = "";
      if (!st.holding) return;
      if (st.holding === "token" && !st.token) return;
      var r = assess(st), sm = r.summary;

      var card = el("div", "cs-chk-card is-" + sm.status);
      var banner = el("div", "cs-chk-banner");
      banner.appendChild(el("span", "cs-chk-pill", PILL[sm.status]));
      banner.appendChild(el("p", "cs-chk-vt", r.verdict.title));
      var basis = sm.basis === "address" ? "Certain: it follows from the address type." : sm.basis === "lookup" ? "Checked against the chain." :
        sm.basis === "example" ? "Worked example with a made-up history." : st.holding === "exchange" ? "Based on what you hold." : "Based on your answers, not checked against the chain.";
      banner.appendChild(el("p", "cs-chk-basis", basis));
      banner.appendChild(el("p", null, r.verdict.text));
      card.appendChild(banner);

      if (r.conditions.length) {
        card.appendChild(el("p", "cs-chk-h", "Funds can be taken through a signature only if all three hold"));
        var grid = el("ul", "cs-chk-conds");
        r.conditions.forEach(function (c) {
          var li = el("li", "is-" + c.state);
          var top = el("p", "cs-chk-ct");
          top.appendChild(el("span", "cs-chk-mark", MARK[c.state])); top.lastChild.setAttribute("aria-hidden", "true");
          top.appendChild(el("span", null, c.label + ": "));
          top.appendChild(el("strong", null, c.short));
          li.appendChild(top);
          if (c.text && c.text.replace(/\.$/, "") !== c.short) li.appendChild(el("p", null, c.text));
          grid.appendChild(li);
        });
        card.appendChild(grid);
      }

      if (r.todo.length) {
        card.appendChild(el("p", "cs-chk-h", "What to do"));
        var ul = el("ul", "cs-chk-list");
        r.todo.forEach(function (t) {
          var li = el("li");
          if (typeof t === "string") li.textContent = t;
          else { li.appendChild(root.document.createTextNode(t.pre)); li.appendChild(link(t.link[0], t.link[1])); li.appendChild(root.document.createTextNode(t.post)); }
          ul.appendChild(li);
        });
        card.appendChild(ul);
      }

      if (r.issuer) {
        card.appendChild(el("p", "cs-chk-h", r.issuer.t));
        r.issuer.body.forEach(function (b) { card.appendChild(el("p", null, b)); });
        if (r.issuer.src) { var sp = el("p", "cs-pqb-small"); sp.appendChild(link("Source", "../sources/#" + r.issuer.src)); card.appendChild(sp); }
      }

      card.appendChild(el("p", "cs-chk-h", "Assumptions"));
      var al = el("ul", "cs-chk-list cs-chk-assume");
      r.assumptions.forEach(function (x) { al.appendChild(el("li", null, x)); });
      card.appendChild(al);

      var det = el("details", "cs-chk-how");
      det.appendChild(el("summary", null, "How this was worked out"));
      var ol = el("ol", "cs-chk-steps");
      r.steps.forEach(function (s) {
        var li = el("li"), t = el("p", "cs-chk-st", s.t);
        if (s.tag) t.appendChild(el("span", "cs-pqb-flag is-" + s.tag[0], s.tag[1]));
        li.appendChild(t);
        s.body.forEach(function (b) { li.appendChild(el("p", null, b)); });
        ol.appendChild(li);
      });
      det.appendChild(ol);
      card.appendChild(det);
      card.appendChild(el("p", "cs-pqb-small", "General security information, not financial advice."));
      out.appendChild(card);
    }
    render();
  }

  function start() { var host = root.document && root.document.getElementById("pqb-check"); if (host) mount(host); }
  if (root.document) {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  return { validate: validate, keccak256: keccak256, eip55: eip55, assess: assess, readBtc: readBtc, readEth: readEth, readCode: readCode, units: units, decodeSegwit: decodeSegwit, TOKENS: TOKENS, ENDPOINTS: ENDPOINTS, EXAMPLES: EXAMPLES };
});
