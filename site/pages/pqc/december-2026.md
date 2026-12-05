---
title: "What did the AI companies find? Reading the December 2026 announcements"
description: "The NSA, the White House, nine technology companies, the NCSC, Anthropic, Chrome and Mozilla all spoke in the first week of December 2026. What each said, four common confusions, eleven clues, and our reasoned guesses at what was found, with assumptions, caveats and likelihoods."
---

# What did the AI companies find?

!!! abstract "Key takeaways"
    - AI companies told the US government about discoveries that weaken some cryptography in use today. Nobody has said what they are.
    - Anthropic's lattice paper is a separate result, and it does not threaten the new standards.
    - The clues point most strongly to a classical attack on 256-bit elliptic curves that is costly but within a nation's reach. That is our inference, not a confirmed fact.
    - What to do doesn't depend on the answer: hybrid post-quantum key exchange now, and long-lived keys off 256-bit curves.

Between 30 November and 4 December 2026 more than a dozen organisations said something about cryptography, and none of them said what had actually been found. This page sorts out who said what, clears up four common confusions, and then does some detective work: it lists the clues and asks which explanations fit them. Everything in the last part is our reasoning, labelled as such, and it will be wrong in places. We will update it when the facts come out.

## Who said what

<ol class="cs-tl">
<li><span class="cs-tl-when">October</span><div class="cs-tl-body"><p>AI labs publish results that claim to refute a long-standing conjecture about how hard certain problems are (the Exponential Time Hypothesis). Researchers build on them to give the first subexponential algorithms for elliptic-curve discrete logarithms, with gains only at sizes far beyond real keys.</p><p class="cs-tl-why"><a href="sources.md#bochum-ecdl">Sources</a></p></div></li>
<li><span class="cs-tl-when">30 November</span><div class="cs-tl-body"><p><strong>Anthropic</strong> publishes four papers on lattices, the mathematics under ML-KEM and ML-DSA, found by one of its models. The main result is a quantum attack that only helps at sizes far beyond the standards.</p><p class="cs-tl-why"><a href="sources.md#anthropic-lattice">Source</a></p></div></li>
<li><span class="cs-tl-when">1 December</span><div class="cs-tl-body"><p>The <strong>NCSC</strong> says Anthropic's work does not threaten ML-KEM or ML-DSA, and that its advice is unchanged.</p><p class="cs-tl-why"><a href="sources.md#ncsc-cto">Source</a></p></div></li>
<li><span class="cs-tl-when">2 December</span><div class="cs-tl-body"><p>The <strong>NSA</strong> tells owners of national security systems to move to post-quantum cryptography immediately, because AI companies have disclosed discoveries that affect some cryptography in use. A <strong>joint statement</strong> from the White House cyber office, the NSA and CISA says those advances are not an immediate and widespread threat. <strong>Eight technology companies</strong>, later nine, back the move. The <strong>NCSC</strong> keeps its 2031 milestone.</p><p class="cs-tl-why"><a href="sources.md#nsa-press">Sources</a></p></div></li>
<li><span class="cs-tl-when">3 December</span><div class="cs-tl-body"><p><strong>Chrome</strong> says it will stop trusting certificate authorities with 256-bit curve keys (P-256) from 15 March 2027. <strong>Mozilla</strong> and <strong>Let's Encrypt</strong> move their defaults to the 384-bit curve. Cloudflare's chief executive says to assume RSA and elliptic curves are affected.</p><p class="cs-tl-why"><a href="sources.md#chrome-p256">Sources</a></p></div></li>
<li><span class="cs-tl-when">4 December</span><div class="cs-tl-body"><p>Cryptographers, Alfred Menezes among them, publish readings of the advisory. Each says it is speculation.</p><p class="cs-tl-why"><a href="../pq-blockchain/sources.md#menezes-4dec">Source</a></p></div></li>
</ol>

## Four confusions

