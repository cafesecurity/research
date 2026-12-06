---
title: "What did the AI labs find? Reading the December 2026 announcements"
description: "The NSA, the White House, nine technology companies, the NCSC, Anthropic and OpenAI, Chrome and Mozilla all spoke in the first week of December 2026. What each said, four common confusions, fifteen observations, and our reasoned estimate of what was found, with assumptions, caveats and likelihoods."
---

# What did the AI labs find?

!!! abstract "Key takeaways"
    - Researchers at Anthropic and OpenAI separately found weaknesses in some cryptography in use today and told the US government. The labs say the weaknesses lie in the mathematics, but nobody has said publicly which algorithms they affect.
    - Anthropic's lattice paper is a separate result, as the labs now confirm, and it does not threaten the new standards.
    - The public evidence points most strongly to a classical attack on 256-bit elliptic curves that is costly but within a state's reach. That is our inference, not a confirmed fact.
    - What to do doesn't depend on the answer: turn on hybrid post-quantum key exchange now, and move long-lived keys off 256-bit curves.

Between 30 November and 5 December 2026 more than a dozen organisations said something about cryptography. By the end of the week we knew who had found the weaknesses, but still not what they are. This page sets out who said what, clears up four common confusions, and then reasons from the public evidence: it lists fifteen observations and asks which explanations are consistent with them. That last part is our reasoning, labelled as such, and it will be wrong in places. We will update it when the facts come out.

## Who said what

<ol class="cs-tl">
<li><span class="cs-tl-when">October</span><div class="cs-tl-body"><p>AI labs publish results that claim to refute a long-standing conjecture about how hard certain problems are (the Exponential Time Hypothesis). Researchers build on them to give the first subexponential algorithms for elliptic-curve discrete logarithms, with gains only at sizes far beyond real keys.</p><p class="cs-tl-why"><a href="sources.md#bochum-ecdl">Sources</a></p></div></li>
<li><span class="cs-tl-when">21 November</span><div class="cs-tl-body"><p><strong>Chrome</strong> merges a change that stops it relying on a single P-256 key to sign its own configuration updates, moving to a hybrid with post-quantum ML-DSA. Google gives no reason; it is reported on 4 December.</p><p class="cs-tl-why"><a href="sources.md#chrome-seedkey">Source (secondary)</a></p></div></li>
<li><span class="cs-tl-when">30 November</span><div class="cs-tl-body"><p><strong>Anthropic</strong> publishes four papers on lattices, the mathematics under ML-KEM and ML-DSA, found by one of its models. The main result is a quantum attack that only helps at sizes far beyond the standards.</p><p class="cs-tl-why"><a href="sources.md#anthropic-lattice">Source</a></p></div></li>
<li><span class="cs-tl-when">1 December</span><div class="cs-tl-body"><p>The <strong>NCSC</strong> says Anthropic's work does not threaten ML-KEM or ML-DSA, and that its advice is unchanged.</p><p class="cs-tl-why"><a href="sources.md#ncsc-cto">Source</a></p></div></li>
<li><span class="cs-tl-when">2 December</span><div class="cs-tl-body"><p>The <strong>NSA</strong> tells owners of national security systems to speed up their move to post-quantum cryptography immediately, because AI labs have disclosed discoveries that affect some cryptography in use. A <strong>joint statement</strong> from the White House cyber office, the NSA and CISA says those advances are not an immediate and widespread threat. <strong>Eight technology companies</strong>, nine on a later copy of the statement, back the move. The <strong>NCSC</strong> keeps its 2031 milestone.</p><p class="cs-tl-why">Sources: <a href="sources.md#nsa-press">NSA</a>, <a href="sources.md#us-joint">joint statement</a>, <a href="sources.md#industry-joint">companies</a>, <a href="sources.md#ncsc-statement">NCSC</a></p></div></li>
<li><span class="cs-tl-when">3 December</span><div class="cs-tl-body"><p><strong>Chrome</strong> says it will stop trusting certificate authorities with 256-bit curve keys (P-256) from 15 March 2027. <strong>Mozilla</strong> ranks the 384-bit curve first where post-quantum key exchange isn't available, and <strong>Let's Encrypt</strong> recommends 384-bit keys by default. Cloudflare's chief executive says the matter is serious and, as reported, to assume RSA and elliptic curves are affected.</p><p class="cs-tl-why">Sources: <a href="sources.md#chrome-p256">Chrome</a>, <a href="sources.md#mozilla-pq">Mozilla</a>, <a href="sources.md#letsencrypt-dec">Let's Encrypt</a>, <a href="sources.md#prince-3dec">Cloudflare (secondary)</a></p></div></li>
<li><span class="cs-tl-when">3 December</span><div class="cs-tl-body"><p>The <strong>NCSC</strong>'s chief technology officer tells journalists the discovery is new and valid, affects algorithms in use and is separate from Anthropic's papers. <strong>NIST</strong> says it remains confident in its post-quantum standards and will re-evaluate how long quantum-vulnerable algorithms stay adequate.</p><p class="cs-tl-why">Sources: <a href="sources.md#ncsc-3dec">NCSC (secondary)</a>, <a href="sources.md#nist-3dec">NIST</a></p></div></li>
<li><span class="cs-tl-when">3–4 December</span><div class="cs-tl-body"><p><strong>Bruce Schneier</strong> adds an undated note to his blog post of 3 December: a reliable source has told him that P-256 was broken. He says he doesn't know the details, and that cryptographers mean something narrower by "broken" than most people do.</p><p class="cs-tl-why"><a href="sources.md#schneier-3dec">Source</a></p></div></li>
<li><span class="cs-tl-when">4 December</span><div class="cs-tl-body"><p>Cryptographers, Alfred Menezes among them, publish readings of the advisory. Menezes calls his own speculation.</p><p class="cs-tl-why"><a href="../pq-blockchain/sources.md#menezes-4dec">Source</a></p></div></li>
<li><span class="cs-tl-when">5 December</span><div class="cs-tl-body"><p><strong>Anthropic and OpenAI</strong> say in a joint statement that their researchers, testing unreleased models, separately found weaknesses in some of the cryptography that protects the internet. The weaknesses are in the underlying mathematics, do not affect NIST's post-quantum standards, and are unrelated to Anthropic's lattice papers. The labs are withholding their methods, and are moving their own systems to post-quantum cryptography in the first half of 2027.</p><p class="cs-tl-why"><a href="sources.md#labs-5dec">Source</a></p></div></li>
</ol>

