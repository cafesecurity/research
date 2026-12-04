---
title: "Blockchains after elliptic curves: a guide"
description: "A guide from first principles to what quantum computers and AI-assisted cryptanalysis mean for Bitcoin, Ethereum, tokens and the systems built on them: how the cryptography works, what is exposed, what is being done, and what to do, by role."
hide:
  - toc
---

# Blockchains after elliptic curves

!!! warning "Draft"
    This guide is new and this week is moving fast. Check the review date on each page.

!!! abstract "Key takeaways"
    - Almost every blockchain proves ownership with elliptic-curve signatures, and an attack on them starts from a public key.
    - A large quantum computer would break them. None is publicly known, though the estimates of what it would take fell sharply in 2026.
    - A faster attack on ordinary computers has been claimed since 2 December. Nobody has published one, so we treat it as unverified.
    - The defence is the same either way: keep public keys out of sight where the chain allows, and move to new signatures when your chain ships them.
    - Ordinary holders are not being asked to move anything. The likeliest attack this month is a fake migration.

This guide starts from how a blockchain works and ends with what to do. It assumes you know roughly what encryption and a password are, and nothing about blockchains. Read it in order the first time; each page builds on the one before.

!!! danger "The likeliest attack this month is a fake migration"
    No chain has asked ordinary holders to move coins to a "quantum-safe" address. Any website, message or app that does is suspect until the chain's own developers have shipped it. Never type a seed phrase into a web page.

## The reading path

<div class="track-grid" markdown="1">

[**1. How a blockchain works**<br>A shared ledger, the three cryptographic tools that hold it together, and the life of one transaction.<br><span class="track-meta">Explainer · step-through</span>](basics.md){ .track-card }

[**2. Keys, addresses and transactions**<br>From seed phrase to address, then Bitcoin, Ethereum and tokens in detail.<br><span class="track-meta">Explainer · try a toy key</span>](keys.md){ .track-card }

[**3. The two threats**<br>Quantum computers, and faster attacks on ordinary computers found with AI. What each can and cannot break.<br><span class="track-meta">Explainer · calculator</span>](threats.md){ .track-card }

[**4. What is exposed, and when**<br>Which addresses and wallets show their public key, at rest or only when spending.<br><span class="track-meta">Explainer · address checker</span>](exposed.md){ .track-card }

[**5. The fixes, and where each chain stands**<br>The replacement signatures, what they cost, and what Bitcoin, Ethereum, Solana and others have planned.<br><span class="track-meta">Status · reviewed <!--pqb:reviewed--></span>](status.md){ .track-card }

[**6. Wallets and backups**<br>Hardware wallets, seed phrases, Shamir backups and extended public keys.<br><span class="track-meta">Explainer</span>](wallets.md){ .track-card }

[**7. Around the chain**<br>Custody, rollups and proofs, stablecoin keys, and the ordinary web and cloud systems.<br><span class="track-meta">Explainer</span>](beyond.md){ .track-card }

[**8. What to do, by role**<br>Ten roles, from a holder with a hardware wallet to a chain developer, with questions for a custodian.<br><span class="track-meta">Plan · pick your role</span>](plan.md){ .track-card }

[**Terms and sources**<br>A short glossary, and every source marked by how we know it.<br><span class="track-meta">Reference</span>](terms.md){ .track-card }

</div>

## The big picture

A blockchain is a record of who owns what, kept in many copies by computers that do not need to trust one another. Nobody keeps the master copy. Each computer checks every new entry against the same rules, and the rules are enforced with cryptography in place of a bank's back office.

<!--pqb:table-history-->

### How much sits on these systems

<!--pqb:table-assets-->

These figures overlap, since stablecoins are counted inside the market value, and prices fell sharply in the week they were taken. They are here for scale. Bitcoin is more than half of the total, and Ethereum with the chains built like it carries ether and most stablecoins and tokens, which is why this guide spends most of its time on those two designs.

## What can go wrong

Most money lost on blockchains so far has been lost without anyone breaking any mathematics. More than $3.4 billion was stolen in 2025, and the trackers' totals for 2026 are higher still ([sources](sources.md#thefts)). The reported causes fall into the first rows of this table.

<!--pqb:table-landscape-->

This guide is about the last row. It deserves a guide of its own because it is different in kind: a flaw in one contract hurts that contract's users, and a break in the signature scheme would reach every account on every chain that uses it.

## The two threats to the cryptography

- **A large quantum computer.** The method has been known since 1994. No machine of the size it needs is publicly known ([sources](sources.md#google-ecc-2026)).
- **A faster attack on ordinary computers.** Since 2 December three cryptographers have said that one exists or may exist for 256-bit curves. None has shown one ([what we can and can't verify](threats.md#what-we-cant-verify-yet)).

<!--pqb:meters-->

Step 3 explains both, and the scale these meters use.

## Find yourself

What you should do depends on two things: whether you hold keys, and whether you can change the rules. A central operator can rotate its keys by deciding to. A decentralised network has to agree first.

<!--pqb:audiences-->

Each name links to its advice in step 8. The steps before it explain why that advice is what it is.

This guide is general information about security. It is not financial advice, and it takes no view on whether anyone should hold these assets.

**Next:** [1. How a blockchain works](basics.md)

## Changes

<!--pqb:changes-->