Numbers such as [clue 4](#clue-4) point to the clues in the next section. Hover over one, or tap it, to see the evidence.

### 1. A classical attack with a post-quantum cure

The clues suggest the discoveries were made with ordinary computers, not quantum ones ([clues 4](#clue-4) and [6](#clue-6)), yet the advice is to move to post-quantum cryptography ([clue 2](#clue-2)). That looks odd until you ask what the new algorithms are built on, rather than what they are named after. RSA, Diffie-Hellman and elliptic curves all rest on two closely related problems, factoring and discrete logarithms. Shor's algorithm breaks both, and, if our reading of the clues is right, ordinary computers have now weakened one of them. ML-KEM and ML-DSA rest on lattices, where an attack on discrete logarithms gives no purchase. So post-quantum cryptography is the only standardised way off that family of problems, whatever is attacking it. Bigger curves and longer RSA keys buy time, and the NSA accepts them as a stopgap ([clue 4](#clue-4)), but they stay on the same mathematics and still fall to a quantum computer. Every government already had a post-quantum plan, and moving once, to lattices, costs less than moving twice. Lattices are younger mathematics, which is why the advice is hybrid key exchange: an attacker then has to break both halves ([the plan](plan.md)).

### 2. Anthropic's paper is a separate result

Anthropic's result is a quantum attack on lattices, the basis of the new standards, and in the NCSC's words it needs resources far beyond any realistic computer ([source](sources.md#ncsc-cto)). The NSA's discoveries affect cryptography in use today, and its remedy is to move to those same lattice standards ([clue 2](#clue-2)). The NSA's discoveries therefore concern the old algorithms, not the new ones. The two are linked only by timing, and by what they show AI models can now do in mathematics.

### 3. "Move immediately" and "not an immediate threat" are both true

The joint statement says the advances do not present "an immediate and widespread threat" ([clue 3](#clue-3)). The NSA's own release calls the discoveries, together with the quantum concern, a significant threat ([source](sources.md#nsa-press)). The two fit if an attack is real but costly: beyond criminals working at scale, and within reach of a well-funded state choosing its targets. Mozilla, which was not told the details, works on that assumption ([clue 6](#clue-6)). Moving takes years, so the time to start is before the threat is immediate.

### 4. The US and the UK are not disagreeing

The NSA wrote for national security systems, whose secrets must stay secret for decades. The NCSC wrote for everyone else: organisations with high-value data or critical systems should finish their highest-priority work by 1 January 2031, and most should take a measured approach ([clue 9](#clue-9)). Both point the same way; they differ in how fast, because their readers differ.

## The clues

Any explanation must be consistent with the following facts. Each gives a short verbatim quotation where the source has one, and says whether we read the source in the original (primary) or only in a report of it (secondary).

<!--pqc:clues-->

## Five explanations, and how well each fits

The likelihoods are our own judgement, to the nearest five per cent. They say how much weight we put on each explanation being the main one. More than one may be true, since the NSA speaks of discoveries in the plural.

We reached them by informal Bayesian reasoning, without a calculation. We started from how surprising each explanation would be before December: a practical attack on well-chosen curves would be a historic result, so A starts low. We then asked how much more likely each clue is under one explanation than under the others; the [clue-by-clue table](#clue-by-clue) records the direction of each judgement. The clues are not independent, because several organisations may be reacting to the same briefing, so we count agreement between them as one strong clue rather than four. Precise numbers would claim more than the evidence supports, hence the rounding.

*Revised on 5 December 2026: A from 50% to 60%, D and E from 15% to 10% each. Chrome's 100-day deadline ([clue 5](#clue-5)) counts heavily against a mere trend, and the consistent pattern of dropping 256-bit curves while keeping the 384-bit one leaves fewer unlisted explanations.*

<figure class="cs-chart" id="chart-candidates"><figcaption><strong>Our estimate of what the AI companies found</strong><span>Café Security Research's judgement as of 5 December 2026 (revised that day), not a measurement.</span></figcaption>
<ul class="cs-hbars cs-hbars-wide">
<li><span class="cs-hbar-name">A. Faster attack on 256-bit curves</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:100%"></span></span><span class="cs-hbar-val">60%</span></li>
<li><span class="cs-hbar-name">B. Faster factoring or finite-field logs</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:25%"></span></span><span class="cs-hbar-val">15%</span></li>
<li><span class="cs-hbar-name">D. A trend, not a break</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:16.7%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">E. Something not listed here</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:16.7%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">C. A cheaper quantum attack</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:8.3%"></span></span><span class="cs-hbar-val">5%</span></li>
</ul>
</figure>

### A. A faster classical attack on 256-bit elliptic curves (60%)

**The idea.** The best known way to recover a private key from a public key on a well-chosen curve takes about the square root of the curve's size: about 2^128 steps for a 256-bit curve, far beyond any computer. Suppose an AI-assisted method brought that to about the cube root. A 256-bit curve would then take about 2^85 steps: enormous, but within reach of a nation willing to spend heavily on one key. A 384-bit curve would still take about 2^128. Menezes worked through this arithmetic on 4 December ([source](../pq-blockchain/sources.md#menezes-4dec)); the cube root is his example, and any similar gain gives the same picture.

**Why it fits.**

- It explains why the NSA, Chrome, Mozilla and Let's Encrypt all drop the 256-bit curves and keep the 384-bit one (clues [4](#clue-4) to [7](#clue-7)).
- It explains "real but not widespread" ([clue 3](#clue-3)): each key would cost a fortune to break, so only chosen targets are at risk.
- It explains why Chrome moves certificate-authority keys first and leaves websites' keys for later ([clue 5](#clue-5)). Breaking one authority's key would let an attacker impersonate any website, for as long as the authority is trusted. Breaking one website's key gives access to that one site. If each key costs a fortune, the authorities are the targets worth paying for. That reading of Chrome's priorities is ours.
- It fits Mozilla's "classical" ([clue 6](#clue-6)) and the October precursor ([clue 10](#clue-10)): a public result already showed the square-root barrier could be broken in principle.
- The same arithmetic covers P-256, X25519, Ed25519 and Bitcoin's secp256k1, which are all about 256 bits. That fits Mozilla demoting X25519 along with P-256.

**What doesn't fit.** It does not explain the hints about RSA (clues [6](#clue-6) to [8](#clue-8)). Those may be caution, or a second discovery.

**Assumptions and caveats.** Any attack faster than the square root must exploit how a curve's points are written down, because an attacker who treats the group as a black box provably can't do better ([source](sources.md#shoup-1997)). After decades of searching, nobody had found such a way for well-chosen curves over prime fields ([clue 11](#clue-11)), and the October results help only at sizes far beyond real keys ([clue 10](#clue-10)). That is the strongest argument against this explanation, and the reason we stop at 60%. There is also a dull reading of the NSA's list: the agency has kept 256-bit curves out of its own systems since 2016 ([source](sources.md#cnsa-faq)). But that would not explain Chrome's deadline or Mozilla's words.

### B. A faster attack on factoring and finite-field logarithms (15%)

**The idea.** RSA, classic Diffie-Hellman and the pairing-based schemes all rest on problems attacked with the same family of methods, the number field sieve. An improvement there would weaken all three at once.

**Why it fits.** It explains why the NSA names old Diffie-Hellman groups and pairing-based schemes ([clue 4](#clue-4)), why Let's Encrypt and Mozilla raise RSA sizes ([clues 6](#clue-6) and [7](#clue-7)), and Cloudflare's chief executive saying to assume RSA is affected ([clue 8](#clue-8)).

**What doesn't fit.** Nobody has acted against RSA-2048 the way Chrome acted against P-256. The NSA still accepts RSA-2048 for legacy roots, and Chrome said nothing about RSA at all ([clues 4](#clue-4) and [5](#clue-5)). If RSA-2048 had fallen as far as P-256 seems to have, that would be strange.

**Assumptions and caveats.** This could be true alongside A, and that combination would fit every clue. As the main discovery it fits less well.

### C. A cheaper quantum attack (5%)

**The idea.** An AI-found improvement to Shor's algorithm that cuts the size of the quantum computer needed.

**Why it fits.** It would explain "move to post-quantum cryptography" ([clue 2](#clue-2)) and "not immediate" ([clue 3](#clue-3)), since no such machine exists.

**What doesn't fit.** Mozilla understands the advance to be classical ([clue 6](#clue-6)). A quantum attack would not make P-384 much safer than P-256, so it can't explain the stopgap ([clue 4](#clue-4)). And the NSA describes the discoveries as an addition to the quantum concern, not part of it ([source](sources.md#nsa-press)).

### D. A trend, not a single break (10%)

**The idea.** AI models have produced a run of results, each modest, and the agencies decided to act before one of them matters. The list of algorithms is simply the NSA's long-standing one.

**Why it fits.** It explains the vague wording, "not immediate" ([clue 3](#clue-3)), and the UK leaving its dates alone ([clue 9](#clue-9)).

**What doesn't fit.** Chrome would not force the replacement of over a quarter of new certificates on 100 days' notice as a precaution ([clue 5](#clue-5)). Mozilla's "substantial advance" ([clue 6](#clue-6)) and Cloudflare's "big deal" ([clue 8](#clue-8)) don't fit either.

### E. Something we haven't thought of (10%)

The companies know what they found, and we are reasoning from press releases. This share is our measure of how far that can take us.

## Clue by clue

How well each explanation fits each clue: A is a faster attack on 256-bit curves, B faster factoring, C a cheaper quantum attack and D a trend without a single break. ✓ fits, ✗ goes against it, · says nothing either way.

<div class="cs-clues" markdown="1">

| Clue | A | B | C | D |
| --- | :-: | :-: | :-: | :-: |
| [1. AI work, plural](#clue-1) | ✓ | ✓ | ✓ | ✓ |
| [2. Cure is post-quantum](#clue-2) | ✓ | ✓ | ✓ | ✓ |
| [3. Not immediate or widespread](#clue-3) | ✓ | ✓ | ✓ | ✓ |
| [4. P-384 kept, smaller curves out](#clue-4) | ✓ | · | ✗ | ✓ |
| [5. Chrome's 100-day deadline](#clue-5) | ✓ | ✗ | ✗ | ✗ |
| [6. Mozilla: classical advance](#clue-6) | ✓ | ✓ | ✗ | ✗ |
| [7. Let's Encrypt's new defaults](#clue-7) | ✓ | ✓ | · | · |
| [8. Cloudflare: "a big deal"](#clue-8) | · | ✓ | ✓ | ✗ |
| [9. UK dates unchanged](#clue-9) | ✓ | ✓ | ✓ | ✓ |
| [10. October precursor](#clue-10) | ✓ | · | · | · |
| [11. Decades without progress on curves](#clue-11) | ✗ | · | · | · |

</div>

## What would change our view

- **A published attack, or a statement naming the algorithm.** This would settle it.
- **Chrome or Mozilla acting against RSA-2048** in the same way as against P-256. That would raise B.
- **Guidance that drops P-384**, which would count against A and for C or something wider.
- **Silence until 15 March 2027, with Chrome's deadline kept.** That would mean the browser makers remain convinced, whatever the details.

## What to do meanwhile

None of this changes the plan, which works for every explanation above.

- **Turn on hybrid post-quantum key exchange** (X25519MLKEM768) wherever it is a setting. It protects traffic recorded today against every candidate here ([the plan](plan.md)).
- **Check whether your certificates chain to a P-256 authority** before 15 March 2027, and replace them if so ([source](sources.md#chrome-p256)).
- **Move long-lived signing keys off 256-bit curves**, to P-384 or RSA-3072 as a stopgap and to ML-DSA where you can.
- **Holding cryptocurrency?** Bitcoin and Ethereum use a 256-bit curve. [Our blockchain guide](../pq-blockchain/threats.md) explains what this means for coins, and why nothing has been taken.

**Check yourself:** you should now be able to explain why a classical attack is cured by post-quantum cryptography, why Anthropic's paper is a separate result, and which clues point to the 256-bit curves.

*Reasoning by Café Security Research, 5 December 2026. The likelihoods are opinion; the clues are facts, each with its source.*
