---
title: "The two threats: quantum computers and faster classical attacks"
description: "Why blockchain cryptography is vulnerable to a large quantum computer and to faster classical attacks found with AI: what each can and cannot break, how the two differ, what happened in 2026, and what remains unverified."
---

# 3. The two threats: quantum computers and faster classical attacks

!!! abstract "Key takeaways"
    - Both threats aim to get a private key from a public key.
    - Quantum: the method is known; the machine is not built.
    - Ordinary computers: a faster method is claimed, not published.
    - Hashes resist both, so keys hidden behind them are safer.

Two different kinds of attack could undo the signatures described in steps 1 and 2. This page explains each one, compares them, and shows how to judge the next claim you read about them.

## What an attacker would need to do

[Step 2](keys.md) showed four one-way steps from seed phrase to address. To spend someone else's funds, an attacker has to reverse one of them. In practice there are two candidates.

- **Reverse the curve step:** take a public key and compute its private key. Then sign as the owner.
- **Reverse a hash step:** take an address and find a key that hashes to it.

Everything below is about how hard each of these is, and for whom.

## Threat one: a quantum computer

A quantum computer computes with quantum states. For a few specific problems, including the two below, it would need vastly fewer steps than any ordinary computer.

- **Shor's algorithm reverses the curve step.** Published in 1994, it finds a private key from a public key in a number of steps that grows only modestly with the key's size, roughly as its cube ([source](sources.md#shor)). The same method breaks RSA.
- **Grover's algorithm speeds up blind search, by a square root.** Against a hash function it turns 2^256 steps into about 2^128 quantum steps, which remains far out of reach ([source](sources.md#grover)). Hash functions with 256-bit outputs are therefore regarded as safe against quantum computers.

??? note "For the curious: the 160-bit address hash"
    Bitcoin's older addresses and Ethereum's are 160-bit hashes. Grover's algorithm would in theory find some key matching such an address in about 2^80 quantum steps. Each step would have to derive a full key pair, and the steps must run one after another on a single machine, so this is our reasoning for why it is not treated as a practical attack. It is one reason newer Bitcoin address types use 256-bit hashes.

What is missing is the machine. In March 2026 researchers at Google estimated that breaking Bitcoin's curve would take about 1,200 error-corrected qubits, and under half a million physical ones ([source](sources.md#google-ecc-2026)). Machines known in public are far smaller. Our [post-quantum migration guide](../pqc/how-it-works.md) explains the algorithms, and its [status page](../pqc/status.md) tracks the estimates and the range of expert views on timing.

One difference from the rest of the internet is worth noting. Elsewhere the worry is that encrypted traffic recorded today can be decrypted later. A blockchain has no need to be recorded by anyone: its public keys are already published, permanently, for whoever builds the machine first.

??? note "For the curious: why a bigger curve does not help much"
    Against ordinary computers, each extra bit of curve size multiplies the attacker's work. Against Shor's algorithm, the work grows roughly with the cube of the key size, so doubling the curve makes the attack several times harder and no more. Moving to a 384-bit or 521-bit curve would buy little time. The fix has to be a different kind of mathematics.

## Threat two: a faster attack on ordinary computers

Cryptography is trusted because many people have tried to break it and failed. That is evidence, and it falls short of proof. A cleverer method could exist for any of these problems.

What changed in 2026 is who is looking. AI systems started to produce cryptanalysis that specialists accept as real.

- **Hash functions.** Attacks on cut-down versions of SHA-256 advanced during the year: practical collisions now reach 35 of its 64 rounds, and the best attack of any kind reaches 38 ([source](sources.md#ef-pqai)). The full function is unbroken.
- **The replacement algorithms.** On 30 November an AI-found quantum attack on the lattice problems behind the new standards was published. Independent reviewers judge that it does not affect the standards in practice ([sources](sources.md#anthropic-lattice)).
- **Elliptic curves.** Since 2 December a faster classical attack on 256-bit curves has been asserted or inferred. None has been published. That is covered [below](#what-we-cant-verify-yet).

There is no single agreed name for this threat. "Classical" is the standard word for an attack that runs on ordinary computers, as opposed to a quantum one, and researchers who use AI to look for such attacks call the work AI-assisted or AI-aided cryptanalysis. In this guide the threat is a faster classical attack, and AI is how one is now most likely to be found.

## How the two differ

<!--pqb:table-clocks-->

The practical difference is warning time. A quantum computer of the necessary size will probably be seen coming. A mathematical result can arrive in a paper overnight, or stay unpublished.

## What each threat hits

<!--pqb:table-matrix-->

Two things follow. Addresses that keep the public key behind a hash are protected by the strongest row of the table for as long as the key stays hidden. And the two families of replacement signature are not equally exposed to surprises, which helps explain the choices in [step 5](status.md).

## What an attack would cost

<div id="pqb-calc" class="cs-pqb-tool"></div>

Security is measured in bits: 128 bits means about 2^128 steps for the best known attack, and each bit fewer halves the work. A figure of 128 is treated as out of reach for anyone. A figure in the mid-80s is not. One of the field's founders described 2^85 on 4 December as feasible, but barely ([source](sources.md#menezes-4dec)). In our reading, that is why such an attack would threaten the largest balances first and would not be an immediate danger to everyone.

??? note "For the curious: where the square root and the cube root come from"
    A curve with about 2^256 points can be attacked with Pollard's rho method, which needs roughly the square root of that, 2^128 steps, and nothing faster is published for curves of this kind. An attack needing the cube root would take about 2^85. A method of that speed was described in 2013, but it needs a preparatory computation of about 2^170 steps first, so it is useless in practice ([source](sources.md#koblitz-menezes-2015)). The claim now circulating is, in effect, that the preparation can be avoided. Pairing curves, used for BLS signatures and many proofs, start with less margin, because they can also be attacked through a related finite field.

## Where things stand

<!--pqb:meters-->

The four zones are the same as in our migration guide. NO ATTACK means nothing better than brute force is known. ON PAPER means an attack exists in theory and cannot be run. WEAKENED means the safety margin has shrunk. PRACTICAL BREAK means it has been done. A dashed needle marks a claim that is reported or inferred and not confirmed by anything public.

## What we can't verify yet

On 2 December the NSA's advisory listed which algorithms it no longer approves, and that list keeps the 384-bit curve while leaving out the 256-bit ones ([source](sources.md#nsa-advisory)). Four people have drawn conclusions from it since.

- **Filippo Valsorda** wrote the same day that 256-bit curves are probably broken or much weaker than believed, and that the attack is probably classical. He was clear that this is his inference ([source](sources.md#valsorda-nsa)).
- **Yehuda Lindell**, who leads cryptography at Coinbase, wrote on 3 December that the wording of the announcements points to classical weaknesses, not quantum ones, and to nothing that can be run today, so assets are not at risk now. He gave two readings of the advice to move to post-quantum signatures: that all classical cryptography is in danger, or simply that anyone migrating anyway should migrate to post-quantum. He favoured the second and said it was a guess that needed more information. His conclusion was to start the work now without panic ([source](sources.md#lindell-3dec)).
- **Justin Drake** of the Ethereum Foundation went much further later that day. He stated as fact that an improved classical attack on elliptic curves has been found, and gave no evidence for it. What he labelled as his own speculative best guess was its speed: perhaps enough to leave Bitcoin's curve with about 85 bits of security in place of 128, which he called a significant hit and not necessarily an existential one. He said the attack's running time is not public ([source](sources.md#drake-3dec)).
- **Alfred Menezes**, one of the founders of the field, reached the same figure on 4 December, called it speculation, and pointed to a paper he co-wrote in 2015 that asked the same question for the same reason ([sources](sources.md#menezes-4dec)).

These should not be counted as four confirmations. Three of them reason from the same official wording and the fourth gives no basis at all. The figure of 85 bits, which two of them give, is the same piece of arithmetic each time: what a 256-bit curve would be worth if a cube-root attack existed. There is also a plainer reading. The NSA has told its own users since 2016 to avoid the smaller curves, and its guidance from October 2026 says so ([source](sources.md#cnsa-faq)). The 2015 paper offers a similarly mundane explanation in a footnote ([source](sources.md#koblitz-menezes-2015)). Nine Bitcoin developers said on 3 December that they know of no concrete attack and have no non-public information. They added that recent events, including the discoveries the US government referred to on 2 December, raise the priority of work already under way, and that they will draft proposals by the end of January 2027 ([source](sources.md#btc-devs-3dec)).

Three things would settle it: a published attack, a statement from a laboratory or an agency, or independent cryptographers reproducing a result.

## How to read the next claim

Ask four questions of any headline about broken cryptography.

1. **Is it published,** so that others can check it?
2. **Has anyone reproduced it,** or reviewed it and put their name to that?
3. **Does it work at real sizes,** or only on a cut-down version, or only "as sizes grow"?
4. **What does it cost?** An attack needing 2^85 steps and one needing 2^45 are both "breaks", yet one costs about a trillion times more than the other.

## Check yourself

You should now be able to say what Shor's algorithm breaks and what it leaves alone, why a classical attack would give less warning than a quantum one, and what would have to happen for the claim about elliptic curves to count as established.

**Previous:** [2. Keys, addresses and transactions](keys.md) · **Next:** [4. When public keys are exposed, and when funds are at risk](exposed.md)
