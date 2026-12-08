---
title: "Coming from RSA and elliptic curves: key encapsulation, and the habits that catch classical cryptographers out"
description: "Why post-quantum key establishment uses a key encapsulation mechanism rather than Diffie-Hellman-style key agreement, why that doesn't bring back the problems of RSA key transport that TLS 1.3 removed, why there is no practical post-quantum Diffie-Hellman, and twelve differences that surprise people who know RSA, ECDH and ECDSA."
---

# Coming from RSA and elliptic curves

This page is for readers who know classical public-key cryptography well and are meeting the post-quantum algorithms for the first time. It explains the biggest structural change, from key agreement to key encapsulation, and then lists the differences that most often catch people out. [Inside the algorithms](inside.md) explains how the algorithms themselves work.

!!! abstract "Key takeaways"
    - TLS 1.3 dropped *static* RSA key transport, because one long-lived key protected every session and its padding leaked. Encapsulation itself was never the problem.
    - Ephemeral Diffie-Hellman in TLS 1.3 already works like a key encapsulation mechanism, so ML-KEM fits the same two messages, with a fresh key pair each time.
    - Lattices give only approximate agreement, and no practical post-quantum Diffie-Hellman exists, so designs that combine two parties' long-term keys without messages need rethinking.
    - Expect decryption that can fail, signing that retries, bigger messages, keys stored as seeds and side channels in new places.

## Why a KEM and not key agreement { #why-a-kem-and-not-key-agreement }

### Three ways to establish a key

There are three ways to do it. In **key transport** one side picks the secret and encrypts it to the other's public key, as TLS 1.2 did with RSA. In **key agreement** both sides contribute and compute the same secret, as Diffie-Hellman does. A **key encapsulation mechanism** (KEM) is defined by three operations: the receiver generates a key pair, the sender runs encapsulation on the public key to get a fresh shared secret and a ciphertext, and the receiver runs decapsulation on the ciphertext to get the same secret ([source](sources.md#sp-800-227)).

<div class="cs-flows" role="group" aria-label="Three key exchanges compared">
<div class="cs-flow is-old">
<h4>TLS 1.2 with RSA key transport (removed)</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Hello</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Certificate with its <strong>long-term</strong> RSA key</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Picks the secret, encrypts it to that key</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r">Decrypts with the long-term key</span></div>
<p class="cs-flow-note">Steal the server's key, now or in ten years, and every recorded session opens.</p>
</div>
<div class="cs-flow">
<h4>TLS 1.3 with ephemeral elliptic-curve Diffie-Hellman</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Fresh a; sends a·G (32 bytes for X25519)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Fresh b; sends b·G; signs the handshake</span></div>
<div class="cs-flow-step is-local"><span class="cs-flow-l">Computes a·(b·G)</span><span class="cs-flow-arrow">=</span><span class="cs-flow-r">Computes b·(a·G)</span></div>
<p class="cs-flow-note">Both keys are thrown away after the handshake: forward secrecy.</p>
</div>
<div class="cs-flow is-pq">
<h4>TLS 1.3 with ML-KEM (inside the hybrid)</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Fresh key pair; sends the public key (1,184 bytes)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Encapsulates: gets the secret, sends the ciphertext (1,088 bytes); signs the handshake</span></div>
<div class="cs-flow-step is-local"><span class="cs-flow-l">Decapsulates: gets the same secret</span><span class="cs-flow-arrow">=</span><span class="cs-flow-r">Already has it</span></div>
<p class="cs-flow-note">The key pair is used once and thrown away: forward secrecy, as with ECDHE.</p>
</div>
</div>

### What TLS 1.3 removed, and why

