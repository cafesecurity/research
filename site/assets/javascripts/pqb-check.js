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

  // Validate one pasted value. Resolves to {ok:true, chain, type, address, note?} or {ok:false, reason, secret?}.
  function validate(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return Promise.resolve({ ok: false, reason: "empty" });
    var sec = C && C.classify ? C.classify(s) : null;
    if (sec && sec.kind === "secret") return Promise.resolve({ ok: false, reason: "secret", secret: sec.what });
    if (sec && sec.kind === "xpub") return Promise.resolve({ ok: false, reason: "xpub" });
    if (s.length > MAX_LEN || !SAFE_CHARS.test(s.replace(/^0x/, "0"))) return Promise.resolve({ ok: false, reason: "chars" });
    if (/^0x[0-9a-fA-F]{40}$/.test(s)) {
      var mixed = s.slice(2) !== s.slice(2).toLowerCase() && s.slice(2) !== s.slice(2).toUpperCase();
      return Promise.resolve({ ok: true, chain: "eth", type: "account", address: s.toLowerCase(), display: s,
        note: mixed ? "Its capital letters form a checksum, which this page does not check, so make sure you copied it exactly." : null });
    }
    if (/^bc1/i.test(s)) {
      var sw = decodeSegwit(s);
      return Promise.resolve(sw ? { ok: true, chain: sw.chain, type: sw.type, address: sw.address, display: sw.address } : { ok: false, reason: "checksum" });
    }
    if (/^[13]/.test(s) && s.length >= 26 && s.length <= 35) {
      return checkBase58(s, [0x00, 0x05]).then(function (v) {
        if (v === null) return { ok: false, reason: "checksum" };
        return { ok: true, chain: "btc", type: v === 0 ? "p2pkh" : "p2sh", address: s, display: s };
      });
    }
    if (/^T/.test(s) && s.length === 34) {
      return checkBase58(s, [0x41]).then(function (v) {
        return v === null ? { ok: false, reason: "checksum" } : { ok: true, chain: "tron", type: "account", address: s, display: s };
      });
    }
    if (s.length >= 32 && s.length <= 44) {
      var b = base58Decode(s);
      if (b && b.length === 32) return Promise.resolve({ ok: true, chain: "sol", type: "account", address: s, display: s });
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
      return { steps: steps, verdict: v, todo: todo, issuer: null };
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
      unknown: chain === "btc" ? "We can't tell without knowing whether it has been spent from. A block explorer, or the look-up button, will show it." : "We can't tell without knowing whether the account has sent a transaction. A block explorer, or the look-up button, will show it.",
      chainno: "Not on the chain, because the account has never sent a transaction. Whether anyone has seen it off the chain depends on whether the account has signed a message.",
      contract: "There is no public key to see: contracts have no private key. Control lies with whatever keys the contract trusts."
    }[visible];
    steps.push({ t: "Is the public key visible?", body: [vis], tag: visible === "yes" ? ["yes", "visible"] : visible === "no" ? ["no", "hidden"] : visible === "partly" ? ["amber", "partly"] : null });

    // Step 5: the three conditions
    var timeLine = visible === "yes" ? (funds === "no" ? "Nothing is left at this address, so there is nothing to take now. Coins sent here later would sit behind the visible key." : "Funds sit behind a visible key, so an attacker would have as long as they need.")
      : visible === "no" ? "The key would appear only while a payment is waiting to be confirmed, which gives an attacker minutes."
      : "This depends on the answer to the step above.";
    steps.push({ t: "The three conditions for loss", body: [
      "Funds can be taken by breaking a signature only when " + CONDITIONS + ".",
      { list: [
        "Visible key: " + (visible === "yes" ? "yes." : visible === "no" ? "no." : visible === "contract" ? "not applicable." : visible === "partly" ? "partly." : visible === "chainno" ? "not on the chain; not known off it." : "not known."),
        "Someone able to derive the private key: as of December 2026 nobody is publicly known to be able to, with a quantum computer or a faster classical attack.",
        "Time while the funds remain: " + timeLine.charAt(0).toLowerCase() + timeLine.slice(1)] }] });

    // Verdict and what to do
    if (visible === "contract") {
      v = { level: "contract", title: "A contract: look at the keys that control it", text: "A contract account cannot be attacked through its own signature, because it has none. Its risk is the keys it trusts: owners of a multi-signature wallet, an admin or upgrade key, or the account that delegated to it." };
      todo = ["Find out which keys can move funds from this contract, and check those accounts the same way."];
    } else if (visible === "yes" && funds === "no") {
      v = { level: "exposed-empty", title: "Key on view, but nothing at this address now", text: "The public key is public for good. Nothing is at risk here unless more funds arrive." };
      todo = chain === "btc" ? ["Don't send or receive anything more to this address.", "Use a fresh address for each payment, as most wallets do by default."] : ["Treat this account as exposed if you use it again."];
    } else if (visible === "yes") {
      v = { level: "exposed", title: "Exposed: the public key is on view", text: "If anyone becomes able to derive private keys from public keys, the funds here could be taken without waiting for you to act. Nobody is known to be able to yet, so this is a weakness to fix in good time, not a loss." };
      if (chain === "btc" && !byDesign) todo = ["Move the coins to a fresh address of the hashed kind (beginning bc1q) that has never been spent from. That hides the key again.", "Then use a fresh address for each payment."];
      else if (type === "p2tr") todo = ["Taproot addresses always show a key. For coins you will hold for years, a fresh SegWit address (bc1q) keeps the key hidden until you spend.", "Bitcoin developers intend to draft proposals for a new output type by the end of January 2027; watch for wallets adopting it."];
      else if (chain === "sol") todo = ["Solana plans backup keys that holders register, with a target of 31 March 2027. Watch for your wallet adding them."];
      else todo = ["You can't hide the key again by changing habits. Moving funds you won't touch for years to a new account that never sends does hide them, at the cost of a fee for each asset.", "The lasting fix will come from the chain, through smart accounts that can switch to a new signature. Ethereum's plan is gradual and has no cut-off date."];
      todo.push("No chain has asked holders to move coins to a \"quantum-safe\" address. Treat any message that says so as a scam.");
    } else if (visible === "no") {
      v = { level: "hidden", title: "Hidden: the public key is not on view", text: chain === "btc" ? "This is the best position a Bitcoin address can be in against both threats. It lasts until you spend: then the key appears for the minutes the payment takes to confirm." : "The account has never revealed its key. That lasts until it first sends a transaction or signs a message." };
      todo = chain === "btc" ? ["When you spend, send any change to a fresh address, and don't receive to this one again."] : ["Keep long-term funds in an account like this one that only receives.", "Remember that signing in to a website or approving a token with it reveals the key to whoever receives the signature."];
    } else if (visible === "partly") {
      v = { level: "exposed", title: "Partly exposed: the key has been shown to someone", text: "Whoever received the signed message can recover the public key. The chain does not show it yet, but you can't take the message back." };
      todo = ["Treat this account as exposed for long-term holdings, and keep those in an account that has never signed anything."];
    } else if (chain !== "btc" && h.sent === "no") {
      v = { level: "unknown", title: "Hidden on the chain, unless it has signed a message", text: "The account has never sent a transaction, so the chain does not show its key. A message signed for a website, or a token permit, would show the key to whoever received it, and no lookup can see that." };
      todo = ["Answer whether the account has signed a message to finish the analysis."];
    } else {
      v = { level: "unknown", title: "Not yet known: it depends on the history", text: chain === "btc" ? "If the address has ever been spent from and still holds coins, they sit behind a visible key. If not, the key is hidden." : "If the account has ever sent a transaction, its key is on view. If not, it is hidden." };
      todo = ["Answer the history questions, or use the look-up button, to finish the analysis."];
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
      todo.push("Your tokens also depend on the issuer's keys (see the last step). There is nothing you can do about those except choose issuers who publish a plan.");
    }
    return { steps: steps, verdict: v, todo: todo, issuer: issuer };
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
    var fs = el("fieldset", "cs-chk-q"), lg = el("legend", null, legend), wrap = el("div", "cs-chk-opts");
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

  function mount(host) {
    if (host.getAttribute("data-ready")) return; host.setAttribute("data-ready", "1");
    host.textContent = "";
    var st = { holding: null, token: null, addr: null, btcType: null, hist: {}, source: "answers", lookup: null, lookedUpAt: null, example: false };
    var seq = 0;

    var qHolding = radios("holding", "1. What do you hold?", [["btc", "Bitcoin"], ["eth", "Ether, or coins on an Ethereum-style chain"], ["token", "A token on Ethereum (ERC-20)"], ["exchange", "Coins held for me by an exchange, broker or fund"]], function (v) { st.holding = v; st.example = false; render(); });
    var qToken = radios("token", "Which token?", [["usdt", "Tether (USDT)"], ["usdc", "USD Coin (USDC)"], ["wbtc", "Wrapped Bitcoin (WBTC)"], ["other", "Another token"]], function (v) { st.token = v; render(); });

    var addrBox = el("div", "cs-chk-addr");
    var lab = el("label", "cs-pqb-label", "2. Paste the address that holds it (optional). Never a seed phrase or a private key.");
    var inp = el("input", "cs-pqb-input"); inp.type = "text"; inp.id = "chk-address"; lab.htmlFor = inp.id;
    inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.maxLength = 200;
    var addrMsg = el("p", "cs-chk-msg"); addrMsg.setAttribute("aria-live", "polite");
    addrBox.appendChild(lab); addrBox.appendChild(inp); addrBox.appendChild(addrMsg);

    var qType = radios("btctype", "No address to hand? What does it start with?", [["p2pkh", "1"], ["p2sh", "3"], ["p2wpkh", "bc1q"], ["p2tr", "bc1p"], ["unsure", "Not sure"]], function (v) { st.btcType = v === "unsure" ? null : v; render(); });

    var histBox = el("div", "cs-chk-hist");
    var histTitle = el("p", "cs-pqb-label", "3. Its history");
    var qSpent = radios("spent", "Has this address ever been spent from (used to send bitcoin)?", [["yes", "Yes"], ["no", "No"], ["unknown", "Not sure"]], function (v) { st.hist.spent = v; st.source = "answers"; render(); });
    var qFunds = radios("funds", "Does it hold bitcoin now, or will it receive more?", [["yes", "Yes"], ["no", "No, it's empty for good"], ["unknown", "Not sure"]], function (v) { st.hist.funds = v; st.source = "answers"; render(); });
    var qSent = radios("sent", "Has this account ever sent a transaction? A token transfer or an approval counts.", [["yes", "Yes"], ["no", "No"], ["unknown", "Not sure"]], function (v) { st.hist.sent = v; st.source = "answers"; render(); });
    var qSigned = radios("signed", "Has it ever signed a message, such as a website login or a token permit?", [["yes", "Yes"], ["no", "No"], ["unknown", "Not sure"]], function (v) { st.hist.signed = v; st.source = "answers"; render(); });

    var look = el("div", "cs-chk-look");
    var lookNote = el("p", "cs-pqb-small");
    var lookBtn = el("button", "md-button cs-pqb-btn", "Look up this address");
    lookBtn.type = "button";
    var lookMsg = el("p", "cs-chk-msg"); lookMsg.setAttribute("aria-live", "polite");
    look.appendChild(lookNote); look.appendChild(lookBtn); look.appendChild(lookMsg);
    histBox.appendChild(histTitle); histBox.appendChild(look); histBox.appendChild(qSpent); histBox.appendChild(qFunds); histBox.appendChild(qSent); histBox.appendChild(qSigned);

    var out = el("section", "cs-chk-out"); out.setAttribute("aria-live", "polite");
    var exBox = el("div", "cs-chk-examples");
    exBox.appendChild(el("p", "cs-pqb-label", "Start from a worked example, or fill in your own below"));
    var exNote = el("p", "cs-pqb-small", "The examples use this guide's public example key, with a made-up history. Never send funds to these addresses: their private key is printed on step 2.");
    var exRow = el("div", "cs-chk-exrow");
    EXAMPLES.forEach(function (x) {
      var b = el("button", "cs-chk-ex", x.label); b.type = "button";
      b.addEventListener("click", function () { loadExample(x); });
      exRow.appendChild(b);
    });
    exBox.appendChild(exRow); exBox.appendChild(exNote);

    host.appendChild(exBox); host.appendChild(qHolding); host.appendChild(qToken); host.appendChild(addrBox); host.appendChild(qType); host.appendChild(histBox); host.appendChild(out);

    function loadExample(x) {
      st.holding = x.holding; st.token = x.token || null; st.hist = JSON.parse(JSON.stringify(x.hist)); st.source = "answers"; st.lookup = null; st.example = x.label;
      qHolding.set(x.holding); qToken.set(st.token);
      inp.value = x.address; qSpent.set(st.hist.spent); qFunds.set(st.hist.funds); qSent.set(st.hist.sent); qSigned.set(st.hist.signed);
      checkAddress().then(function () { out.scrollIntoView({ block: "start", behavior: "smooth" }); });
    }

    function checkAddress() {
      var my = ++seq;
      st.lookup = null; st.source = st.source === "lookup" ? "answers" : st.source; lookMsg.textContent = "";
      return validate(inp.value).then(function (r) {
        if (my !== seq) return;
        addrMsg.textContent = ""; addrMsg.className = "cs-chk-msg";
        if (!r.ok) {
          st.addr = null;
          if (r.reason === "secret") { inp.value = ""; addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = "Stop: that looked like " + r.secret + ". We cleared the box and nothing was sent. Never type a seed phrase or private key into a web page. If you have pasted it anywhere else, treat it as compromised."; }
          else if (r.reason === "xpub") { addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = "That is an extended public key, which reveals every address in a wallet. Paste one address instead, and share extended keys only where you must."; }
          else if (r.reason === "chars") { addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = "Addresses contain only letters and digits. Check you copied just the address."; }
          else if (r.reason === "checksum") { addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = "That looks like a Bitcoin or TRON address, but its checksum is wrong. Check for a typo."; }
          else if (r.reason === "unknown") { addrMsg.className = "cs-chk-msg is-bad"; addrMsg.textContent = "We don't recognise that as a Bitcoin, Ethereum-style, TRON or Solana address."; }
        } else {
          st.addr = r;
          var chainName = { btc: "Bitcoin", eth: "Ethereum-style", tron: "TRON", sol: "Solana-style" }[r.chain];
          addrMsg.textContent = "Recognised: " + (r.chain === "eth" ? "an " : "a ") + chainName + " address." + (r.note ? " " + r.note : "");
          if (r.chain === "btc" && st.holding !== "btc") { st.holding = "btc"; qHolding.set("btc"); }
          if ((r.chain === "eth" || r.chain === "tron") && st.holding !== "eth" && st.holding !== "token") { st.holding = "eth"; qHolding.set("eth"); }
          if (r.chain === "sol" && st.holding !== "eth") { st.holding = "eth"; qHolding.set("eth"); }
        }
        render();
      });
    }
    var debounce = null;
    inp.addEventListener("input", function () { st.example = false; clearTimeout(debounce); debounce = setTimeout(checkAddress, 150); });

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
        lookMsg.textContent = "Done. The answers below have been filled in from the lookup.";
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
      histBox.hidden = !h || h === "exchange" || chain === "sol";
      var btcHashed = chain === "btc" && (a ? a.type !== "p2tr" && a.type !== "segwit-other" : st.btcType !== "p2tr");
      qSpent.hidden = !btcHashed;
      qFunds.hidden = chain !== "btc";
      qSent.hidden = !(chain === "eth" || chain === "tron");
      qSigned.hidden = !(chain === "eth" || chain === "tron") || st.hist.sent === "yes";
      var canLook = a && (a.chain === "btc" || a.chain === "eth") && !st.example;
      look.hidden = !canLook;
      if (canLook) {
        lookNote.textContent = a.chain === "btc"
          ? "Optional. Looking this up sends the address to mempool.space, a public Bitcoin explorer, which sees it with your internet address. Café Security Research receives nothing. If you would rather not, answer the questions instead."
          : "Optional. Looking this up sends the address to PublicNode, a free Ethereum node service run by Allnodes, which sees it with your internet address. Café Security Research receives nothing. If you would rather not, answer the questions instead.";
      }
      draw();
    }

    function draw() {
      out.textContent = "";
      if (!st.holding) return;
      if (st.holding === "token" && !st.token) return;
      var r = assess(st);
      var head = el("h3", "cs-chk-title", "Worked analysis");
      out.appendChild(head);
      if (st.example) out.appendChild(el("p", "cs-pqb-small", "Example: " + st.example + ". The history is made up for illustration."));
      var ol = el("ol", "cs-chk-steps");
      r.steps.concat(r.issuer ? [r.issuer] : []).forEach(function (s) {
        var li = el("li"), t = el("p", "cs-chk-st", s.t);
        if (s.tag) { var f = el("span", "cs-pqb-flag is-" + s.tag[0], s.tag[1]); t.appendChild(f); }
        li.appendChild(t);
        s.body.forEach(function (b) {
          if (typeof b === "string") { li.appendChild(el("p", null, b)); return; }
          var ul = el("ul"); b.list.forEach(function (x) { ul.appendChild(el("li", null, x)); }); li.appendChild(ul);
        });
        if (s.src) { var p = el("p", "cs-pqb-small"); p.appendChild(link("Source", "../sources/#" + s.src)); li.appendChild(p); }
        ol.appendChild(li);
      });
      out.appendChild(ol);
      var box = el("div", "cs-chk-verdict is-" + r.verdict.level);
      box.appendChild(el("p", "cs-chk-vt", r.verdict.title));
      box.appendChild(el("p", null, r.verdict.text));
      if (r.todo.length) {
        box.appendChild(el("p", "cs-chk-st", "What to do"));
        var ul = el("ul");
        r.todo.forEach(function (t) {
          var li = el("li");
          if (typeof t === "string") li.textContent = t;
          else { li.appendChild(root.document.createTextNode(t.pre)); li.appendChild(link(t.link[0], t.link[1])); li.appendChild(root.document.createTextNode(t.post)); }
          ul.appendChild(li);
        });
        box.appendChild(ul);
      }
      out.appendChild(box);
      out.appendChild(el("p", "cs-pqb-small", "This checks one address and what you tell us. It is general security information, not financial advice."));
    }
    render();
  }

  function start() { var host = root.document && root.document.getElementById("pqb-check"); if (host) mount(host); }
  if (root.document) {
    if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
    else if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  return { validate: validate, assess: assess, readBtc: readBtc, readEth: readEth, readCode: readCode, units: units, decodeSegwit: decodeSegwit, TOKENS: TOKENS, ENDPOINTS: ENDPOINTS, EXAMPLES: EXAMPLES };
});
