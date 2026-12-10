---
title: "Wallets and backups"
description: "What a hardware wallet does and does not change about quantum and elliptic-curve risk, why seed phrases and Shamir backups hold up, why an extended public key is sensitive, and what is new about backing up hash-based signing keys."
---

# 6. Wallets and backups

!!! abstract "Key takeaways"
    - A wallet guards the private key; the risk is the public one.
    - Some hardware wallets will need replacing for the new signatures.
    - Keep your seed phrase offline: it may later prove ownership.
    - Share extended public keys sparingly.

[Step 2](keys.md#from-seed-phrase-to-address) showed how a seed phrase becomes keys and addresses. A wallet looks after the private end of that chain. The risks on these pages come from the public key, which the wallet has to show the world in order to be paid or to spend. That one distinction explains most of what follows.

## Hardware wallets

A hardware wallet keeps the private key inside a chip and signs there. That protects against malware and theft of the device. It does nothing about an attack that works from the public key, because the public key is on the chain, outside the device.

- **The chain has to move first.** A wallet can only produce the signatures its chain accepts. Until Bitcoin or Ethereum accepts a new kind, no device can sign with one in a way the network will honour. Ethereum's smart accounts are a partial exception: an account's own code decides which signature it accepts, so it can require a post-quantum one now, and a few wallets already do ([tools and services](tools.md#wallets-and-accounts)).
- **Small chips struggle with the new signatures.** Ledger's own security team measured them on one of its secure elements, which has 64 kilobytes of working memory. Falcon's signing came close to that limit, and ML-DSA signing sometimes took more than ten seconds. They left the hash-based standard out because of its size and speed ([source](sources.md#ledger-donjon)). These were early measurements, and the team gave no release date.
- **"Quantum-ready" has so far meant the device's own updates.** Trezor says its Safe 7 will accept a firmware update only if it carries both an ordinary signature and a hash-based post-quantum one, and it uses a lattice-based signature to prove the device is genuine. It also says that post-quantum updates for signing transactions do not exist yet, because the chains have not changed ([source](sources.md#trezor-ready)).
- **The first check may be fixed for life.** The code that verifies everything else is written at the factory and cannot be altered. Trezor says of its own older devices, which check updates with elliptic curves alone, that they cannot be patched and will eventually need replacing ([source](sources.md#trezor-ready)). An analysis of both large makers' designs reaches the same conclusion more widely ([source](sources.md#p11-hardware)), and security keys have the same limit ([source](sources.md#yubikey-pqc)).
- **Your companion app knows your public keys.** A hardware wallet gives its phone or desktop app an extended public key so the app can show balances. See below for why that deserves care.

So ask a maker three things: what verifies updates on this device and can that change, will this device be able to sign with the schemes my chain is considering, and what will you do for the devices that can't.

## Seed phrases

A seed phrase is turned into keys by hash functions alone, and hash functions are not what is at risk ([source](sources.md#bip-32)). A seed phrase kept offline is as safe as it was.

It may also become your proof of ownership. Solana's plan lets a holder with a seed-phrase wallet prove ownership after the old signatures are retired, and one of the rescue ideas in Bitcoin's BIP 361 has a holder prove knowledge of a parent key that never appears on the chain ([sources](sources.md#solana-pq)). An attacker who had worked out one private key from its public key would not have the seed behind it. Keys that were imported without a seed have no such fallback, and neither do Bitcoin's earliest coins ([source](sources.md#bip-361)).

## Shamir backups

Shamir's method splits a secret into shares so that, say, any three of five rebuild it and any two reveal nothing at all ([source](sources.md#shamir-1979)). That "nothing at all" does not depend on any problem being hard to compute, so no computer of any kind changes it. Wallets that offer this for seed phrases follow a standard called SLIP-39 ([source](sources.md#slip-39)).

Three limits are worth knowing.

- **It protects the secret, and the secret was never the weak point here.** Splitting your seed does nothing for a public key that is already visible.
- **The shares are only as safe as where they are kept.** A share stored in a cloud drive or sent between devices is usually protected by ordinary public-key encryption, and a recorded copy could be decrypted by a future quantum computer. Paper and steel have no such problem.
- **It is different from threshold signing.** With Shamir the whole key exists in one place each time it is rebuilt. Threshold signing, which custodians call MPC, never rebuilds the key, and it faces its own difficulties with the new signatures ([step 7](beyond.md#multi-party-computation)).

## Extended public keys

An extended public key lets its holder work out every public key and address in a wallet without being able to spend ([source](sources.md#bip-32)). People hand them to accountants, tax tools and watch-only apps. Under either threat on these pages, that hands over exactly what an attacker needs, for every address at once, including ones not yet used. Treat it like a document you would not email.

## One new hazard: keys that keep count

Some of the hash-based signatures proposed for blockchains are built from one-time keys, and the wallet has to remember which it has used. Signing twice with the same one can let others forge signatures with it. Restoring an old backup is the easy way to do that by accident. The scheme proposed for Bitcoin by Blockstream's researchers pairs its compact path with a larger fallback that needs no memory, for that reason ([source](sources.md#shrincs)). When wallets start to offer such keys, how they back up and restore will matter more than it does today.

## A short checklist

- Keep the seed offline, on paper or steel.
- Use a fresh address for each receipt on Bitcoin.
- Share extended public keys sparingly.
- Ask your wallet's maker what checks its updates, and which devices will sign with the new schemes.
- Ignore anyone offering to "upgrade" your wallet from a link.

**Previous:** [5. Replacement signatures and each chain's plans](status.md) · **Next:** [7. Beyond transaction signatures](beyond.md)
