// Post-quantum lab: the page side of the demos and benchmark on
// research.cafesecurity.com/pqc/developers/lab/. Each is mounted on
// <div class="cs-pqc-lab" data-lab="sign|kem|bench">. The algorithms run in a Web Worker
// (pqc-lab-worker.js); keys and messages never leave the reader's browser.
// Licence: MIT. Café Security Research.
(function (root) {
  "use strict";
  if (typeof document === "undefined") return;

  // The worker script sits beside this one.
  var here = document.currentScript && document.currentScript.src;
  var workerUrl = here ? here.replace(/pqc-lab\.js(\?.*)?$/, "pqc-lab-worker.js") : null;

  var SIGNATURES = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87", "SLH-DSA-SHA2-128f", "SLH-DSA-SHA2-128s", "Ed25519"];
  var KEMS = ["ML-KEM-512", "ML-KEM-768", "ML-KEM-1024"];
  var NO_CONTEXT = { Ed25519: true };
  var BENCH = [
    { title: "Agreeing a key", send: "Encapsulate", receive: "Decapsulate", sent: "Ciphertext",
      quick: ["X25519", "ML-KEM-512", "ML-KEM-768", "ML-KEM-1024"], full: [] },
    { title: "Signing", send: "Sign", receive: "Verify", sent: "Signature",
      quick: ["Ed25519", "ML-DSA-44", "ML-DSA-65", "ML-DSA-87", "SLH-DSA-SHA2-128f"],
      full: ["SLH-DSA-SHA2-128s", "SLH-DSA-SHA2-192f", "SLH-DSA-SHA2-192s", "SLH-DSA-SHA2-256f", "SLH-DSA-SHA2-256s"] }
  ];
  var CLASSICAL = { X25519: true, Ed25519: true };
  var CATEGORY = { "ML-KEM-512": 1, "ML-KEM-768": 3, "ML-KEM-1024": 5, "ML-DSA-44": 2, "ML-DSA-65": 3, "ML-DSA-87": 5,
    "SLH-DSA-SHA2-128f": 1, "SLH-DSA-SHA2-128s": 1, "SLH-DSA-SHA2-192f": 3, "SLH-DSA-SHA2-192s": 3,
    "SLH-DSA-SHA2-256f": 5, "SLH-DSA-SHA2-256s": 5 };

  // ---------- small helpers ----------
  function h(tag, attrs, children) {
    var node = document.createElement(tag), key;
    for (key in attrs || {}) {
      if (key === "text") node.textContent = attrs[key];
      else if (key.slice(0, 2) === "on") node.addEventListener(key.slice(2), attrs[key]);
      else if (attrs[key] !== false && attrs[key] != null) node.setAttribute(key, attrs[key] === true ? "" : attrs[key]);
    }
    (children || []).forEach(function (child) {
      if (child != null) node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }
  function utf8(text) { return new TextEncoder().encode(text); }
  function hex(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i++) out += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
    return out;
  }
  function count(n) { return n.toLocaleString("en-GB"); }
  function preview(bytes) {
    var text = hex(bytes.subarray(0, 24));
    return bytes.length > 24 ? text + "…" : text;
  }
  function ms(value) {
    if (value >= 1000) return (value / 1000).toFixed(value >= 10000 ? 0 : 1) + " s";
    if (value >= 10) return Math.round(value) + " ms";
    if (value >= 1) return value.toFixed(1) + " ms";
    if (value >= 0.1) return value.toFixed(2) + " ms";
    return value.toFixed(3) + " ms";
  }
  function flipBit(bytes, bitIndex) {
    var copy = new Uint8Array(bytes);
    copy[(bitIndex >> 3) % copy.length] ^= 1 << (bitIndex & 7);
    return copy;
  }
  function sameBytes(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  var nextId = 0;
  function uid(prefix) { nextId += 1; return "cs-pqc-lab-" + prefix + "-" + nextId; }
  function field(label, control) {
    var id = uid("f");
    control.setAttribute("id", id);
    return h("div", { class: "cs-pqc-lab-field" }, [h("label", { for: id, text: label }), control]);
  }
  // A label with a small "?" button. The explanation shows on hover and on keyboard focus,
  // and a tap or click pins it open, so it works on a phone too. Escape closes it.
  function fieldWithHint(label, control, hintText) {
    var id = uid("f"), tipId = uid("tip");
    control.setAttribute("id", id);
    var tip = h("span", { class: "cs-pqc-lab-tip", id: tipId, role: "tooltip", text: hintText });
    var toggle = h("button", { type: "button", class: "cs-pqc-lab-hint", "aria-label": "What is " + label.toLowerCase().replace(/ \(.*$/, "") + "?",
      "aria-describedby": tipId, "aria-expanded": "false", text: "?" });
    var wrap = h("span", { class: "cs-pqc-lab-hintwrap" }, [toggle, tip]);
    function pin(open) { wrap.classList.toggle("is-open", open); toggle.setAttribute("aria-expanded", String(open)); }
    toggle.addEventListener("click", function () { pin(!wrap.classList.contains("is-open")); });
    toggle.addEventListener("keydown", function (event) { if (event.key === "Escape") pin(false); });
    toggle.addEventListener("blur", function () { pin(false); });
    return h("div", { class: "cs-pqc-lab-field" }, [
      h("div", { class: "cs-pqc-lab-labelrow" }, [h("label", { for: id, text: label }), wrap]), control]);
  }
  // The first bytes of a signature in hex, with the byte at "changed" marked when one was altered.
  function signatureFact(label, bytes, changed) {
    var shown = Math.min(bytes.length, 24), code = h("code", {});
    for (var i = 0; i < shown; i++) {
      var pair = (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
      code.appendChild(i === changed ? h("mark", { class: "cs-pqc-lab-changed", text: pair }) : document.createTextNode(pair));
    }
    if (bytes.length > shown) code.appendChild(document.createTextNode("…"));
    return h("div", { class: "cs-pqc-lab-fact" }, [
      h("span", { class: "cs-pqc-lab-fact-label", text: label }),
      h("span", { class: "cs-pqc-lab-fact-size", text: count(bytes.length) + " bytes" }), code]);
  }
  var CONTEXT_HINT = "A label of up to 255 bytes that says what a signature is for, such as \"release signing\" or \"login\". " +
    "It is mixed into the signature, so a signature made for one purpose is rejected for another, even with the same key and message. " +
    "It is not secret. Signer and verifier must use exactly the same one.";
  function select(values, chosen) {
    return h("select", {}, values.map(function (v) { return h("option", { value: v, text: v, selected: v === chosen }); }));
  }
  function button(text, onclick, primary) {
    return h("button", { type: "button", class: "md-button" + (primary ? " md-button--primary" : ""), text: text, onclick: onclick });
  }
  // A labelled value: "Public key  1,952 bytes  a1b2…".
  function fact(label, bytes, note) {
    return h("div", { class: "cs-pqc-lab-fact" }, [
      h("span", { class: "cs-pqc-lab-fact-label", text: label }),
      h("span", { class: "cs-pqc-lab-fact-size", text: count(bytes.length) + " bytes" }),
      h("code", { text: note || preview(bytes) })
    ]);
  }
  function verdict(ok, text) {
    return h("p", { class: "cs-pqc-lab-verdict " + (ok ? "is-ok" : "is-bad") },
      [h("strong", { text: ok ? "✓ " : "✗ " }), text]);
  }
  function note(text) { return h("p", { class: "cs-pqc-lab-note", text: text }); }
  function step(number, title, children) {
    return h("section", { class: "cs-pqc-lab-step" }, [
      h("h4", {}, [h("span", { class: "cs-pqc-lab-step-n", text: String(number) }), " " + title])
    ].concat(children));
  }

  // ---------- the worker ----------
  // One worker for the page, started on first use. Requests are answered in order.
  var worker = null, waiting = {}, requestId = 0;
  function startWorker() {
    worker = new Worker(workerUrl);
    worker.onmessage = function (event) {
      var entry = waiting[event.data.id];
      if (!entry) return;
      delete waiting[event.data.id];
      if (event.data.ok) entry.resolve(event.data.result); else entry.reject(new Error(event.data.error));
    };
    worker.onerror = function () { failAll("the worker could not start"); };
  }
  function failAll(why) {
    Object.keys(waiting).forEach(function (id) { waiting[id].reject(new Error(why)); });
    waiting = {};
  }
  function call(cmd, args) {
    if (!workerUrl || typeof Worker === "undefined") return Promise.reject(new Error("this browser has no Web Workers"));
    if (!worker) startWorker();
    return new Promise(function (resolve, reject) {
      requestId += 1;
      waiting[requestId] = { resolve: resolve, reject: reject };
      worker.postMessage({ id: requestId, cmd: cmd, args: args });
    });
  }
  // Stop whatever is running (used by the benchmark's Stop button).
  function stopWorker() {
    if (worker) worker.terminate();
    worker = null;
    failAll("stopped");
  }
  // Run a task with the button disabled and a status line, and show any error in words.
  function busy(buttonNode, status, label, task) {
    buttonNode.disabled = true;
    status.textContent = label;
    return task().then(function (value) { status.textContent = ""; return value; }, function (error) {
      status.textContent = error.message === "stopped" ? "Stopped." : "That did not work: " + error.message;
    }).then(function (value) { buttonNode.disabled = false; return value; });
  }

  // ---------- demo: sign and verify ----------
  function labSign(host) {
    var st = { keys: null, signature: null, signed: null, previous: null };
    var alg = select(SIGNATURES, "ML-DSA-65");
    var message = h("textarea", { rows: "2", spellcheck: "false" }); message.value = "release 4.2.0, sha256:9f2c…";
    var context = h("input", { type: "text", spellcheck: "false", value: "example.com/release-signing/v1" });
    var received = h("textarea", { rows: "2", spellcheck: "false" });
    var receivedContext = h("input", { type: "text", spellcheck: "false" });
    var tamper = h("input", { type: "checkbox" });
    var status = h("p", { class: "cs-pqc-lab-status", role: "status", "aria-live": "polite" });
    var keyOut = h("div", { class: "cs-pqc-lab-out" }), signOut = h("div", { class: "cs-pqc-lab-out" });
    var verifyOut = h("div", { class: "cs-pqc-lab-out", role: "status", "aria-live": "polite" });
    var receivedOut = h("div", { class: "cs-pqc-lab-out" });
    var signButton, verifyButton, keyButton;

    // What the verifier is about to check: the signature as it arrived, changed or not.
    function receivedSignature() { return tamper.checked ? flipBit(st.signature, 77) : st.signature; }
    function showReceived() {
      if (!st.signature) { receivedOut.replaceChildren(); return; }
      receivedOut.replaceChildren(signatureFact("Signature as received", receivedSignature(), tamper.checked ? 77 >> 3 : -1));
      if (tamper.checked) receivedOut.appendChild(note("One bit of byte 10 was changed on the way. The marked byte differs from the signature in step 2."));
    }
    function contextBytes(input) { return NO_CONTEXT[alg.value] ? new Uint8Array(0) : utf8(input.value); }
    function refresh() {
      var none = !!NO_CONTEXT[alg.value];
      context.disabled = none; receivedContext.disabled = none;
      signButton.disabled = !st.keys; verifyButton.disabled = !st.signature;
    }
    function reset() { st.keys = st.signature = st.signed = st.previous = null; keyOut.replaceChildren(); signOut.replaceChildren(); verifyOut.replaceChildren(); receivedOut.replaceChildren(); refresh(); }

    keyButton = button("Generate a key pair", function () {
      var chosen = alg.value;
      busy(keyButton, status, "Generating a key pair…", function () { return call("sigKeygen", { alg: chosen }); }).then(function (keys) {
        if (!keys) return;
        reset(); st.keys = keys; st.alg = chosen;
        keyOut.replaceChildren(fact("Public key", keys.publicKey),
          h("div", { class: "cs-pqc-lab-fact" }, [h("span", { class: "cs-pqc-lab-fact-label", text: "Private key" }),
            h("span", { class: "cs-pqc-lab-fact-size", text: count(keys.secretKey.length) + " bytes" }),
            h("span", { text: "kept in this page, never shown or sent" })]));
        refresh();
      });
    }, true);
    signButton = button("Sign", function () {
      var args = { alg: st.alg, message: utf8(message.value), secretKey: st.keys.secretKey, context: contextBytes(context) };
      busy(signButton, status, "Signing…", function () { return call("sign", args); }).then(function (out) {
        if (!out) return;
        var again = st.signed && st.signed.message === message.value && st.signed.context === context.value;
        st.previous = again ? st.signature : null;
        st.signature = out.signature; st.signed = { message: message.value, context: context.value };
        received.value = message.value; receivedContext.value = context.value; tamper.checked = false;
        signOut.replaceChildren(fact("Signature", out.signature), note("Signing took " + ms(out.ms) + " in your browser."));
        if (st.previous) {
          signOut.appendChild(note(sameBytes(st.previous, out.signature)
            ? "This signature is identical to the last one: " + st.alg + " is deterministic here."
            : "You signed the same message twice and got a different signature. That is hedged signing: fresh randomness goes into each one, and both verify."));
        }
        verifyOut.replaceChildren(); showReceived(); refresh();
      });
    }, true);
    tamper.addEventListener("change", function () { showReceived(); verifyOut.replaceChildren(); });
    verifyButton = button("Verify", function () {
      var signature = receivedSignature();
      var args = { alg: st.alg, signature: signature, message: utf8(received.value), publicKey: st.keys.publicKey, context: contextBytes(receivedContext) };
      busy(verifyButton, status, "Verifying…", function () { return call("verify", args); }).then(function (ok) {
        if (ok == null) return;
        var why = [];
        if (tamper.checked) why.push("one bit of the signature was changed");
        if (received.value !== st.signed.message) why.push("the message is not the one that was signed");
        if (!NO_CONTEXT[st.alg] && receivedContext.value !== st.signed.context) why.push("the verifier's context differs from the signer's");
        verifyOut.replaceChildren(ok
          ? verdict(true, "Valid. The message, the context and the signature all match this public key.")
          : verdict(false, "Rejected" + (why.length ? ": " + why.join(", and ") + "." : ".")));
        verifyOut.appendChild(note("Verifying does not compute a new signature. It checks the " + count(signature.length) +
          " bytes above against the message, the context and the public key, and answers yes or no."));
        if (ok && why.length) verifyOut.appendChild(note("That should not happen. Please tell us."));
      });
    }, true);
    alg.addEventListener("change", function () { reset(); });

    host.replaceChildren(
      step(1, "Make a key pair", [field("Algorithm", alg), h("div", { class: "cs-pqc-lab-actions" }, [keyButton]), keyOut]),
      step(2, "Sign a message", [field("Message", message), fieldWithHint("Context string (the signer's)", context, CONTEXT_HINT),
        h("div", { class: "cs-pqc-lab-actions" }, [signButton]), signOut]),
      step(3, "Verify it, then try to break it", [
        note("Change the message, the context or the signature, and verify again."),
        field("Message as received", received), fieldWithHint("Context string (the verifier's)", receivedContext, CONTEXT_HINT),
        h("label", { class: "cs-pqc-lab-check" }, [tamper, " Flip one bit of the signature in transit"]),
        receivedOut,
        h("div", { class: "cs-pqc-lab-actions" }, [verifyButton]), verifyOut]),
      status);
    refresh();
  }

  // ---------- demo: encrypt and decrypt with ML-KEM ----------
  function labKem(host) {
    var st = { keys: null, sent: null };
    var alg = select(KEMS, "ML-KEM-768");
    var message = h("textarea", { rows: "2", spellcheck: "false" }); message.value = "Quarterly figures: revenue up 4%.";
    var tamper = h("input", { type: "checkbox" });
    var status = h("p", { class: "cs-pqc-lab-status", role: "status", "aria-live": "polite" });
    var keyOut = h("div", { class: "cs-pqc-lab-out" }), sendOut = h("div", { class: "cs-pqc-lab-out" });
    var receiveOut = h("div", { class: "cs-pqc-lab-out", role: "status", "aria-live": "polite" });
    var keyButton, sendButton, receiveButton;
    function refresh() { sendButton.disabled = !st.keys; receiveButton.disabled = !st.sent; }
    function reset() { st.keys = st.sent = null; keyOut.replaceChildren(); sendOut.replaceChildren(); receiveOut.replaceChildren(); tamper.checked = false; refresh(); }

    keyButton = button("Generate Alice's key pair", function () {
      var chosen = alg.value;
      busy(keyButton, status, "Generating a key pair…", function () { return call("kemKeygen", { alg: chosen }); }).then(function (keys) {
        if (!keys) return;
        reset(); st.keys = keys; st.alg = chosen;
        keyOut.replaceChildren(fact("Public key, sent to Bob", keys.publicKey),
          h("div", { class: "cs-pqc-lab-fact" }, [h("span", { class: "cs-pqc-lab-fact-label", text: "Private key" }),
            h("span", { class: "cs-pqc-lab-fact-size", text: count(keys.secretKey.length) + " bytes" }),
            h("span", { text: "kept by Alice" })]));
        refresh();
      });
    }, true);
    sendButton = button("Encapsulate and encrypt", function () {
      var args = { alg: st.alg, publicKey: st.keys.publicKey, plaintext: utf8(message.value) };
      busy(sendButton, status, "Encapsulating…", function () { return call("send", args); }).then(function (sent) {
        if (!sent) return;
        st.sent = sent;
        sendOut.replaceChildren(
          fact("KEM ciphertext, sent to Alice", sent.ciphertext),
          fact("Bob's shared secret", sent.sharedSecret, hex(sent.sharedSecret)),
          note("Bob does not encrypt with the secret itself. HKDF-SHA256 turns it into an AES-256-GCM key, labelled for this page."),
          fact("Encrypted message, sent to Alice", sent.sealed));
        receiveOut.replaceChildren(); refresh();
      });
    }, true);
    receiveButton = button("Decapsulate and decrypt", function () {
      var ciphertext = tamper.checked ? flipBit(st.sent.ciphertext, 1234) : st.sent.ciphertext;
      var args = { alg: st.alg, ciphertext: ciphertext, secretKey: st.keys.secretKey, nonce: st.sent.nonce, sealed: st.sent.sealed };
      busy(receiveButton, status, "Decapsulating…", function () { return call("receive", args); }).then(function (got) {
        if (!got) return;
        var match = sameBytes(got.sharedSecret, st.sent.sharedSecret);
        receiveOut.replaceChildren(fact("Alice's shared secret", got.sharedSecret, hex(got.sharedSecret)));
        if (match) receiveOut.appendChild(verdict(true, "The two secrets are the same 32 bytes, and nobody watching the exchange saw them."));
        else {
          receiveOut.appendChild(verdict(false, "Alice's secret differs from Bob's. Decapsulation did not report an error: it returned a different secret that looks random. This is implicit rejection."));
        }
        if (got.plaintext) receiveOut.appendChild(h("div", { class: "cs-pqc-lab-fact" }, [
          h("span", { class: "cs-pqc-lab-fact-label", text: "Decrypted message" }), h("span", { text: new TextDecoder().decode(got.plaintext) })]));
        else receiveOut.appendChild(verdict(false, "AES-GCM refused the message, because Alice's key is not Bob's. The authenticated cipher is where the tampering shows up, which is why you must use one."));
      });
    }, true);
    alg.addEventListener("change", function () { reset(); });

    host.replaceChildren(
      step(1, "Alice makes a key pair", [field("Parameter set", alg), h("div", { class: "cs-pqc-lab-actions" }, [keyButton]), keyOut]),
      step(2, "Bob encapsulates and encrypts", [field("Bob's message", message), h("div", { class: "cs-pqc-lab-actions" }, [sendButton]), sendOut]),
      step(3, "Alice decapsulates and decrypts", [
        h("label", { class: "cs-pqc-lab-check" }, [tamper, " Flip one bit of the KEM ciphertext in transit"]),
        h("div", { class: "cs-pqc-lab-actions" }, [receiveButton]), receiveOut]),
      status);
    refresh();
  }

  // ---------- benchmark ----------
  function labBench(host) {
    var running = false, stopped = false;
    var everything = h("input", { type: "checkbox" });
    var status = h("p", { class: "cs-pqc-lab-status", role: "status", "aria-live": "polite" });
    var out = h("div", { class: "cs-pqc-lab-out" });
    var runButton, stopButton;

    // One table per job. The bar shows the "send" operation on a logarithmic scale, because
    // the slowest algorithm here takes thousands of times longer than the fastest.
    function table(group, rows, pending) {
      var times = rows.map(function (r) { return r.send.ms; }).filter(function (v) { return v > 0; });
      var lo = Math.min.apply(null, times.concat([0.01])), hi = Math.max.apply(null, times.concat([1]));
      function width(value) {
        if (hi <= lo) return 100;
        return Math.max(2, Math.round(100 * (Math.log(Math.max(value, lo) / lo) / Math.log(hi / lo)) * 0.97 + 3));
      }
      function cell(label, text, extra) { return h("td", { "data-label": label, class: extra || null, text: text }); }
      var body = rows.map(function (r) {
        var name = h("th", { scope: "row" }, [r.id, h("span", { class: "cs-pqc-lab-cat", text: CLASSICAL[r.id] ? "classical, for scale" : "category " + CATEGORY[r.id] })]);
        var bar = h("td", { "data-label": group.send + ", relative", class: "cs-pqc-lab-barcell" }, [
          h("span", { class: "cs-pqc-lab-bar" + (CLASSICAL[r.id] ? " is-classical" : ""), style: "width:" + width(r.send.ms) + "%",
            title: r.id + ": " + group.send.toLowerCase() + " " + ms(r.send.ms) + " (average of " + r.send.runs + ")" })]);
        return h("tr", {}, [name, cell("Key generation", ms(r.keygen.ms), "is-num"), cell(group.send, ms(r.send.ms), "is-num"), bar,
          cell(group.receive, ms(r.receive.ms), "is-num"), cell("Public key", count(r.publicKey) + " B", "is-num"),
          cell(group.sent, count(r.sent) + " B", "is-num")]);
      });
      pending.forEach(function (id) {
        body.push(h("tr", { class: "is-pending" }, [h("th", { scope: "row", text: id }), h("td", { colspan: "6", text: "waiting…" })]));
      });
      return h("table", { class: "cs-pqc-lab-table" }, [
        h("caption", { text: group.title + ": average time for one operation, and sizes in bytes" }),
        h("thead", {}, [h("tr", {}, ["Algorithm", "Key generation", group.send, "Relative (log scale)", group.receive, "Public key", group.sent]
          .map(function (text) { return h("th", { scope: "col", text: text }); }))]),
        h("tbody", {}, body)]);
    }
    function draw(results, plan) {
      out.replaceChildren.apply(out, BENCH.map(function (group, g) {
        var rows = plan[g].filter(function (id) { return results[id]; }).map(function (id) { return results[id]; });
        return table(group, rows, plan[g].filter(function (id) { return !results[id]; }));
      }));
    }
    function run() {
      var plan = BENCH.map(function (group) { return group.quick.concat(everything.checked ? group.full : []); });
      var queue = [].concat.apply([], plan), results = {}, total = queue.length;
      running = true; stopped = false; runButton.disabled = true; stopButton.disabled = false; everything.disabled = true;
      draw(results, plan);
      function next() {
        if (stopped || !queue.length) return finish(stopped ? "Stopped." : "Done. These are your browser's figures: run it again and they will move a little.");
        var id = queue.shift();
        status.textContent = "Measuring " + id + " (" + (total - queue.length) + " of " + total + ")…";
        call("benchmark", { alg: id, budget: 300 }).then(function (row) { results[id] = row; draw(results, plan); next(); },
          function (error) { finish(error.message === "stopped" ? "Stopped." : "That did not work: " + error.message); });
      }
      function finish(text) { running = false; runButton.disabled = false; stopButton.disabled = true; everything.disabled = false; status.textContent = text; }
      next();
    }
    runButton = button("Run the benchmark", run, true);
    stopButton = button("Stop", function () { if (running) { stopped = true; stopWorker(); } });
    stopButton.disabled = true;
    host.replaceChildren(
      h("div", { class: "cs-pqc-lab-actions" }, [runButton, stopButton]),
      h("label", { class: "cs-pqc-lab-check" }, [everything, " Include the slower SLH-DSA parameter sets (adds a minute or more)"]),
      status, out);
  }

  var LABS = { sign: labSign, kem: labKem, bench: labBench };
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll(".cs-pqc-lab[data-lab]"), function (host) {
      var fn = LABS[host.getAttribute("data-lab")];
      if (fn && !host.hasAttribute("data-ready")) { host.setAttribute("data-ready", ""); fn(host); }
    });
  }
  if (root.document$ && root.document$.subscribe) root.document$.subscribe(start);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(typeof window !== "undefined" ? window : globalThis);
