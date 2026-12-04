---
title: "Around the chain"
description: "Where else elliptic curves and public-key cryptography sit in a blockchain system: rollups and zero-knowledge proofs, multi-party custody, encrypted computation, stablecoins, and the ordinary web and cloud systems around a chain."
---

# 7. Around the chain

!!! abstract "Key takeaways"
    - The signature on a transaction is only one place the vulnerable mathematics sits.
    - Rollup proofs built on elliptic curves could be forged by whoever breaks the curve. Hash-based proofs could not.
    - Custodians split keys among several parties, and the new signatures do not yet split well. This is an unsolved problem for the industry.
    - Stablecoins concentrate value behind a few mint, freeze and bridge keys.
    - The websites, cloud accounts and update channels around a chain need the same migration as any other business.
    - Regulators have named the risk and have not yet set rules for digital assets.

Replacing the signature on a transaction is the visible part of the job. The same mathematics sits in several other places, and each fails in its own way.

<!--pqb:cards-around-->

These are the parts between a person and a chain. Each has keys or proofs of its own, and the sections below take them in turn.

## Rollups and zero-knowledge proofs

A rollup processes transactions off the main chain and posts a summary back. Whether that summary can be trusted rests on its proof system.

- **Proofs built on elliptic curves can be forged by whoever breaks the curve.** Groth16, PLONK with KZG commitments and similar systems take their soundness from pairings or discrete logarithms. Breaking those would let someone prove a false statement, such as an invalid balance ([source](sources.md#sok-stablecoins)). Hash-based proofs, the STARK family, do not have this weakness.
- **These curves are named in this week's claim.** The pairing curves behind most such proofs, BLS12-381 and BN254, have about the same size as Bitcoin's. One researcher has said they are more exposed still to the claimed classical attack, because of their extra structure. That is his assertion, and nothing has been published ([sources](sources.md#drake-3dec)).
- **Rollups share one dependency.** Those that post their data to Ethereum as blobs rely on the same KZG commitments, which Ethereum plans to replace with hash-based ones ([sources](sources.md#ef-pq-hub)).
- **No rollup is finished.** A survey in November 2026 found none of the leading Ethereum rollups fully post-quantum, including those whose proofs already are ([source](sources.md#quip-rollups)). We have read this in a report, not the paper.
- **The upgrade keys are ordinary keys.** Most rollups can be changed by a small group signing with today's signatures. That group's keys deserve the care described for custodians.

There is a second question for systems that use these proofs for privacy. A forged proof is a problem from the day the curve breaks. Private data protected by today's encryption is a problem from the day it was recorded, because it can be kept and read later.

## Multi-party custody

Custodians and exchanges rarely keep a key in one place. They split it among several parties who sign together without ever assembling it, which is called multi-party computation, or MPC. It depends on the algebra of elliptic-curve signatures.

- **The new signatures split badly.** Hash-based signatures resist efficient threshold signing, and lattice-based threshold schemes are still at the research stage ([source](sources.md#threshold-auth)).
- **Custodians have said so.** Coinbase, which says it holds about 12% of all bitcoin, asked Bitcoin's developers in October 2026 to make sure at least one post-quantum option works with MPC, and to pair any signature that keeps count with one that does not. It called this an input to discussion and not a final position ([source](sources.md#coinbase-oct)).
- **The chain side can be ready first.** Fireblocks moved a live NEAR account from an elliptic-curve key to ML-DSA-65 without changing its address, using a single signer. It said plainly that doing the same under MPC waits on a threshold signer that has been independently reviewed ([source](sources.md#fireblocks-near)).
- **There are designs that avoid the problem.** One is to let each party sign normally and enforce the threshold separately; another is to hold keys in hardware modules under a quorum policy ([source](sources.md#threshold-auth)).

Until then the protection available to a custodian is hygiene: a fresh address for every spend on Bitcoin, no large balance behind a visible key, and extended public keys handled as secrets.

## Encrypted computation

Fully homomorphic encryption lets a contract compute on data that stays encrypted. It is built on lattices, so it never depended on elliptic curves. The lattice results of 30 November are the relevant news here, and the reading so far is calm: deployed systems are reported to remain secure in practice, and the plain form of the underlying problem is untouched ([sources](sources.md#duality-fhe)).

Two cautions apply. Encrypted data published to a chain is recorded for good, so a later break exposes all of it. And these systems decrypt results through a committee holding shares of a key, which brings back every question in the section above.

## Stablecoins and tokenised assets

A token inherits the weaknesses of every chain it lives on, and adds its own. A stablecoin concentrates value behind a handful of keys: those that mint, freeze, upgrade the contract, feed it prices and bridge it between chains ([source](sources.md#sok-stablecoins)). The same study points to a gap worth remembering: whoever is able to migrate a component is often not whoever bears the loss if it fails.

## What regulators have said

Financial regulators have begun to name the risk, and have not yet set rules for digital assets.

- **The EU's three financial regulators** warned in September 2026 that quantum computing could undermine the cryptography that secures communications, transactions, databases and blockchains, and that the risks could arrive before any commercial use does ([source](sources.md#esas-2026)).
- **Hong Kong's banking regulator** surveyed its banks in 2026 and scored their readiness at 2.3 out of 10. Two thirds had not assessed their exposure, and six in ten had no way to assess a vendor's readiness. It told boards to treat this as an enterprise risk with a named owner ([source](sources.md#hkma-2026)).

Neither document sets requirements for custodians or exchanges. We have found no regulator that has, and will add any that does.

## The ordinary systems around a chain

A signature scheme is one of several things between an attacker and the funds. Wallet websites, signing services, staff laptops and cloud accounts are others, and they use the same public-key cryptography as any other business. Our [post-quantum migration guide](../pqc/plan.md) covers them step by step. This table says where to look.

| Part | What it protects | Where the migration guide covers it |
| --- | --- | --- |
| Connections to node providers and wallet websites | What you see and what you sign | Step 5: switch on hybrid key exchange |
| Code signing, build pipelines, package registries | That the wallet or contract you ship is the one you wrote | Step 7: plan the move for signatures |
| Wallet and firmware update channels | That an update is genuine | Step 7, and ask what verifies updates |
| Cloud key stores and hardware modules | Operational and backup keys | Steps 3 and 6: find them, then ask the vendor |
| Staff logins, passkeys and security keys | Who can reach the signing systems | Step 6: bring your vendors with you |
| Encrypted backups and exports | Keys and customer data at rest | Step 2: stop creating new exposure |

One risk needs no new mathematics at all. The migration is itself a lure. Every "move your coins to a quantum-safe address" page is suspect until the chain's own developers have shipped the thing it claims to offer.

**Previous:** [6. Wallets and backups](wallets.md) · **Next:** [8. What to do, by role](plan.md)
