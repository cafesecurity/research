---
title: "Coming from RSA and elliptic curves: key encapsulation, and the habits that catch classical cryptographers out"
description: "Why post-quantum key establishment uses a key encapsulation mechanism rather than Diffie-Hellman-style key agreement, why that doesn't bring back the problems of RSA key transport that TLS 1.3 removed, how RSA key transport, ECDHE and ML-KEM compare, how hybrid key exchange such as X25519MLKEM768 works, why there is no practical post-quantum Diffie-Hellman, and twelve differences that surprise people who know RSA, ECDH and ECDSA."
---

# Coming from RSA and elliptic curves

This page is for readers who know classical public-key cryptography well and are meeting the post-quantum algorithms for the first time. It explains the biggest structural change, from key agreement to key encapsulation, compares the three ways TLS has established keys, describes the hybrid key exchange that browsers use today, and then lists the differences that most often catch people out. [Inside the algorithms](inside.md) explains how the algorithms themselves work.

!!! abstract "Key takeaways"
    - TLS 1.3 dropped *static* RSA key transport so that every session has forward secrecy. The same long-lived key protected every session, and its padding had leaked for years. Encapsulation itself was never the problem.
    - Ephemeral Diffie-Hellman in TLS 1.3 already works like a key encapsulation mechanism, so ML-KEM fits the same two messages, with a fresh key pair each time. Browsers run it alongside X25519 in a hybrid, so an attacker has to break both.
    - Lattices give only approximate agreement, and no practical post-quantum Diffie-Hellman exists, so designs that combine two parties' long-term keys without messages need rethinking.
    - Expect decryption that can fail, signing that retries, bigger messages, keys stored as seeds and side channels in new places.

## Why a KEM and not key agreement { #why-a-kem-and-not-key-agreement }

### Three ways to establish a key

Two parties can arrive at a shared secret key in three ways. In **key transport** one side picks the secret and encrypts it to the other's public key, as TLS 1.2 did with RSA. In **key agreement** both sides contribute and compute the same secret, as Diffie-Hellman does. A **key encapsulation mechanism** (KEM) is defined by three operations: the receiver generates a key pair, the sender runs encapsulation on the public key to get a fresh shared secret and a ciphertext, and the receiver runs decapsulation on the ciphertext to get the same secret ([source](sources.md#sp-800-227)).

<div class="cs-flows" role="group" aria-label="Three key exchanges compared">
<div class="cs-flow is-old">
<h4>TLS 1.2 with RSA key transport (removed)</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Hello</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Certificate carrying its <strong>long-term</strong> RSA public key</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Picks a 48-byte secret and encrypts it to that key (256 bytes for RSA-2048)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r">Decrypts it with the long-term private key</span></div>
<p class="cs-flow-note">Anyone who obtains the server's private key, now or in ten years, can decrypt every session they recorded.</p>
</div>
<div class="cs-flow">
<h4>TLS 1.3 with ephemeral elliptic-curve Diffie-Hellman</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Fresh a; sends a·G (32 bytes for X25519)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Fresh b; sends b·G; signs the handshake</span></div>
<div class="cs-flow-step is-local"><span class="cs-flow-l">Computes a·(b·G)</span><span class="cs-flow-arrow">=</span><span class="cs-flow-r">Computes b·(a·G)</span></div>
<p class="cs-flow-note">Both private values, a and b, are thrown away after the handshake, which gives forward secrecy.</p>
</div>
<div class="cs-flow is-pq">
<h4>TLS 1.3 with ML-KEM-768 (the post-quantum half of the hybrid)</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Fresh key pair; sends the public key (1,184 bytes)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Encapsulates: gets the secret, sends the ciphertext (1,088 bytes); signs the handshake</span></div>
<div class="cs-flow-step is-local"><span class="cs-flow-l">Decapsulates: gets the same secret</span><span class="cs-flow-arrow">=</span><span class="cs-flow-r">Already has it</span></div>
<p class="cs-flow-note">The key pair is used once and thrown away, which gives forward secrecy, as with ECDHE.</p>
</div>
</div>

