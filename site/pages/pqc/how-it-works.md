---
title: "How post-quantum cryptography works, with demos"
description: "The physics and mathematics behind post-quantum migration, explained with six interactive demos: harvest now decrypt later, period finding, lattices, what a quantum computer gains, message sizes and hybrids."
---

# How it works

Enough physics and mathematics to follow the argument and to retell it, with six demos to play with. Each demo is built in two layers. The picture is for everyone and carries the point on its own. The panel marked **For the curious** holds the numbers and the caveats, and you can skip it freely.

## What a quantum computer is

A classical computer stores information in bits, and each bit is a zero or a one. A quantum computer uses qubits, and a qubit can hold a combination of zero and one at the same time, called a superposition. Each possibility in that combination carries a number called an amplitude.

Three corrections to the popular account:

1. **It does not try every answer at once and pick the right one.** If you simply looked at the result you would get one of the answers at random. Amplitudes behave like waves, so they can add together or cancel. A quantum algorithm is a sequence of steps arranged so that the wrong answers cancel and the right one adds up.
2. **It is not a faster version of your laptop.** The trick only works on problems with a hidden structure the algorithm can exploit. For most tasks it offers no advantage.
3. **It would not break all encryption.** It threatens one particular kind, the public-key kind.

Qubits are fragile, and the slightest disturbance introduces errors. The answer is to combine many physical qubits into one reliable logical qubit that corrects its own errors. In the designs that could threaten encryption, that takes hundreds of physical qubits for each logical one, which is the ratio that decides how close any of this is.

## How the old algorithms fall: finding a period

Most encryption on the internet relies on arithmetic that is easy in one direction and extremely hard to undo. Multiplying two large primes takes a moment; working back from the result to the primes would take a classical computer longer than the age of the universe. RSA depends on that, and elliptic curves depend on a different problem of the same one-way kind.

