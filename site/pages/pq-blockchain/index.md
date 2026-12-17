---
title: "Blockchain cryptography: how it works, what threatens it, and what to do"
description: "The cryptography behind Bitcoin, Ethereum, tokens and the systems built on them, the quantum and faster classical attacks now taken seriously, what is exposed, what each chain is doing, and what to do in your role."
hide:
  - toc
---

# Blockchain cryptography: how it works, what threatens it, and what to do

!!! abstract "Key takeaways"
    - Blockchains prove ownership with elliptic-curve signatures.
    - A large quantum computer would break them. None exists in public yet.
    - A faster attack on classical computers, the kind in use today, has been claimed since 2 December. It is unverified, and the one algorithm published since, on 16 December, beats nothing at any size in use.
    - Holders need not move anything. Beware fake "migrations".

*Chain plans and the latest claims reviewed <!--pqb:reviewed-->. Every figure and statement below carries its own date.*

Every large blockchain proves ownership with the same kind of cryptography, elliptic-curve signatures, and two ways of breaking it are now being taken seriously. This guide explains how that cryptography works, what is at risk and what is not, what each chain is doing about it, and what to do in your role. It assumes you know roughly what encryption and a password are, and nothing about blockchains.

This guide is the companion to our video, [Can Quantum Computers Steal Your Bitcoin?](https://youtu.be/U5nZyVKcBIE) It holds what the video points to: the [address checker](check.md), [what to do in your role](plan.md), and [every source](sources.md).

!!! warning cs-compact "The likeliest attack now is a fake migration"
    No chain has asked holders to move coins to a "quantum-safe" address. Treat any website, message or app that asks as a scam until the chain's own developers ship it, and never type a seed phrase into a web page.

## Short on time?

Go straight to the latest and to what to do. Each page links back to the background it rests on.

<!--pqb:fast-->

## The full reading path

Read in order the first time; each page builds on the one before.

<div class="track-grid" markdown="1">

[**1. How a blockchain works**<br>A shared ledger, the three cryptographic tools that hold it together, and the life of one transaction.<br><span class="track-meta">Explainer · step-through</span>](basics.md){ .track-card }

[**2. Keys, addresses and transactions**<br>From seed phrase to address, then Bitcoin, Ethereum and tokens in detail.<br><span class="track-meta">Explainer · try a toy key</span>](keys.md){ .track-card }

[**3. The two threats**<br>Quantum computers, and faster classical attacks that AI may help find. What each can and cannot break.<br><span class="track-meta">Explainer · calculator</span>](threats.md){ .track-card }

[**4. When public keys are exposed, and when funds are at risk**<br>When funds become vulnerable, which addresses show their public key, and how Bitcoin and Ethereum differ.<br><span class="track-meta">Explainer · address checker</span>](exposed.md){ .track-card }

[**5. Replacement signatures and each chain's plans**<br>The replacement signatures, what they cost, and what Bitcoin, Ethereum, Solana and others have planned.<br><span class="track-meta">Status · reviewed <!--pqb:reviewed--></span>](status.md){ .track-card }

[**6. Wallets and backups**<br>Hardware wallets, seed phrases, Shamir backups and extended public keys.<br><span class="track-meta">Explainer</span>](wallets.md){ .track-card }

[**7. Beyond transaction signatures**<br>Rollup proofs, threshold signing in custody, stablecoin and bridge keys, regulators, and the websites and cloud systems around a chain.<br><span class="track-meta">Explainer</span>](beyond.md){ .track-card }

[**8. What to do, by role**<br>Ten roles, from a holder with a hardware wallet to a chain developer, with questions for a custodian.<br><span class="track-meta">Plan · pick your role</span>](plan.md){ .track-card }

[**Tools and services**<br>Trackers that measure exposure, post-quantum wallets you can already try, and custody and audit services, with each one's limits.<br><span class="track-meta">Reference · checked 10 December 2026</span>](tools.md){ .track-card }

[**Terms and sources**<br>A short glossary, and every source marked by how we know it.<br><span class="track-meta">Reference</span>](terms.md){ .track-card }

</div>

## The big picture

A blockchain is a record of who owns what, kept in many copies by computers that do not need to trust one another. Nobody keeps the master copy. Each computer checks every new entry against the same rules, and the rules are enforced with cryptography in place of a bank's back office.

<!--pqb:timeline-->

### How much sits on these systems

<div class="cs-charts">

<!--pqb:chart-market-->

<!--pqb:chart-stable-->

<!--pqb:chart-defi-->

</div>

These figures overlap, since stablecoins are counted inside the market value, and prices fell sharply in the week they were taken. They are here for scale. Bitcoin is more than half of the total, and Ethereum with the chains built like it carries ether and most stablecoins and tokens, which is why this guide spends most of its time on those two designs.

<details class="note cs-figtable"><summary>The figures as a table</summary>

<!--pqb:table-assets-->

</details>

## What can go wrong

Most money lost on blockchains so far has been lost without anyone breaking any mathematics. More than $3.4 billion was stolen in 2025, and the trackers' totals for 2026 are higher still ([sources](sources.md#thefts)). The diagram shows where each kind of loss happens as a payment passes from you to the chain, and what all of it rests on.

<!--pqb:threat-map-->

This guide is about the foundation. It deserves a guide of its own because it is different in kind: a flaw in one contract hurts that contract's users, and a break in the signature scheme would reach every account on every chain that uses it.

## The two threats to the cryptography

- **A large quantum computer.** The method has been known since 1994. No machine of the size it needs is publicly known ([sources](sources.md#google-ecc-2026)).
- **A faster attack on classical computers.** Since 2 December several cryptographers and researchers have said or relayed that one exists or may exist for 256-bit curves, and on 5 December two AI labs said they had found weaknesses in the mathematics of some cryptography in use, without naming an algorithm. None has shown one. A preprint of 16 December gives a classical algorithm with a better rate than Pollard's rho, and by its author's own account and others' arithmetic it beats nothing below 20,000-bit curves ([what we can and can't verify](threats.md#what-we-cant-verify-yet)).

<!--pqb:meters-->

Step 3 explains both, and the scale these meters use.

## Find your role

What you should do depends on two things: whether you hold keys, and whether you can change the rules. A central operator can rotate its keys by deciding to. A decentralised network has to agree first. Pick the role closest to yours for its advice.

<!--pqb:role-cards-->

This guide is general information about security. It is not financial advice, and it takes no view on whether anyone should hold these assets.

**Next:** [1. How a blockchain works](basics.md)