The flows follow RFC 5246 for TLS 1.2 ([source](sources.md#rfc-5246)), RFC 8446 for TLS 1.3 ([source](sources.md#rfc-8446)), RFC 7748 for X25519 ([source](sources.md#rfc-7748)) and FIPS 203 and RFC 10024 for ML-KEM ([sources](sources.md#fips-203)). Real handshakes carry more messages; these are the ones that establish the key.

### Side by side { #side-by-side }

<div class="cs-fit" markdown="1">

| | RSA key transport (TLS 1.2) | ECDHE with X25519 (TLS 1.3) | ML-KEM-768 (TLS 1.3, in the hybrid) |
| --- | --- | --- | --- |
| **Who chooses the secret** | The client alone | Both sides; neither can choose it | The side that encapsulates (the server in TLS), from its own randomness and a hash of the public key |
| **Whose public key is used** | The server's long-term key, from its certificate | A fresh key from each side | A fresh key pair made by the client |
| **Sent by the client** | The encrypted secret: 256 bytes with RSA-2048 | 32 bytes | The public key: 1,184 bytes |
| **Sent by the server** | Its certificate | 32 bytes, and a signature | The ciphertext: 1,088 bytes, and a signature |
| **Do both sides do the same thing?** | No: the client encrypts, the server decrypts | Yes: each multiplies the other's point by its own secret | No: the client generates keys and decapsulates, the server encapsulates |
| **Forward secrecy** | No | Yes | Yes, because TLS uses a fresh key pair each time |
| **A malformed message** | The padding check can leak through errors or timing (Bleichenbacher's attack) | There is no padding to check | Decapsulation returns an unrelated key and no error (implicit rejection) |
| **Does it prove who the server is?** | Yes, implicitly: only the holder of the private key can finish the handshake | No: the server signs the handshake | No: the server signs the handshake |
| **Rests on** | The difficulty of factoring large numbers | The elliptic-curve discrete logarithm problem | The module learning with errors problem (Module-LWE) |
| **Against a large quantum computer** | Broken by Shor's algorithm | Broken by Shor's algorithm | No efficient quantum attack known |

</div>

Sources: RFC 5246, RFC 7748, RFC 8446, FIPS 203 and RFC 10024 for the messages and sizes ([source](sources.md#rfc-10024)); Bleichenbacher for the padding oracle ([source](sources.md#bleichenbacher)); Shor for the quantum attack ([source](sources.md#shor)). For the current state of attacks on lattices, see [where things stand](status.md).

The last two rows are why the move is needed; the rows above them are why ML-KEM is closer to ECDHE than to RSA key transport, even though, like RSA, it has one side encrypt something to the other's public key.

### What TLS 1.3 removed, and why

TLS 1.3 removed the static RSA and static Diffie-Hellman key exchanges, so that every public-key key exchange it allows provides forward secrecy ([source](sources.md#rfc-8446)). RSA key transport had two weaknesses, and neither came from encapsulation as such. The RFC gives forward secrecy as its reason; the padding oracle was the other long-standing weakness.

- **The same key for every session.** The server's long-lived RSA private key could decrypt every session it had ever protected. Anyone who recorded traffic and later obtained that key, by theft, by legal compulsion or one day with a quantum computer, could read all of it. That is the [harvest now, decrypt later](how-it-works.md#what-is-at-risk-first-harvest-now-decrypt-later) risk on the scale of one server.
- **A padding oracle.** RSA encryption with PKCS #1 version 1.5 padding let an attacker learn, from error messages or timing, whether a crafted ciphertext decrypted to something well formed. Daniel Bleichenbacher showed in 1998 that enough such answers let an attacker decrypt a recorded session ([source](sources.md#bleichenbacher)). TLS 1.2 told servers to hide the difference ([source](sources.md#rfc-5246)), and the ROBOT study still found the flaw exploitable in widely used products in 2017 ([source](sources.md#robot)).

### Why encapsulation doesn't bring them back

ML-KEM as TLS 1.3 uses it avoids both. The first fix comes from how TLS uses it, the second from how ML-KEM is built.

- **The key pair is ephemeral.** The client generates a fresh ML-KEM key pair for each handshake and discards it, just as it does its X25519 key, so a later compromise reveals nothing about past sessions. NIST's guidance says an ephemeral KEM key pair is used for one key establishment and destroyed promptly ([source](sources.md#sp-800-227)).
- **There is no oracle.** Decapsulation re-encrypts and compares, and a ciphertext that fails the check still produces a key, just a useless one, with no error to observe ([how this works](inside.md#step-2-from-encryption-to-a-key-encapsulation-mechanism)). This check, a form of the Fujisaki-Okamoto transform ([source](sources.md#fo-hhk)), is what makes ML-KEM secure against chosen-ciphertext attacks, and it is why an ML-KEM key could safely be reused if a protocol needed that.

TLS 1.3 was already organised this way. Ephemeral Diffie-Hellman can itself be written as a KEM: the encapsulation key is one party's public value and the "ciphertext" is the other party's fresh public value, a construction NIST's KEM guidance sets out in section 5.1.1 ([source](sources.md#sp-800-227)). TLS 1.3 sends one value each way in a single round trip, so ML-KEM fits into the same messages. In the [hybrid](#hybrid) that browsers use, the client's share is an ML-KEM-768 public key followed by an X25519 value, and the server's share is the ML-KEM ciphertext followed by its X25519 value ([source](sources.md#rfc-10024)). What changes is that the two sides no longer do the same thing: the client must generate the key pair and the server must encapsulate.

### Why there is no post-quantum Diffie-Hellman

Diffie-Hellman works because the operation commutes exactly: a·(b·G) and b·(a·G) are the same point. The lattice version doesn't. Take a public matrix A and small secret vectors s, e, r and e′. Alice publishes A·s + e and Bob publishes Aᵀ·r + e′. Alice multiplies Bob's value by her secret s, and Bob multiplies Alice's value by his secret r. Both get rᵀ·A·s plus a small error, but the errors differ (e′ᵀ·s for Alice, eᵀ·r for Bob), so their results agree only approximately.

To turn approximate agreement into exact agreement, one side has to send a hint saying which side of a rounding boundary its value fell, a technique called reconciliation, due to Jintai Ding (2012) and Chris Peikert (2014) ([source](sources.md#reconciliation)). That hint can only be computed after seeing the other side's value, so the exchange stops being two independent messages and becomes a request and a reply, which is a KEM. The NewHope designers then showed it is simpler to have one side encrypt a random key to the other ([source](sources.md#newhope-simple)), and that is what ML-KEM does.

A genuinely commutative post-quantum candidate does exist. CSIDH, from 2018, uses isogenies between elliptic curves ([source](sources.md#csidh)), but it is slow, its security against quantum attacks has been disputed ([source](sources.md#csidh-quantum)), and no standards body has adopted it. SIDH, a different isogeny scheme, was broken on a classical computer in 2022 ([source](sources.md#castryck-decru)).

### What that means for protocols

Some protocols combine two parties' long-term Diffie-Hellman keys without exchanging any messages (a non-interactive key exchange), or mix long-term and ephemeral keys to get authentication for free. Those designs can't be translated one for one, because a KEM needs the recipient's public key before anything can be encapsulated to it, and possession of a KEM key proves nothing until someone has sent you a ciphertext.

- **Signal** moved from X3DH to PQXDH, which keeps the elliptic-curve Diffie-Hellman steps and adds a KEM shared secret to the mix. Signal's specification says plainly that its authentication still relies on the discrete logarithm problem, so it is not yet quantum-secure ([source](sources.md#pqxdh)).
- **Authenticated handshakes** that use static Diffie-Hellman keys, such as many Noise protocol patterns and WireGuard, need redesigning, usually around KEMs and sometimes signatures. One research proposal, KEMTLS, authenticates the server with a KEM instead of a signature ([source](sources.md#kemtls)).
- **TLS 1.3** needs no redesign of its key exchange, because that was already ephemeral and authentication comes from signatures. Its certificates and signatures need their own move to post-quantum algorithms, covered [below](#which-signature).

## Hybrid key exchange { #hybrid }

A hybrid key exchange runs a classical key exchange and a post-quantum KEM side by side, in the same messages, and derives the session keys from both shared secrets. NIST's guidance puts the aim plainly: a well-designed scheme of this kind is secure if at least one of its components is ([source](sources.md#sp-800-227)). X25519 has had two decades of study but falls to a large quantum computer; ML-KEM resists the quantum attacks we know of, but its mathematics and its implementations are younger. A hybrid covers each against the other's weakness. France's ANSSI and Germany's BSI both recommend combining post-quantum with classical algorithms ([ANSSI](sources.md#anssi-hybrid), [BSI](sources.md#bsi-tr-02102)).

In TLS 1.3 the hybrid is simply another key-exchange group. RFC 10024 defines three; the one browsers offer by default is X25519MLKEM768 ([source](sources.md#rfc-10024), [defaults](sources.md#cloudflare-defaults)). Each side's key share is the two components joined end to end:

<div class="cs-bytes" role="group" aria-label="What X25519MLKEM768 sends and derives">
<div class="cs-bytes-row"><span class="cs-bytes-what">Client's key share, 1,216 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:1184">ML-KEM-768 public key, 1,184 bytes</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519, 32</span></span></div>
<div class="cs-bytes-row"><span class="cs-bytes-what">Server's key share, 1,120 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:1088">ML-KEM-768 ciphertext, 1,088 bytes</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519, 32</span></span></div>
<div class="cs-bytes-row"><span class="cs-bytes-what">Shared secret, 64 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:32">ML-KEM secret, 32</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519 secret, 32</span></span></div>
<p class="cs-flow-note">The 64-byte secret goes into the TLS 1.3 key schedule where the ECDHE secret used to go. Teal marks the post-quantum part, red the elliptic-curve part. Source: RFC 10024.</p>
</div>

- **The order is ML-KEM first** in X25519MLKEM768, and the elliptic-curve part first in the other two groups, SecP256r1MLKEM768 and SecP384r1MLKEM1024. RFC 10024 puts this down to historical reasons and to which component a FIPS-validated implementation needs to certify ([source](sources.md#rfc-10024)). Implementations must follow the order exactly.
- **The two secrets are concatenated,** not hashed with the ciphertexts as NIST's generic combiner recommends. Habit 9 [below](#habits-that-catch-classical-cryptographers-out) explains why that is sound inside TLS.
- **It falls back cleanly.** A client normally offers the hybrid and plain X25519; a server that doesn't support the hybrid picks X25519, as TLS 1.3's group negotiation allows ([source](sources.md#rfc-8446)). The cost is size: about 1.2 kilobytes each way, enough to push the browser's first message past one packet ([habit 3](#habits-that-catch-classical-cryptographers-out)).
- **It protects only the key exchange.** Certificates and handshake signatures are still classical, so a hybrid key exchange stops recorded traffic being decrypted later but does nothing against an attacker who can forge signatures at the time of the connection.
- **It hedges against classical surprises too.** If a faster classical attack on elliptic curves were confirmed, a hybrid connection would still be as strong as ML-KEM. That is our reading, and it is why the [December 2026 page](december-2026.md) advises turning it on under each explanation of that month's warnings that it considers.

The [hybrid demo](how-it-works.md#on-its-own-or-in-a-hybrid) lets you break one component or both and see what happens to the session key.

## Which signature { #which-signature }

NIST has chosen three new signature algorithms. Two are final standards and the third is still being written, and most organisations will use more than one.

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
- **FN-DSA is the compact one.** Its signatures are under a third the size of ML-DSA's. Falcon's signing uses floating-point arithmetic, which is hard to make constant-time and so exposed to side-channel attacks; verifying carries no such risk. NIST said in September 2026 that it plans to allow only fixed-point arithmetic for signing in FIPS 206, with one signing procedure exact enough to be checked against known-answer tests ([source](sources.md#fndsa-plan)). Wait for the final standard before using it in production ([source](sources.md#fips-206)).
- **For firmware, consider LMS or XMSS, the bookkeepers.** These stateful hash-based signatures are smaller and faster than SLH-DSA and are what the NSA prefers for firmware. The catch is that the signer must never reuse a one-time key, so they suit a tightly controlled build system and nothing else (sources: [NIST SP 800-208](sources.md#sp-800-208) and the [NSA's FAQ](sources.md#cnsa-faq)).

Sizes are for the smallest version of each, from [FIPS 204](sources.md#fips-204), [FIPS 205](sources.md#fips-205) and the [Falcon specification](sources.md#falcon-site); FN-DSA's final sizes may differ.

## Habits that catch classical cryptographers out

1. **Decryption can fail.** ML-KEM-768 fails to decrypt with a probability of about 2⁻¹⁶⁵ per ciphertext ([source](sources.md#fips-203)). That will never happen by chance in practice, but the possibility matters in the security proofs and some attacks, and it is why implementations must not reveal whether a decryption "worked".
2. **Signing can take several attempts.** ML-DSA needs on average between 3.85 and 5.1 attempts per signature, depending on the parameter set, so its signing time varies; FIPS 204 allows an implementation to cap the number of attempts and return an error ([source](sources.md#fips-204)). FN-DSA's sampler is randomised too ([source](sources.md#fips-206)). Verification is fast and runs once.
3. **Everything is bigger.** A key share grows from 32 bytes to more than a thousand, and an ML-DSA-44 signature is 2,420 bytes against 64 for Ed25519, so a certificate chain carrying several signatures and keys grows by kilobytes. With a post-quantum key share, a browser's first message no longer fits in one packet ([source](sources.md#chromium-clienthello)), and some servers that expected to read it in one go failed the connection instead of falling back ([source](sources.md#tldr-fail)). The [sizes demo](how-it-works.md#the-cost-is-size) shows the packets.
4. **Security levels are categories, not bit counts.** NIST rates each parameter set by comparison with breaking AES or SHA-2 ([source](sources.md#nist-cfp-2016)). The bit figures quoted for lattices are estimates under a cost model ([why](inside.md#what-the-security-levels-mean)).
5. **Private keys are seeds.** An ML-KEM key pair can be regenerated from 64 bytes, and FIPS 203 allows storing those instead of the expanded private key, with the same protection ([source](sources.md#fips-203)). ML-DSA keys are likewise generated from a 32-byte seed ([source](sources.md#fips-204)). Libraries differ in which form they import and export, so check before moving keys between them.
6. **Pure and pre-hash ML-DSA are different algorithms.** A signature made over a hash of the message with HashML-DSA does not verify as pure ML-DSA, or the reverse. Both take an optional context string, and both sides must use the same one ([source](sources.md#fips-204)).
7. **Signing is hedged by default.** ML-DSA mixes fresh randomness with the key and the message; a deterministic variant exists, and FIPS 204 advises against it where side channels are a concern ([source](sources.md#fips-204)). On our reading there is no equivalent of ECDSA's catastrophic repeated nonce ([why](inside.md#ml-dsa-schnorr-with-aborts)).
8. **There is no algebra to lean on.** Schnorr and BLS signatures combine neatly, which is what makes threshold signing, aggregation and adaptor signatures easy. Lattice and hash-based signatures don't, and their equivalents are still research. Our blockchain guide covers [what that breaks](../pq-blockchain/beyond.md).
9. **A hybrid needs a careful combiner.** Simply hashing two shared secrets together does not keep the guarantee against chosen-ciphertext attacks; NIST recommends hashing in both ciphertexts and both public keys as well ([source](sources.md#sp-800-227)). TLS concatenates the two secrets, as the [hybrid section](#hybrid) shows ([source](sources.md#rfc-10024)), which is sound in that setting because its key schedule also hashes the handshake messages that carry both public values. That last step is our explanation, not a quotation.
10. **Side channels have moved.** The places to protect are new: the comparison in decapsulation, divisions in compression ([KyberSlash](sources.md#kyberslash)), the attempts ML-DSA discards, which FIPS 204 requires to be destroyed ([source](sources.md#fips-204)), and FN-DSA's sampler, whether in floating-point or fixed-point arithmetic.
11. **A KEM doesn't authenticate.** With static Diffie-Hellman, being able to compute the shared secret proved who you were. With a KEM, authentication usually comes from signatures and certificates, as NIST's guidance notes ([source](sources.md#sp-800-227)).
12. **Post-quantum is not quantum.** Post-quantum algorithms run on the classical computers and networks you already have. Quantum key distribution is a different technology that needs special hardware, and nothing on these pages depends on it.

**Check yourself:** you should now be able to explain which two properties TLS 1.3 gained by dropping RSA key transport, why ML-KEM keeps both, what X25519MLKEM768 sends and why it combines two algorithms, why lattices can't give a Diffie-Hellman exchange, and which protocols that matters for.

Previous: [Inside the algorithms](inside.md). Next: [Where things stand](status.md).
