// Post-quantum lab: the logic behind the demos and benchmark on
// research.cafesecurity.com/pqc/developers/lab/. It runs in a Web Worker (pqc-lab-worker.js)
// on top of the vendored bundle vendor/noble-pqc.js, and under Node for the tests.
// Everything is computed in the reader's browser; nothing is sent anywhere.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";

  // The algorithms on offer. "category" is the NIST security category of the parameter set;
  // classical algorithms have none and are here as a baseline for the benchmark.
  var SIGNATURES = [
    { id: "ML-DSA-44", lib: "ml_dsa44", family: "ML-DSA", category: 2, context: true },
    { id: "ML-DSA-65", lib: "ml_dsa65", family: "ML-DSA", category: 3, context: true },
    { id: "ML-DSA-87", lib: "ml_dsa87", family: "ML-DSA", category: 5, context: true },
    { id: "SLH-DSA-SHA2-128f", lib: "slh_dsa_sha2_128f", family: "SLH-DSA", category: 1, context: true },
    { id: "SLH-DSA-SHA2-128s", lib: "slh_dsa_sha2_128s", family: "SLH-DSA", category: 1, context: true, slow: true },
    { id: "SLH-DSA-SHA2-192f", lib: "slh_dsa_sha2_192f", family: "SLH-DSA", category: 3, context: true, slow: true },
    { id: "SLH-DSA-SHA2-192s", lib: "slh_dsa_sha2_192s", family: "SLH-DSA", category: 3, context: true, slow: true },
    { id: "SLH-DSA-SHA2-256f", lib: "slh_dsa_sha2_256f", family: "SLH-DSA", category: 5, context: true, slow: true },
    { id: "SLH-DSA-SHA2-256s", lib: "slh_dsa_sha2_256s", family: "SLH-DSA", category: 5, context: true, slow: true },
    { id: "Ed25519", lib: "ed25519", family: "Classical", category: null, context: false }
  ];
  var KEMS = [
    { id: "ML-KEM-512", lib: "ml_kem512", family: "ML-KEM", category: 1 },
    { id: "ML-KEM-768", lib: "ml_kem768", family: "ML-KEM", category: 3 },
    { id: "ML-KEM-1024", lib: "ml_kem1024", family: "ML-KEM", category: 5 },
    { id: "X25519", lib: "x25519", family: "Classical", category: null, dh: true }
  ];
  var HKDF_INFO = "research.cafesecurity.com/pqc/developers/lab/v1";

  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    throw new Error("unknown algorithm: " + id);
  }
  function lib(entry) {
    var bundle = root.NoblePQC;
    if (!bundle || !bundle[entry.lib]) throw new Error("the algorithm bundle is not loaded");
    return bundle[entry.lib];
  }
  function utf8(text) { return new TextEncoder().encode(text); }
  function hex(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i++) out += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
    return out;
  }
  // A copy with one bit changed: what an attacker, or a faulty network, might do.
  function flipBit(bytes, bitIndex) {
    var copy = new Uint8Array(bytes), bit = (bitIndex || 0) % (copy.length * 8);
    copy[bit >> 3] ^= 1 << (bit & 7);
    return copy;
  }
  function equal(a, b) {
    if (a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  }
  function options(entry, context) {
    return entry.context && context && context.length ? { context: context } : undefined;
  }

  // ---------- signatures ----------
  function sigKeygen(id) {
    var keys = lib(find(SIGNATURES, id)).keygen();
    return { publicKey: keys.publicKey, secretKey: keys.secretKey };
  }
  function sign(id, message, secretKey, context) {
    var entry = find(SIGNATURES, id);
    return lib(entry).sign(message, secretKey, options(entry, context));
  }
  // False for anything that does not verify, including input of the wrong length.
  function verify(id, signature, message, publicKey, context) {
    var entry = find(SIGNATURES, id);
    try { return lib(entry).verify(signature, message, publicKey, options(entry, context)) === true; }
    catch (e) { return false; }
  }

  // ---------- key encapsulation ----------
  function kemKeygen(id) {
    var keys = lib(find(KEMS, id)).keygen();
    return { publicKey: keys.publicKey, secretKey: keys.secretKey };
  }
  function encapsulate(id, publicKey) {
    var sent = lib(find(KEMS, id)).encapsulate(publicKey);
    return { ciphertext: sent.cipherText, sharedSecret: sent.sharedSecret };
  }
  function decapsulate(id, ciphertext, secretKey) {
    return lib(find(KEMS, id)).decapsulate(ciphertext, secretKey);
  }

  // ---------- from a shared secret to an encrypted message ----------
  // HKDF-SHA256 turns the KEM's secret into an AES-256-GCM key bound to this page's label.
  // Both come from the browser's own Web Crypto, not from the bundle.
  function aesKey(sharedSecret) {
    var subtle = root.crypto.subtle;
    return subtle.importKey("raw", sharedSecret, "HKDF", false, ["deriveKey"]).then(function (base) {
      return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: utf8(HKDF_INFO) },
        base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
  }
  function seal(sharedSecret, plaintext) {
    var nonce = root.crypto.getRandomValues(new Uint8Array(12));
    return aesKey(sharedSecret).then(function (key) {
      return root.crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, plaintext);
    }).then(function (sealed) { return { nonce: nonce, sealed: new Uint8Array(sealed) }; });
  }
  // Resolves to the plaintext, or to null when AES-GCM refuses the message.
  function open(sharedSecret, nonce, sealed) {
    return aesKey(sharedSecret).then(function (key) {
      return root.crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, sealed);
    }).then(function (plain) { return new Uint8Array(plain); }, function () { return null; });
  }

  // ---------- benchmark ----------
  function now() { return root.performance && root.performance.now ? root.performance.now() : Date.now(); }
  // Average time of one call in milliseconds: repeat until the budget is spent, at least once,
  // and divide. Browsers round their clocks (to 0.1 ms or coarser), so single calls of a fast
  // operation cannot be timed; the total over many calls can.
  function time(fn, budgetMs, maxRuns) {
    var runs = 0, start = now(), elapsed = 0;
    do { fn(); runs += 1; elapsed = now() - start; } while (elapsed < budgetMs && runs < (maxRuns || 5000));
    return { ms: elapsed / runs, runs: runs };
  }
  // One row of the benchmark. Operations are named for what they do in each family.
  function benchmark(id, budgetMs) {
    var budget = budgetMs == null ? 250 : budgetMs, message = utf8("benchmark message"), entry, impl, keys, row;
    var isKem = KEMS.some(function (k) { return k.id === id; });
    if (isKem) {
      entry = find(KEMS, id); impl = lib(entry);
      if (entry.dh) {
        // X25519 has no encapsulation: the sender makes a key pair and both sides do one exchange.
        keys = impl.keygen(); var peer = impl.keygen();
        return { id: id, family: entry.family, category: entry.category, kind: "kem",
          keygen: time(function () { impl.keygen(); }, budget),
          send: time(function () { var e = impl.keygen(); impl.getSharedSecret(e.secretKey, keys.publicKey); }, budget),
          receive: time(function () { impl.getSharedSecret(keys.secretKey, peer.publicKey); }, budget),
          publicKey: keys.publicKey.length, sent: peer.publicKey.length };
      }
      keys = impl.keygen(); var sent = impl.encapsulate(keys.publicKey);
      return { id: id, family: entry.family, category: entry.category, kind: "kem",
        keygen: time(function () { impl.keygen(); }, budget),
        send: time(function () { impl.encapsulate(keys.publicKey); }, budget),
        receive: time(function () { impl.decapsulate(sent.cipherText, keys.secretKey); }, budget),
        publicKey: keys.publicKey.length, sent: sent.cipherText.length };
    }
    entry = find(SIGNATURES, id); impl = lib(entry);
    keys = impl.keygen(); var signature = impl.sign(message, keys.secretKey);
    row = { id: id, family: entry.family, category: entry.category, kind: "signature",
      keygen: time(function () { impl.keygen(); }, budget),
      send: time(function () { impl.sign(message, keys.secretKey); }, budget),
      receive: time(function () { impl.verify(signature, message, keys.publicKey); }, budget),
      publicKey: keys.publicKey.length, sent: signature.length };
    return row;
  }

  var api = { SIGNATURES: SIGNATURES, KEMS: KEMS, HKDF_INFO: HKDF_INFO, utf8: utf8, hex: hex, flipBit: flipBit, equal: equal,
    sigKeygen: sigKeygen, sign: sign, verify: verify, kemKeygen: kemKeygen, encapsulate: encapsulate,
    decapsulate: decapsulate, seal: seal, open: open, time: time, benchmark: benchmark };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PqcLab = api;
})(typeof self !== "undefined" ? self : globalThis);
