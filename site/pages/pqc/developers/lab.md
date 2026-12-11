---
title: "Try post-quantum cryptography in your browser: sign, encrypt and benchmark"
description: "Interactive post-quantum demos that run in your browser: sign and verify with ML-DSA and SLH-DSA, agree a key with ML-KEM and encrypt a message, tamper with either and watch what happens, and a benchmark that compares the algorithms and security levels."
---

# Try it

The [code page](code.md) shows how to call each library. This page lets you run the algorithms and try to break them. Everything happens in your browser, on keys the page makes for you.

!!! abstract "Key takeaways"
    - Change one character of a signed message, or one bit of the signature, and verification fails. Change the context string and it fails too.
    - Change one bit of an ML-KEM ciphertext and decapsulation still succeeds. It returns a different secret, and only the authenticated cipher notices.
    - The benchmark compares the algorithms with each other in JavaScript. It does not tell you how fast a native library is.

!!! warning "A demonstration, not a tool"
    Nothing you type here leaves your browser: the page makes no network request with it, and the keys are gone when you close the tab. All the same, do not paste real keys or secrets into a web page. The algorithms come from the JavaScript library @noble/post-quantum, which has not been independently audited and does not claim to run in constant time{src:dev-noble-readme}. The [libraries page](libraries.md) says where that matters.

## Sign and verify { #sign }

A signature proves that the holder of a private key approved exactly this message, for exactly this purpose. Make a key pair, sign a message, and then play the attacker: edit the message as received, change the verifier's context string, or flip a bit of the signature. The "?" beside each context field explains what a context string is.

<div class="cs-pqc-lab" data-lab="sign" markdown="0"><noscript><p>This demo needs JavaScript. It makes an ML-DSA or SLH-DSA key pair, signs a message with a context string, and verifies it. A context string is a label of up to 255 bytes that says what a signature is for; it is mixed into the signature, and signer and verifier must use the same one. If the message, the context or one bit of the signature is changed, verification fails. Signing the same message twice gives two different signatures, and both verify.</p></noscript></div>

Three things to try.

- **Sign the same message twice.** The two ML-DSA signatures differ, because the default mode mixes fresh randomness into each one{src:fips-204}. Both verify. Ed25519 gives the same signature every time{src:rfc-8032}.
- **Clear the verifier's context.** The signature was made for one purpose and is rejected for another, even though the key and the message are right{src:fips-204}. Ed25519 has no context, so the field is switched off for it.
- **Switch to SLH-DSA-SHA2-128s and sign.** Watch the time and the size. It is the price of a signature whose security rests on a hash function alone{src:fips-205}.

## Encrypt and decrypt with ML-KEM { #kem }

ML-KEM does not encrypt your message. It lets Alice and Bob agree 32 secret bytes, and a symmetric cipher does the encrypting{src:fips-203}. The demo runs the whole exchange: Alice publishes a key, Bob encapsulates and encrypts, Alice decapsulates and decrypts. The secret goes through a key derivation function before it is used as an AES-256-GCM key, as NIST's guidance on KEMs describes{src:sp-800-227}.

<div class="cs-pqc-lab" data-lab="kem" markdown="0"><noscript><p>This demo needs JavaScript. Alice makes an ML-KEM key pair. Bob encapsulates to her public key, which gives him a 32-byte secret and a ciphertext, derives an AES-256-GCM key from the secret and encrypts a message. Alice decapsulates the ciphertext, gets the same secret and decrypts. If one bit of the ciphertext is changed on the way, Alice's decapsulation reports no error and returns a different secret, and AES-GCM then refuses the message.</p></noscript></div>

Now tick the box that flips one bit of the ciphertext in transit, and decapsulate again. Alice gets no error. She gets 32 bytes that look as random as the real secret and are simply not Bob's. FIPS 203 calls this implicit rejection{src:fips-203}. The tampering shows up one step later, when AES-GCM refuses to decrypt. That is the reason the [first two traps](traps.md#kem) exist: derive a key from the secret, and use an authenticated cipher.

