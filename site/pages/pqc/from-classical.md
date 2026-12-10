---
title: "Protocol migration, a TLS case study: moving from RSA and elliptic curves to key encapsulation and post-quantum certificates"
description: "Protocol migration with TLS as the case study: what changes when a protocol moves from RSA and elliptic curves to post-quantum algorithms, why key exchange becomes a key encapsulation mechanism and how RSA key transport, ECDHE and ML-KEM compare, how the hybrid X25519MLKEM768 works, what post-quantum signatures do to certificates and certification authorities, why there is no practical post-quantum Diffie-Hellman, and twelve differences that surprise people who know RSA, ECDH and ECDSA."
---

# Protocol migration: TLS case study

This page is for readers who know RSA and elliptic-curve cryptography well and are meeting the post-quantum algorithms for the first time. It follows one protocol through the migration, TLS, the protocol behind HTTPS. TLS makes a good case study because one connection uses public-key cryptography for both of its jobs, agreeing a key and proving who the server is. The page takes each job in turn, then looks beyond TLS and lists the differences that most often catch people out. [Inside the algorithms](inside.md) explains how the algorithms themselves work.

!!! abstract "Key takeaways"
    - TLS uses public-key cryptography for two jobs, agreeing a key and proving who the server is. Key exchange moves first, because traffic recorded today can be decrypted later.
    - ML-KEM fits the two messages that ephemeral Diffie-Hellman already uses in TLS 1.3, and browsers run it in a hybrid with X25519.
    - Certificates must move before a quantum computer exists, starting with the keys of certification authorities. Post-quantum signatures make a certificate chain more than 30 times bigger.
    - No practical post-quantum Diffie-Hellman exists, so protocols that combine long-term Diffie-Hellman keys need redesigning, and implementers meet new habits: decryption that can fail, signing that retries and keys stored as seeds.

## One TLS connection, two jobs { #tls-two-jobs }

When a browser opens an HTTPS connection with TLS 1.3, public-key cryptography appears in several places, with keys held by the website, by certification authorities and by certificate transparency logs. Each use does one of two jobs: agreeing a fresh key to encrypt the connection, or proving that the server is the one named in the address bar. The diagram shows who holds which key, and the table below it says how long each key is relied on and what an attacker gains by recovering it.

<figure class="cs-tlsmap" role="group" aria-labelledby="tlsmap-cap">
<div class="cs-tlsmap-auth">
<div class="cs-tlsmap-box is-sign"><p class="cs-tlsmap-name">Root certification authority</p><p><strong>Root key</strong>, the longest-lived key here. The root's certificate is already in the browser's trust store.</p><p class="cs-tlsmap-act">Signs the intermediate's certificate</p></div>
<div class="cs-tlsmap-box is-sign"><p class="cs-tlsmap-name">Intermediate certification authority</p><p><strong>Intermediate key</strong>, relied on for years.</p><p class="cs-tlsmap-act">Signs the website's certificate</p></div>
<div class="cs-tlsmap-box is-sign"><p class="cs-tlsmap-name">Certificate transparency logs</p><p><strong>A key for each log.</strong></p><p class="cs-tlsmap-act">Each signs a promise to publish the certificate, called a signed certificate timestamp (SCT). Two or three SCTs usually go inside the certificate.</p></div>
</div>
<p class="cs-tlsmap-issue">Before any connection, the website obtains its certificate with the SCTs inside and installs it on its server, together with the intermediate's certificate.</p>
<div class="cs-tlsmap-conn">
<div class="cs-tlsmap-end"><p class="cs-tlsmap-name">Client (browser)</p><p>Holds the root certificates it trusts. In an ordinary HTTPS connection it has no long-term key of its own.</p></div>
<div class="cs-tlsmap-lanes">
<div class="cs-tlsmap-lane is-kex"><p class="cs-tlsmap-job">Job 1: agree a key</p><p><span class="cs-tlsmap-dir">Both ways:</span> <strong>key shares</strong>, X25519 and ML-KEM-768 in the hybrid. They are made fresh for this handshake and thrown away after it.</p></div>
<div class="cs-tlsmap-lane is-sign"><p class="cs-tlsmap-job">Job 2: prove who the server is</p><p><span class="cs-tlsmap-dir">Server to client:</span> the website's certificate, with its SCTs, and the intermediate's certificate.</p><p><span class="cs-tlsmap-dir">Server to client:</span> a signature over the whole handshake, made with the <strong>website key</strong> (CertificateVerify).</p><p><span class="cs-tlsmap-dir">The client checks</span> each signature in the chain up to a root it trusts, the SCTs, and the handshake signature.</p></div>
</div>
<div class="cs-tlsmap-end"><p class="cs-tlsmap-name">Server (website)</p><p><strong>Website key</strong>, relied on while a certificate that names it is valid: at most 200 days for each certificate now.</p></div>
</div>
<figcaption id="tlsmap-cap">Who holds which key in one HTTPS connection over TLS 1.3. A red bar marks signing keys, which do job 2, and a blue bar marks the fresh key-exchange keys of job 1. Simplified: the server can also send SCTs separately from the certificate, and a chain can have more than one intermediate. Sources: RFC 8446 for the handshake{src:rfc-8446}, RFC 10024 for the hybrid{src:rfc-10024}, Chrome's policy for certificate transparency{src:chrome-ct} and the CA/Browser Forum for certificate lifetimes{src:cabf-sc081}.</figcaption>
</figure>

