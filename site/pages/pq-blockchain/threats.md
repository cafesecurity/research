---
title: "The two threats: quantum computers and faster classical attacks"
description: "Why blockchain cryptography is vulnerable to a large quantum computer and to faster classical attacks that AI may help find: what each can and cannot break, how the two differ, what happened in 2026, and what remains unverified."
---

# 3. The two threats: quantum computers and faster classical attacks

!!! abstract "Key takeaways"
    - Both threats aim to derive a private key from a public key.
    - Quantum: the method is known, and no machine large enough is publicly known.
    - Classical: a faster method has been claimed since 2 December 2026, and two AI labs say they found weaknesses in the mathematics. None is published. The one algorithm published since, on 16 December, beats nothing at any size in use.
    - Hash functions have held up against both, so keys hidden behind a hash are safer.

Two different kinds of attack could break the signatures described in steps 1 and 2. This page explains each one, compares them, sets out what is and is not verified as of December 2026, and shows how to judge the next claim you read.

## What an attacker would need to do

[Step 2](keys.md) showed four one-way steps from seed phrase to address. To spend someone else's funds, an attacker has to reverse one of them. In practice there are two candidates.

- **Reverse the curve step:** take a public key and compute its private key. Then sign as the owner.
- **Reverse a hash step:** take an address and find a key that hashes to it.

Everything below is about how hard each of these is, and for whom.

## Threat one: a quantum computer

A quantum computer computes with quantum states. For some problems it needs far fewer steps than any classical computer, and two of its algorithms matter here.

