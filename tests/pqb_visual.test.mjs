// Tests for the diagrams on the blockchain guide's first two pages. Run: node --test tests/pqb_visual.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createECDH, createHash } from "node:crypto";
const require = createRequire(import.meta.url);
const { classify } = require("../site/assets/javascripts/pqb-classify.js");
const data = JSON.parse(readFileSync(new URL("../site/data/pqb.json", import.meta.url), "utf8"));
const v = data.visuals, ex = v.addr.example;
const H = (alg, b) => createHash(alg).update(b).digest();

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58(buf) {
  let n = BigInt("0x" + buf.toString("hex")), s = "";
  while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of buf) { if (b === 0) s = "1" + s; else break; }
  return s;
}
const CH = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
function polymod(values) {
  const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]; let chk = 1;
  for (const x of values) { const top = chk >>> 25; chk = ((chk & 0x1ffffff) << 5) ^ x; for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= G[i]; }
  return chk >>> 0;
}
function segwit(hrp, ver, prog) {
  const conv = []; let acc = 0, bits = 0;
  for (const b of prog) { acc = (acc << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; conv.push((acc >>> bits) & 31); } }
  if (bits) conv.push((acc << (5 - bits)) & 31);
  const data5 = [ver, ...conv], hx = [...hrp].map(c => c.charCodeAt(0) >> 5).concat([0], [...hrp].map(c => c.charCodeAt(0) & 31));
  const p = (polymod(hx.concat(data5, [0, 0, 0, 0, 0, 0])) ^ (ver === 0 ? 1 : 0x2bc830a3)) >>> 0;
  const sum = [0, 1, 2, 3, 4, 5].map(i => (p >>> (5 * (5 - i))) & 31);
  return hrp + "1" + data5.concat(sum).map(d => CH[d]).join("");
}

test("worked example: public key, hashes and Bitcoin addresses recomputed independently", () => {
  const ecdh = createECDH("secp256k1");
  ecdh.setPrivateKey(Buffer.from(ex.private_key, "hex"));
  assert.equal(ecdh.getPublicKey("hex", "compressed"), ex.pub_compressed);
  assert.equal(ecdh.getPublicKey("hex", "uncompressed"), ex.pub_uncompressed);
  assert.equal(ex.pub_xonly, ex.pub_compressed.slice(2));
  const pub = Buffer.from(ex.pub_compressed, "hex");
  assert.equal(H("sha256", pub).toString("hex"), ex.sha256_of_pub);
  const h160 = H("ripemd160", H("sha256", pub));
  assert.equal(h160.toString("hex"), ex.hash160);
  const payload = Buffer.concat([Buffer.from([0]), h160]), sum = H("sha256", H("sha256", payload)).subarray(0, 4);
  assert.equal(sum.toString("hex"), ex.p2pkh_checksum);
  assert.equal(base58(Buffer.concat([payload, sum])), ex.p2pkh);
  assert.equal(segwit("bc", 0, h160), ex.p2wpkh);
  assert.equal(segwit("bc", 1, Buffer.from(ex.p2tr_output_key, "hex")), ex.p2tr);
  assert.equal(ex.eth.toLowerCase(), ex.eth_lower);
});

test("worked example addresses are classified as the guide says", () => {
  assert.equal(classify(ex.p2wpkh).atRest, "no");
  assert.equal(classify(ex.p2pkh).atRest, "no");
  assert.equal(classify(ex.p2tr).atRest, "yes");
  assert.equal(classify(ex.eth).family, "Ethereum and EVM chains");
});

test("every address step names a value in the worked example", () => {
  for (const r of v.addr.routes) for (const s of r.steps) assert.ok(s[3] in ex, r.id + ": " + s[3]);
});

test("the chain demo starts valid: each stored nonce meets the target and links to the block before", () => {
  let prev = "0".repeat(64);
  v.chain.blocks.forEach((b, i) => {
    const fp = H("sha256", b.txs).toString("hex");
    const h = H("sha256", `${i + 1}\n${prev}\n${fp}\n${b.nonce}`).toString("hex");
    assert.ok(h.startsWith(v.chain.target), `block ${i + 1}: ${h}`);
    prev = h;
  });
});

test("the visual script loads without a browser", () => {
  assert.doesNotThrow(() => require("../site/assets/javascripts/pqb-visual.js"));
});