<div class="cs-fit" markdown="1">

| What | Job | Whose private key | How long it is relied on | Can traffic recorded today be read later? |
| --- | --- | --- | --- | --- |
| **The key shares** each side sends | Agreeing the key | The client's and the server's, made fresh | One handshake | Yes, once the key exchange is broken. This is why it moves first. |
| **The server's signature over the handshake** (CertificateVerify) | Proving who the server is | The website's | As long as a certificate that names it is valid. Each certificate lasts at most 200 days now, 100 days from March 2027 and 47 days from March 2029, though a website can keep the same key when it renews. | No. A forgery helps only an attacker who is in the middle of the connection at the time. |
| **The signature on the website's certificate** | Proving who the server is | An intermediate certification authority's | Years | No, but an attacker who recovers this key can issue a certificate for any website. |
| **The signature on the intermediate's certificate** | Proving who the server is | A root certification authority's, trusted by the browser | The longest of any key here | No, but an attacker who recovers this key can create intermediates of their own, and through them certificates for any website. |
| **Signed certificate timestamps** (two or three) | Proving who the server is, by showing the certificate was publicly logged | Certificate transparency logs' | As long as browsers accept the log | No, but an attacker who recovers a log's key can forge its timestamps. |

</div>

Sources: RFC 8446 for the handshake{src:rfc-8446}, the CA/Browser Forum for certificate lifetimes{src:cabf-sc081} and Chrome's policy for certificate transparency{src:chrome-ct}. The last column is our reading.