TLS 1.3 removed the static RSA and static Diffie-Hellman key exchanges, so that every public-key key exchange it allows provides forward secrecy ([source](sources.md#rfc-8446)). There were two problems with RSA key transport, and neither was encapsulation as such.

- **One key for every session.** The server's long-lived RSA key decrypted every session it had ever protected. Anyone who recorded traffic and later obtained the key, by theft, by legal compulsion or one day with a quantum computer, could read all of it. That is harvest now, decrypt later in miniature.
- **A padding oracle.** RSA encryption with PKCS #1 version 1.5 padding let an attacker learn, from error messages or timing, whether a crafted ciphertext decrypted to something well formed. Daniel Bleichenbacher showed in 1998 that enough such answers decrypt a recorded session ([source](sources.md#bleichenbacher)), and the ROBOT study found the flaw still exploitable in widely used products in 2017 ([source](sources.md#robot)).

### Why encapsulation doesn't bring them back

ML-KEM in TLS fixes both by construction.

- **The key pair is ephemeral.** The client generates a fresh ML-KEM key pair for each handshake and discards it, exactly as it does its X25519 key, so a later compromise reveals nothing about past sessions. NIST's guidance says an ephemeral KEM key pair is used for one key establishment and destroyed as soon as possible ([source](sources.md#sp-800-227)).
- **There is no oracle.** Decapsulation re-encrypts and compares, and a ciphertext that fails the check still produces a key, just a useless one, with no error to observe ([how this works](inside.md#step-2-from-encryption-to-a-key-encapsulation-mechanism)). This is what makes ML-KEM secure against chosen-ciphertext attacks, and it is why its keys could safely be reused if a protocol needed that.

TLS 1.3 was already organised this way. Ephemeral Diffie-Hellman can itself be written as a KEM: the encapsulation key is one party's public value and the "ciphertext" is the other party's fresh public value, a construction NIST's KEM guidance sets out ([source](sources.md#sp-800-227)). TLS 1.3 sends one value each way in a single round trip, so ML-KEM slots into the same messages. In the hybrid browsers use, the client's share is an ML-KEM-768 public key followed by an X25519 value, and the server's share is the ML-KEM ciphertext followed by its X25519 value ([source](sources.md#rfc-10024)). What changes is that the two sides no longer do the same thing: the client must generate the key pair and the server must encapsulate.

### Why there is no post-quantum Diffie-Hellman

Diffie-Hellman works because the operation commutes exactly: a·(b·G) and b·(a·G) are the same point. Try the same with lattices. Alice publishes A·s + e and Bob publishes Aᵀ·r + e′, and each combines the other's value with their own secret. Both end up with sᵀ·A·r plus some small noise, but different noise, so their results agree only approximately.

To turn approximate agreement into exact agreement, one side has to send a hint saying which side of a rounding boundary its value fell, a technique called reconciliation, due to Jintai Ding (2012) and Chris Peikert (2014) ([source](sources.md#reconciliation)). That hint can only be computed after seeing the other side's value, so the exchange stops being two independent messages and becomes a request and a reply, which is a KEM. The NewHope designers then showed it is simpler to have one side encrypt a random key to the other ([source](sources.md#newhope-simple)), and that is what ML-KEM does.

A genuinely commutative post-quantum candidate does exist. CSIDH, from 2018, uses isogenies between elliptic curves ([source](sources.md#csidh)), but it is slow, its security against quantum attacks has been disputed ([source](sources.md#csidh-quantum)), and no standards body has adopted it. SIDH, a different isogeny scheme, was broken on a classical computer in 2022 ([source](sources.md#castryck-decru)).

### What that means for protocols

Some protocols combine two parties' long-term Diffie-Hellman keys with no messages at all, or mix long-term and ephemeral keys to get authentication for free. Those designs can't be translated one for one, because a KEM needs the recipient's public key before anything can be encapsulated to it, and possession of a KEM key proves nothing until someone has sent you a ciphertext.

- **Signal** moved from X3DH to PQXDH, which keeps the elliptic-curve Diffie-Hellman steps and adds a KEM shared secret to the mix. Signal's specification says plainly that its authentication still relies on the discrete logarithm problem, so it is not yet quantum-secure ([source](sources.md#pqxdh)).
- **Authenticated handshakes** that use static Diffie-Hellman keys, such as many Noise protocol patterns and WireGuard, need redesigning around KEMs and signatures. One research proposal, KEMTLS, authenticates the server with a KEM instead of a signature ([source](sources.md#kemtls)).
- **TLS** is unaffected, because its key exchange was already ephemeral and authentication comes from signatures.

## Which signature { #which-signature }

There are three new signature standards, two of them final, and most organisations will use more than one.

| | ML-DSA | SLH-DSA | FN-DSA |
| --- | --- | --- | --- |
| **Standard** | FIPS 204, final | FIPS 205, final | FIPS 206, not yet published |
| **Built on** | Lattices | Hash functions only | Lattices (it is Falcon) |
| **Signature, smallest version** | 2,420 bytes | 7,856 bytes | 666 bytes |
| **Public key, smallest version** | 1,312 bytes | 32 bytes | 897 bytes |
| **Speed** | Fast to sign and verify | Slow to sign; verifying is fine | Fast, but signing is intricate |
| **Main drawback** | Rests on newer mathematics | Size and signing speed | Hard to implement safely |
| **Use it for** | Most things: certificates, code signing, logins | Things signed rarely and trusted for decades, such as root certificates and firmware roots of trust | Where size matters most, such as certificate chains, once the standard is final |

- **ML-DSA is the all-rounder.** It is the one most products will ship first, and the NSA's suite for national security systems uses it (ML-DSA-87) ([source](sources.md#cnsa-faq)).
- **SLH-DSA is the hedge.** It relies only on the hash function, about as safe an assumption as exists, so it still stands if lattices turn out weaker than thought. The NSA has not approved it for national security systems ([source](sources.md#cnsa-faq)).
- **FN-DSA is the compact one.** Its signatures are under a third the size of ML-DSA's. Signing uses floating-point arithmetic, which is hard to make constant-time and so exposed to side-channel attacks; verifying carries no such risk. Wait for the final standard before using it in production ([source](sources.md#fips-206)).
- **For firmware, consider LMS or XMSS, the bookkeepers.** These stateful hash-based signatures are smaller and faster than SLH-DSA and are what the NSA prefers for firmware. The catch is that the signer must never reuse a one-time key, so they suit a tightly controlled build system and nothing else ([sources](sources.md#sp-800-208): NIST SP 800-208 and the [NSA's FAQ](sources.md#cnsa-faq)).

Sizes are for the smallest version of each, from FIPS 204, FIPS 205 and the Falcon specification ([sources](sources.md#fips-204)).

## Habits that catch classical cryptographers out

1. **Decryption can fail.** ML-KEM-768 fails to decrypt with a probability of about 2⁻¹⁶⁵ per ciphertext ([source](sources.md#fips-203)). That will never happen by chance in practice, but the possibility matters in the security proofs and some attacks, and it is why implementations must not reveal whether a decryption "worked".
2. **Signing can take several attempts.** ML-DSA needs on average between 3.85 and 5.1 attempts per signature, depending on the parameter set, so its signing time varies; FIPS 204 allows an implementation to cap the number of attempts and return an error ([source](sources.md#fips-204)). FN-DSA's sampler is randomised too ([source](sources.md#fips-206)). Verification is fast and runs once.
3. **Everything is bigger.** A key share grows from 32 bytes to more than a thousand, and an ML-DSA-44 signature is 2,420 bytes against 64 for Ed25519, so a certificate chain carrying several signatures and keys grows by kilobytes. With a post-quantum key share, a browser's first message no longer fits in one packet ([source](sources.md#chromium-clienthello)), and some servers that expected to read it in one go failed the connection instead of falling back ([source](sources.md#tldr-fail)). The [sizes demo](how-it-works.md#the-cost-is-size) shows the packets.
4. **Security levels are categories, not bit counts.** NIST rates each parameter set by comparison with breaking AES or SHA-2 ([source](sources.md#nist-cfp-2016)). The bit figures quoted for lattices are estimates under a cost model ([why](inside.md#what-the-security-levels-mean)).
5. **Private keys are seeds.** An ML-KEM key pair can be regenerated from 64 bytes, and FIPS 203 allows storing those instead of the expanded private key, with the same protection ([source](sources.md#fips-203)). ML-DSA keys are likewise generated from a 32-byte seed ([source](sources.md#fips-204)). Libraries differ in which form they import and export, so check before moving keys between them.
6. **Pure and pre-hash ML-DSA are different algorithms.** A signature made over a hash of the message with HashML-DSA does not verify as pure ML-DSA, or the reverse. Both take an optional context string, and both sides must use the same one ([source](sources.md#fips-204)).
7. **Signing is hedged by default.** ML-DSA mixes fresh randomness with the key and the message; a deterministic variant exists, and FIPS 204 advises against it where side channels are a concern ([source](sources.md#fips-204)). On our reading there is no equivalent of ECDSA's catastrophic repeated nonce ([why](inside.md#ml-dsa-schnorr-with-aborts)).
8. **There is no algebra to lean on.** Schnorr and BLS signatures combine neatly, which is what makes threshold signing, aggregation and adaptor signatures easy. Lattice and hash-based signatures don't, and their equivalents are still research. Our blockchain guide covers [what that breaks](../pq-blockchain/beyond.md).
9. **A hybrid needs a careful combiner.** Simply hashing two shared secrets together does not keep the guarantee against chosen-ciphertext attacks; NIST recommends hashing in both ciphertexts and both public keys as well ([source](sources.md#sp-800-227)). TLS concatenates the two secrets ([source](sources.md#rfc-10024)), which is sound in that setting because its key schedule also hashes the handshake messages that carry both public values. That last step is our explanation, not a quotation.
10. **Side channels have moved.** The places to protect are new: the comparison in decapsulation, divisions in compression ([KyberSlash](sources.md#kyberslash)), the attempts ML-DSA discards, which FIPS 204 requires to be destroyed ([source](sources.md#fips-204)), and FN-DSA's floating-point sampler.
11. **A KEM doesn't authenticate.** With static Diffie-Hellman, being able to compute the shared secret proved who you were. With a KEM, authentication usually comes from signatures and certificates, as NIST's guidance notes ([source](sources.md#sp-800-227)).
12. **Post-quantum is not quantum.** Post-quantum algorithms run on the classical computers and networks you already have. Quantum key distribution is a different technology that needs special hardware, and nothing on these pages depends on it.

**Check yourself:** you should now be able to explain which two properties TLS 1.3 gained by dropping RSA key transport, why ML-KEM keeps both, why lattices can't give a Diffie-Hellman exchange, and which protocols that matters for.

Previous: [Inside the algorithms](inside.md). Next: [Where things stand](status.md).