## Four confusions

Numbers such as [observation 4](#obs-4) point to the numbered observations in the next section. Hover over one, or tap it, to see the evidence.

### 1. A classical attack with a post-quantum remedy

The evidence suggests the discoveries are attacks that run on classical computers, the ordinary kind in use today, not quantum ones ([observations 4](#obs-4) and [6](#obs-6)), yet the advice is to move to post-quantum cryptography ([observation 2](#obs-2)). That looks odd until you ask what the new algorithms are built on, rather than what they are named after. RSA, Diffie-Hellman and elliptic curves all rest on two closely related problems, factoring and discrete logarithms. Shor's algorithm, run on a large quantum computer, would solve both, and, if our reading of the evidence is right, an attack on classical computers has now weakened one of them. ML-KEM and ML-DSA rest on lattice problems, which an attack on discrete logarithms is not known to help with. Post-quantum cryptography is therefore the only standardised way off that family of problems, whatever is attacking it. The labs say as much: the new standards rest on different mathematics that does not share the weaknesses they found ([observation 12](#obs-12)). Bigger curves and longer RSA keys buy time, and the NSA accepts them as a stopgap ([observation 4](#obs-4)), but they stay on the same mathematics and still fall to a quantum computer. The US and UK governments already had post-quantum plans with dates ([where things stand](status.md)), and moving once, to the new standards, costs less than moving twice. Lattice-based cryptography has had less scrutiny than the older algorithms, which is why the advice is hybrid key exchange, in which an attacker has to break both the old algorithm and the new one ([the plan](plan.md)).

### 2. Anthropic's paper is a separate result

Anthropic's result is a quantum attack on lattices, the basis of the new standards, and in the NCSC's words it needs resources far beyond any realistic computer ([source](sources.md#ncsc-cto)). The discoveries the NSA describes affect cryptography in use today, and its remedy is to move to those same lattice standards ([observation 2](#obs-2)). Those discoveries therefore concern the old algorithms, not the new ones. On 3 December the NCSC's chief technology officer said as much: the discovery is new and valid, concerns algorithms in use, and is not in the same ballpark as Anthropic's papers ([observation 14](#obs-14)). On 5 December the labs confirmed it: the weaknesses they found are unrelated to Anthropic's lattice papers and do not affect NIST's post-quantum standards ([observation 12](#obs-12)). The two are linked only by timing, and by what they show AI models can now do in mathematics.

### 3. "Move immediately" and "not an immediate threat" are both true

The joint statement says the advances do not present "an immediate and widespread threat" ([observation 3](#obs-3)), and the labs say the weaknesses are not an immediate threat to the public ([observation 12](#obs-12)). The NSA's own release calls the discoveries, together with the quantum concern, a "significant threat" ([source](sources.md#nsa-press)). The two are consistent if an attack is real but costly: beyond criminals working at scale, and within reach of a well-funded state choosing its targets. Mozilla, which was not told the details, works on that assumption ([observation 6](#obs-6)). Moving takes years, so the time to start is before the threat is immediate.

### 4. The US and the UK are not disagreeing

The NSA wrote for national security systems, whose secrets must stay secret for decades. The NCSC wrote for UK organisations in general: those with high-value data or critical systems should finish their highest-priority work by 1 January 2031, and most should take a measured approach ([observation 9](#obs-9)). Both point the same way; they differ in how fast, because their readers differ.

## The observations

Any explanation must be consistent with the following observations. Each gives a short verbatim quotation where the source has one, and says whether we read the source in the original (primary) or only in a report of it (secondary).

<!--pqc:clues-->

## Five explanations, and how well each fits

The likelihoods are our own judgement, to the nearest five per cent. They say how much weight we put on each explanation being the main one. More than one may be true: the NSA speaks of discoveries in the plural, and the labs say their researchers found weaknesses separately ([observation 12](#obs-12)).

We reached them by informal Bayesian reasoning, without a calculation. We started from how surprising each explanation would be before December: a practical attack on well-chosen curves would be a historic result, so A starts low. We then asked how much more likely each observation is under one explanation than under the others; the [table below](#how-each-explanation-fits-each-observation) records the direction of each judgement. The observations are not independent, because several organisations may be reacting to the same briefing, so we count agreement between them as one strong observation, not four. Precise numbers would claim more than the evidence supports, hence the rounding.

*Revised on 6 December 2026: A from 60% to 70%, B from 15% to 10%, D from 10% to 5%. The labs' statement places the weaknesses in the mathematics of cryptography in use, found separately at two labs, which counts against a mere trend, as does the NCSC calling the discovery new and valid ([observations 12](#obs-12) and [14](#obs-14)). Schneier's source names P-256 and says other things are safe for now ([observation 13](#obs-13)); it is second-hand and may share a source with the browser makers, so we give it limited weight.*

*Revised on 5 December 2026: A from 50% to 60%, D and E from 15% to 10% each. Chrome's 100-day deadline ([observation 5](#obs-5)) counts heavily against a mere trend, and the consistent pattern of dropping 256-bit curves while keeping the 384-bit one leaves fewer unlisted explanations.*

<figure class="cs-chart" id="chart-candidates"><figcaption><strong>Our estimate of what the AI labs found</strong><span>Café Security Research's judgement as of 6 December 2026, not a measurement.</span></figcaption>
<ul class="cs-hbars cs-hbars-wide">
<li><span class="cs-hbar-name">A. Faster attack on 256-bit curves</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:100%"></span></span><span class="cs-hbar-val">70%</span></li>
<li><span class="cs-hbar-name">B. Faster factoring or finite-field logs</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:14.3%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">E. Something not listed here</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:14.3%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">D. A trend, not a break</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:7.1%"></span></span><span class="cs-hbar-val">5%</span></li>
<li><span class="cs-hbar-name">C. A cheaper quantum attack</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:7.1%"></span></span><span class="cs-hbar-val">5%</span></li>
</ul>
</figure>

### A. A faster classical attack on 256-bit elliptic curves (70%)

**The idea.** The best published way to recover a private key from a public key on a well-chosen curve takes about the square root of the number of points on the curve: about 2^128 steps for a 256-bit curve, far beyond any computer. Suppose a new method, found with the help of AI, brought that to about the cube root. A 256-bit curve would then take about 2^85 steps, which Alfred Menezes, who worked through this arithmetic on 4 December, calls feasible but barely ([source](../pq-blockchain/sources.md#menezes-4dec)). We take that to mean a state willing to spend heavily on one key. A 384-bit curve would still take about 2^128 steps. The cube root is his example; any similar gain gives the same picture.

**Why it fits.**

- It explains why the NSA, Chrome, Mozilla and Let's Encrypt all move away from the 256-bit curves and towards the 384-bit one (observations [4](#obs-4) to [7](#obs-7)).
- It explains "real but not widespread" ([observation 3](#obs-3)): each key would cost a fortune to break, so only chosen targets are at risk.
- It explains why Chrome moves certificate-authority keys first and leaves websites' keys for later ([observation 5](#obs-5)). Breaking one authority's key would let an attacker impersonate any website, for as long as the authority is trusted. Breaking one website's key lets them impersonate that one site. If each key costs a fortune to break, the authorities' keys are the ones worth the cost. That reading of Chrome's priorities is ours.
- It fits the labs' description of weaknesses in the underlying mathematics that have always existed ([observation 12](#obs-12)), and Schneier's report that P-256 was broken while other things are safe for now ([observation 13](#obs-13)). His source is unnamed and may have heard the same briefing as the browser makers, so we count it with them, not as independent confirmation.
- Chrome stopped relying on P-256 alone to sign its own updates on 21 November, eleven days before the NSA spoke ([observation 15](#obs-15)). Google hasn't said why, and the new scheme keeps P-256 alongside ML-DSA, so we treat this as a faint pointer, not evidence of a break.
- It fits Mozilla's "classical" ([observation 6](#obs-6)) and the October precursor ([observation 10](#obs-10)): public preprints already claim that the square-root barrier can be beaten in principle.
- The same arithmetic would cover P-256, X25519, Ed25519 and Bitcoin's secp256k1, which are all about 256 bits. That is consistent with Mozilla ranking X25519 below P-384 along with P-256.

**What doesn't fit.** It does not explain the hints about RSA (observations [6](#obs-6) to [8](#obs-8)). Those may reflect caution, or a second discovery.

**Assumptions and caveats.** Any attack faster than the square root must exploit how a curve's points are written down, because an attacker who treats the group as a black box provably can't do better ([source](sources.md#shoup-1997)). After decades of searching, nobody had found such a way for well-chosen curves over prime fields ([observation 11](#obs-11)), and the October results help only at sizes far beyond real keys ([observation 10](#obs-10)). That is the strongest argument against this explanation, and the reason we stop at 70%. There is also a mundane reading of the NSA's list: the agency has kept 256-bit curves out of its own systems since 2016 ([source](sources.md#cnsa-faq)). That reading would not explain Chrome's deadline or Mozilla's words.

### B. A faster attack on factoring and finite-field logarithms (10%)

**The idea.** RSA, classic Diffie-Hellman and the pairing-based schemes all rest on problems attacked with the same family of methods, the number field sieve. An improvement there would weaken all three at once.

**Why it fits.** It explains why the NSA names old Diffie-Hellman groups and pairing-based schemes ([observation 4](#obs-4)), why Let's Encrypt raises its RSA default and Mozilla is considering larger RSA keys ([observations 6](#obs-6) and [7](#obs-7)), and Cloudflare's chief executive saying to assume RSA is affected ([observation 8](#obs-8)).

**What doesn't fit.** Nobody has acted against RSA-2048 the way Chrome acted against P-256. The NSA still accepts RSA-2048 for legacy roots, and Chrome said nothing about RSA at all ([observations 4](#obs-4) and [5](#obs-5)). If RSA-2048 were in comparable trouble, that restraint would be hard to explain. Schneier's source says other things are safe for now ([observation 13](#obs-13)).

**Assumptions and caveats.** This could be true alongside A, and that combination would be consistent with every observation; the labs' separate findings leave room for two discoveries ([observation 12](#obs-12)). As the main discovery it fits less well.

### C. A cheaper quantum attack (5%)

**The idea.** An AI-found improvement to Shor's algorithm that cuts the size of the quantum computer needed.

**Why it fits.** It would explain "move to post-quantum cryptography" ([observation 2](#obs-2)) and "not immediate" ([observation 3](#obs-3)), since no quantum computer of the size needed is publicly known.

**What doesn't fit.** Mozilla understands the advance to be classical ([observation 6](#obs-6)). Against a quantum computer P-384 is little safer than P-256, so this explanation can't account for the stopgap ([observation 4](#obs-4)). And the NSA describes the discoveries as adding to the quantum concern, not as part of it ([source](sources.md#nsa-press)). The labs' statement does not mention quantum computers ([observation 12](#obs-12)).

### D. A trend, not a single break (5%)

**The idea.** AI models have produced a run of results, each modest, and the agencies decided to act before one of them proves serious. The list of algorithms is simply the NSA's long-standing one.

**Why it fits.** It explains the vague wording, "not immediate" ([observation 3](#obs-3)), and the UK leaving its dates alone ([observation 9](#obs-9)).

**What doesn't fit.** Chrome would not force the replacement of over a quarter of new certificates on 100 days' notice as a precaution ([observation 5](#obs-5)). Mozilla's "substantial advance" ([observation 6](#obs-6)) and Cloudflare's "big deal" ([observation 8](#obs-8)) don't fit either, and the labs describe specific weaknesses, found separately at each of them, which the NCSC calls new and valid ([observations 12](#obs-12) and [14](#obs-14)).

### E. Something we haven't thought of (10%)

The labs know what they found and are not publishing their methods ([observation 12](#obs-12)); we are reasoning from public statements. This share reflects how far such reasoning can go.

## How each explanation fits each observation

How well each explanation fits each observation: A is a faster attack on 256-bit curves, B faster factoring, C a cheaper quantum attack and D a trend without a single break. ✓ fits, ✗ goes against it, · says nothing either way.

<div class="cs-clues" markdown="1">

| Observation | A | B | C | D |
| --- | :-: | :-: | :-: | :-: |
| [1. AI work, plural](#obs-1) | ✓ | ✓ | ✓ | ✓ |
| [2. Remedy is post-quantum](#obs-2) | ✓ | ✓ | ✓ | ✓ |
| [3. Not "immediate and widespread"](#obs-3) | ✓ | ✓ | ✓ | ✓ |
| [4. P-384 kept, smaller curves out](#obs-4) | ✓ | · | ✗ | ✓ |
| [5. Chrome's 100-day deadline](#obs-5) | ✓ | ✗ | ✗ | ✗ |
| [6. Mozilla: classical advance](#obs-6) | ✓ | ✓ | ✗ | ✗ |
| [7. Let's Encrypt's new defaults](#obs-7) | ✓ | ✓ | · | · |
| [8. Cloudflare: "a big deal"](#obs-8) | · | ✓ | ✓ | ✗ |
| [9. UK dates unchanged](#obs-9) | ✓ | ✓ | ✓ | ✓ |
| [10. October precursor](#obs-10) | ✓ | · | · | · |
| [11. Decades without progress on curves](#obs-11) | ✗ | · | · | · |
| [12. The labs: weaknesses in the mathematics](#obs-12) | ✓ | ✓ | · | ✗ |
| [13. Schneier's source: P-256 broken](#obs-13) | ✓ | ✗ | ✗ | ✗ |
| [14. UK: new, valid, separate](#obs-14) | ✓ | ✓ | · | ✗ |
| [15. Chrome's own P-256 key, 21 November](#obs-15) | ✓ | · | · | · |

</div>

## What would change our view

- **A published attack, or a statement naming the algorithm.** This would settle it. The labs' statement of 5 December names who found the weaknesses, not which algorithms they affect.
- **A named source confirming Schneier's report.** That would raise A further; a denial would lower it.
- **Chrome or Mozilla acting against RSA-2048** as Chrome has against P-256. That would raise B.
- **Guidance that drops P-384.** That would count against A, and for C or something wider.
- **Silence until 15 March 2027, with Chrome's deadline kept.** That would mean the browser makers remain convinced, whatever the details.

## What to do meanwhile

None of this changes the plan, which works for every explanation above.

- **Turn on hybrid post-quantum key exchange** (X25519MLKEM768) wherever it is a setting. It protects traffic recorded today under each of explanations A to D, provided ML-KEM holds ([the plan](plan.md)).
- **Check whether your certificates chain to a P-256 authority** before 15 March 2027, and if so replace them with certificates from an authority whose key is not on P-256 ([source](sources.md#chrome-p256)).
- **Move long-lived signing keys off 256-bit curves**, to P-384 or RSA-3072 as a stopgap and to ML-DSA where you can.
- **If you hold cryptocurrency,** note that Bitcoin and Ethereum sign with a 256-bit curve. [Our blockchain guide](../pq-blockchain/threats.md) explains what this means for coins. Nobody is publicly known to have taken funds this way.

**Check yourself:** you should now be able to explain why post-quantum cryptography is the remedy for a classical attack, why Anthropic's paper is a separate result, and which observations point to the 256-bit curves.

*Reasoning by Café Security Research, first published 5 December 2026 and last revised 6 December 2026. The likelihoods are our opinion; each observation reports what its source says.*
