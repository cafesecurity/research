---
title: "Terms used in this guide"
description: "A short glossary for our guide to blockchains and post-quantum cryptography: address, private and public key, seed phrase, signature, hash, ECDSA, Schnorr, BLS, Shor, Grover, rollup, multi-party computation and more."
---

# Terms used in this guide

**Address.** What you give someone so they can pay you. Usually a hash of a public key; on Solana, the public key itself.

**BLS.** A signature scheme on a pairing curve, used by Ethereum's validators because many signatures can be combined into one.

**Classical computer, classical attack.** The kind of computer in use today, as opposed to a quantum one; and an attack that runs on one.

**Consensus.** How the network agrees on the next block: proof of work on Bitcoin, proof of stake on Ethereum and Solana.

**ECDSA, Schnorr, Ed25519.** The elliptic-curve signature schemes used by Bitcoin and Ethereum (ECDSA), Bitcoin's Taproot (Schnorr) and Solana (Ed25519).

**Elliptic curve.** The mathematics that links a private key to its public key on every large chain today. secp256k1 is the curve Bitcoin and Ethereum use.

**ERC-20.** Ethereum's standard for tokens. A token is a contract holding a table of balances.

**Extended public key.** A value from which every public key and address in a wallet can be worked out. Sensitive, though it cannot spend.

**Grover's algorithm.** A quantum method that speeds up blind search by a square root. Against a 256-bit hash it cuts the work from about 2^256 to about 2^128 steps, which is still out of reach.

**Hash function.** Turns any data into a short fingerprint that, as far as is known, can be reversed only by guessing. SHA-256, Keccak-256 and RIPEMD-160 are examples.

**Hash-based signature.** A signature built only from hash functions. SLH-DSA is the standard; SHRINCS and leanXMSS are proposals for blockchains.

**Lattice-based signature.** A signature built on a different hard problem. ML-DSA is the standard; FN-DSA, based on Falcon, is still being written ([source](../pqc/sources.md#fips-206)).

**Long and short exposure.** A public key with long exposure sits on the chain while funds stay put (visible at rest). One with short exposure appears only while a transaction is being confirmed (visible at spend). The terms come from BIP 360.

**Merkle tree.** A way to fingerprint many items with one hash: hash each item, then hash the results in pairs until one value, the root, remains. A block header holds the root of its transactions.

**Multi-party computation (MPC).** The general idea, dating from the 1980s, of several parties computing any result from private inputs without revealing them. In custody the word is used loosely for one application of it, threshold signing.

**Node, miner, validator.** A node keeps a copy of the ledger and checks it. Miners (Bitcoin) and validators (Ethereum, Solana) also propose new blocks.

**Post-quantum.** Designed to resist a quantum computer. It runs on classical computers.

**Private key, public key.** A secret number, and the value worked out from it that others use to check your signatures.

**Rollup.** A system that processes transactions off the main chain and posts a summary and a proof back to it.

**Seed phrase.** The 12 or 24 words from which a wallet derives all its keys.

**Shor's algorithm.** A quantum method that finds a private key from a public key. It breaks elliptic curves and RSA.

**Signature.** Proof that the holder of a private key approved a particular message.

**Smart contract, smart account.** A program on the chain; and a wallet that is itself such a program, so its rules for approval can change.

**Stablecoin.** A token meant to hold a fixed value, usually one US dollar, issued and redeemed by a company.

**Threshold signature scheme (TSS).** Multi-party computation applied specifically to signing: any agreed number of key-share holders, such as three of five, produce one ordinary signature without rebuilding the key. What "MPC wallets" use.

**Unspent output.** Bitcoin's unit of account: a coin with an amount and a lock.

**Reference:** [Sources](sources.md) · **Back to:** [the start](index.md)
