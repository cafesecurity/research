---
title: "What did the AI labs find? Reading the December 2026 announcements"
description: "The NSA, the White House, nine technology companies, the NCSC, Anthropic and OpenAI, Chrome, Edge and Mozilla all spoke in the first week of December 2026. What each said, four common confusions, sixteen observations, and our reasoned estimate of what was found, with assumptions, caveats and likelihoods."
---

# What did the AI labs find?

!!! abstract "Key takeaways"
    - Researchers at Anthropic and OpenAI separately found weaknesses in some cryptography in use today and told the US government. The labs say the weaknesses lie in the mathematics, but nobody has said publicly which algorithms they affect.
    - Anthropic's lattice paper is a separate result, as the labs now confirm, and it does not threaten the new standards.
    - The public evidence points most strongly to a classical attack on 256-bit elliptic curves that is costly but within a state's reach. Many well-placed people say they have heard as much, but no one has said it on the record. That is our inference, not a confirmed fact.
    - What to do doesn't depend on the answer: turn on hybrid post-quantum key exchange now, and move long-lived keys off 256-bit curves.

!!! info "What changed on 16 and 17 December"
    - A classical algorithm for the elliptic-curve discrete logarithm with a sub-exponential rate, L[1/2], is now public, posted on 16 December by Kaiyi Zhang of Tsinghua University and written mostly by OpenAI Codex. Part of it is machine-checked in Lean 4, and it rests on nothing from the AI labs' October results[16](#obs-16){.cs-obs aria-label="Observation 16"}.
    - It is not an attack on any curve in use. Its author says neither bound predicts a practical crossover, Tim Ruffing's instantiation of the proof's own bounds needs more than 2^2000 steps at 256 bits, and the point where it beats Pollard's rho is above 20,000 bits{src:ruffing-16dec}. No human has yet checked the proof, by the author's own account.
    - Matt Corallo, a Bitcoin Core developer, sees no sign that it relates to what the labs found{src:theblock-16dec}. Nor do we: it answers observation [11](#obs-11){.cs-obs aria-label="Observation 11"}, that the square-root barrier had never been beaten for well-chosen curves, and it leaves the question of this page open. Our estimate is unchanged.

    This page considers evidence published up to 17 December 2026.

!!! info "What changed on 6 and 7 December"
    - Microsoft says Windows will remove trust in P-256 root certificates on 23 February 2027, and Edge will stop trusting P-256 certificate authorities on 15 March 2027. Edge's announcement cites the NSA's advisory, so we count Microsoft with Chrome[5](#obs-5){.cs-obs aria-label="Observation 5"}.
    - A podcast recorded on 1 December adds Justin Drake's account of the rumours before Anthropic's lattice papers, and his view on which curves are most exposed ([explanations A](#explanation-a) and [D](#explanation-d)). Our estimate is unchanged.
    - Anthropic and OpenAI say their researchers found the weaknesses separately, in the mathematics itself, and that NIST's post-quantum standards are unaffected[12](#obs-12){.cs-obs aria-label="Observation 12"}.
    - The UK's NCSC calls the discovery new and valid, and separate from Anthropic's papers[14](#obs-14){.cs-obs aria-label="Observation 14"}.
    - Several well-placed people say they have heard of a classical attack on elliptic curves. None of it is on the record[13](#obs-13){.cs-obs aria-label="Observation 13"}.
    - We now put 70% on a faster attack on 256-bit curves, up from 60% ([our estimate](#explanations)).

Between 30 November and 5 December 2026 more than a dozen organisations said something about cryptography. By the end of the week we knew who had found the weaknesses, but still not what they are. This page sets out who said what, clears up four common confusions, and then reasons from the public evidence: it lists sixteen observations and asks which explanations are consistent with them. That last part is our reasoning, labelled as such, and it will be wrong in places. We will update it when the facts come out.

This page is the companion to [our ten-minute video on the same evidence](https://youtu.be/eWTUqyXaGKI), which walks through it in the order it appeared and gives our verdict in words; the percentages are here.

## What to do now

None of this changes the plan, which works whichever explanation below turns out to be right.

- **Turn on hybrid post-quantum key exchange** (X25519MLKEM768) wherever it is a setting. It protects traffic recorded today under each of [explanations A to D](#explanations), provided ML-KEM holds ([the plan](plan.md)).
- **Check whether your certificates chain to a P-256 authority**, and if so replace them with certificates from an authority whose key is not on P-256. Windows stops trusting P-256 root certificates on 23 February 2027{src:ms-trp-p256}, and Chrome and Edge stop trusting any P-256 certificate authority, root or intermediate, on 15 March{src:chrome-p256}{src:edge-p256}, so plan for the earlier date.
- **Move long-lived signing keys off 256-bit curves**, to P-384 or RSA-3072 as a stopgap and to ML-DSA where you can.
- **If you hold cryptocurrency,** note that Bitcoin and Ethereum sign with a 256-bit curve. [Our blockchain guide](../pq-blockchain/threats.md) explains what this means for coins. Nobody is publicly known to have taken funds this way.

## Is it broken?

Cryptographers call an algorithm broken when someone finds an attack cheaper than its design promised, even if the attack is still far too costly to use. That is the sense Bruce Schneier warns about{src:schneier-3dec}. Below, "weakened" means broken in that sense, and "readable" means someone can actually recover keys or read traffic. The status column keeps what is on the record apart from our view.

<div class="cs-claims" markdown="1">

| Claim | What it rests on | Status |
|---|---|---|
| 256-bit elliptic curves (P-256, X25519, Bitcoin's secp256k1) are weakened | The NSA phases them out; Chrome and Edge will distrust P-256 authorities; several people relay a classical attack[4](#obs-4){.cs-obs aria-label="Observation 4"}[5](#obs-5){.cs-obs aria-label="Observation 5"}[13](#obs-13){.cs-obs aria-label="Observation 13"} | **On the record:** no official body names an algorithm. **Our view:** likely, at a cost only a state could meet ([explanation A](#explanation-a)) |
| RSA-2048 is broken | Cloudflare's chief executive said to assume RSA is affected, and in a deleted reply wrote that "there are things worse than that", which could be read either way[8](#obs-8){.cs-obs aria-label="Observation 8"} | **On the record:** no. Rob Joyce, a former NSA cybersecurity director, says "There is no break of RSA"{src:joyce-3dec}. **Our view:** unlikely to be the main discovery ([explanation B](#explanation-b)) |
| The new post-quantum standards are broken | Anthropic's lattice paper[12](#obs-12){.cs-obs aria-label="Observation 12"} | **On the record:** no. NIST, the NCSC and the labs all say ML-KEM and ML-DSA are unaffected. **Our view:** not broken |
| Encrypted traffic can be read today | Nothing published | **On the record:** no. The US agencies and the labs say there is no immediate threat[3](#obs-3){.cs-obs aria-label="Observation 3"}[12](#obs-12){.cs-obs aria-label="Observation 12"}. **Our view:** not for almost everyone; a state might target a few high-value keys |

</div>

## Who said what

<ol class="cs-tl">
<li><span class="cs-tl-when">October</span><div class="cs-tl-body"><p>AI labs publish results that claim to refute a long-standing conjecture about how hard certain problems are (the Exponential Time Hypothesis). Researchers build on them to give the first subexponential algorithms for elliptic-curve discrete logarithms, with gains only at sizes far beyond real keys.</p><p class="cs-tl-why">Source{src:bochum-ecdl}</p></div></li>
<li><span class="cs-tl-when">21 November</span><div class="cs-tl-body"><p><strong>Chrome</strong> merges a change that stops it relying on a single P-256 key to sign its own configuration updates, moving to a hybrid with post-quantum ML-DSA. Google gives no reason; it is reported on 4 December.</p><p class="cs-tl-why">Source, secondary{src:chrome-seedkey}</p></div></li>
<li><span class="cs-tl-when">16–29 November</span><div class="cs-tl-body"><p><strong>Anthropic</strong> shares lattice results with several members of an independent group of cryptographers, the Cryptography Incident Review Group. According to Justin Drake, publication planned for 25 November slips past the US Thanksgiving holiday, and rumours that claimed far more than was found spread over the weekend before it.</p><p class="cs-tl-why">Sources: review group{src:cirg-1}, Drake{src:zk-419}</p></div></li>
<li><span class="cs-tl-when">30 November</span><div class="cs-tl-body"><p><strong>Anthropic</strong> publishes four papers on lattices, the mathematics under ML-KEM and ML-DSA, found by one of its models. The main result is a quantum attack that only helps at sizes far beyond the standards. The <strong>review group</strong> says it is far from compromising them and advises continuing the move to post-quantum cryptography.</p><p class="cs-tl-why">Sources: Anthropic{src:anthropic-lattice}, review group{src:cirg-1}</p></div></li>
<li><span class="cs-tl-when">1 December</span><div class="cs-tl-body"><p>The <strong>NCSC</strong> says Anthropic's work does not threaten ML-KEM or ML-DSA, and that its advice is unchanged. On a podcast recorded that day, <strong>Justin Drake</strong> says the curves used by blockchains carry more algebraic structure than P-256, so they could fall where P-256 does not.</p><p class="cs-tl-why">Sources: NCSC{src:ncsc-cto}, Drake{src:zk-419}</p></div></li>
<li><span class="cs-tl-when">2 December</span><div class="cs-tl-body"><p>The <strong>NSA</strong> tells owners of national security systems to speed up their move to post-quantum cryptography immediately, because AI labs have disclosed discoveries that affect some cryptography in use. A <strong>joint statement</strong> from the White House cyber office, the NSA and CISA says those advances are not an immediate and widespread threat. <strong>Eight technology companies</strong>, nine on a later copy of the statement, back the move. The <strong>NCSC</strong> keeps its 2031 milestone.</p><p class="cs-tl-why">Sources: NSA{src:nsa-press}, joint statement{src:us-joint}, companies{src:industry-joint}, NCSC{src:ncsc-statement}</p></div></li>
<li><span class="cs-tl-when">3 December</span><div class="cs-tl-body"><p><strong>Chrome</strong> says it will stop trusting certificate authorities with 256-bit curve keys (P-256) from 15 March 2027. <strong>Mozilla</strong> ranks the 384-bit curve first where post-quantum key exchange isn't available, and <strong>Let's Encrypt</strong> recommends 384-bit keys by default. Cloudflare's chief executive says the matter is serious and, as reported, to assume RSA and elliptic curves are affected.</p><p class="cs-tl-why">Sources: Chrome{src:chrome-p256}, Mozilla{src:mozilla-pq}, Let's Encrypt{src:letsencrypt-dec}, Cloudflare (secondary){src:prince-3dec}</p></div></li>
<li><span class="cs-tl-when">3 December</span><div class="cs-tl-body"><p>The <strong>NCSC</strong>'s chief technology officer tells journalists the discovery is new and valid, affects algorithms in use and is separate from Anthropic's papers. <strong>NIST</strong> says it remains confident in its post-quantum standards and will re-evaluate how long quantum-vulnerable algorithms stay adequate.</p><p class="cs-tl-why">Sources: NCSC (secondary){src:ncsc-3dec}, NIST{src:nist-3dec}</p></div></li>
<li><span class="cs-tl-when">3–4 December</span><div class="cs-tl-body"><p>Reports of a classical attack on elliptic curves spread. <strong>Justin Drake</strong> of the Ethereum Foundation states that one has been found; <strong>Ian Miers</strong> says AI results have changed cryptographers' estimates; <strong>Bruce Schneier</strong> adds an undated note to his post of 3 December saying a reliable source told him P-256 was broken. None has seen the method. <strong>Rob Joyce</strong>, a former NSA cybersecurity director, says there is no break of RSA and elliptic curves are still solid.</p><p class="cs-tl-why">Sources: Drake{src:drake-3dec}, Miers (secondary){src:miers-3dec}, Schneier{src:schneier-3dec}, Joyce (secondary){src:joyce-3dec}</p></div></li>
<li><span class="cs-tl-when">4 December</span><div class="cs-tl-body"><p><strong>Microsoft</strong> says Edge will also stop trusting P-256 certificate authorities by 15 March 2027, citing the NSA's advisory, and that Windows will remove trust in P-256 root certificates three weeks earlier, on 23 February. Cryptographers, Alfred Menezes among them, publish readings of the advisory. Menezes calls his own speculation.</p><p class="cs-tl-why">Sources: Microsoft Edge{src:edge-p256}, Microsoft Trusted Root Program{src:ms-trp-p256}, Menezes{src:menezes-4dec}</p></div></li>
<li><span class="cs-tl-when">5 December</span><div class="cs-tl-body"><p><strong>Anthropic and OpenAI</strong> say in a joint statement that their researchers, testing unreleased models, separately found weaknesses in some of the cryptography that protects the internet. The weaknesses are in the underlying mathematics, do not affect NIST's post-quantum standards, and are unrelated to Anthropic's lattice papers. The labs are withholding their methods, and are moving their own systems to post-quantum cryptography in the first half of 2027.</p><p class="cs-tl-why">Source{src:labs-5dec}</p></div></li>
<li><span class="cs-tl-when">15–16 December</span><div class="cs-tl-body"><p><strong>Kaiyi Zhang</strong> of Tsinghua University posts preprints, written mostly by OpenAI Codex, claiming the first classical algorithm for the general elliptic-curve discrete logarithm with a sub-exponential rate, L[1/2]. Part is proved in Lean 4; the explicit constant is not. The author says no human has yet checked the work and that neither bound predicts a practical crossover. <strong>Tim Ruffing</strong> puts the crossover with Pollard's rho above 20,000 bits, and <strong>Matt Corallo</strong> calls it a theoretical chink in the armour with no sign of a link to the labs' discoveries. <strong>Eigen Labs</strong> opens a challenge to fix the crossover size; no entry has a score.</p><p class="cs-tl-why">Sources: Zhang{src:zhang-ecdlp}, Ruffing{src:ruffing-16dec}, The Block (secondary){src:theblock-16dec}, Eigen Labs{src:eigen-ecdlp-challenge}</p></div></li>
</ol>

## Four confusions

Small numbered circles such as [4](#obs-4){.cs-obs aria-label="Observation 4"} point to the numbered observations in the next section. Hover over one, tab to it, or tap it to see the evidence.

### 1. A classical attack with a post-quantum remedy

The evidence suggests the discoveries are attacks that run on classical computers, the kind in use today, not quantum ones[4](#obs-4){.cs-obs aria-label="Observation 4"}[6](#obs-6){.cs-obs aria-label="Observation 6"}, yet the advice is to move to post-quantum cryptography[2](#obs-2){.cs-obs aria-label="Observation 2"}. That looks odd until you ask what the new algorithms are built on, rather than what they are named after. RSA, Diffie-Hellman and elliptic curves all rest on two closely related problems, factoring and discrete logarithms. Shor's algorithm, run on a large quantum computer, would solve both, and, if our reading of the evidence is right, an attack on classical computers has now weakened one of them. ML-KEM and ML-DSA rest on lattice problems, which an attack on discrete logarithms is not known to help with. Post-quantum cryptography is therefore the only standardised way off that family of problems, whatever is attacking it. The labs say as much: the new standards rest on different mathematics that does not share the weaknesses they found[12](#obs-12){.cs-obs aria-label="Observation 12"}. Bigger curves and longer RSA keys buy time, and the NSA accepts them as a stopgap[4](#obs-4){.cs-obs aria-label="Observation 4"}, but they stay on the same mathematics and still fall to a quantum computer. The US and UK governments already had post-quantum plans with dates ([where things stand](status.md)), and moving once, to the new standards, costs less than moving twice. Lattice-based cryptography has had less scrutiny than the older algorithms, which is why the advice is hybrid key exchange, in which an attacker has to break both the old algorithm and the new one ([the plan](plan.md)).

### 2. Anthropic's paper is a separate result

Anthropic's result is a quantum attack on lattices, the basis of the new standards, and in the NCSC's words it needs resources far beyond any realistic computer{src:ncsc-cto}. The discoveries the NSA describes affect cryptography in use today, and its remedy is to move to those same lattice standards[2](#obs-2){.cs-obs aria-label="Observation 2"}, so they must concern the old algorithms. The NCSC said so on 3 December[14](#obs-14){.cs-obs aria-label="Observation 14"} and the labs on 5 December[12](#obs-12){.cs-obs aria-label="Observation 12"}. The two are linked only by timing, and by what they show AI models can now do in mathematics.

### 3. "Move immediately" and "not an immediate threat" are both true

The joint statement says the advances do not present "an immediate and widespread threat"[3](#obs-3){.cs-obs aria-label="Observation 3"}, and the labs say the weaknesses are not an immediate threat to the public[12](#obs-12){.cs-obs aria-label="Observation 12"}. The NSA's own release calls the discoveries, together with the quantum concern, a "significant threat"{src:nsa-press}. The two are consistent if an attack is real but costly: beyond criminals working at scale, and within reach of a well-funded state choosing its targets. Mozilla, which was not told the details, works on that assumption[6](#obs-6){.cs-obs aria-label="Observation 6"}. Moving takes years, so the time to start is before the threat is immediate. Justin Drake adds a reason to hurry: openly available AI models trail the labs' unreleased ones, by about nine months on his estimate, so whatever a frontier model finds today, others may find within that time{src:zk-419}. The nine months is his forecast.

### 4. The US and the UK are not disagreeing

The NSA wrote for national security systems, whose secrets must stay secret for decades. The NCSC wrote for UK organisations in general: those with high-value data or critical systems should finish their highest-priority work by 1 January 2031, and most should take a measured approach[9](#obs-9){.cs-obs aria-label="Observation 9"}. Both point the same way; they differ in how fast, because their readers differ.

## The observations

Any explanation must be consistent with the following observations. Each gives a short verbatim quotation where the source has one, and says whether we read the source in the original (primary) or only in a report of it (secondary).

<p class="cs-kind-legend">Each also carries a tag for the kind of evidence it is: <span class="cs-clue-kind cs-kind-record">On the record</span> a government or one of the labs, speaking publicly; <span class="cs-clue-kind cs-kind-action">Action</span> something a company did; <span class="cs-clue-kind cs-kind-relayed">Relayed</span> people passing on what they heard or were briefed on; <span class="cs-clue-kind cs-kind-background">Background</span> the research record.</p>

<!--pqc:clues-->

## Five explanations, and how well each fits { #explanations }

The likelihoods are our own judgement, to the nearest five per cent. They say how much weight we put on each explanation being the main one. More than one may be true: the NSA speaks of discoveries in the plural, and the labs say their researchers found weaknesses separately[12](#obs-12){.cs-obs aria-label="Observation 12"}.

We reached them by informal Bayesian reasoning, without a calculation. We started from how surprising each explanation would be before December: a practical attack on well-chosen curves would be a historic result, so A starts low. We then asked how much more likely each observation is under one explanation than under the others; the [table below](#how-each-explanation-fits-each-observation) records the direction of each judgement. The observations are not independent, because several organisations may be reacting to the same briefing, so we count agreement between them as one strong observation, not four. Precise numbers would claim more than the evidence supports, hence the rounding.

??? note "How our estimate has changed: A at 50%, then 60%, now 70%"
    Revised on 6 December 2026: A from 60% to 70%, B from 15% to 10%, D from 10% to 5%. The labs' statement places the weaknesses in the mathematics of cryptography in use, found separately at two labs, which counts against a mere trend, as does the NCSC calling the discovery new and valid[12](#obs-12){.cs-obs aria-label="Observation 12"}[14](#obs-14){.cs-obs aria-label="Observation 14"}. Schneier's source names P-256 and says other things are safe for now[13](#obs-13){.cs-obs aria-label="Observation 13"}; it is second-hand and may share a source with the browser makers, so we give it limited weight.

    Revised on 5 December 2026: A from 50% to 60%, D and E from 15% to 10% each. Chrome's 100-day deadline[5](#obs-5){.cs-obs aria-label="Observation 5"} counts heavily against a mere trend, and the consistent pattern of dropping 256-bit curves while keeping the 384-bit one leaves fewer unlisted explanations.

<figure class="cs-chart" id="chart-candidates"><figcaption><strong>Our estimate of what the AI labs found</strong><span>Café Security Research's judgement as of 6 December 2026, not a measurement.</span></figcaption>
<ul class="cs-hbars cs-hbars-wide">
<li><span class="cs-hbar-name">A. Faster attack on 256-bit curves</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:100%"></span></span><span class="cs-hbar-val">70%</span></li>
<li><span class="cs-hbar-name">B. Faster factoring or finite-field logs</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:14.3%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">E. Something not listed here</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:14.3%"></span></span><span class="cs-hbar-val">10%</span></li>
<li><span class="cs-hbar-name">D. A trend, not a break</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:7.1%"></span></span><span class="cs-hbar-val">5%</span></li>
<li><span class="cs-hbar-name">C. A cheaper quantum attack</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:7.1%"></span></span><span class="cs-hbar-val">5%</span></li>
</ul>
</figure>

### A. A faster classical attack on 256-bit elliptic curves (70%) { #explanation-a }

**The idea.** The best published way to recover a private key from a public key on a well-chosen curve takes about the square root of the number of points on the curve: about 2^128 steps for a 256-bit curve, far beyond any computer. Suppose a new method, found with the help of AI, brought that to about the cube root. A 256-bit curve would then take about 2^85 steps, which Alfred Menezes, who worked through this arithmetic on 4 December, calls feasible but barely{src:menezes-4dec}. We take that to mean a state willing to spend heavily on one key. A 384-bit curve would still take about 2^128 steps. The cube root is his example; any similar gain gives the same picture.

**Why it fits.**

- It explains why the NSA, Chrome, Mozilla and Let's Encrypt all move away from the 256-bit curves and towards the 384-bit one[4](#obs-4){.cs-obs aria-label="Observation 4"}–[7](#obs-7){.cs-obs aria-label="Observation 7"}.
- It explains "real but not widespread"[3](#obs-3){.cs-obs aria-label="Observation 3"}: each key would cost a fortune to break, so only chosen targets are at risk.
- It explains why Chrome moves certificate-authority keys first and leaves websites' keys for later[5](#obs-5){.cs-obs aria-label="Observation 5"}. Breaking one authority's key would let an attacker impersonate any website, for as long as the authority is trusted. Breaking one website's key lets them impersonate that one site. If each key costs a fortune to break, the authorities' keys are the ones worth the cost. That reading of Chrome's priorities is ours.
- It fits the labs' description of weaknesses in the underlying mathematics that have always existed[12](#obs-12){.cs-obs aria-label="Observation 12"}, and Schneier's report that P-256 was broken while other things are safe for now[13](#obs-13){.cs-obs aria-label="Observation 13"}. His source is unnamed and may have heard the same briefing as the browser makers, so we count it with them, not as independent confirmation.
- Chrome stopped relying on P-256 alone to sign its own updates on 21 November, eleven days before the NSA spoke[15](#obs-15){.cs-obs aria-label="Observation 15"}. Google hasn't said why, and the new scheme keeps P-256 alongside ML-DSA, so we treat this as a faint pointer, not evidence of a break.
- It fits Mozilla's "classical"[6](#obs-6){.cs-obs aria-label="Observation 6"} and the October precursor[10](#obs-10){.cs-obs aria-label="Observation 10"}: public preprints already claim that the square-root barrier can be beaten in principle.
- The same arithmetic would cover P-256, X25519, Ed25519 and Bitcoin's secp256k1, which are all about 256 bits. That is consistent with Mozilla ranking X25519 below P-384 along with P-256.
- Some 256-bit curves carry extra algebraic structure: secp256k1 has a shortcut map on its points (an endomorphism), and the curves behind many blockchain proofs have pairings. On 1 December, before the NSA spoke, Justin Drake suggested these could fall where P-256 does not{src:zk-419}. Chrome and Edge acting against P-256, and Schneier's source naming it, suggest that if A is right the attack reaches P-256 itself.

**What doesn't fit.** It does not explain the hints about RSA[6](#obs-6){.cs-obs aria-label="Observation 6"}–[8](#obs-8){.cs-obs aria-label="Observation 8"}. Those may reflect caution, or a second discovery.

**Assumptions and caveats.** Any attack faster than the square root must exploit how a curve's points are written down, because an attacker who treats the group as a black box provably can't do better{src:shoup-1997}. After decades of searching, nobody had found such a way for well-chosen curves over prime fields[11](#obs-11){.cs-obs aria-label="Observation 11"}, and the October results help only at sizes far beyond real keys[10](#obs-10){.cs-obs aria-label="Observation 10"}. That is the strongest argument against this explanation, and the reason we stop at 70%. The preprint of 16 December weakens that argument a little without touching the question: it claims, with part of the proof machine-checked, that the barrier can be beaten in principle on any curve without the labs' machinery, and its own analysis puts the gain far beyond real keys[16](#obs-16){.cs-obs aria-label="Observation 16"}. A public algorithm that beats nothing in use is not evidence of a private one that does, and we leave the estimate where it was. There is also a mundane reading of the NSA's list: the agency has kept 256-bit curves out of its own systems since 2016{src:cnsa-faq}. That reading would not explain Chrome's deadline or Mozilla's words.

### B. A faster attack on factoring and finite-field logarithms (10%) { #explanation-b }

**The idea.** RSA, classic Diffie-Hellman and the pairing-based schemes all rest on problems attacked with the same family of methods, the number field sieve. An improvement there would weaken all three at once.

**Why it fits.** It explains why the NSA names old Diffie-Hellman groups and pairing-based schemes[4](#obs-4){.cs-obs aria-label="Observation 4"}, why Let's Encrypt raises its RSA default and Mozilla is considering larger RSA keys[6](#obs-6){.cs-obs aria-label="Observation 6"}[7](#obs-7){.cs-obs aria-label="Observation 7"}, and Cloudflare's chief executive saying to assume RSA is affected[8](#obs-8){.cs-obs aria-label="Observation 8"}.

**What doesn't fit.** Nobody has acted against RSA-2048 the way Chrome acted against P-256. The NSA still accepts RSA-2048 for legacy roots, and Chrome said nothing about RSA at all[4](#obs-4){.cs-obs aria-label="Observation 4"}[5](#obs-5){.cs-obs aria-label="Observation 5"}. If RSA-2048 were in comparable trouble, that restraint would be hard to explain. Schneier's source says other things are safe for now[13](#obs-13){.cs-obs aria-label="Observation 13"}.

**Assumptions and caveats.** This could be true alongside A, and that combination would be consistent with every observation; the labs' separate findings leave room for two discoveries[12](#obs-12){.cs-obs aria-label="Observation 12"}. As the main discovery it fits less well.

### C. A cheaper quantum attack (5%)

**The idea.** An AI-found improvement to Shor's algorithm that cuts the size of the quantum computer needed.

**Why it fits.** It would explain "move to post-quantum cryptography"[2](#obs-2){.cs-obs aria-label="Observation 2"} and "not immediate"[3](#obs-3){.cs-obs aria-label="Observation 3"}, since no quantum computer of the size needed is publicly known.

**What doesn't fit.** Mozilla understands the advance to be classical[6](#obs-6){.cs-obs aria-label="Observation 6"}. Against a quantum computer P-384 is little safer than P-256, so this explanation can't account for the stopgap[4](#obs-4){.cs-obs aria-label="Observation 4"}. And the NSA describes the discoveries as adding to the quantum concern, not as part of it{src:nsa-press}. The labs' statement does not mention quantum computers[12](#obs-12){.cs-obs aria-label="Observation 12"}.

### D. A trend, not a single break (5%) { #explanation-d }

**The idea.** AI models have produced a run of results, each modest, and the agencies decided to act before one of them proves serious. The list of algorithms is simply the NSA's long-standing one.

**Why it fits.** It explains the vague wording, "not immediate"[3](#obs-3){.cs-obs aria-label="Observation 3"}, and the UK leaving its dates alone[9](#obs-9){.cs-obs aria-label="Observation 9"}.

**What doesn't fit.** Chrome would not force the replacement of over a quarter of new certificates on 100 days' notice as a precaution[5](#obs-5){.cs-obs aria-label="Observation 5"}. Mozilla's "substantial advance"[6](#obs-6){.cs-obs aria-label="Observation 6"} and Cloudflare's "big deal"[8](#obs-8){.cs-obs aria-label="Observation 8"} don't fit either, and the labs describe specific weaknesses, found separately at each of them, which the NCSC calls new and valid[12](#obs-12){.cs-obs aria-label="Observation 12"}[14](#obs-14){.cs-obs aria-label="Observation 14"}.

**The case that it's overblown.** This is the explanation the sceptics hold. Rob Joyce, a former NSA cybersecurity director, wrote on 3 December: "There is no break of RSA. Elliptic curve crypt is still solid." He added that people are reading too much into the advisories{src:joyce-3dec}. And the NSA's list of curves to drop matches a policy it announced for its own systems in 2015{src:koblitz-menezes-2015}. There is also a recent precedent for rumour running ahead of fact: in the days before Anthropic published its lattice papers, rumours of a much bigger break spread widely, and Justin Drake says they were overblown; the result was far narrower{src:zk-419}. We weigh this low for three reasons. Joyce wrote before the labs and the NCSC confirmed a specific discovery; Chrome's deadline is new, not old policy; and "still solid" at modern key lengths is consistent with A, which leaves the 384-bit curve standing.

### E. Something we haven't thought of (10%)

The labs know what they found and are not publishing their methods[12](#obs-12){.cs-obs aria-label="Observation 12"}; we are reasoning from public statements. This share reflects how far such reasoning can go.

## How each explanation fits each observation

How well each explanation fits each observation: A is a faster attack on 256-bit curves, B faster factoring, C a cheaper quantum attack and D a trend without a single break. ✓ fits, ✗ goes against it, · says nothing either way.

<div class="cs-clues" markdown="1">

| Observation | A | B | C | D |
| --- | :-: | :-: | :-: | :-: |
| [1. AI work, plural](#obs-1) | ✓ | ✓ | ✓ | ✓ |
| [2. Remedy is post-quantum](#obs-2) | ✓ | ✓ | ✓ | ✓ |
| [3. Not "immediate and widespread"](#obs-3) | ✓ | ✓ | ✓ | ✓ |
| [4. P-384 kept, smaller curves out](#obs-4) | ✓ | · | ✗ | ✓ |
| [5. The browsers' 100-day deadline](#obs-5) | ✓ | ✗ | ✗ | ✗ |
| [6. Mozilla: classical advance](#obs-6) | ✓ | ✓ | ✗ | ✗ |
| [7. Let's Encrypt's new defaults](#obs-7) | ✓ | ✓ | · | · |
| [8. Cloudflare: "a big deal"](#obs-8) | · | ✓ | ✓ | ✗ |
| [9. UK dates unchanged](#obs-9) | ✓ | ✓ | ✓ | ✓ |
| [10. October precursor](#obs-10) | ✓ | · | · | · |
| [11. Decades without progress on curves](#obs-11) | ✗ | · | · | · |
| [12. The labs: weaknesses in the mathematics](#obs-12) | ✓ | ✓ | · | ✗ |
| [13. Relayed: a classical attack on curves](#obs-13) | ✓ | ✗ | ✗ | ✗ |
| [14. UK: new, valid, separate](#obs-14) | ✓ | ✓ | · | ✗ |
| [15. Chrome's own P-256 key, 21 November](#obs-15) | ✓ | · | · | · |

</div>

## What we're watching

Each of these would move our estimate, and we will revise the page when one happens.

- **A published method, or an official statement naming the algorithm.** This would settle it.
- **A named, first-hand source confirming or denying the reports in observation [13](#obs-13){.cs-obs aria-label="Observation 13"}.** Confirmation would raise A; a denial would lower it.
- **Apple or Mozilla acting against P-256 certificate authorities.** Edge followed Chrome on 4 December, citing the NSA's advisory{src:edge-p256}, so we count it with Chrome. A browser maker acting on its own judgement would strengthen A.
- **NIST's revised timeline for retiring quantum-vulnerable algorithms**, which it says is coming{src:nist-3dec}.
- **Action against RSA-2048** like Chrome's against P-256. That would raise B.
- **Guidance that drops the 384-bit curve.** That would count against A, and for C or something wider.
- **Chrome's 15 March 2027 date.** If it holds, the browser makers remain convinced, whatever the details; if it slips, D gains.
- **A human review of the 16 December preprint, or a scored entry in the crossover challenge.** Eigen Labs is asking for the smallest key size at which a general algorithm beats Pollard's rho, and neither Zhang's paper nor a second entry attributed to Eike Kiltz has a score yet{src:eigen-ecdlp-challenge}. A confirmed crossover far above real keys would leave A where it is; one near them would change this page, and far more than it.

**Check yourself:** you should now be able to explain why post-quantum cryptography is the remedy for a classical attack, why Anthropic's paper is a separate result, which observations point to the 256-bit curves, and why the relayed reports count as one observation rather than many.

*Reasoning by Café Security Research, first published 5 December 2026 and last revised 17 December 2026. The likelihoods are our opinion; each observation reports what its source says.*