In 1994 Peter Shor noticed that both problems can be turned into a question about repetition ([source](sources.md#shor)). Take a number, keep multiplying it by itself, and each time keep only the remainder after dividing by the number you want to factor. The results eventually repeat in a cycle, and the length of that cycle is the period. Once you know the period, a few lines of school arithmetic give you the factors.

<div class="cs-pqc-demo" data-demo="period" markdown="0"><noscript><p>This demo needs JavaScript. The worked example: the remainders of 7, 7², 7³… divided by 15 are 7, 4, 13, 1 and then repeat, so the period is 4. Half-way round the remainder is 4; the numbers either side, 3 and 5, are the factors of 15.</p></noscript></div>

Finding the period is hopeless for a classical computer at real key sizes. For a quantum computer it is the ideal task. So a large enough machine would break RSA, Diffie-Hellman and elliptic curve cryptography, which between them handle nearly all the key exchange and nearly all the digital signatures in use today.

## How close is the machine

Two numbers are worth watching. One is the size of machine you would need: for the common size of RSA key the best estimate was about 20 million physical qubits in 2019 and about one million by 2025, and one estimate in 2026 goes below 100,000 for a design that is harder to build ([sources](sources.md#google-rsa-2025)). All of that is on paper. The other number is what exists: the largest error-corrected machines reported so far have fewer than 100 logical qubits, with much weaker error correction than code-breaking would need ([source](sources.md#quera-nature)). The gap is wide and has been closing from both ends.

The experts read that gap differently. Peter Gutmann points out that the largest number factored with Shor's algorithm is still 21 ([source](sources.md#gutmann)). Matthew Green would bet heavily against a relevant machine by 2029 or even 2035, and Bruce Schneier doesn't expect one anywhere near 2029. Filippo Valsorda asks whether you are 100% sure none will exist by 2030, and Scott Aaronson reports that hardware experts he trusts think one ought to be possible by about 2029, while adding that they may be overoptimistic. That grouping is our own reading of what each has written. They disagree about when and agree about what to do.

## What is at risk first: harvest now, decrypt later

Public-key cryptography does two jobs. Key exchange is how two computers agree a secret key over an open network. That risk exists today, because anyone who records the traffic now can keep it and decrypt it once a suitable machine exists. Signatures prove that a certificate, an update or a login is genuine. A signature can't be forged in the past, so that risk begins when the machine exists; the catch is that signing keys are built into things that take years to replace.

Whether you are already late depends on three numbers. Move them and see.

<div class="cs-pqc-demo" data-demo="mosca" markdown="0"><noscript><p>This demo needs JavaScript. The rule it shows is Mosca's test: if the years your data must stay secret plus the years your migration will take come to more than the years until a code-breaking machine exists, you are late.</p></noscript></div>

One caveat on the order. It assumes the threat is a quantum one. If a weakness that works on classical computers were ever found in today's signature algorithms, signatures would become urgent overnight, which is a good reason to know exactly where yours are.

## What stays safe: Grover and AES

A second quantum algorithm, published by Lov Grover in 1996, speeds up searching. It applies to symmetric encryption such as AES, where the only general attack is to try keys until one works. The speed-up is real but modest: you need roughly the square root of the number of tries, which for a 128-bit key is still around 2^64 quantum operations carried out one after another, and the work can't be shared out efficiently across machines ([sources](sources.md#zalka)). NIST does not expect to move away from its symmetric standards during this migration ([source](sources.md#nist-ir-8547)).

## The new mathematics: lattices

Most of the new standards are built on lattices, and the idea is simpler than the name. Solving a set of equations is easy; you did it at school. If someone adds a small random error to every answer, working back to the original values becomes extraordinarily hard, and as far as anyone knows that stays true for a quantum computer ([source](sources.md#regev)).

A picture helps. A lattice is a regular grid of points. Given a target just off the grid, which grid point is nearest? With a tidy description of the grid you can find it by rounding. With a skewed description of the same grid, the same rounding goes wrong. Your private key is the tidy description, and your public key is the awkward one.

<div class="cs-pqc-demo" data-demo="lattice" markdown="0"><noscript><p>This demo needs JavaScript. It shows one grid of points described two ways. With the tidy basis, rounding finds the nearest grid point to a target. With the skewed basis, the same rounding picks a point far away.</p></noscript></div>

## Why a quantum computer gains so little against lattices

Shor's algorithm works because factoring and elliptic curves hide an exact rhythm, the cycle you saw above. Nobody has found a rhythm of that kind in lattice problems. The best known quantum attacks on them are the classical attacks with a modest speed-up.

<div class="cs-pqc-demo" data-demo="gain" markdown="0"><noscript><p>This demo needs JavaScript. In rough terms: a large quantum computer breaks RSA-2048 and 256-bit elliptic curves outright, halves the exponent for AES on paper (128 bits of work become 64, 256 become 128), and takes about a tenth off the lattice standards (for ML-KEM-768, about 183 bits of work become about 166).</p></noscript></div>

This describes the attacks known today. It is not a proof, and results keep arriving: see the [status page](status.md).

## The other families

**Hash-based signatures** trust nothing except a hash function. You publish the hashes of a large set of secret values, and to sign a message you reveal the selection of secrets that the message itself determines. Anyone can check them against the published hashes, and nobody can forge a signature without reversing the hash ([source](sources.md#lamport)). The signatures are large, and the assumption behind them is about the most conservative one available.

**Code-based schemes** send a message with deliberate errors that only the key holder can correct. NIST is standardising one, HQC, as a backup that rests on different mathematics from the lattices.

The reason for a backup is SIKE. It had advanced to the fourth round of NIST's process when, in 2022, it was broken in about an hour on a single core of a classical computer ([source](sources.md#castryck-decru)).

## The cost is size

A key exchange message grows from 32 bytes to more than a thousand, and a signature from 64 bytes to about two and a half thousand. On a modern network you would hardly notice. It is exactly what trips up older equipment built around small messages.

<div class="cs-pqc-demo" data-demo="sizes" markdown="0"><noscript><p>This demo needs JavaScript. The figures: X25519 sends 32 bytes and ML-KEM-768 sends 1,184; an Ed25519 signature is 64 bytes, an ML-DSA-44 signature 2,420 and the smallest SLH-DSA signature 7,856. A network packet carries about 1,500 bytes.</p></noscript></div>

## On its own, or in a hybrid

The other decision is whether to use a new algorithm on its own or in a hybrid with an old one. With a hybrid the attacker has to break both.

<div class="cs-pqc-demo" data-demo="hybrid" markdown="0"><noscript><p>This demo needs JavaScript. A hybrid combines the secrets from an old algorithm and a new one. The session key stays safe unless both are broken.</p></noscript></div>

For most organisations the practical answer for key exchange today is the hybrid, because that is what your browser and your cloud provider already offer.

Want the mathematics one level down? [Inside the algorithms](inside.md) shows how ML-KEM, ML-DSA, FN-DSA and SLH-DSA work, with five more demos, and [Coming from RSA and elliptic curves](from-classical.md) explains why key exchange became key encapsulation.

<small>The demos' code is in the [research repository](repo:site/assets/javascripts/pqc-demos.js) (MIT licence). Their arithmetic is tested, and the worked examples match the video's.</small>