The two jobs have different deadlines. Anything recorded today can be decrypted once the key exchange falls, so the key exchange has to be post-quantum before a quantum computer that can break it exists, which is the [harvest now, decrypt later](how-it-works.md#what-is-at-risk-first-harvest-now-decrypt-later) problem. A signature only has to resist forgery for as long as browsers trust the key that made it, so the certificates can move later than the key exchange. They cannot move much later, because root and intermediate keys are trusted for years, and changing them takes certification authorities, browsers and operating systems years too. The rest of this page takes the two jobs in turn.

## Agreeing the key: why a KEM and not key agreement { #why-a-kem-and-not-key-agreement }

### Three ways to establish a key

Two parties can arrive at a shared secret key in three ways. In **key transport** one side picks the secret and encrypts it to the other's public key, as TLS 1.2 did with RSA. In **key agreement** both sides contribute and compute the same secret, as Diffie-Hellman does. A **key encapsulation mechanism** (KEM) is defined by three operations: the receiver generates a key pair, the sender runs encapsulation on the public key to get a fresh shared secret and a ciphertext, and the receiver runs decapsulation on the ciphertext to get the same secret{src:sp-800-227}.

<div class="cs-flows" role="group" aria-label="Three key exchanges compared">
<div class="cs-flow is-old">
<h4>TLS 1.2 with RSA key transport (removed)</h4>
<div class="cs-flow-who"><span>Client</span><span></span><span>Server</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Hello</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r"></span></div>
<div class="cs-flow-step"><span class="cs-flow-l"></span><span class="cs-flow-arrow">←</span><span class="cs-flow-r">Certificate carrying its <strong>long-term</strong> RSA public key</span></div>
<div class="cs-flow-step"><span class="cs-flow-l">Picks a 48-byte secret and encrypts it to that key (256 bytes for RSA-2048)</span><span class="cs-flow-arrow">→</span><span class="cs-flow-r">Decrypts it with the long-term private key</span></div>
<p class="cs-flow-note">Anyone who obtains the server's private key, now or in 10 years, can decrypt every session they recorded.</p>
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

The flows follow RFC 5246 for TLS 1.2{src:rfc-5246}, RFC 8446 for TLS 1.3{src:rfc-8446}, RFC 7748 for X25519{src:rfc-7748}, and FIPS 203{src:fips-203} and RFC 10024{src:rfc-10024} for ML-KEM. Real handshakes carry more messages; these are the ones that establish the key.

### Side by side { #side-by-side }

<div class="cs-fit" markdown="1">

| | RSA key transport (TLS 1.2) | ECDHE with X25519 (TLS 1.3) | ML-KEM-768 (TLS 1.3, in the hybrid) |
| --- | --- | --- | --- |
| **Who chooses the secret** | The client alone | Both sides; neither can choose it | The side that encapsulates (the server in TLS), from its own randomness and a hash of the client's ML-KEM public key, so the secret is bound to that key |
| **Whose public key is used** | The server's long-term key, from its certificate | A fresh key from each side | A fresh key pair made by the client |
| **Sent by the client** | The encrypted secret: 256 bytes with RSA-2048 | 32 bytes | The public key: 1,184 bytes |
| **Sent by the server** | Its certificate | 32 bytes, and a signature | The ciphertext: 1,088 bytes, and a signature |
| **Do both sides do the same thing?** | No: the client encrypts, the server decrypts | Yes: each multiplies the other's point by its own secret | No: the client generates keys and decapsulates, the server encapsulates |
| **Forward secrecy** | No | Yes | Yes, because TLS uses a fresh key pair each time |
| **A malformed message** | The padding check can leak through errors or timing (Bleichenbacher's attack) | There is no padding to check | Decapsulation returns an unrelated key and no error (implicit rejection) |
| **Does it prove who the server is?** | Yes, implicitly: only the holder of the private key can finish the handshake | No: the server signs the handshake | No: the server signs the handshake |
| **Rests on** | The RSA problem, which is no harder than factoring the modulus | The elliptic-curve discrete logarithm problem | The module learning with errors problem (Module-LWE) |
| **Against a large quantum computer** | Broken by Shor's algorithm | Broken by Shor's algorithm | No efficient quantum attack known |

</div>

Sources: RFC 5246{src:rfc-5246}, RFC 7748{src:rfc-7748}, RFC 8446{src:rfc-8446}, FIPS 203{src:fips-203} and RFC 10024{src:rfc-10024} for the messages and sizes; Bleichenbacher for the padding oracle{src:bleichenbacher}; Shor for the quantum attack{src:shor}. For the current state of attacks on lattices, see [where things stand](status.md).

The last two rows show why the move is needed. The rows above them show that ML-KEM is closer to ECDHE than to RSA key transport, even though, like RSA key transport, it has one side encrypt something to the other's public key.

### What TLS 1.3 removed, and why

TLS 1.3 removed the static RSA and static Diffie-Hellman key exchanges, so that every public-key key exchange it allows provides forward secrecy{src:rfc-8446}. Forward secrecy is the reason the RFC gives. RSA key transport as TLS used it had a second long-standing weakness, a padding oracle, and neither weakness came from encapsulation as such.

- **The same key for every session.** The server's long-lived RSA private key could decrypt every session it had ever protected. Anyone who recorded traffic and later obtained that key, by theft, by legal compulsion or one day with a quantum computer, could read all of it. That is the [harvest now, decrypt later](how-it-works.md#what-is-at-risk-first-harvest-now-decrypt-later) risk on the scale of one server.
- **A padding oracle.** RSA encryption with PKCS #1 version 1.5 padding let an attacker learn, from error messages or timing, whether a crafted ciphertext decrypted to something well formed. Daniel Bleichenbacher showed in 1998 that enough such answers let an attacker decrypt a recorded session{src:bleichenbacher}. TLS 1.2 told servers to hide the difference{src:rfc-5246}, and the ROBOT study still found the flaw exploitable in widely used products in 2017{src:robot}.

### Why encapsulation doesn't bring them back

ML-KEM as TLS 1.3 uses it avoids both. The first fix comes from how TLS uses it, the second from how ML-KEM is built.

- **The key pair is ephemeral.** The client generates a fresh ML-KEM key pair for each handshake and discards it, just as it does its X25519 key, so a later compromise reveals nothing about past sessions. NIST's guidance says an ephemeral KEM key pair is used for one key establishment and destroyed promptly{src:sp-800-227}.
- **There is no oracle.** Decapsulation re-encrypts and compares, and a ciphertext that fails the check still produces a key, just a useless one, with no error to observe ([how this works](inside.md#step-2-from-encryption-to-a-key-encapsulation-mechanism)). This check, a form of the Fujisaki-Okamoto transform{src:fo-hhk}, is what makes ML-KEM secure against chosen-ciphertext attacks, and it is why an ML-KEM key could safely be reused if a protocol needed that.

TLS 1.3 was already organised this way. Ephemeral Diffie-Hellman can itself be written as a KEM: the encapsulation key is one party's public value and the "ciphertext" is the other party's fresh public value, a construction NIST's KEM guidance sets out in section 5.1.1{src:sp-800-227}. TLS 1.3 sends one value each way in a single round trip, so ML-KEM fits into the same messages. In the [hybrid](#hybrid) that browsers use, the client's share is an ML-KEM-768 public key followed by an X25519 value, and the server's share is the ML-KEM ciphertext followed by its X25519 value{src:rfc-10024}. What changes is that the two sides no longer do the same thing: the client must generate the key pair and the server must encapsulate.

### Hybrid key exchange { #hybrid }

A hybrid key exchange runs a classical key exchange and a post-quantum KEM side by side, in the same messages, and derives the session keys from both shared secrets. NIST's guidance puts the aim plainly: a well-designed scheme of this kind is secure if at least one of its components is{src:sp-800-227}. X25519 has been standardised since 2016{src:rfc-7748} and is long studied, but it falls to a large quantum computer. ML-KEM resists the quantum attacks we know of, but it became a standard only in 2024{src:fips-203}, and its mathematics and implementations have had less scrutiny. A hybrid covers each against the other's weakness. France's ANSSI{src:anssi-hybrid} and Germany's BSI{src:bsi-tr-02102} both recommend combining post-quantum with classical algorithms.

In TLS 1.3 the hybrid is simply another key-exchange group. RFC 10024 defines three{src:rfc-10024}, and the one browsers offer by default is X25519MLKEM768{src:cloudflare-defaults}. Each side's key share is the two components joined end to end:

<div class="cs-bytes" role="group" aria-label="What X25519MLKEM768 sends and derives">
<div class="cs-bytes-row"><span class="cs-bytes-what">Client's key share, 1,216 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:1184">ML-KEM-768 public key, 1,184 bytes</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519, 32</span></span></div>
<div class="cs-bytes-row"><span class="cs-bytes-what">Server's key share, 1,120 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:1088">ML-KEM-768 ciphertext, 1,088 bytes</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519, 32</span></span></div>
<div class="cs-bytes-row"><span class="cs-bytes-what">Shared secret, 64 bytes</span><span class="cs-bytes-bar"><span class="cs-bytes-seg is-pq" style="flex-grow:32">ML-KEM secret, 32</span><span class="cs-bytes-seg is-ec" style="flex-grow:32">X25519 secret, 32</span></span></div>
<p class="cs-flow-note">The 64-byte secret goes into the TLS 1.3 key schedule where the ECDHE secret used to go. A teal bar marks the post-quantum part and a red bar the elliptic-curve part. Source: RFC 10024{src:rfc-10024}.</p>
</div>

- **The order is ML-KEM first** in X25519MLKEM768, and the elliptic-curve part first in the other two groups, SecP256r1MLKEM768 and SecP384r1MLKEM1024. RFC 10024 puts this down to historical reasons and to which component a FIPS-validated implementation needs to certify{src:rfc-10024}. Implementations must follow the order exactly.
- **The two secrets are concatenated,** not hashed with the ciphertexts as NIST's generic combiner recommends. Habit 9 [below](#habits-that-catch-classical-cryptographers-out) explains why that is sound inside TLS.
- **A server without it still connects.** A client normally offers the hybrid and plain X25519, and a server that doesn't support the hybrid picks X25519, as TLS 1.3's group negotiation allows{src:rfc-8446}. The cost is size: about 1.2 kilobytes each way, enough to push the browser's first message past one packet, which some servers have mishandled ([habit 3](#habits-that-catch-classical-cryptographers-out)).
- **It protects only the key exchange.** Certificates and handshake signatures are still classical, so a hybrid key exchange stops recorded traffic being decrypted later but does nothing against an attacker who can forge signatures at the time of the connection. The [next section](#certificates) covers those.
- **It hedges against classical surprises too.** If a faster classical attack on elliptic curves were confirmed, a hybrid connection would still be as strong as ML-KEM. That is our reading, and it is why the [December 2026 page](december-2026.md) advises turning it on under each explanation of that month's warnings that it considers.

The [hybrid demo](how-it-works.md#on-its-own-or-in-a-hybrid) lets you break one component or both and see what happens to the session key.

## Proving who the server is: certificates and certification authorities { #certificates }

### What a quantum computer would do to them

Every public key in the chain is published: in the certificates the server sends, in browsers' lists of trusted roots, and in the certificate transparency logs that anyone can read. On a large enough quantum computer, Shor's algorithm recovers an RSA or elliptic-curve private key from its public key{src:shor}, so the best target is whichever key gives the most for one recovery. Recovering a website's key lets an attacker impersonate that one website. Recovering an intermediate or root key lets them issue a certificate for any website, which browsers would accept until that key is distrusted.

Certificate transparency limits this less than it seems. Chrome accepts a publicly trusted certificate only if it carries SCTs{src:chrome-ct}, so the attacker must either submit the forged certificate to public logs, where the website's owner can notice it if they are watching, or recover the logs' signing keys as well and forge the SCTs. The ranking of targets and this paragraph are our reading, and they are why the keys of certification authorities matter most.

### The size problem { #certificate-sizes }

A typical TLS 1.3 server sends two certificates, its own and an intermediate's, so a handshake carries two public keys and five signatures: the handshake signature, two certificate signatures and the two SCTs that Chrome requires for a certificate valid for 180 days or less{src:chrome-ct}. A longer-lived certificate needs a third SCT. The table shows what that costs if every one of them used the same algorithm. The totals are our arithmetic and ignore encoding overhead.

<div class="cs-fit" markdown="1">

| Algorithm | Each signature | Each public key | Five signatures and two public keys |
| --- | --- | --- | --- |
| **ECDSA P-256** | 64 bytes | 65 bytes | about 450 bytes |
| **RSA-2048** | 256 bytes | about 256 bytes | about 1,800 bytes |
| **ML-DSA-44** | 2,420 bytes | 1,312 bytes | about 14,700 bytes |

</div>

Sources: SEC 1 for P-256{src:sec1}, FIPS 186-5 for RSA{src:fips-186-5} and RFC 9881 for ML-DSA in certificates{src:rfc-9881}.

The ML-DSA total is more than 30 times the P-256 one, and the difference matters because of how connections start. Over TCP, a server may send only about 14 kilobytes before it must wait for the client to acknowledge{src:rfc-6928}. A post-quantum chain would fill that allowance on its own, so together with the rest of the server's reply it can cost an extra round trip on every new connection. The key exchange is cheap by comparison, at about 1.2 kilobytes each way.

### Which signature { #which-signature }

For certificates and every other use of signatures, NIST has chosen three new algorithms. Two are final standards and the third is still being written, and most organisations will use more than one.

| | ML-DSA | SLH-DSA | FN-DSA |
| --- | --- | --- | --- |
| **Standard** | FIPS 204, final | FIPS 205, final | FIPS 206, not yet published. FN-DSA is NIST's name for its standard based on the Falcon scheme. |
| **Built on** | Module lattices, as ML-KEM is | Hash functions only | NTRU lattices, a different kind of lattice from ML-DSA's |
| **Signature, smallest version** | 2,420 bytes | 7,856 bytes | 666 bytes |
| **Public key, smallest version** | 1,312 bytes | 32 bytes | 897 bytes |
| **Speed** | Fast to sign and verify | Slow to sign; verifying is fine | Fast, but signing is intricate |
| **Main drawback** | Rests on newer mathematics | Size and signing speed | Hard to implement safely |
| **Use it for** | Most things: certificates, code signing, logins | Things signed rarely and trusted for decades, such as root certificates and firmware roots of trust | Where size matters most, such as certificate chains, once the standard is final |

- **ML-DSA is the all-rounder.** It is the one most products will ship first, and the NSA's suite for national security systems uses it (ML-DSA-87){src:cnsa-faq}.
- **SLH-DSA is the hedge.** It relies only on the hash function, about as safe an assumption as exists, so it still stands if lattices turn out weaker than thought. The NSA has not approved it for national security systems{src:cnsa-faq}.
- **FN-DSA is the compact one.** Its signatures are under a third the size of ML-DSA's. Falcon's signing uses floating-point arithmetic, which is hard to make constant-time and so exposed to side-channel attacks; verifying carries no such risk. NIST said in September 2026 that it plans to allow only fixed-point arithmetic for signing in FIPS 206, with one signing procedure exact enough to be checked against known-answer tests{src:fndsa-plan}. FIPS 206 has not been published, even as a draft{src:fips-206}, so wait for the final standard before using FN-DSA in production.
- **For firmware, consider LMS or XMSS, the bookkeepers.** These stateful hash-based signatures are smaller and faster than SLH-DSA and are what the NSA prefers for firmware. The condition is that the signer must never use a one-time key twice, so they suit a tightly controlled build system and nothing else{src:sp-800-208}{src:cnsa-faq}.

Sizes are for the smallest version of each, from FIPS 204{src:fips-204}, FIPS 205{src:fips-205} and the Falcon specification{src:falcon-site}. FN-DSA's final sizes may differ.

### What the web is doing about it

- **ML-DSA in X.509 certificates is standardised** in RFC 9881 (October 2025){src:rfc-9881}. Chrome said in February 2026 that it expected to accept such certificates from private certification authorities, such as a company's own, later that year, and that it had no immediate plan to admit them to its root store for the public web{src:chrome-mtc}.
- **Chrome plans Merkle Tree Certificates instead.** A certification authority signs one tree head that covers many certificates, and the server sends a short proof that its certificate is in the tree, in place of a chain of signatures. Chrome plans to start public Merkle Tree Certificates in the first quarter of 2027 and a quantum-resistant root store that accepts only them from the third quarter{src:chrome-mtc}. Microsoft Edge plans to support them in early 2027{src:edge-p256}, and Let's Encrypt tells its users to prepare for them{src:letsencrypt-dec}.
- **Certificates are getting shorter-lived.** The maximum life of a publicly trusted certificate falls in steps to 47 days by March 2029{src:cabf-sc081}. Renewing that often can only be done by automation. On our reading, automated renewal is also what will make a change of algorithm a routine operation.

### Case in point: P-256 certification authorities, December 2026

The ranking above was seen in practice in December 2026, for a reason that had nothing to do with quantum computers. In the first week of that month, Chrome{src:chrome-p256} and Edge{src:edge-p256} said they will stop trusting certification authority keys on the P-256 curve from 15 March 2027, and Microsoft said Windows will remove trust in P-256 root certificates on 23 February 2027{src:ms-trp-p256}. Chrome gave no reason beyond increased urgency, and Edge cites the NSA's advisory of 2 December. Let's Encrypt now advises its users to default to P-384 or RSA-3072 keys{src:letsencrypt-dec}. The first keys to lose trust were the authorities' keys, with websites' own keys only advised to move. [What did the AI labs find?](december-2026.md) weighs the evidence for what prompted the change.

### What to do

These steps were checked in December 2026.

- **Find out which authority your certificates chain to,** and what key it uses. If it is P-256, replace the certificate with one from an authority whose key is not on P-256 before 23 February 2027 ([our December 2026 advice](december-2026.md#what-to-do-now)).
- **Automate renewal** with ACME, the protocol that Let's Encrypt and many other authorities support, if you haven't already. Short lifetimes and a change of algorithm both depend on it.
- **For your own internal certification authority,** try ML-DSA certificates (RFC 9881) on test systems first, and check that every client and every device in the network path accepts the larger handshake.
- **For public websites,** no publicly trusted post-quantum certificate exists yet ([where things stand](status.md)). Turn on the [hybrid key exchange](#hybrid) and follow your authority's plans for Merkle Tree Certificates.

## Beyond TLS { #beyond-tls }

TLS 1.3 needed no redesign of its key exchange, because it was already ephemeral and its authentication comes from signatures. Other protocols depend on a property of Diffie-Hellman that has no practical post-quantum equivalent.

### Why there is no post-quantum Diffie-Hellman

Diffie-Hellman works because the operation commutes exactly: a·(b·G) and b·(a·G) are the same point. The lattice version doesn't. Take a public matrix A and small secret vectors s, e, r and e′. Alice publishes A·s + e and Bob publishes Aᵀ·r + e′. Alice multiplies Bob's value by her secret s, and Bob multiplies Alice's value by his secret r. Both get rᵀ·A·s plus a small error, but the errors differ (e′ᵀ·s for Alice, eᵀ·r for Bob), so their results agree only approximately.

To turn approximate agreement into exact agreement, one side has to send a hint saying which side of a rounding boundary its value fell, a technique called reconciliation, due to Jintai Ding (2012) and Chris Peikert (2014){src:reconciliation}. That hint can only be computed after seeing the other side's value, so the exchange stops being two independent messages and becomes a request and a reply, which is a KEM. The NewHope designers then showed it is simpler to have one side encrypt a random key to the other{src:newhope-simple}, and that is what ML-KEM does.

A genuinely commutative post-quantum candidate does exist. CSIDH, from 2018, uses isogenies between elliptic curves{src:csidh}, but it is slow, its security against quantum attacks has been disputed{src:csidh-quantum}, and no standards body has adopted it. SIDH, a different isogeny scheme, was broken in 2022 with a classical computer, the kind in use today{src:castryck-decru}.

### What that means for other protocols

Some protocols combine two parties' long-term Diffie-Hellman keys without exchanging any messages (a non-interactive key exchange), or mix long-term and ephemeral keys so that the key exchange also authenticates the parties, with no signature. Those designs can't be translated one for one, because a KEM needs the recipient's public key before anything can be encapsulated to it, and possession of a KEM key proves nothing until someone has sent you a ciphertext.

- **Signal** moved from X3DH to PQXDH, which keeps the elliptic-curve Diffie-Hellman steps and adds a KEM shared secret to the mix. Signal's specification says plainly that its authentication still relies on the discrete logarithm problem, so it is not yet quantum-secure{src:pqxdh}.
- **Authenticated handshakes** that use static Diffie-Hellman keys, such as WireGuard's, need redesigning around KEMs. Post-quantum WireGuard is a research design that does this{src:pq-wireguard}. Another research proposal, KEMTLS, authenticates a TLS server with a KEM instead of a signature{src:kemtls}.

## Habits that catch classical cryptographers out

1. **Decryption can fail.** ML-KEM-768 fails to decrypt with a probability of about 2⁻¹⁶⁵ per ciphertext{src:fips-203}. That will never happen by chance in practice, but the possibility matters in the security proofs and some attacks, and it is why implementations must not reveal whether a decryption "worked".
2. **Signing can take several attempts.** ML-DSA needs on average between 3.85 and 5.1 attempts per signature, depending on the parameter set, so its signing time varies; FIPS 204 allows an implementation to cap the number of attempts and return an error{src:fips-204}. FN-DSA's sampler is randomised too{src:fips-206}. Verification is fast and runs once.
3. **Everything is bigger.** A key share grows from 32 bytes to more than a thousand, and an ML-DSA-44 signature is 2,420 bytes{src:fips-204} against 64 for Ed25519{src:rfc-8032}, so a certificate chain carrying several signatures and keys grows by kilobytes. With a post-quantum key share, a browser's first message no longer fits in one packet{src:chromium-clienthello}, and some servers that expected to read it in one go failed the connection instead of falling back{src:tldr-fail}. The [sizes demo](how-it-works.md#the-cost-is-size) shows the packets.
4. **Security levels are categories, not bit counts.** NIST rates each parameter set by comparison with breaking AES or SHA-2{src:nist-cfp-2016}. The bit figures quoted for lattices are estimates under a cost model ([why](inside.md#what-the-security-levels-mean)).
5. **Private keys are seeds.** An ML-KEM key pair can be regenerated from 64 bytes, and FIPS 203 allows storing those instead of the expanded private key, with the same protection{src:fips-203}. ML-DSA keys are likewise generated from a 32-byte seed{src:fips-204}. Libraries differ in which form they import and export, so check before moving keys between them.
6. **Pure and pre-hash ML-DSA are different algorithms.** A signature made over a hash of the message with HashML-DSA does not verify as pure ML-DSA, or the reverse. Both take an optional context string, and both sides must use the same one{src:fips-204}.
7. **Signing is hedged by default.** ML-DSA mixes fresh randomness with the key and the message; a deterministic variant exists, and FIPS 204 advises against it where side channels are a concern{src:fips-204}. On our reading there is no equivalent of ECDSA's catastrophic repeated nonce ([why](inside.md#ml-dsa-schnorr-with-aborts)).
8. **There is no algebra to lean on.** Schnorr and BLS signatures combine neatly, which is what makes threshold signing, aggregation and adaptor signatures easy. Lattice and hash-based signatures don't, and their equivalents are still research. Our blockchain guide covers [what that breaks](../pq-blockchain/beyond.md).
9. **A hybrid needs a careful combiner.** Simply hashing two shared secrets together does not keep the guarantee against chosen-ciphertext attacks; NIST recommends hashing in both ciphertexts and both public keys as well{src:sp-800-227}. TLS concatenates the two secrets, as the [hybrid section](#hybrid) shows. That is sound in TLS because its key schedule also hashes the handshake messages, which carry both public keys and the ciphertext. RFC 10024 says its security analysis "relies crucially on the TLS 1.3 message transcript", and that the same construction can't be assumed secure in other protocols{src:rfc-10024}.
10. **Side channels have moved.** The places to protect are new: the comparison in decapsulation, divisions in compression, as the KyberSlash attack showed{src:kyberslash}, the attempts ML-DSA discards, which FIPS 204 requires to be destroyed{src:fips-204}, and FN-DSA's sampler, whether in floating-point or fixed-point arithmetic.
11. **A KEM doesn't authenticate.** With static Diffie-Hellman, being able to compute the shared secret proved who you were. With a KEM, authentication usually comes from signatures and certificates, as NIST's guidance notes{src:sp-800-227}.
12. **Post-quantum is not quantum.** Post-quantum algorithms run on the classical computers and networks you already have. Quantum key distribution is a different technology that needs special hardware, and nothing on these pages depends on it.

**Check yourself:** you should now be able to explain the two jobs public-key cryptography does in TLS and why they move on different timetables, which two properties TLS 1.3 gained by dropping RSA key transport and why ML-KEM keeps both, what X25519MLKEM768 sends, why the keys of certification authorities matter most and why post-quantum certificates are a size problem, and why lattices can't give a Diffie-Hellman exchange.

Previous: [Inside the algorithms](inside.md). Next: [Where things stand](status.md).
