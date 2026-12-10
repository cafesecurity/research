---
title: "Inside the post-quantum algorithms: ML-KEM, ML-DSA, FN-DSA, SLH-DSA and the backups"
description: "How the post-quantum standards work, for readers who know RSA, ECDH and ECDSA: learning with errors, module lattices, ML-KEM as noisy ElGamal with the Fujisaki-Okamoto transform, ML-DSA as Schnorr with aborts, FN-DSA as hash-and-sign with a trapdoor, SLH-DSA from hash chains, and the code-based backups. Five interactive demos with real arithmetic."
---

# Inside the algorithms

This page is the follow-on to [How it works](how-it-works.md), for readers who know how RSA, elliptic-curve Diffie-Hellman and ECDSA work and want the same picture of their replacements. It goes one level deeper into the mathematics, and five demos let you run the key ideas with real numbers. The next page, [Protocol migration: TLS case study](from-classical.md), covers what changes in protocols and the habits that catch out classical cryptographers.

!!! abstract "Key takeaways"
    - ML-KEM and ML-DSA rest on one problem: linear equations with small errors added, over polynomial rings that keep keys to about a kilobyte.
    - ML-KEM is, at heart, ElGamal encryption made noisy, turned into a key encapsulation mechanism by re-encrypting and comparing on decryption.
    - ML-DSA is a Schnorr signature with short vectors in place of group elements. It has to throw away and retry some attempts, or each signature would leak a little of the key.
    - SLH-DSA needs nothing but a hash function, and the code-based backups rest on different mathematics altogether.

## The map