This is also what HPKE packages for you, with a hybrid key encapsulation in place of ML-KEM alone. The [HPKE recipe](code.md#hpke) is the version to use in a real system.

## Benchmark { #benchmark }

The benchmark times each operation of each algorithm in your browser, repeating the fast ones and reporting the average, with the sizes that go on the wire.

!!! info "What these numbers mean"
    Read them as a comparison between the post-quantum algorithms and between their security levels: which is heavier, and by roughly how much. They are **not native speed**. This is JavaScript on one thread of your device, and a native library is faster, by a factor that differs from one algorithm to the next. The figures under the benchmark show how much.

<div class="cs-pqc-lab" data-lab="bench" markdown="0"><noscript><p>This benchmark needs JavaScript. It times key generation, encapsulation and decapsulation for ML-KEM-512, ML-KEM-768 and ML-KEM-1024, and key generation, signing and verification for ML-DSA-44, ML-DSA-65, ML-DSA-87 and the SLH-DSA parameter sets, with X25519 and Ed25519 for scale. The pattern to expect: ML-KEM and ML-DSA operations take around a millisecond or less, and SLH-DSA signing takes tens of milliseconds to seconds.</p></noscript></div>

The category beside each name is NIST's security category for that parameter set, from 1 to 5{src:fips-203}{src:fips-204}{src:fips-205}. [What the security levels mean](../inside.md#what-the-security-levels-mean) explains the scale. The bar is on a logarithmic scale, because the slowest signature here takes thousands of times longer than the fastest. Hover over a bar, or read the column beside it, for the figure.

What to look for.

- **Moving up a security level costs little for ML-KEM and ML-DSA.** The times rise gently from one parameter set to the next. The sizes rise more, and size is usually what breaks things.
- **SLH-DSA is in a different class.** Its "f" sets sign faster and its "s" sets make smaller signatures, and either way signing is far slower than ML-DSA while verifying stays quick{src:fips-205}.
- **The classical rows flatter the newcomers.** JavaScript handicaps X25519 and Ed25519 more than it handicaps the lattice algorithms, as the table below shows.

### The same operations in a native library { #native }

For scale, we timed the same operations twice on one machine, in the same Node.js process: once with the JavaScript bundle this page uses and once with OpenSSL, which Node.js has built in{src:dev-lab-run}. These are averages from a single cloud server on 11 December 2026, and your figures will differ.

| Operation | JavaScript bundle | OpenSSL (native) | Native is faster by about |
| --- | --- | --- | --- |
| ML-KEM-768 encapsulate | 0.11 ms | 0.029 ms | 4 times |
| ML-DSA-65 verify | 0.34 ms | 0.19 ms | 2 times |
| SLH-DSA-SHA2-128f sign | 42 ms | 17 ms | 2 times |
| SLH-DSA-SHA2-128s sign | 870 ms | 380 ms | 2 times |
| Ed25519 sign | 0.71 ms | 0.039 ms | 18 times |

ML-DSA-65 signing is left out of the table because the two came out level, at about 1 ms each. We have not investigated why, and we would not read it as OpenSSL's best.

Ed25519 signs about as fast as ML-DSA-65 in JavaScript and about eighteen times faster natively. So use the browser benchmark to compare the post-quantum algorithms with each other, and measure your own stack before you decide anything about capacity.

## How the page is built { #how }

The algorithms are @noble/post-quantum 0.8.0 and, for the two classical rows, @noble/curves 2.5.0, bundled into one file that this site serves itself. The repository holds the build script, the pinned versions and the file's hash, and a test fails if the served file changes. The same tests check the bundle against a second implementation: OpenSSL verifies its ML-DSA signatures and it decapsulates what OpenSSL encapsulates{src:dev-lab-run}. The work runs in a Web Worker, so a slow signature does not freeze the page. Key derivation and AES-GCM come from your browser's own Web Crypto.

**Check yourself:** you should now be able to say what happens when one bit of a signature changes and when one bit of an ML-KEM ciphertext changes, why the second case needs an authenticated cipher, and why a browser benchmark is not a capacity plan.

Previous: [Code](code.md). Next: [Traps](traps.md).
