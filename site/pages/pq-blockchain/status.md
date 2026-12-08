---
title: "Replacement signatures and each chain's plans"
description: "What Bitcoin, Ethereum, Solana, BNB Chain and others have proposed for moving off elliptic-curve signatures, with dates, and which dates are commitments, targets or drafts. Dated and sourced."
---

# 5. Replacement signatures and each chain's plans

!!! abstract "Key takeaways"
    - No large chain yet runs post-quantum signatures for users.
    - Bitcoin: drafts due by the end of January 2027, no activation date.
    - Ethereum: the Foundation aims for post-quantum security before the end of 2027, with no upgrade date set. Validators move to hash-based signatures; a hash-based account signature is favoured but not yet agreed.
    - Solana: backup keys targeted for 31 March 2027.

This page covers the signatures that would replace today's, what they cost in size and speed, and where each chain's plans stand, dated and sourced. It is the page most likely to change.

## The replacement signatures

The fix for both threats is a signature that does not depend on elliptic curves. Two families have been standardised by NIST ([which is which, in our migration guide](../pqc/from-classical.md#which-signature)).

- **Hash-based signatures** rest on nothing but a hash function, the tool that came out best in [step 3](threats.md#what-each-threat-hits). They are large.
- **Lattice-based signatures** rest on a different hard problem. They are smaller and faster, and their underlying problem has been studied for less time.

<!--pqb:table-sizes-->

Every transaction carries at least one signature, and every node stores and checks all of them, so size is the cost that matters. That is the engineering problem behind every row of the table below.

## Chain by chain

Last reviewed: **<!--pqb:reviewed-->**. The week of 2 December 2026 moved fast, so check the date before relying on a row.

Every chain has to answer the same three questions. How do ordinary accounts get a new kind of signature? How do the validators or miners who run the chain replace theirs? And what happens to coins whose owners never move them? The table keeps the first two apart, because a chain can be well ahead on one and nowhere on the other.

<!--pqb:chains-->

"Standing" says how firm the plan is. A **draft proposal** is a document for discussion. A **target** is a date a foundation or team is aiming for, which its community has not necessarily agreed. Nothing in this table is yet running on a main network for ordinary users.

## Three chains, three answers

The choice of signature is where the chains differ most, and the reasons are worth knowing.

- **Bitcoin's leading candidate is hash-based.** It rests on SHA-256, which Bitcoin already depends on, so it adds no new assumption. The price is size: the compact form starts at a few hundred bytes and the fallback is several thousand, against 64 bytes for a Schnorr signature today. Its authors call both the specification and the security analysis research drafts that have not been peer reviewed ([source](sources.md#shrincs)).
- **Ethereum has chosen hash-based signatures for its validators and left accounts open.** Lattice-based and hash-based schemes are both being evaluated for accounts ([source](sources.md#ef-pq-hub)), and on 1 December Justin Drake said the Foundation is moving towards a hash-based one ([source](sources.md#zk-419)). In late November the Foundation recommended one hash function, Keccak-256, to carry all of it, preferring the one with the longest record of failed attacks over faster candidates. Its posts describe early specifications and a first test network, and do not say that core developers have agreed the plan ([source](sources.md#ef-pqai)).
- **Solana offers holders a choice,** two lattice-based schemes and one hash-based, and uses a hash-based scheme for consensus ([source](sources.md#solana-pq)).

The lean towards hash-based signatures is a hedge. Their security depends on nothing but a hash function. Lattice-based schemes are smaller and faster, and on 30 November a new quantum attack on the mathematics behind them was published. Independent reviewers say it does not affect the standardised schemes in practice, and that it should be watched ([sources](sources.md#tob-lattice)).

## What it costs

BNB Chain is the only large network we know of to have published measurements of a full switch. Replacing its transaction signatures with ML-DSA-44 kept every address the same, and grew a signature from 65 bytes to 2,420. Blocks went from about 130 kilobytes to about 2 megabytes at the same load, and throughput between regions fell by about 40% ([source](sources.md#bnb-report)). The team's conclusion was that the cryptography works today and the network has to grow to carry it.

That is the practical reason these migrations take years. The mathematics is ready; the block space, the wallets and the hardware are not.

## Coins that never move

Bitcoin has the hardest version of this problem. Roughly a tenth of all bitcoin sits in outputs that show their key by design, much of it untouched since the early years ([source](sources.md#glassnode-may)). BIP 361 proposes to retire the old signatures in stages, which would leave unmigrated coins unspendable unless their owner can prove ownership another way, and it has no such way to offer for the earliest coins ([source](sources.md#bip-361)). The alternative is to leave them for whoever can first compute the keys. Neither choice is comfortable. In our reading, the argument is about what Bitcoin's promise of ownership means, which no amount of engineering settles.

Ethereum's developers estimate that about 0.1% of ether is long-dormant, and describe its handling as a question for the community ([source](sources.md#ef-pq-hub)).

## Where things stand overall

<!--pqb:meters-->

## Check yourself

You should now be able to name the two families of replacement signature and their main trade-off, and say for your own chain whether its plan is a draft, a target or something already running.

**Previous:** [4. When public keys are exposed, and when funds are at risk](exposed.md) · **Next:** [6. Wallets and backups](wallets.md)
