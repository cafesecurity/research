// Tests for the "Is my coin at risk?" check. Run: node --test tests/pqb_check.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const K = require("../site/assets/javascripts/pqb-check.js");
const ex = JSON.parse(readFileSync(new URL("../site/data/pqb_example_key.json", import.meta.url), "utf8"));

test("valid addresses pass, with their type", async () => {
  const cases = [
    ["BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4", "btc", "p2wpkh"],          // BIP 173 vector, upper case
    ["bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0", "btc", "p2tr"], // BIP 350 vector
    ["1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "btc", "p2pkh"],
    ["3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy", "btc", "p2sh"],
    ["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", "tron", "account"],
    ["0xdAC17F958D2ee523a2206206994597C13D831ec7", "eth", "account"],
    [ex.p2pkh || ex.addresses?.p2pkh, "btc", "p2pkh"],
  ];
  for (const [a, chain, type] of cases) {
    if (!a) continue;
    const r = await K.validate(a);
    assert.equal(r.ok, true, a);
    assert.equal(r.chain, chain, a);
    assert.equal(r.type, type, a);
  }
  const e = await K.validate("0xdAC17F958D2ee523a2206206994597C13D831ec7");
  assert.equal(e.address, "0xdac17f958d2ee523a2206206994597c13d831ec7");
  assert.equal(e.checksum, "valid");
  const lower = await K.validate("0xdac17f958d2ee523a2206206994597c13d831ec7");
  assert.equal(lower.checksum, "unchecked"); assert.match(lower.note, /no checksum/);
  const sol = await K.validate("So11111111111111111111111111111111111111112");
  assert.equal(sol.chain, "sol"); assert.equal(sol.checksum, "none");
});

test("Keccak-256 and EIP-55 match their published vectors", async () => {
  const hex = b => Buffer.from(b).toString("hex");
  assert.equal(hex(K.keccak256(new Uint8Array())), "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470");
  assert.equal(hex(K.keccak256(new TextEncoder().encode("abc"))), "4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45");
  // EIP-55's own test vectors
  for (const a of ["0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed", "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
    "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB", "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb"]) {
    assert.equal(K.eip55(a.slice(2).toLowerCase()), a);
    assert.equal((await K.validate(a)).ok, true, a);
  }
  // one letter's case flipped breaks the checksum
  const r = await K.validate("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAeD");
  assert.equal(r.ok, false); assert.equal(r.reason, "checksum");
});

test("common non-addresses get a specific reason", async () => {
  const cases = [
    ["bitcoin:1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "uri"],
    ["vitalik.eth", "name"],
    ["lnbc2500u1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypq", "lightning"],
    ["tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx", "testnet"],
    ["mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn", "testnet"],
    ["0xdac17f958d2ee523a2206206994597c13d831e", "length"],
    ["41a614f803b6fd780986a42c78ec9c7f77e6ded13c", "tronhex"],
    ["1A1z P1eP5QGefi2DMPTfTL5SLmv7DivfNa", "spaces"],
  ];
  for (const [a, why] of cases) {
    const r = await K.validate(a);
    assert.equal(r.ok, false, a); assert.equal(r.reason, why, a);
  }
});

test("the worked examples use valid addresses", async () => {
  for (const x of K.EXAMPLES) assert.equal((await K.validate(x.address)).ok, true, x.id);
});

test("bad checksums are caught", async () => {
  for (const a of [
    "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb",
    "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kemeawh",          // BIP 350: v0 with a bech32m checksum
    "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vq5zuyut", // v1 with a bech32 checksum
    "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5",
    "BC1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4",          // mixed case
    "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6u",
  ]) {
    const r = await K.validate(a);
    assert.equal(r.ok, false, a);
  }
});

test("injection and junk are rejected before any use", async () => {
  const bad = [
    "<img src=x onerror=alert(1)>", "\"><script>alert(1)</script>", "javascript:alert(1)",
    "bc1q../../admin", "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa?x=1", "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa#",
    "0xdac17f958d2ee523a2206206994597c13d831ec7\",\"method\":\"eth_sendRawTransaction",
    "0xdac17f958d2ee523a2206206994597c13d831ec7 ", "%2e%2e%2f", "bc1q\u0000", "x".repeat(5000),
    "0xdac17f958d2ee523a2206206994597c13d831ec7\n", "1A1zP1eP5QGefi2DMPTfTL5SLmv7Div​fNa",
  ];
  for (const a of bad) {
    const r = await K.validate(a);
    if (r.ok) assert.match(r.address, /^[0-9A-Za-z]+$/, JSON.stringify(a));   // trimmed whitespace is fine
    if (r.ok) assert.ok(!/[^0-9A-Za-z]/.test(r.address));
  }
  for (const a of bad.slice(0, 7)) assert.equal((await K.validate(a)).ok, false, a);
});

test("secrets are refused", async () => {
  const seed = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
  assert.equal((await K.validate(seed)).reason, "secret");
  assert.equal((await K.validate("0x" + "ab".repeat(32))).reason, "secret");
  assert.equal((await K.validate("5HueCGU8rMjxEXxiPuD5BDku4MkFqeZyd4dZ1jvhTVqvbTLvyTJ")).reason, "secret");
  // numbered, comma-separated and partial seed phrases
  assert.equal((await K.validate("1. abandon 2. ability 3. able 4. about 5. above 6. absent 7. absorb 8. abstract 9. absurd 10. abuse 11. access 12. accident")).reason, "secret");
  assert.equal((await K.validate("abandon,ability,able,about,above,absent,absorb,abstract,absurd,abuse,access,accident")).reason, "secret");
  assert.equal((await K.validate("abandon ability able about")).reason, "secret");
});

test("lookup results are type-checked", () => {
  const ok = { address: "bc1qx", chain_stats: { tx_count: 3, funded_txo_count: 2, funded_txo_sum: 150000, spent_txo_count: 1, spent_txo_sum: 100000 },
    mempool_stats: { tx_count: 0, funded_txo_count: 0, funded_txo_sum: 0, spent_txo_count: 0, spent_txo_sum: 0 } };
  const r = K.readBtc(ok, "bc1qx");
  assert.equal(r.spent, "yes"); assert.equal(r.funds, "yes"); assert.equal(r.balanceSats, 50000n);
  assert.equal(K.readBtc({ ...ok, address: "bc1qy" }, "bc1qx"), null);
  assert.equal(K.readBtc({ ...ok, chain_stats: { ...ok.chain_stats, tx_count: "3" } }, "bc1qx"), null);
  assert.equal(K.readBtc({ ...ok, chain_stats: { ...ok.chain_stats, spent_txo_count: -1 } }, "bc1qx"), null);
  assert.equal(K.readBtc("<b>", "bc1qx"), null);
  assert.equal(K.readCode("0x"), "none");
  assert.equal(K.readCode("0xef0100" + "11".repeat(20)), "delegated");
  assert.equal(K.readCode("0x6080"), "contract");
  assert.equal(K.readCode("<script>"), null);
  const e = K.readEth({ nonce: "0x2", code: "0x", balance: "0xde0b6b3a7640000", usdt: "0x0", usdc: "0xf4240", wbtc: "0x0" });
  assert.equal(e.sent, "yes"); assert.equal(e.tokens.usdc, 1000000n);
  assert.equal(K.readEth({ nonce: "2", code: "0x", balance: "0x0" }), null);
  assert.equal(K.units(1000000n, 6), "1"); assert.equal(K.units(150000n, 8), "0.0015");
});

const btc = (type, spent, funds) => K.assess({ holding: "btc", addr: { ok: true, chain: "btc", type, address: "x" }, hist: { spent, funds } });
const eth = (sent, signed, holding = "eth", token = null) => K.assess({ holding, token, addr: { ok: true, chain: "eth", type: "account", address: "0x" }, hist: { sent, signed } });

test("verdicts follow the three conditions", () => {
  assert.equal(btc("p2wpkh", "no", "yes").verdict.level, "hidden");
  assert.equal(btc("p2wpkh", "yes", "yes").verdict.level, "exposed");
  assert.equal(btc("p2wpkh", "yes", "no").verdict.level, "exposed-empty");
  assert.equal(btc("p2pkh", "unknown", "yes").verdict.level, "unknown");
  assert.equal(btc("p2tr", undefined, "yes").verdict.level, "exposed");
  assert.equal(eth("no", "no").verdict.level, "hidden");
  assert.equal(eth("yes").verdict.level, "exposed");
  assert.equal(eth("no", "yes").verdict.level, "exposed");
  assert.equal(eth("unknown", "no").verdict.level, "unknown");
  assert.match(eth("no", "unknown").verdict.title, /unless it has signed/);
  assert.equal(K.assess({ holding: "exchange" }).verdict.level, "custodial");
  const lookedUp = K.assess({ holding: "eth", source: "lookup", addr: { ok: true, chain: "eth", type: "account", address: "0x" }, hist: {},
    lookup: { eth: K.readEth({ nonce: "0x1", code: "0x6080", balance: "0x0" }) } });
  assert.equal(lookedUp.verdict.level, "contract");
});

test("every result has a clear status, the three conditions and its assumptions", () => {
  const r = btc("p2wpkh", "yes", "yes");
  assert.equal(r.summary.status, "exposed"); assert.match(r.summary.headline, /from your answers/);
  assert.equal(r.conditions.length, 3);
  assert.ok(r.assumptions.some(a => /your answers/.test(a)));
  assert.ok(r.assumptions.some(a => /December 2026/.test(a)));
  assert.equal(btc("p2tr", undefined, "yes").summary.headline, "Exposure confirmed");
  assert.equal(btc("p2wpkh", "no", "yes").summary.status, "clear");
  assert.equal(btc("p2pkh", "unknown", "yes").summary.headline, "Can't tell yet");
  assert.equal(btc("p2wpkh", "yes", "no").summary.status, "caution");
  const looked = K.assess({ holding: "btc", source: "lookup", addr: { ok: true, chain: "btc", type: "p2wpkh", address: "x" }, hist: { spent: "yes", funds: "yes" },
    lookup: { btc: { received: 2, spends: 1, txs: 3, balanceSats: 5n, pendingSpend: false, pendingIn: 0n, pendingOut: 0n, spent: "yes", funds: "yes" } } });
  assert.equal(looked.summary.headline, "Exposure confirmed");
  assert.equal(K.assess({ holding: "exchange" }).summary.status, "caution");
});

test("tokens add the issuer's keys, and every step cites a source that exists", () => {
  const src = JSON.parse(readFileSync(new URL("../site/data/pqb_sources.json", import.meta.url), "utf8"));
  const ids = new Set(src.groups.flatMap(g => g.items.map(i => i.id)));
  for (const t of ["usdt", "usdc", "wbtc", "other"]) {
    const r = eth("yes", undefined, "token", t);
    assert.ok(r.issuer && r.issuer.body.length, t);
    if (r.issuer.src) assert.ok(ids.has(r.issuer.src), r.issuer.src);
  }
  for (const id of ["mempool-api", "publicnode", "circle-fiattoken", "tether-contract", "wbtc-docs"]) assert.ok(ids.has(id), id);
});

test("the lookup hosts are allowed by the CSP and nothing else is fetched", () => {
  const headers = readFileSync(new URL("../site/pages/_headers", import.meta.url), "utf8");
  for (const u of Object.values(K.ENDPOINTS)) assert.ok(headers.includes(new URL(u).origin), u);
  const js = readFileSync(new URL("../site/assets/javascripts/pqb-check.js", import.meta.url), "utf8");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(js));
  assert.ok(!/localStorage|sessionStorage|document\.cookie|history\.(push|replace)State/.test(js));
});