Each post-quantum standard has a classical counterpart that does the same job, and most follow its design. The nicknames in italics are ours, to help tell them apart ([all nine, and why they fit](#nicknames)).

<div class="cs-fit" markdown="1">

| Job | Classical, then post-quantum | How it works, and what an attacker must solve |
|---|---|---|
| Agree a key | ECDH and RSA key transport, then **ML-KEM**, *the workhorse* ([FIPS 203](sources.md#fips-203)) | Built like ElGamal encryption; module learning with errors (MLWE) |
| Sign | ECDSA and Ed25519, then **ML-DSA**, *the all-rounder* ([FIPS 204](sources.md#fips-204)) | Built like a Schnorr signature; MLWE, and finding short solutions to module equations (MSIS) |
| Sign, compactly | RSA-PSS, then **FN-DSA**, *the compact one* ([FIPS 206, not yet published](sources.md#fips-206)) | RSA's hash-and-sign with a lattice trapdoor; short solutions on NTRU lattices |
| Sign, conservatively | **SLH-DSA**, *the hedge* ([FIPS 205](sources.md#fips-205)); LMS and XMSS, *the bookkeepers* ([SP 800-208](sources.md#sp-800-208)) | Lamport's and Merkle's hash-based designs; only the hash function's security |
| Backup key agreement | **HQC**, *the understudy* (FIPS 207 to come); **Classic McEliece**, *the veteran*, and **FrodoKEM**, *the plain one* (ISO) | Codes with deliberate errors, or plain learning with errors; decoding random codes, or LWE without structure |

</div>

## Nicknames { #nicknames }

Each algorithm has a job and a character, and a label makes them easier to tell apart. The labels are ours, not official names.

<div class="cs-fit" markdown="1">

| Nickname | Algorithm | Why it fits |
| --- | --- | --- |
| **The workhorse** | ML-KEM | The key exchange nearly everyone will use; in a hybrid with X25519 it already protects most browser traffic that Cloudflare sees ([source](sources.md#cloudflare-radar)) |
| **The all-rounder** | ML-DSA | The signature for most jobs: certificates, code signing, logins |
| **The hedge** | SLH-DSA | Rests only on a hash function, so it still stands if lattices prove weaker than thought; the price is size and slow signing ([source](sources.md#fips-205)) |
| **The compact one** | FN-DSA | The smallest signatures of the three, 666 bytes, but intricate to implement, and its standard is not out yet ([source](sources.md#fips-206)) |
| **The bookkeepers** | LMS and XMSS | Small and fast hash-based signatures, provided the signer counts every signature and never reuses a one-time key ([source](sources.md#sp-800-208)) |
| **The understudy** | HQC | NIST's backup for ML-KEM, built on error-correcting codes, ready in case a weakness turns up in the lattices ([source](sources.md#nist-hqc)) |
| **The veteran** | Classic McEliece | Proposed in 1978 and still standing; a public key of a quarter of a megabyte, a ciphertext of 96 bytes ([source](sources.md#mceliece-impl)) |
| **The plain one** | FrodoKEM | Lattices without the ring structure that makes ML-KEM compact: more conservative, and about twelve times larger at the lowest level ([source](sources.md#frodokem)) |
| **The cautionary tale** | SIKE | Reached the fourth round of NIST's process, then was broken in about an hour on a single core ([source](sources.md#castryck-decru)) |

</div>

## Equations with errors

An elliptic-curve public key is a point Q = d·G that hides a number d. A lattice public key is a vector t = A·s + e that hides a short vector s. A is a public random matrix, s is the secret, and e is a small error, all worked modulo a number q.

Without the error this would be school algebra. With n unknowns, n equations and Gaussian elimination give you s. The error is what changes everything: elimination multiplies and adds the equations together, so the small errors grow into large ones and the answer comes out wrong, with no sign of which small errors would have put it right. Oded Regev named this learning with errors (LWE) in 2005 and showed that solving random instances is at least as hard, for a quantum computer, as certain lattice problems in their worst case ([source](sources.md#regev)). The best known attacks, classical or quantum, take time exponential in the number of unknowns.

Try it below with four unknowns and eight equations. Turn the errors off and the attack succeeds; turn them on and it fails, while the key holder, who knows s, sees only small leftovers.

<div class="cs-pqc-demo" data-demo="lwe" markdown="0"><noscript><p>This demo needs JavaScript. It shows eight equations in four unknowns modulo 97. Without errors, solving the first four gives the secret and the answer fits all eight. With an error between −2 and 2 added to each, the same method gives a wrong answer that fails the other four equations by large amounts.</p></noscript></div>

The connection to lattices, and to the tidy and skewed bases in [How it works](how-it-works.md#the-new-mathematics-lattices): the vectors A·x mod q form a lattice, b is a point just off it, and recovering s means finding the nearest lattice point. The public matrix is a skewed basis, and nobody knows how to find the nearest point in hundreds of dimensions without a tidy one.

## Structure: rings and modules

A random 768 × 768 matrix has 589,824 entries, which would make a public key hundreds of kilobytes. The standards replace it with polynomial arithmetic. Work with polynomials of degree less than 256 whose coefficients are taken modulo q, and agree that X²⁵⁶ = −1. Multiplying by one such polynomial is a linear map on its 256 coefficients, so one polynomial stands for a whole 256 × 256 matrix with a rotating pattern. Here is the same thing at size 8.

<div class="cs-pqc-demo" data-demo="ring" markdown="0"><noscript><p>This demo needs JavaScript. It builds the 8 × 8 matrix that multiplies by a polynomial a in the ring of polynomials modulo X⁸ + 1: each column is the one before shifted down a place, with the entry that wraps round negated. Multiplying by the matrix and multiplying the polynomials give the same answer.</p></noscript></div>

ML-KEM and ML-DSA use small matrices of these polynomials, k × k for ML-KEM with k = 2, 3 or 4, which is why they are called module lattices. The middle setting, ML-KEM-768, works in 3 × 256 = 768 dimensions. The public matrix isn't even transmitted: both sides expand it from a 32-byte seed ([FIPS 203](sources.md#fips-203)).

??? note "For the curious: why q = 3329, and what the structure costs"
    The ring is Z_q[X]/(X²⁵⁶ + 1). The prime 3329 is chosen so that 3328 = 2⁸ × 13, which means 256th roots of unity exist modulo q. That lets multiplication be done with a number-theoretic transform, a fast Fourier transform over the integers modulo q, in about n log n steps instead of n². ML-DSA uses q = 8,380,417 for the same reason ([FIPS 204](sources.md#fips-204)).

    Structure is a trade. It shrinks keys and speeds everything up, and it gives an attacker more to work with. On 30 November 2026 Anthropic published a quantum algorithm, found by an AI model, that exploits exactly this kind of structure; an independent review group judged that it is far from threatening ML-KEM or ML-DSA at their real sizes and expects it to be improved ([sources](sources.md#cirg-1)). FrodoKEM, below, avoids the ring altogether and pays for it in size.

## ML-KEM: noisy ElGamal, made safe

### Step 1: encryption that tolerates noise

Recall ElGamal. The public key is h = gˣ. To encrypt, pick r and send gʳ and hʳ·m. The receiver computes (gʳ)ˣ = hʳ and divides it out. Both sides share the mask hʳ = gˣʳ.

ML-KEM's inner encryption scheme, which FIPS 203 calls K-PKE, has the same structure, with short vectors in place of exponents.

- **Key generation.** Pick short s and e. Publish t = A·s + e and the seed for A.
- **Encryption** of 256 bits m, one per coefficient. Pick short r, e₁ and e₂. Send u = Aᵀ·r + e₁ and v = tᵀ·r + e₂ + 1665·m. Here u plays the part of gʳ and tᵀ·r the part of hʳ.
- **Decryption.** Compute v − sᵀ·u. Everything cancels except 1665·m plus a noise term, eᵀ·r + e₂ − sᵀ·e₁. Each part is a sum of products of short numbers, so the noise is small, and rounding each coefficient to 0 or to 1665 (about q/2) recovers the bits.

The mask is shared only approximately, because each side's copy carries different small errors. Rounding absorbs the difference, provided the noise stays under q/4 in every coefficient. To shrink the ciphertext, ML-KEM also rounds u and v to fewer bits before sending them, which adds noise of its own. The demo runs this inner encryption at the real sizes: watch where the 256 coefficients fall, then turn the noise up until bits start to flip.

<div class="cs-pqc-demo" data-demo="noise" markdown="0"><noscript><p>This demo needs JavaScript. At ML-KEM's real parameters the noise in each decrypted coefficient stays within a few hundred of its target, well inside the margin of 832 at which a bit would flip. Widen the noise and some of the 256 bits decrypt wrongly.</p></noscript></div>

Rounding can, very rarely, go wrong. FIPS 203 puts the chance that a ciphertext fails to decrypt at about 2⁻¹³⁹ for ML-KEM-512, 2⁻¹⁶⁵ for ML-KEM-768 and 2⁻¹⁷⁵ for ML-KEM-1024 ([source](sources.md#fips-203)). Correctness is a probability, chosen to be negligible.

### Step 2: from encryption to a key encapsulation mechanism

K-PKE on its own is secure only against an eavesdropper. An attacker who can send altered ciphertexts and watch whether the result decrypts properly can learn the secret a coefficient at a time, because each answer reveals whether the noise crossed a boundary. ML-KEM closes this with the Fujisaki-Okamoto transform, in a modular form analysed by Hofheinz, Hövelmanns and Kiltz ([source](sources.md#fo-hhk)).

- **Encapsulate.** Pick a random 32-byte m. Hash it with the public key to get both the shared key K and all the randomness for encryption. Encrypt m with that randomness and send the ciphertext. Encryption is now a deterministic function of m.
- **Decapsulate.** Decrypt to get m′, re-derive the key and the randomness from it, and encrypt m′ again. If the result matches the ciphertext received, output the key. If it doesn't, output a key derived by hashing the ciphertext with a secret value z kept in the private key.

That last step is called implicit rejection. A tampered ciphertext gets no error message, only a key that looks like any other and will not match the sender's, so the connection fails later in the protocol and the attacker learns nothing from the timing or the reply. This is why ML-KEM keys can safely be reused, although in TLS they are generated fresh for each connection. The page [Protocol migration: TLS case study](from-classical.md#why-a-kem-and-not-key-agreement) explains why this design returns to encapsulation without bringing back the weaknesses of RSA key transport.

<div class="cs-fit" markdown="1">

| | ML-KEM-512 | ML-KEM-768 | ML-KEM-1024 |
|---|---|---|---|
| NIST category | 1 | 3 | 5 |
| k (polynomials per vector) | 2 | 3 | 4 |
| Noise widths η₁, η₂ | 3, 2 | 2, 2 | 2, 2 |
| Rounding d_u, d_v (bits kept) | 10, 4 | 10, 4 | 11, 5 |
| Public key | 800 bytes | 1,184 bytes | 1,568 bytes |
| Ciphertext | 768 bytes | 1,088 bytes | 1,568 bytes |
| Private key | 1,632 bytes | 2,400 bytes | 3,168 bytes |
| Shared key | 32 bytes | 32 bytes | 32 bytes |

</div>

<small>Source: [FIPS 203](sources.md#fips-203), Tables 1 to 3. All three share n = 256 and q = 3329.</small>

??? note "For the curious: the details an implementer meets"
    - **Hashes.** H is SHA3-256, G is SHA3-512 (split into the key and the randomness) and J is SHAKE256, used for the implicit-rejection key. The matrix A is expanded from its seed with SHAKE128 ([FIPS 203](sources.md#fips-203)).
    - **Input checks.** An encapsulation key must re-encode to itself, which rules out coefficients at or above q. A ciphertext must have exactly the right length, and that check runs on every decapsulation. A private key carries a hash of its public key, which can be checked.
    - **Keys as seeds.** The whole key pair can be regenerated from 64 bytes of seed (d and z), and FIPS 203 allows storing the seed instead of the expanded private key, with the same safeguards as the key itself.
    - **Timing.** Decapsulation must run in constant time, including the comparison and the choice between the two keys. A division by q whose duration depended on secret data was enough to recover keys from several early implementations ([KyberSlash](sources.md#kyberslash)).

## ML-DSA: Schnorr with aborts

### Schnorr, step by step

A Schnorr signature commits to a random value, derives a challenge by hashing the commitment with the message, and responds with the random value plus the challenge times the private key. ML-DSA does the same with short vectors ([FIPS 204](sources.md#fips-204)).

<div class="cs-fit" markdown="1">

| Step | Schnorr (and EdDSA) | ML-DSA |
|---|---|---|
| Private key | a number x | short vectors s₁ and s₂ |
| Public key | X = x·G | t = A·s₁ + s₂, of which the high bits t₁ are published |
| Commit | random k; R = k·G | random y with coefficients up to γ₁; w = A·y; keep the high bits w₁ |
| Challenge | c = H(R, X, m) | c = H(μ, w₁), expanded to a polynomial with τ coefficients equal to ±1 and the rest 0 |
| Respond | s = k + c·x | z = y + c·s₁, **then check z and start again if it fails** |
| Verify | s·G = R + c·X | z is short, and the high bits of A·z − c·t₁·2ᵈ, corrected by a hint, equal w₁ |

</div>

Verification works because A·z − c·t = A·y + c·A·s₁ − c·(A·s₁ + s₂) = w − c·s₂, and c·s₂ is small, so the high bits usually survive. The signature carries a short hint that fixes the carries caused by publishing only the high bits of t. Forging a signature means finding a short z that satisfies the equations, which is the short-integer-solution problem; recovering the key means solving MLWE.

### Why it has to abort

In Schnorr, k is uniform modulo the group order, so k + c·x is uniform too and says nothing about x. Lattices don't allow that. The response z must be short, because shortness is what makes forgery hard, so y must be drawn from a limited range, and then z = y + c·s₁ is that range shifted by an amount that depends on the secret. Each signature would leak a little. Vadim Lyubashevsky's fix is to reject any attempt whose z falls near the edge of the range, and start again ([source](sources.md#lyubashevsky)). What survives is distributed identically whatever the secret. The demo shows one coefficient.

<div class="cs-pqc-demo" data-demo="abort" markdown="0"><noscript><p>This demo needs JavaScript. With y uniform between −12 and 12 and a secret-dependent shift of ±4, the values of z = y + shift reveal the secret about a third of the time. Rejecting every z outside −8 to 8 makes the two distributions identical, at the cost of discarding about a third of attempts.</p></noscript></div>

<div class="cs-fit" markdown="1">

| | ML-DSA-44 | ML-DSA-65 | ML-DSA-87 |
|---|---|---|---|
| NIST category | 2 | 3 | 5 |
| Matrix size (k, ℓ) | 4, 4 | 6, 5 | 8, 7 |
| Challenge weight τ | 39 | 49 | 60 |
| Public key | 1,312 bytes | 1,952 bytes | 2,592 bytes |
| Signature | 2,420 bytes | 3,309 bytes | 4,627 bytes |
| Private key | 2,560 bytes | 4,032 bytes | 4,896 bytes |
| Average attempts per signature | 4.25 | 5.1 | 3.85 |

</div>

<small>Source: [FIPS 204](sources.md#fips-204), Tables 1 and 2. All three share n = 256, q = 8,380,417 and d = 13.</small>

??? note "For the curious: randomness, pre-hashing and contexts"
    - **Hedged by default.** The random y is derived by hashing a private seed, the message representative μ and 32 fresh random bytes. With the random bytes set to zero you get the deterministic variant, which FIPS 204 advises against where side-channel attacks are a concern. Because y always depends on the private seed and the message, a failed random number generator degrades to deterministic signing rather than revealing the key, unlike ECDSA's nonce. That last point is our reading of the algorithm.
    - **Message representative.** μ is a 64-byte hash of the public key's hash and the message. FIPS 204 allows it to be computed outside the module that holds the key, which helps hardware security modules sign large messages.
    - **Pure and pre-hash.** Pure ML-DSA signs the message itself. HashML-DSA signs a hash of it, with the hash function's identifier bound in, and is a distinct algorithm with its own domain separator: a signature made one way does not verify the other way. Both accept an optional context string of up to 255 bytes.

## FN-DSA: hash-and-sign with a trapdoor

FN-DSA, the standard NIST is preparing from Falcon, follows RSA's pattern instead of Schnorr's: hash the message to a target and use a private trapdoor to produce something only the key holder could ([source](sources.md#fips-206)). The public key is a polynomial h. To sign, hash the message with a random salt to a target c, and find short polynomials s₁ and s₂ with s₁ + s₂·h = c, modulo q = 12,289. Only s₂ and the salt are sent; the verifier recomputes s₁ and checks that both are short. Anyone can find some solution; finding a short one needs the private key, a short basis of the lattice, which is the tidy basis of the demo in [How it works](how-it-works.md#the-new-mathematics-lattices).

There is a trap in that picture. If the signer simply rounds with the tidy basis, as that demo does, each signature's offset from the target lies inside a box whose shape is the private basis. Collect enough signatures and the box, and with it the key, can be reconstructed. That is how the early schemes GGH and NTRUSign were broken ([source](sources.md#nguyen-regev)). Gentry, Peikert and Vaikuntanathan showed the fix in 2008: sample the signature at random from a discrete Gaussian distribution centred on the target, whose shape reveals nothing about the basis used ([source](sources.md#gpv)). Falcon does this with a fast Fourier sampler.

The result is the smallest of the lattice signatures: 666 bytes, with an 897-byte public key, at FN-DSA-512 ([source](sources.md#fips-206)). The cost is implementation difficulty. The sampler uses floating-point arithmetic that must run in constant time, which is hard to guarantee across processors, and when we last checked, on 7 December 2026, NIST had not yet published its standard, FIPS 206, even as a draft for comment ([source](sources.md#nist-pqc-status)).

## SLH-DSA: signatures from a hash function

SLH-DSA trusts nothing but its hash function. It is built in four layers, each fixing a limit of the one below ([FIPS 205](sources.md#fips-205)).

1. **Lamport's one-time signature** (1979). Publish the hashes of two secrets for each bit of a message digest, and sign by revealing one secret per bit ([source](sources.md#lamport)). It is safe for one message and very large.
2. **Winternitz chains.** Sign four bits at once: hash a secret up to 15 times, publish the end of the chain, and sign a digit by revealing the point that many steps along. A checksum stops a forger walking chains forwards to raise digits ([source](sources.md#wots-plus)). Try forging below.
3. **Merkle trees.** Hash many one-time public keys together in a binary tree, and publish only the root. A signature includes the path from its one-time key to the root ([source](sources.md#merkle)).
4. **A hypertree with a few-time signature at the bottom.** Trees are stacked, each signing the root of the tree below, and the bottom signs a key for FORS, a scheme safe for a few messages. The signer picks the leaf pseudorandomly from the message and a secret, and the tree is large enough that reusing one does little harm. That makes the scheme stateless ([source](sources.md#sphincs-plus)).

<div class="cs-pqc-demo" data-demo="wots" markdown="0"><noscript><p>This demo needs JavaScript. It signs a message with six Winternitz chains of 15 hashes each: four for digits of the message's hash and two for a checksum. A forger can hash forwards from a signature but not backwards, and the checksum guarantees that any different message needs at least one chain walked backwards.</p></noscript></div>

<div class="cs-tree" role="img" aria-label="The layers of an SLH-DSA signature: a top Merkle tree whose root is the public key, middle trees each signing the root below with a Winternitz key, and a FORS few-time signature on the message at the bottom">
<div class="cs-tree-layer"><span class="cs-tree-what">Top tree</span><span class="cs-tree-nodes"><span class="cs-tree-node is-path">root = public key (32 bytes at the 128-bit level)</span></span></div>
<div class="cs-tree-layer"><span class="cs-tree-what">Each layer</span><span class="cs-tree-nodes"><span class="cs-tree-node is-wots">Winternitz signature</span> on the root below, <span class="cs-tree-node is-path">authentication path</span> up its own tree</span></div>
<div class="cs-tree-layer"><span class="cs-tree-what">Bottom</span><span class="cs-tree-nodes"><span class="cs-tree-node is-fors">FORS signature</span> on the message digest, under a key the bottom tree signs</span></div>
</div>

The two 128-bit parameter sets show the trade. SLH-DSA-128s, for small, stacks 7 layers over a total height of 63 and signs in 7,856 bytes, slowly. SLH-DSA-128f, for fast, stacks 22 layers over a height of 66 and signs in 17,088 bytes, much faster. Both have a 32-byte public key ([FIPS 205](sources.md#fips-205)).

LMS and XMSS, in [SP 800-208](sources.md#sp-800-208), use the same chains and trees without the few-time layer or the pseudorandom choice of leaf. Instead the signer keeps a counter and uses each one-time key exactly once, in order. They are smaller and faster, and catastrophic if the counter is ever reused, for instance by restoring a backup or cloning a virtual machine. The NSA specifies them for signing software and firmware in national security systems ([source](sources.md#cnsa-faq)), where one well-controlled device holds the key.

## The backups

NIST selected **HQC** in March 2025 as a backup to ML-KEM built on different mathematics ([source](sources.md#nist-hqc)). Its standard, FIPS 207, had not been published even as a draft for comment when we last checked, on 7 December 2026: NIST's project page lists HQC only as selected, and an IETF draft notes the same ([sources](sources.md#nist-pqc-status)). HQC hides a message in a codeword of a public error-correcting code and adds random errors that only the key holder can strip off, which is the coding-theory counterpart of adding small noise; its security rests on decoding quasi-cyclic codes. At the lowest level its 2025 specification gives a 2,241-byte public key and a 4,433-byte ciphertext, against ML-KEM-512's 800 and 768 ([source](sources.md#hqc-spec)).

Two older designs were standardised by ISO in June 2026, in an amendment to ISO/IEC 18033-2 ([source](sources.md#iso-18033-2-amd2)).

- **Classic McEliece** dates from 1978 and hides a binary Goppa code behind a scrambled public description. Its public keys are enormous and its ciphertexts tiny: 261,120 bytes and 96 bytes at the lowest level ([source](sources.md#mceliece-impl)). That suits a key published once and used for many messages. Germany's BSI advised in 2026 against using it for new developments, while saying no practical attack exists ([status page](status.md#the-meters)).
- **FrodoKEM** is learning with errors without the ring: plain random matrices, the most conservative kind of lattice, at the cost of keys and ciphertexts of about 10 kilobytes at the lowest level. It is not a NIST standard, and Germany's BSI recommends it at its higher security levels ([source](sources.md#frodokem)).

## What the security levels mean

NIST asked for parameter sets in five categories, each defined by a symmetric task that is easier to reason about: category 1 is at least as hard to break as finding an AES-128 key, category 3 an AES-192 key and category 5 an AES-256 key, with categories 2 and 4 matched to finding collisions in SHA-256 and SHA-384 ([source](sources.md#nist-cfp-2016)). So ML-KEM-768 is category 3, and ML-DSA-44 is category 2.

The figures you may see quoted in bits for lattice schemes, such as about 183 bits for ML-KEM-768 against classical attacks, are estimates of the best known attack under a cost model ([source](sources.md#kyber-spec)). They are not directly comparable with the security strengths quoted for RSA and elliptic curves, and the category, not the bit estimate, is what the standards promise.

**Check yourself:** you should now be able to explain why adding small errors turns easy algebra into a hard problem, why one polynomial can stand for a whole matrix, how ML-KEM's decryption tolerates noise and why it re-encrypts, why ML-DSA throws some signatures away, and why SLH-DSA can be stateless while LMS cannot.

Next: [Protocol migration: TLS case study](from-classical.md), which follows TLS from RSA and elliptic curves to key encapsulation and post-quantum certificates, and lists the habits that catch out classical cryptographers.

<small>The demos' code is in the [research repository](repo:site/assets/javascripts/pqc-inside.js) (MIT licence), with tests that check the arithmetic against an independent method.</small>
