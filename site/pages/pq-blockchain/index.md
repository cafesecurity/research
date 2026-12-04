---
title: "Blockchains after elliptic curves: a guide"
description: "What a quantum computer, or a faster attack on elliptic curves, would mean for Bitcoin, Ethereum, Solana and the systems built on them: which coins are exposed, where each chain stands, and what to do, by role. Dated and sourced."
hide:
  - toc
---

# Blockchains after elliptic curves

!!! abstract "Key takeaways"
    - Almost every blockchain proves ownership with elliptic-curve signatures, and an attack on them starts from a public key.
    - A large quantum computer would break them. None is publicly known, though the estimates of what it would take fell sharply in 2026.
    - A faster attack on ordinary computers has been claimed since 2 December. Nobody has published one, so we treat it as unverified.
    - The defence is the same either way: keep public keys out of sight where the chain allows, and move to new signatures when your chain ships them.
    - Ordinary holders are not being asked to move anything. The likeliest attack this month is a fake migration.

!!! warning "Draft"
    This guide is new and this week is moving fast. Check the review date on each page.

Almost every blockchain proves ownership with one kind of mathematics, the elliptic-curve signature. Whoever can turn a public key back into its private key can spend the coins. Two things could make that possible, and in the first week of December 2026 both were in the news.

- **A large quantum computer.** The method has been known since 1994, and the published estimates of the machine it needs fell sharply in 2026. No such machine is publicly known ([sources](sources.md#google-ecc-2026)).
- **A faster attack on ordinary computers.** After the United States government's statement of 2 December, three cryptographers said that such an attack on 256-bit curves exists or may exist. None of them has shown one, and nothing has been published ([what we can and can't verify](#what-we-cant-verify-yet)).

The defence is the same for both. Keep public keys out of sight where you can, and move to signatures that do not rest on elliptic curves when your chain offers them.

!!! danger "The likeliest attack this month is a fake migration"
    No chain has asked ordinary holders to move coins to a "quantum-safe" address. Any website, message or app that does is suspect until the chain's own developers have shipped it. Never type a seed phrase into a web page.

<div class="track-grid" markdown="1">

[**How coins get exposed**<br>Which kinds of address show their public key, the difference between coins at rest and in flight, and a tool that tells you which kind an address is.<br><span class="track-meta">Explainer · tool</span>](exposed.md){ .track-card }

[**Wallets and backups**<br>What a hardware wallet does and doesn't change, why seed phrases and Shamir backups hold up, and the two things about backups that are new.<br><span class="track-meta">Explainer</span>](wallets.md){ .track-card }

[**Where each chain stands**<br>What Bitcoin, Ethereum, Solana and others have proposed, with dates, and which dates are commitments.<br><span class="track-meta">Status · reviewed <!--pqb:reviewed--></span>](status.md){ .track-card }

[**Beyond the signature**<br>Rollups and zero-knowledge proofs, multi-party custody, encrypted computation, stablecoins, and the ordinary systems around a chain.<br><span class="track-meta">Explainer</span>](beyond.md){ .track-card }

[**What to do, by role**<br>Ten roles, from a holder with a hardware wallet to a chain developer, with the questions to put to a custodian.<br><span class="track-meta">Plan</span>](plan.md){ .track-card }

[**Sources**<br>Every source behind these pages, marked by how we know it: read in the original, or someone else's report of it.<br><span class="track-meta">Reference</span>](sources.md){ .track-card }

</div>

## Where things stand

<!--pqb:meters-->

What each chain is doing about it is on [where each chain stands](status.md). The scale and its four zones are the same as in our [post-quantum migration guide](../pqc/status.md). A dashed needle marks a claim that is reported or inferred and not confirmed by anything public.

## What we can't verify yet

On 2 December the NSA's advisory listed which algorithms it no longer approves, and that list keeps the 384-bit curve while leaving out the 256-bit ones ([source](sources.md#nsa-advisory)). Three people have drawn strong conclusions since.

- **Filippo Valsorda** wrote the same day that 256-bit curves are probably broken or much weaker than believed, and that the attack is probably classical. He was clear that this is his inference ([source](sources.md#valsorda-nsa)).
- **Justin Drake** of the Ethereum Foundation went further on 3 December. He stated as fact that an improved classical attack on elliptic curves has been found, and gave no evidence for it. What he labelled as his own speculative best guess was its speed: perhaps enough to leave Bitcoin's curve with about 85 bits of security in place of 128, which he called a significant hit and not necessarily an existential one. He said the attack's running time is not public ([source](sources.md#drake-3dec)).
- **Alfred Menezes**, one of the founders of the field, reached the same figure on 4 December, called it speculation, and pointed to a paper he co-wrote in 2015 that asked the same question for the same reason ([sources](sources.md#menezes-4dec)).

These should not be counted as three confirmations. Two of them reason from the same list in the same advisory, the third gives no basis at all, and the figure of 85 bits is the same piece of arithmetic each time: what a 256-bit curve would be worth if a cube-root attack existed. There is also a plainer reading. The NSA has told its own users since 2016 to avoid the smaller curves, and its guidance from October 2026 says so ([source](sources.md#cnsa-faq)). The 2015 paper offers a similar dull explanation in a footnote ([source](sources.md#koblitz-menezes-2015)). Nine Bitcoin developers said on 3 December that they know of no concrete attack and hold no private information, and that they will draft proposals by the end of January 2027 regardless ([source](sources.md#btc-devs-3dec)).

Three things would settle it: a published attack, a statement from a laboratory or an agency, or independent cryptographers reproducing a result.

## Which chains this covers

Chains fall into families by the signature they use and by when a public key becomes visible. That is what decides exposure, far more than the name of the chain.

<!--pqb:families-->

Sharing a family means sharing the problem with accounts, and often the fix for wallets. It does not mean sharing a timetable: every chain has its own consensus signatures and its own way of agreeing a change.

## Find yourself

What you should do depends on two things: whether you hold keys, and whether you can change the rules. A central operator can rotate its keys by deciding to. A decentralised network has to agree first.

<!--pqb:audiences-->

Each name links to its advice on [what to do, by role](plan.md).

This guide is general information about security. It is not financial advice.

## Changes

<!--pqb:changes-->
