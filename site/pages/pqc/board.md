---
title: "Post-quantum migration: what to say to your board"
description: "Four sentences that brief a board on post-quantum migration, five numbers to report every quarter with definitions, and short answers to the questions directors ask."
---

# What to say to your board

A board needs to know three things: whether anything is broken, what the exposure is today, and how it will know the work is being done. This page gives you words for each. The [plan builder](plan.md) writes a version tailored to your organisation.

## Four sentences

1. Nothing we rely on has been shown to be broken, and our regulators have now set dates.
2. Our exposure today is confidential data in transit that has to stay secret beyond 2030, and we are switching on protection for that this year.
3. The larger cost is in hardware and suppliers, and we can absorb it through our normal refresh cycles provided we start now.
4. You will see five numbers from us every quarter, so you can hold us to it.

Change the second sentence if little of your data has to stay secret that long, and the third if you rent nearly everything. The builder does both.

## Five numbers, every quarter

| # | Number | How to count it | Why the board should care |
| --- | --- | --- | --- |
| 1 | **Estate inventoried** | Systems whose cryptography you have recorded, as a share of all systems in scope | You can't migrate what you haven't found. |
| 2 | **Connections on hybrid key exchange** | External connections that negotiate a hybrid, as a share of all external connections | This is the exposure that exists today. |
| 3 | **Critical vendors with a dated roadmap** | Vendors who have given dates in writing, out of those you rate critical | Much of your cryptography belongs to your suppliers. |
| 4 | **New keys issued post-quantum** | New keys and certificates using the new algorithms, as a share of all issued in the quarter | Shows the problem has stopped growing. |
| 5 | **Systems at each level of readiness** | A count per level, on a scale you fix once: for example unaware, aware, ready, enabled | Shows movement, where a single percentage would hide it. |

Report the same five each time. A number that moves the wrong way is more useful to a board than a paragraph.

## Questions directors ask

**Has our encryption been broken?**
No. Nothing in use has been shown broken in public. In December 2026 three US agencies said recent discoveries by AI labs do not present an immediate and widespread threat ([source](sources.md#us-joint)).

**When will a quantum computer be able to break it?**
Nobody knows, and the NSA says so itself: expert assessments disagree significantly ([source](sources.md#cnsa-faq)). Some respected cryptographers doubt it will happen by 2035; others won't rule out 2030. They agree on what to do, which is to migrate.

**If nobody knows, why act now?**
Because traffic recorded today can be decrypted later, so data that must stay secret for ten years is already exposed. And because the replacements take years to roll out through hardware and suppliers. Bruce Schneier's way of putting it is that the reason to do this now is that there is no emergency ([source](sources.md#schneier)).

**What will it cost?**
Nobody can say before the inventory is done. The US government's estimate for its civilian systems is about $7 billion over ten years, a rough order of magnitude, much of it for hardware that can't be upgraded ([source](sources.md#omb-cost)). We will price the first year now and the rest once we have the inventory. The cost multiplies when equipment is replaced early to meet a deadline, which is the argument for starting.

**Is anyone making us do this?**
It depends on who you supply and who regulates you. The dates are on the [cheat sheet](cheatsheets.md#deadlines), with every source on the [status page](status.md#deadlines).

**Our systems are in the cloud. Isn't this the provider's job?**
Mostly, and the change arrives in their updates. Your own settings and certificates still need checking, because a provider's upgrade doesn't change those for you. Ask each provider for dates.

**Do we need to replace all our encryption?**
No. AES and SHA-2 stay. The work is in the public-key algorithms: RSA, Diffie-Hellman and elliptic curves.

**Where does AI come into it?**
In four places. AI models are now finding new attacks on cryptography, on paper so far. AI is helping to build quantum computers. AI coding agents can find where cryptography is used in your code, though people should review what they change. And your own AI systems use the same public-key cryptography as everything else, so they belong in the inventory.

**Are the new algorithms safe?**
They are the best-studied candidates and three are finished standards. They are also newer than what they replace, which is why most guidance pairs a new algorithm with an old one, and why being able to change algorithms quickly is part of the plan. Our [status page](status.md) tracks each family.

**What should we ask management next quarter?**
For the five numbers, and for the name of the person who owns them.

<p class="cs-pqc-talk" markdown="1">Preparing a board paper? [Talk to us at Café Security](https://cafesecurity.com/?topic=pqc#contact).</p>
