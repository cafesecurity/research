---
title: "Wallets and backups"
description: "What a hardware wallet does and does not change about quantum and elliptic-curve risk, why seed phrases and Shamir backups hold up, why an extended public key is sensitive, and what is new about backing up hash-based signing keys."
---

# Wallets and backups

A wallet looks after a private key. The risks on these pages come from the public key, which the wallet has to show the world in order to be paid or to spend. That one distinction explains most of what follows.

## Hardware wallets

A hardware wallet keeps the private key inside a chip and signs there. That protects against malware and theft of the device. It does nothing about an attack that works from the public key, because the public key is on the chain, outside the device.

- **The chain has to move first.** A wallet can only produce the signatures its chain accepts. Until Bitcoin or Ethereum accepts a new kind, no device can sign with one, whatever the box says.
- **"Quantum-ready" has so far meant the device's own updates.** Trezor's Safe 7 uses post-quantum checks for verifying firmware and proving the device is genuine, and not for signing transactions ([source](sources.md#trezor-ready)). That is useful, and it is a different thing.
- **The root of trust may be fixed for life.** A device checks each update against a key built in at the factory. Where that check cannot itself be updated, the device is only as durable as that key. Security keys have the same limit ([source](sources.md#yubikey-pqc)). Ask the maker what verifies updates, and whether that can change.
- **Bigger signatures need room.** The new signatures are tens of times larger than today's, which matters for a small chip and a small screen. Ask which of the maker's devices will be able to sign with them.
- **Your companion app knows your public keys.** A hardware wallet gives its phone or desktop app an extended public key so the app can show balances. See below for why that deserves care.

## Seed phrases

A seed phrase is turned into keys by hash functions alone, and hash functions are not what is at risk ([source](sources.md#bip-32)). A seed phrase kept offline is as safe as it was.

It may also become your proof of ownership. Solana's plan lets a holder with a seed-phrase wallet prove ownership after the old signatures are retired, and one of the rescue ideas in Bitcoin's BIP 361 has a holder prove knowledge of a parent key that never appears on the chain ([sources](sources.md#solana-pq)). An attacker who had worked out one private key from its public key would not have the seed behind it. Keys that were imported without a seed have no such fallback, and neither do Bitcoin's earliest coins ([source](sources.md#bip-361)).

## Shamir backups

Shamir's method splits a secret into shares so that, say, any three of five rebuild it and any two reveal nothing at all ([source](sources.md#shamir-1979)). That "nothing at all" does not depend on any problem being hard to compute, so no computer of any kind changes it. Wallets that offer this for seed phrases follow a standard called SLIP-39 ([source](sources.md#slip-39)).

Three limits are worth knowing.

- **It protects the secret, and the secret was never the weak point here.** Splitting your seed does nothing for a public key that is already visible.
- **The shares are only as safe as where they are kept.** A share stored in a cloud drive or sent between devices is usually wrapped by ordinary public-key encryption, which a recorded copy would not survive a future quantum computer. Paper and steel have no such problem.
- **It is different from multi-party signing.** With Shamir the whole key exists in one place each time it is rebuilt. Multi-party signing, which custodians use, never rebuilds the key, and it faces its own difficulties with the new signatures. We cover that on a later page.

## Extended public keys

An extended public key lets its holder work out every public key and address in a wallet without being able to spend ([source](sources.md#bip-32)). People hand them to accountants, tax tools and watch-only apps. Under either threat on these pages, that hands over exactly what an attacker needs, for every address at once, including ones not yet used. Treat it like a document you would not email.

## One new hazard: keys that keep count

Some of the hash-based signatures proposed for blockchains are built from one-time keys, and the wallet has to remember which it has used. Signing twice with the same one can give the key away. Restoring an old backup is the easy way to do that by accident. The scheme proposed for Bitcoin by Blockstream's researchers pairs its compact path with a larger fallback that needs no memory, for that reason ([source](sources.md#shrincs)). When wallets start to offer such keys, how they back up and restore will matter more than it does today.

## In short

- Keep the seed offline, on paper or steel.
- Use a fresh address for each receipt on Bitcoin.
- Share extended public keys sparingly.
- Ask your wallet's maker what checks its updates, and which devices will sign with the new schemes.
- Ignore anyone offering to "upgrade" your wallet from a link.
