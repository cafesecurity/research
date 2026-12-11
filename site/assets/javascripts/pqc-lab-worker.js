// Post-quantum lab: the Web Worker that runs the algorithms, so that a slow one (an SLH-DSA
// signature can take seconds in JavaScript) never freezes the page. It answers one request
// at a time: { id, cmd, args } in, { id, ok, result } or { id, ok: false, error } out.
// Licence: MIT. Café Security Research.
/* global importScripts, PqcLab */
"use strict";
importScripts("vendor/noble-pqc.js", "pqc-lab-core.js");

var COMMANDS = {
  sigKeygen: function (a) { return PqcLab.sigKeygen(a.alg); },
  sign: function (a) {
    var t0 = performance.now(), signature = PqcLab.sign(a.alg, a.message, a.secretKey, a.context);
    return { signature: signature, ms: performance.now() - t0 };
  },
  verify: function (a) { return PqcLab.verify(a.alg, a.signature, a.message, a.publicKey, a.context); },
  kemKeygen: function (a) { return PqcLab.kemKeygen(a.alg); },
  // Bob's side: encapsulate, derive an AES key from the secret, encrypt the message.
  send: function (a) {
    var sent = PqcLab.encapsulate(a.alg, a.publicKey);
    return PqcLab.seal(sent.sharedSecret, a.plaintext).then(function (box) {
      return { ciphertext: sent.ciphertext, sharedSecret: sent.sharedSecret, nonce: box.nonce, sealed: box.sealed };
    });
  },
  // Alice's side: decapsulate (which never reports tampering), derive the key, try to decrypt.
  receive: function (a) {
    var secret = PqcLab.decapsulate(a.alg, a.ciphertext, a.secretKey);
    return PqcLab.open(secret, a.nonce, a.sealed).then(function (plain) {
      return { sharedSecret: secret, plaintext: plain };
    });
  },
  benchmark: function (a) { return PqcLab.benchmark(a.alg, a.budget); }
};

// Looked up through a Map, so that only the commands above can ever be called.
var HANDLERS = new Map(Object.keys(COMMANDS).map(function (name) { return [name, COMMANDS[name]]; }));

self.onmessage = function (event) {
  var request = event.data;
  Promise.resolve().then(function () {
    var handler = HANDLERS.get(request.cmd);
    if (typeof handler !== "function") throw new Error("unknown command");
    return handler(request.args || {});
  }).then(function (result) {
    self.postMessage({ id: request.id, ok: true, result: result });
  }, function (error) {
    self.postMessage({ id: request.id, ok: false, error: String(error && error.message || error) });
  });
};