- **Shor's algorithm reverses the curve step.** Published in 1994, it finds a private key from a public key in a number of steps that grows only modestly with the key's size, roughly as its cube ([source](sources.md#shor)). The same method breaks RSA.
- **Grover's algorithm speeds up blind search, by a square root.** Against a hash function it turns 2^256 steps into about 2^128 quantum steps, which remains far out of reach ([source](sources.md#grover)). Hash functions with 256-bit outputs are therefore regarded as safe against quantum computers ([our migration guide](../pqc/how-it-works.md) has more).

??? note "For the curious: the 160-bit address hash"
    Bitcoin's legacy and ordinary SegWit addresses, and all Ethereum addresses, hold a 160-bit hash. In theory Grover's algorithm could find a key matching such an address in about 2^80 quantum steps. Each step would have to derive a full key pair, and Grover's algorithm gains little from being split across many machines, so the steps would run largely one after another. For those reasons, in our reading, it is not treated as a practical attack. Bitcoin's SegWit script addresses hold a 256-bit hash. That size was chosen in 2015 to resist collisions, a classical attack, and it adds margin here too ([source](sources.md#btc-bips)).

What is missing is the machine. In March 2026 researchers at Google estimated that breaking a 256-bit curve such as Bitcoin's would take fewer than 1,200 error-corrected (logical) qubits, and fewer than half a million physical ones ([source](sources.md#google-ecc-2026)). No machine of that size is publicly known. Our [post-quantum migration guide](../pqc/how-it-works.md) explains the algorithms, and its [status page](../pqc/status.md) tracks the estimates and the range of expert views on timing.

One difference from the rest of the internet is worth noting. Elsewhere the worry is "harvest now, decrypt later": encrypted traffic recorded today can be decrypted once the machine exists. A blockchain needs no harvesting. Every public key it has revealed is already published, permanently, for whoever builds the machine first.

??? note "For the curious: why a bigger curve does not help much"
    Against classical computers, every two extra bits of curve size double the attacker's work. Against Shor's algorithm, the work grows roughly with the cube of the key size, so doubling the size of the curve makes the attack about eight times harder and no more. Against a quantum computer, moving to a 384-bit or 521-bit curve would buy little time. The fix has to be a different kind of mathematics.

## Threat two: a faster classical attack

"Classical" is the standard word for an attack that runs on the kind of computer in use today, as opposed to a quantum one. The threat here is that someone finds a better classical method than those known today.

Cryptography is trusted because many people have tried to break it and failed. That is evidence, and it falls short of proof. A better method could exist for any of these problems.

What changed in 2026 is who is looking. AI systems began to produce cryptanalysis that specialists accept as real, and researchers call this work AI-assisted or AI-aided cryptanalysis. There is no single agreed name for the threat itself. In this guide it is a faster classical attack, and in our view AI is now the likeliest way for one to be found.

- **The replacement algorithms.** On 30 November Anthropic published a quantum attack on lattice problems that one of its AI models had found. Lattice problems underlie the new standards, and independent reviewers judge that the standards are not affected in practice ([sources](sources.md#anthropic-lattice)).
- **Elliptic curves.** The NSA's advisory of 2 December refers to discoveries that AI labs had disclosed to the US government, and on 5 December Anthropic and OpenAI said the weaknesses are in the underlying mathematics, without naming an algorithm. A faster classical attack on 256-bit curves has been asserted or inferred, and none has been published ([details below](#what-we-cant-verify-yet)).
- **Hash functions.** Attacks on reduced-round versions of SHA-256 advanced during the year: practical collisions now reach 35 of its 64 rounds, and the best collision attack reaches 38. The Ethereum Foundation post that reports this does not say whether AI was involved ([source](sources.md#ef-pqai)). The full function is unbroken.

## How the two differ

<!--pqb:table-clocks-->

The practical difference is warning time. A quantum computer of the necessary size will probably be seen coming. A mathematical result can arrive in a paper overnight, or stay unpublished.

## What each threat breaks { #what-each-threat-hits }

<!--pqb:table-matrix-->

Two things follow. Addresses that keep the public key behind a hash are protected by hash functions, the row that has held up best, for as long as the key stays hidden. And the two families of replacement signature are not equally exposed to surprises, which helps explain the choices in [step 5](status.md).

## What an attack would cost

<div id="pqb-calc" class="cs-pqb-tool"></div>

Security is measured in bits: 128 bits means about 2^128 steps for the best known attack, and each bit fewer halves the work. A figure of 128 is treated as out of reach for anyone. A figure in the mid-80s is not. Alfred Menezes, a leading researcher on elliptic curves, described 2^85 operations on 4 December as feasible, but barely ([source](sources.md#menezes-4dec)). For scale, the Bitcoin proposal that introduced SegWit judged in 2015 that 2^80 hash computations were no longer infeasible ([source](sources.md#btc-bips)); a step of a curve attack costs more than one hash. In our reading, an attack at that level would threaten the largest balances first and would not be an immediate danger to everyone.

??? note "For the curious: where the square root and the cube root come from"
    A curve with about 2^256 points can be attacked with Pollard's rho method, which needs roughly the square root of that, 2^128 steps, and nothing faster is published for curves of this kind. An attack needing the cube root would take about 2^85. Daniel Bernstein and Tanja Lange described a method of that speed in 2013, but it needs a preparatory computation of about 2^170 steps first, so it is useless in practice ([source](sources.md#koblitz-menezes-2015)). The claim made in December 2026 amounts to saying that the preparation can be avoided or made far cheaper. Pairing curves, used for BLS signatures and many proofs, start with less margin, because they can also be attacked through a related finite field.

## Where things stand

<!--pqb:meters-->

The four zones are the same as in our migration guide. NO ATTACK means nothing better than the long-known generic attacks is publicly known. ON PAPER means an attack exists in theory and cannot be run. WEAKENED means the safety margin has shrunk. PRACTICAL BREAK means it has been done. A dashed needle marks a claim that is reported or inferred and not confirmed by anything public.

## What we can't verify yet

A fuller reading of every announcement that week, with Chrome's and Mozilla's moves and the likelihood we give each explanation, is in [our post-quantum guide](../pqc/december-2026.md).

The NSA's advisory of 2 December tells its users to move to post-quantum algorithms now. As a stopgap it still allows the 384-bit curve and RSA, and it leaves out the 256-bit curves ([source](sources.md#nsa-advisory)). An accompanying public statement, as Filippo Valsorda reports it, said that recent advances do not present an immediate and widespread threat. Cryptographers and researchers have drawn conclusions or passed on reports since; these are the main ones.

- **Filippo Valsorda** wrote the same day that 256-bit curves are probably broken or much weaker than believed, and that the attack is probably classical. He was clear that this is his inference ([source](sources.md#valsorda-nsa)).
- **Yehuda Lindell**, who leads cryptography at Coinbase, wrote on 3 December that the wording of the announcements points to classical weaknesses, not quantum ones, and to nothing that can be run today, so assets are not at risk now. He gave two readings of the advice to move to post-quantum signatures: that all classical cryptography is in danger, or simply that anyone migrating anyway should migrate to post-quantum. He favoured the second and said it was a guess that needed more information. His conclusion was to start the work now without panic ([source](sources.md#lindell-3dec)).
- **Justin Drake** of the Ethereum Foundation went much further later that day. He stated as fact that an improved classical attack on elliptic curves has been found, and gave no evidence for it. What he labelled as his own speculative best guess was its speed: perhaps enough to leave Bitcoin's curve with about 85 bits of security in place of 128, which he called a significant hit and not necessarily an existential one. He said the attack's running time is not public ([source](sources.md#drake-3dec)).
- **Bruce Schneier** added a note to his blog on 3 December: a reliable source had told him that P-256 was broken. He said he did not know the details, that they matter, and that other things are safe for now ([source](sources.md#schneier-3dec)).
- **Ian Miers** of the University of Maryland wrote on 3 December, as quoted in a report, that AI results have changed cryptographers' estimates of the best attack on one kind of cryptography, by attacks that run on classical computers ([source](sources.md#miers-3dec)).
- **Rob Joyce**, a former NSA cybersecurity director, took the opposite view the same day: there is no break of RSA, and elliptic-curve cryptography is still solid at modern key lengths ([source](sources.md#joyce-3dec)).
- **Alfred Menezes** reached the same figure as Drake on 4 December, called it speculation, and pointed to a paper he co-wrote in 2015 that asked the same question for the same reason ([sources](sources.md#menezes-4dec)).

These should not be counted as separate confirmations. Several reason from the same official wording, Drake gives no basis, and Schneier and Miers pass on what they have heard, possibly from the same briefings as the browser makers. The figure of 85 bits, which two of them give, is the same piece of arithmetic each time: what a 256-bit curve would be worth if a cube-root attack existed.

There is also a plainer reading. The NSA has told its own users to avoid the smaller curves since 2015, formally since 2016, and its guidance from October 2026 says so ([source](sources.md#cnsa-faq)). The 2015 paper offers a similarly mundane explanation in a footnote ([source](sources.md#koblitz-menezes-2015)).

On 5 December Anthropic and OpenAI said that researchers at each lab, testing unreleased models, had separately found weaknesses in some of the cryptography that protects the internet. The weaknesses are in the underlying mathematics and do not affect NIST's post-quantum standards. The statement does not name an algorithm, and the labs are not publishing their methods ([source](sources.md#labs-5dec)). It says who found the weaknesses, not which curves or keys they affect.

Those closest to Bitcoin's code report nothing more. Nine Bitcoin developers said on 3 December that they know of no concrete attack and have no non-public information. They added that recent events, including the discoveries the US government referred to on 2 December, raise the priority of work already under way, and that they intend to draft proposals by the end of January 2027 ([source](sources.md#btc-devs-3dec)).

Any one of three things would settle the question: a published attack, a statement from an AI lab or an agency saying what was found, or independent cryptographers confirming a result.

### The algorithm published on 16 December { #zhang-preprint }

One attack has since been published, and it is worth setting out because it is likely to be reported as more than it is. On 16 December Kaiyi Zhang of Tsinghua University posted two preprints, written mostly by OpenAI's Codex, claiming the first classical algorithm for the general elliptic-curve discrete logarithm whose cost grows more slowly than the square root: in the notation cryptographers use, L[1/2]. One paper gives a written proof with an explicit constant; the other proves in Lean 4, a proof assistant, that some such algorithm exists, with the constant left unspecified. The author states that no part of the work has yet been both checked and understood by a human, that neither bound predicts a practical crossover, and the only worked examples are on curves over fields of at most 47 elements ([source](sources.md#zhang-ecdlp)).

What it means for a 256-bit curve is nothing, for now. Tim Ruffing, one of the nine developers who signed the statement of 3 December, worked the proof's own bounds through at 256 bits and found they need more than 2^2000 steps and 2^1400 bits of memory, against about 2^128 for Pollard's rho; on his reading the algorithm only overtakes Pollard's rho for curves above 20,000 bits, and probably well above 100,000 ([source](sources.md#ruffing-16dec)). Matt Corallo called the result a theoretical chink in the armour that needs more work than the best known attack, and saw no sign that it is what the AI labs found ([source](sources.md#theblock-16dec)). Nor do we: it does not depend on the labs' results, and a published algorithm that beats nothing in use tells us nothing about a private one that might.

Two things do change, in our reading. The first is how the cost grows with the key. If the claimed rate stands, doubling the size of a curve no longer squares the attacker's work, so very large curves buy less margin than the old arithmetic says, and moving to a 521-bit curve, which some Bitcoin developers are exploring, is a stopgap rather than an answer. The second is what the hidden factors would have to do: evaluated with its small terms set to zero, the paper's headline rate would overtake Pollard's rho a little below 400 bits, and everything that keeps 256-bit curves safe sits in constants that are, by Ruffing's figures, more than a thousand bits too large. That is our arithmetic on the paper's stated form, not a cost estimate, and it is why the number to watch is the constant, which one group already claims to have improved by a factor of about 1.4 a day after publication ([source](sources.md#iotex-17dec)). Eigen Labs has opened a public challenge to fix the first key size at which any such algorithm beats Pollard's rho; no entry has a score ([source](sources.md#eigen-ecdlp-challenge)).

Put through the four questions below: it is published; nobody has reproduced or reviewed it; it does not work at real sizes; and at those sizes it costs more than brute force. Reviewed 17 December 2026.

## How to read the next claim

Ask four questions of any headline about broken cryptography.

1. **Is it published,** so that others can check it?
2. **Has anyone reproduced it,** or reviewed it and put their name to that?
3. **Does it work at real sizes,** or only on a cut-down version, or only "as sizes grow"?
4. **What does it cost?** An attack needing 2^85 steps and one needing 2^45 are both "breaks", yet one costs about a trillion times more than the other.

## Check yourself

You should now be able to say what Shor's algorithm breaks and what it leaves alone, why a classical attack could give less warning than a quantum one, and what would have to happen for the claim about elliptic curves to count as established.

**Previous:** [2. Keys, addresses and transactions](keys.md) · **Next:** [4. When public keys are exposed, and when funds are at risk](exposed.md)
