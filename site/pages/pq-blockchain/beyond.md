---
title: "Beyond transaction signatures: proofs, custody, issuers and web systems"
description: "Where else elliptic curves and public-key cryptography sit in a blockchain system: rollup and zero-knowledge proofs, multi-party computation (threshold signing) in custody, encrypted computation, stablecoin and bridge keys, what regulators have said, and the websites and cloud systems around a chain."
---

# 7. Beyond transaction signatures: proofs, custody, issuers and web systems

!!! abstract "Key takeaways"
    - Curves also sit in rollup proofs, custody and bridges.
    - Multi-party computation (MPC) custody does not yet work with the new signatures.
    - Stablecoins rest on a few mint, freeze and bridge keys.
    - Websites and cloud accounts need the ordinary migration too.

Replacing the signature on a transaction is the visible part of the job. The same mathematics sits in several other places, and each fails in its own way.

<!--pqb:cards-around-->

These are the parts between a person and a chain. Each has keys or proofs of its own, and the sections below take them in turn.

## Rollups and zero-knowledge proofs

A rollup processes transactions off the main chain and posts a summary back. Whether that summary can be trusted rests on its proof system.

- **Proofs built on elliptic curves can be forged by whoever breaks the curve.** Groth16, PLONK with KZG commitments and similar systems take their soundness from pairings or discrete logarithms. Breaking those would let someone prove a false statement, such as an invalid balance ([source](sources.md#sok-stablecoins)). Hash-based proofs, the STARK family, do not have this weakness.
- **These curves are named in the claims of 3 December.** The pairing curves behind most such proofs, BLS12-381 and BN254, are roughly the same size as Bitcoin's. Justin Drake has said they are more exposed still to the claimed classical attack, because of their extra structure. That is his assertion, and nothing has been published ([sources](sources.md#drake-3dec)).
- **Rollups share one dependency.** Those that post their data to Ethereum as blobs rely on the same KZG commitments, which Ethereum plans to replace with hash-based ones ([sources](sources.md#ef-pq-hub)).
- **No leading rollup is fully post-quantum yet.** A survey in November 2026 found none of the leading Ethereum rollups fully post-quantum, including those whose proofs already are ([source](sources.md#quip-rollups)). We have read this in a report, not the paper.
- **The upgrade keys are ordinary keys.** Most rollups can be changed by a small group signing with today's signatures. That group's keys deserve the care described for custodians.

There is a second question for systems that use these proofs for privacy. A forged proof is a problem from the day the curve breaks. Private data protected by today's encryption is a problem from the day it was recorded, because it can be kept and read later.

## Multi-party computation { #multi-party-computation }

Custodians and exchanges rarely keep a key in one place. They split it among several parties who sign together without the key ever being assembled. The industry calls this MPC, which is looser than it sounds. Multi-party computation is the general idea: any computation, done jointly by several parties on inputs each keeps private. A threshold signature scheme, or TSS, is one specific application of that idea, to producing a digital signature. So what is sold as an "MPC wallet" is, more precisely, a TSS wallet. For today's chains it depends on the algebra of elliptic-curve signatures.

??? note "For the curious: MPC, threshold signatures, and how they differ from multisig"
    **Multi-party computation** is a general idea from the early 1980s, and it covers any computation: several parties work out a result from inputs they each keep private, and learn the result and nothing more. Andrew Yao introduced it in 1982 with the "millionaires' problem", in which two people find out which of them is richer without either revealing their wealth ([source](sources.md#yao-1982)).

    **A threshold signature scheme** applies that idea to one job, signing. Here the private inputs are shares of a signing key, and the result is a signature. The key is split into shares, and any agreed number of share-holders, say three of five, produce a signature together without the key ever being rebuilt anywhere. The idea goes back to Yvo Desmedt and Yair Frankel in 1989 ([source](sources.md#desmedt-frankel-1989)). The result is an ordinary signature, so the chain cannot tell that several parties made it. NIST runs a project on these schemes, which it describes as secret sharing plus multi-party computation ([source](sources.md#nist-mptc)).

    **Why wallets waited.** Schnorr signatures split neatly, and a two-round protocol for them, FROST, was published as RFC 9591 in 2024 ([source](sources.md#frost-rfc9591)). ECDSA, which Bitcoin's older addresses and Ethereum use, long resisted efficient threshold signing; practical protocols arrived in 2017 and 2018, several of them written with cryptocurrency custody in mind ([source](sources.md#threshold-ecdsa)).

    **Not the same as multisig or a Shamir backup.** A multisig wallet puts several separate keys and signatures on the chain, where anyone can see them once the wallet spends. A Shamir backup rebuilds the whole key whenever it is used ([more](wallets.md)). Threshold signing does neither: one key, one ordinary signature, and the key never exists in one place.

    **Why the new signatures are harder.** Threshold schemes for elliptic curves lean on the way curve signatures combine arithmetically. Hash-based signatures do not combine that way at all, and lattice-based ones need new protocols, which is why the post-quantum versions below are still research.

- **The new signatures do not split easily.** No efficient way is known to split a hash-based signing key among several signers, and lattice-based threshold schemes are still at the research stage ([source](sources.md#threshold-auth)).
- **Custodians have said so.** Coinbase, which says it holds about 12% of all bitcoin, asked Bitcoin's developers in October 2026 to make sure at least one post-quantum option works with MPC, and to pair any signature that keeps count with one that does not. It called this an input to discussion and not a final position ([source](sources.md#coinbase-oct)).
- **The chain side can be ready first.** Fireblocks moved a live NEAR account from an elliptic-curve key to ML-DSA-65 without changing its address, using a single signer. It said plainly that doing the same under MPC waits on a threshold signer that has been independently reviewed ([source](sources.md#fireblocks-near)).
- **There are designs that avoid the problem.** One is to let each party sign normally and enforce the threshold separately; another is to hold keys in hardware modules under a quorum policy ([source](sources.md#threshold-auth)).

Until then, a custodian's protection is operational: a fresh address for every spend on Bitcoin, no large balance behind a visible key, and extended public keys handled as secrets.

## Encrypted computation

Fully homomorphic encryption lets a contract compute on data that stays encrypted. It is built on lattices, so it never depended on elliptic curves. The lattice results of 30 November are the relevant news here, and early assessments are reassuring: deployed systems are reported to remain secure in practice, and the plain form of the underlying problem is untouched ([sources](sources.md#duality-fhe)).

Two cautions apply. Encrypted data published to a chain is recorded for good, so a later break exposes all of it. And these systems decrypt results through a committee holding shares of a key, which brings back every question in the section above.

## Stablecoins and tokenised assets

A token inherits the weaknesses of every chain it lives on, and adds its own. A stablecoin concentrates value behind a handful of keys: those that mint, freeze, upgrade the contract, feed it prices and bridge it between chains ([source](sources.md#sok-stablecoins)). The same study points to a gap worth remembering: whoever is able to migrate a component is often not whoever bears the loss if it fails.

Google's researchers have counted how many contracts sit behind such keys. They looked at the 500 contracts holding the most ether, about 2.5 million ETH between them, and found roughly 70 whose admin keys could be derived by a large enough quantum computer. They identified these from the contracts' public event logs alone, using the events that the common upgradeable-proxy and ownership patterns record when an admin or owner changes ([source](sources.md#oz-quantum)). By their estimate, about $200 billion of stablecoins and tokenised assets depends on admin keys of this kind, including those that mint USDT and USDC ([source](sources.md#coindesk-google-eth)). Project Eleven reports finding USDC's admin roles held by single-key accounts, or by multisigs whose public keys were already on view ([source](sources.md#p11-usdc)), and our [address check](check.md#tokens-whose-keys-you-depend-on) names the powers those keys hold.

The paper's practical point is the one issuers need. Upgrading the chain does not upgrade a deployed contract: each has to change its own code and rotate its own keys ([source](sources.md#coindesk-google-eth)). We have read the paper's Ethereum figures in two reports of it, not in the paper itself ([source](sources.md#google-ecc-paper)).

## What regulators have said

Financial regulators have begun to name the risk, and have not yet set rules for digital assets.

- **The EU's three financial regulators** warned in September 2026 that quantum computing could undermine the cryptography that secures communications, transactions, databases and blockchains, and that the risks could arrive before any commercial use does ([source](sources.md#esas-2026)).
- **Hong Kong's banking regulator** surveyed its banks in 2026 and scored their readiness at 2.3 out of 10. Two thirds had not assessed their exposure, and six in ten had no way to assess a vendor's readiness. It told boards to treat this as an enterprise risk with a named owner ([source](sources.md#hkma-2026)).

Neither document sets requirements for custodians or exchanges. We have found no regulator that has, and will add any that does.

## Websites, cloud and other systems around a chain { #the-ordinary-systems-around-a-chain }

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
