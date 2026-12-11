---
title: "Post-quantum code: ML-KEM, ML-DSA and hybrid TLS in Go, Java, JavaScript and Python"
description: "Tested code for post-quantum cryptography in Go, Java, JavaScript and Python: an ML-KEM-768 key encapsulation, an ML-DSA-65 signature with a context string, and a check that a TLS connection negotiated the hybrid X25519MLKEM768. Each example is a file that runs in a weekly check."
---

# Code

Each recipe on this page is shown in four languages, using the library that the [libraries page](libraries.md) lists for that language. The examples are complete files. We ran every one on 11 December 2026, and a scheduled check runs them again each week{src:dev-our-run}. Choose a language in one recipe and the other recipes follow.

!!! warning "Illustrative code, provided as it is"
    These examples show how each library is meant to be called. Nobody has reviewed them for your system. Prefer a complete protocol such as TLS, HPKE or SSH to assembling primitives, and have cryptographic code reviewed before it protects real data. The [full notice](index.md) is on the first page, and the [traps](traps.md) are the other half of this page.

| What the examples need | Version | Why that version |
| --- | --- | --- |
| Go | 1.27 or later | ML-KEM arrived in Go 1.24{src:dev-go-124} and ML-DSA in Go 1.27{src:dev-go-127} |
| Java | JDK 24 or later; JDK 27 for the TLS recipe | ML-KEM and ML-DSA arrived in JDK 24{src:dev-jep-496}{src:dev-jep-497} and the TLS hybrid in JDK 27{src:dev-jep-527} |
| JavaScript | Node.js 24.8 or later, built with OpenSSL 3.5 | ML-DSA arrived in 24.6, ML-KEM in 24.7 and the context option in 24.8{src:dev-node-crypto} |
| Python | `cryptography` 48 or later; Python 3.15 for the TLS recipe | The published wheels gained ML-KEM and ML-DSA in version 48{src:dev-pyca-changelog}; the `ssl` module gained `group()` in Python 3.15{src:dev-python-ssl} |

## ML-KEM: agree a shared secret { #mlkem }

A key encapsulation mechanism (KEM) lets two parties agree a secret over an open channel. Alice makes a key pair and publishes the public half, which FIPS 203 calls the encapsulation key. Bob runs "encapsulate" on it and gets two things: a 32-byte shared secret, which he keeps, and a ciphertext, which he sends to Alice. Alice runs "decapsulate" on the ciphertext with her private key and gets the same 32 bytes{src:fips-203}. With ML-KEM-768 the public key is 1,184 bytes and the ciphertext 1,088 bytes{src:fips-203}.

<!--pqcdev:code mlkem-->

Three things in these examples matter more than the calls themselves.

- **The shared secret is not yet a key.** Pass it through a key derivation function together with a label for your protocol before you encrypt anything with it. NIST's guidance on KEMs describes how{src:sp-800-227}. HPKE and TLS do this for you, which is one reason to prefer them.
- **Decapsulation does not tell you that the ciphertext was altered.** It returns a different, random-looking secret instead, a design called implicit rejection{src:fips-203}. You find out when the first message fails to decrypt. The [traps page](traps.md#decapsulation-never-fails) says what follows from that.
- **Nothing here says who Bob is.** A KEM gives secrecy, not authentication{src:sp-800-227}. Anyone can encapsulate to Alice's public key.

## ML-DSA: sign and verify { #mldsa }

ML-DSA is the general-purpose post-quantum signature. With ML-DSA-65 the public key is 1,952 bytes and a signature 3,309 bytes{src:fips-204}, against 32 and 64 bytes for Ed25519{src:rfc-8032}, so check every place that stores or carries one.

The examples sign with a **context string** where the library supports one. The context is a label of up to 255 bytes that is bound into the signature; a signature made for one purpose then fails to verify for another, even with the same key and message{src:fips-204}. Go, Node.js and Python's `cryptography` accept a context. The JDK does not: its designers listed context strings as out of scope{src:dev-jep-497}, and the JDK 27 we ran still has no way to set one{src:dev-our-run}.

<!--pqcdev:code mldsa-->

All four libraries sign in the default "hedged" mode, which mixes fresh randomness into every signature{src:fips-204}. We confirmed it by signing one message twice with each library and getting two different signatures{src:dev-our-run}. Leave it that way unless a protocol requires deterministic signatures.

## TLS: confirm the hybrid key exchange { #tls }

For most systems the first post-quantum change is in TLS, and it may already have happened. The hybrid group X25519MLKEM768 runs X25519 and ML-KEM-768 together, so that an attacker has to break both. The [TLS case study](../from-classical.md#hybrid) explains how. It is on by default in Go from 1.24{src:dev-go-124}, in OpenSSL from 3.5{src:dev-openssl-35}, which Node.js and Python use, and in JDK 27{src:dev-jep-527}. So the job is seldom to switch it on. The job is to confirm that your connections negotiate it, and to find the ones that do not.

A connection uses the hybrid only if both ends offer it. A load balancer, a proxy or an inspection device between your code and the far end takes part in that negotiation too.

<!--pqcdev:code tls-->

The four runtimes differ in what they let you see.

- **Go** reports the negotiated group in `ConnectionState.CurveID`, from Go 1.25{src:dev-go-125}.
- **Java** has no public method that reports the group a handshake chose, in the JDK 27 we ran{src:dev-our-run}. The example prints what your runtime offers and shows how to offer the hybrid alone, which is safe only where you control both ends. The OpenJDK 25.0.5 build we tested also offered the hybrid by default{src:dev-our-run}, so print the list before you assume a version.
- **Node.js** reports it from `getEphemeralKeyInfo()` on a client socket{src:dev-node-tls}.
- **Python** reports it from `SSLSocket.group()`, from Python 3.15{src:dev-python-ssl}. The answer depends on the OpenSSL your Python is linked against, not on the `cryptography` package, so the example prints that version first.

If a connection fails once the hybrid is offered, the cause is often an old server or middlebox that cannot read a ClientHello spread over two packets{src:tldr-fail}. Find it and fix it before you consider turning the hybrid off.

## Running the examples yourself { #running }

The files are in the repository under [`site/data/pqc-dev/snippets/`](https://github.com/cafesecurity/research/tree/main/site/data/pqc-dev/snippets), with the script that the weekly check uses. Each example prints one line on success and exits with an error if anything is wrong.

Recipes for hybrid encryption with HPKE, SLH-DSA and storing keys will follow, with C, C#, Rust and Swift.

**Check yourself:** you should now be able to say what encapsulate and decapsulate each return, why the shared secret needs a key derivation function, what a context string is for, and how you would find out which key exchange one of your own TLS connections used.

Previous: [Libraries](libraries.md). Next: [Traps](traps.md).
