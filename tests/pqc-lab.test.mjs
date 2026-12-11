// Tests for the post-quantum lab (demos and benchmark). Run: node --test tests/pqc-lab.test.mjs
// They also check the vendored algorithm bundle against its recorded hash and, where the
// Node.js running the tests has ML-KEM and ML-DSA built in, against that second implementation.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as nodeCrypto from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Looked up at run time, because older Node.js versions lack some of these.
const { createHash, createPublicKey, createPrivateKey, generateKeyPairSync } = nodeCrypto;
const nodeVerify = nodeCrypto.verify, nodeSign = nodeCrypto.sign, nodeEncapsulate = nodeCrypto.encapsulate;

const require = createRequire(import.meta.url);
const bundlePath = new URL("../site/assets/javascripts/vendor/noble-pqc.js", import.meta.url);
const bundle = readFileSync(bundlePath);
vm.runInThisContext(bundle.toString("utf8") + "\nglobalThis.NoblePQC = NoblePQC;");
const lab = require("../site/assets/javascripts/pqc-lab-core.js");

const message = lab.utf8("release 4.2.0");
const context = lab.utf8("example.com/release-signing/v1");

test("the vendored bundle is the one the build recorded", () => {
  const recorded = readFileSync(new URL("../tools/pqc-lab-bundle/noble-pqc.sha256", import.meta.url), "utf8").split(/\s+/)[0];
  assert.equal(createHash("sha256").update(bundle).digest("hex"), recorded);
});

test("every signature algorithm signs, verifies and rejects a changed message", () => {
  for (const alg of lab.SIGNATURES.filter((a) => !a.slow)) {
    const keys = lab.sigKeygen(alg.id);
    const signature = lab.sign(alg.id, message, keys.secretKey, context);
    assert.equal(lab.verify(alg.id, signature, message, keys.publicKey, context), true, alg.id);
    assert.equal(lab.verify(alg.id, signature, lab.utf8("release 4.2.1"), keys.publicKey, context), false, alg.id);
    assert.equal(lab.verify(alg.id, lab.flipBit(signature, 9), message, keys.publicKey, context), false, alg.id);
    assert.equal(lab.verify(alg.id, signature.subarray(1), message, keys.publicKey, context), false, alg.id + " short");
  }
});

test("a signature fails under another context, and hedged signing gives different signatures", () => {
  const keys = lab.sigKeygen("ML-DSA-65");
  const first = lab.sign("ML-DSA-65", message, keys.secretKey, context);
  const second = lab.sign("ML-DSA-65", message, keys.secretKey, context);
  assert.equal(lab.equal(first, second), false);
  assert.equal(lab.verify("ML-DSA-65", first, message, keys.publicKey, lab.utf8("example.com/login/v1")), false);
  assert.equal(lab.verify("ML-DSA-65", first, message, keys.publicKey, new Uint8Array(0)), false);
});

test("sizes match FIPS 203, 204 and 205", () => {
  const kem = lab.kemKeygen("ML-KEM-768"), sent = lab.encapsulate("ML-KEM-768", kem.publicKey);
  assert.deepEqual([kem.publicKey.length, sent.ciphertext.length, sent.sharedSecret.length], [1184, 1088, 32]);
  const dsa = lab.sigKeygen("ML-DSA-65");
  assert.deepEqual([dsa.publicKey.length, lab.sign("ML-DSA-65", message, dsa.secretKey).length], [1952, 3309]);
  const slh = lab.sigKeygen("SLH-DSA-SHA2-128f");
  assert.deepEqual([slh.publicKey.length, lab.sign("SLH-DSA-SHA2-128f", message, slh.secretKey).length], [32, 17088]);
});

test("ML-KEM agrees a secret, and a changed ciphertext gives a different secret without an error", async () => {
  for (const alg of lab.KEMS.filter((a) => !a.dh)) {
    const keys = lab.kemKeygen(alg.id), sent = lab.encapsulate(alg.id, keys.publicKey);
    assert.equal(lab.equal(lab.decapsulate(alg.id, sent.ciphertext, keys.secretKey), sent.sharedSecret), true, alg.id);
    const wrong = lab.decapsulate(alg.id, lab.flipBit(sent.ciphertext, 100), keys.secretKey);
    assert.equal(wrong.length, 32);
    assert.equal(lab.equal(wrong, sent.sharedSecret), false, alg.id);
  }
});

test("the derived AES-GCM key opens the message, and the wrong secret is refused", async () => {
  const keys = lab.kemKeygen("ML-KEM-768"), sent = lab.encapsulate("ML-KEM-768", keys.publicKey);
  const box = await lab.seal(sent.sharedSecret, lab.utf8("quarterly figures"));
  const good = lab.decapsulate("ML-KEM-768", sent.ciphertext, keys.secretKey);
  assert.equal(new TextDecoder().decode(await lab.open(good, box.nonce, box.sealed)), "quarterly figures");
  const bad = lab.decapsulate("ML-KEM-768", lab.flipBit(sent.ciphertext, 3), keys.secretKey);
  assert.equal(await lab.open(bad, box.nonce, box.sealed), null);
});

test("the benchmark returns a row for each kind of algorithm", () => {
  for (const id of ["ML-KEM-768", "X25519", "ML-DSA-65", "Ed25519"]) {
    const row = lab.benchmark(id, 0);
    assert.equal(row.id, id);
    for (const op of ["keygen", "send", "receive"]) assert.ok(row[op].ms >= 0 && row[op].runs >= 1, id + " " + op);
    assert.ok(row.publicKey > 0 && row.sent > 0);
  }
  assert.equal(lab.benchmark("ML-KEM-768", 0).sent, 1088);
});

// A second implementation, where this Node.js has one (24.8 or later, built with OpenSSL 3.5).
let nodeHasPqc = true;
try { createPublicKey(generateKeyPairSync("ml-dsa-65").privateKey).export({ format: "raw-public" }); }
catch { nodeHasPqc = false; }

test("the bundle and Node.js's built-in ML-DSA and ML-KEM accept each other's output", { skip: !nodeHasPqc }, () => {
  const keys = lab.sigKeygen("ML-DSA-65");
  const publicKey = createPublicKey({ key: Buffer.from(keys.publicKey), format: "raw-public", asymmetricKeyType: "ml-dsa-65" });
  const signature = lab.sign("ML-DSA-65", message, keys.secretKey, context);
  assert.equal(nodeVerify(null, message, { key: publicKey, context }, signature), true, "Node verifies the bundle's signature");

  const seed = Buffer.alloc(32, 7);
  const nodeKey = createPrivateKey({ key: seed, format: "raw-seed", asymmetricKeyType: "ml-dsa-65" });
  const nodePublic = createPublicKey(nodeKey).export({ format: "raw-public" });
  const nodeSignature = nodeSign(null, message, { key: nodeKey, context });
  assert.equal(lab.verify("ML-DSA-65", nodeSignature, message, nodePublic, context), true, "the bundle verifies Node's signature");

  const kem = lab.kemKeygen("ML-KEM-768");
  const kemPublic = createPublicKey({ key: Buffer.from(kem.publicKey), format: "raw-public", asymmetricKeyType: "ml-kem-768" });
  const sent = nodeEncapsulate(kemPublic);
  assert.equal(lab.equal(lab.decapsulate("ML-KEM-768", sent.ciphertext, kem.secretKey), sent.sharedKey), true,
    "the bundle decapsulates what Node encapsulated");
});
