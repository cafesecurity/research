---
title: "Post-quantum code: ML-KEM, ML-DSA, SLH-DSA, HPKE and hybrid TLS in seven languages"
description: "Tested code for post-quantum cryptography in C#, Go, Java, JavaScript, Python, Rust and Swift: an ML-KEM-768 key encapsulation, an ML-DSA-65 signature with a context string, an SLH-DSA signature, hybrid encryption with HPKE, key storage, a table of what interoperates, and a check that a TLS connection negotiated the hybrid X25519MLKEM768. Each example is a file that runs in a weekly check."
---

# Code

Each recipe on this page is shown in up to seven languages, using the library that the [libraries page](libraries.md) lists for that language. Where a library cannot do a recipe, the tab says so instead of showing code. The examples are complete files. We ran every one on 11 December 2026, and a scheduled check runs them again each week{src:dev-our-run}. Choose a language in one recipe and the other recipes follow.

!!! warning "Illustrative code, provided as it is"
    These examples show how each library is meant to be called. Nobody has reviewed them for your system. Prefer a complete protocol such as TLS, HPKE or SSH to assembling primitives, and have cryptographic code reviewed before it protects real data. The [full notice](index.md) is on the first page, and the [traps](traps.md) are the other half of this page.

| What the examples need | Version | Why that version |
| --- | --- | --- |
| C# | .NET 10 or later; on Linux, with OpenSSL 3.5 or later | ML-KEM, ML-DSA and SLH-DSA arrived in .NET 10, and .NET takes them from the operating system{src:dev-dotnet-pqc} |
| Go | 1.27 or later | ML-KEM arrived in Go 1.24{src:dev-go-124} and ML-DSA in Go 1.27{src:dev-go-127} |
| Java | JDK 24 or later; JDK 27 for the TLS recipe | ML-KEM and ML-DSA arrived in JDK 24{src:dev-jep-496}{src:dev-jep-497} and the TLS hybrid in JDK 27{src:dev-jep-527} |
| JavaScript | Node.js 24.8 or later, built with OpenSSL 3.5 | ML-DSA arrived in 24.6, ML-KEM in 24.7 and the context option in 24.8{src:dev-node-crypto} |
| Python | `cryptography` 48 or later; Python 3.15 for the TLS recipe | The published wheels gained ML-KEM and ML-DSA in version 48{src:dev-pyca-changelog}; the `ssl` module gained `group()` in Python 3.15{src:dev-python-ssl} |
| Rust | `aws-lc-rs` 1.18 or later; `rustls` 0.23 for the TLS recipe | ML-DSA became a stable interface in aws-lc-rs 1.18{src:dev-aws-lc-rs}. We ran 1.19.0 with rustls 0.23.48{src:dev-our-run} |
| Swift | `swift-crypto` 5.2, or CryptoKit on iOS 26 and macOS 26 | CryptoKit gained ML-KEM and ML-DSA in those releases{src:dev-apple-cryptokit}, and swift-crypto offers the same interface elsewhere{src:dev-swift-crypto}. We ran swift-crypto 5.2.0 on Linux{src:dev-our-run} |

## ML-KEM: agree a shared secret { #mlkem }

A key encapsulation mechanism (KEM) lets two parties agree a secret over an open channel. Alice makes a key pair and publishes the public half, which FIPS 203 calls the encapsulation key. Bob runs "encapsulate" on it and gets two things: a 32-byte shared secret, which he keeps, and a ciphertext, which he sends to Alice. Alice runs "decapsulate" on the ciphertext with her private key and gets the same 32 bytes{src:fips-203}. With ML-KEM-768 the public key is 1,184 bytes and the ciphertext 1,088 bytes{src:fips-203}.

<!--pqcdev:code mlkem-->

Three things in these examples matter more than the calls themselves.

- **The shared secret is not yet a key.** Pass it through a key derivation function together with a label for your protocol before you encrypt anything with it. NIST's guidance on KEMs describes how{src:sp-800-227}. HPKE and TLS do this for you, which is one reason to prefer them.
- **Decapsulation does not tell you that the ciphertext was altered.** It returns a different, random-looking secret instead, a design called implicit rejection{src:fips-203}. You find out when the first message fails to decrypt. The [traps page](traps.md#decapsulation-never-fails) says what follows from that.
- **Nothing here says who Bob is.** A KEM gives secrecy, not authentication{src:sp-800-227}. Anyone can encapsulate to Alice's public key.

## ML-DSA: sign and verify { #mldsa }

ML-DSA is the general-purpose post-quantum signature. With ML-DSA-65 the public key is 1,952 bytes and a signature 3,309 bytes{src:fips-204}, against 32 and 64 bytes for Ed25519{src:rfc-8032}, so check every place that stores or carries one.

The examples sign with a **context string** where the library supports one. The context is a label of up to 255 bytes that is bound into the signature; a signature made for one purpose then fails to verify for another, even with the same key and message{src:fips-204}. Go, Node.js, Python's `cryptography`, .NET and swift-crypto accept a context. The JDK does not: its designers listed context strings as out of scope{src:dev-jep-497}, and the JDK 27 we ran still has no way to set one{src:dev-our-run}. Nor does aws-lc-rs 1.19{src:dev-aws-lc-rs}. A signature made without a context verifies only where the verifier also uses none, so two systems that must agree on signatures have to agree on this first.

<!--pqcdev:code mldsa-->

The default in FIPS 204 is "hedged" signing, which mixes fresh randomness into every signature{src:fips-204}. We confirmed that the Go, Java, Node.js and Python libraries do this by signing one message twice with each and getting two different signatures{src:dev-our-run}. We have not yet made that test in C#, Rust or Swift. Leave it that way unless a protocol requires deterministic signatures.

## SLH-DSA: sign with hash functions alone { #slhdsa }

SLH-DSA is the second signature standard. Its security rests on a hash function and nothing else{src:fips-205}, which makes it the conservative choice for a signature that has to be trusted for decades, such as one on a root key or on firmware. The price is size and time. With the smallest parameter set, SLH-DSA-SHA2-128s, a signature is 7,856 bytes{src:fips-205}, and signing one message took about 0.4 seconds in both examples below on our test machine{src:dev-our-run}. That figure shows the scale and is not a benchmark.

Fewer libraries have it. Of the seven languages here, only .NET and Node.js could run this recipe when we checked.

<!--pqcdev:code slhdsa-->

In .NET the class is marked experimental, so the compiler stops unless you acknowledge the warning named in the example{src:dev-dotnet-pqc}. The [traps page](traps.md#slh-dsa-cost) has more on where SLH-DSA fits.

## HPKE: encrypt to a public key { #hpke }

ML-KEM on its own gives you a shared secret and leaves the rest to you: deriving keys, choosing a cipher, binding the result to your protocol. Hybrid Public Key Encryption (HPKE) is the standard that does that work{src:dev-rfc-9180}. You give it the recipient's public key, a message and an `info` label, and it returns something only the recipient can open. If anything was altered, opening fails with an error, which a bare decapsulation never does.

The examples use the key encapsulation that combines ML-KEM-768 with X25519, so that an attacker has to break both. One caution applies. HPKE itself is a published RFC, but the identifiers for its post-quantum key encapsulations come from an Internet-Draft that was still in progress when we checked{src:dev-hpke-pq}. The three libraries below agree with each other today, as the [interoperability check](#interop) shows, and the draft could still change. For data that must stay readable for years, record which draft version your code implements.

<!--pqcdev:code hpke-->

Go gained HPKE in Go 1.26{src:dev-go-126} and Python's `cryptography` in version 47{src:dev-pyca-changelog}. The hybrid public key is 1,216 bytes and each sealed message carries 1,120 bytes for the key encapsulation, plus 16 for the cipher's tag{src:dev-hpke-pq}{src:dev-our-run}. As with ML-KEM, nothing in this exchange says who the sender is.

## Storing a private key { #key-storage }

FIPS 203 and FIPS 204 let a private key be kept as a short seed from which the full key is regenerated: 64 bytes for ML-KEM and 32 bytes for ML-DSA{src:fips-203}{src:fips-204}. Store the seed where the library allows it. Every library below can read a seed, except aws-lc-rs for ML-KEM, and the [traps page](traps.md#key-formats) explains what goes wrong when two libraries disagree about the form. Treat a seed exactly as you would the private key: in a key management service or hardware module where you can, encrypted at rest where you cannot, and never in source control.

The calls in this table are the ones our interoperability check uses, or that we ran on 11 December 2026{src:dev-our-run}.

| Library | Export the seed | Import a seed |
| --- | --- | --- |
| .NET 10 | `ExportPrivateSeed()` for ML-KEM, `ExportMLDsaPrivateSeed()` for ML-DSA | `MLKem.ImportPrivateSeed`, `MLDsa.ImportMLDsaPrivateSeed` |
| Go | `Bytes()` on the private key | `mlkem.NewDecapsulationKey768`, `mldsa.NewPrivateKey` |
| JDK 27 | `getEncoded()` returns PKCS #8 that holds the seed | `KeyFactory` with a `PKCS8EncodedKeySpec`. There is no public call that returns the public key of an imported private key, so store the public key too |
| Node.js 24 | `export({ format: 'raw-seed' })` | `createPrivateKey` with `format: 'raw-seed'` |
| Python `cryptography` | `private_bytes_raw()` | `from_seed_bytes()` |
| aws-lc-rs 1.19 | ML-DSA: keep the seed you generated. ML-KEM: `key_bytes()` returns the expanded key only | ML-DSA: `PqdsaKeyPair::from_seed`. ML-KEM: no seed import |
| swift-crypto | `seedRepresentation` | `init(seedRepresentation:publicKey:)` |

## What works between the languages { #interop }

A key or a signature made by one library should be usable by another, because all of them implement the same standards. We test that instead of assuming it. A script in the repository has every language publish an ML-KEM-768 key and an ML-DSA-65 key, encapsulate to every other language's key, verify every other language's signatures, and open every HPKE message sent to it. It exchanges the raw bytes that FIPS 203 and FIPS 204 define. On 11 December 2026 all 152 checks passed{src:dev-our-run}, and the weekly check runs the script again.

| What we tested | Between | Result |
| --- | --- | --- |
| ML-KEM-768: encapsulate in one language, decapsulate in another | All seven languages, 49 pairs | All agree |
| ML-DSA-65 signatures with no context | All seven languages, 49 pairs | All verify |
| ML-DSA-65 signatures with a context string | C#, Go, JavaScript, Python and Swift, 25 pairs | All verify. Java and Rust cannot set a context |
| The same seed gives the same public key | ML-KEM: C#, Go, JavaScript, Python, Swift. ML-DSA: those and Rust. Java's imported keys matched as well | Identical keys |
| HPKE with the ML-KEM-768 and X25519 hybrid | Go, Python and Swift, 9 pairs | All open |

Three practical points came out of this.

- **Agree on the context string first.** A system that includes Java's built-in provider or aws-lc-rs can only verify signatures made with an empty context, so every signer that talks to it must use none.
- **Agree on the encoding.** The libraries exchanged raw bytes here. Several of them publish keys in a DER wrapper by default, as our Java and Node.js examples do, and the JDK accepts nothing else. The wrapper is a fixed prefix in front of the same bytes, but both sides have to expect it.
- **HPKE has no single layout for a message.** Go and Python return the encapsulated key followed by the ciphertext. swift-crypto gives you the two separately, and you decide how to send them.

## TLS: confirm the hybrid key exchange { #tls }

For most systems the first post-quantum change is in TLS, and it may already have happened. The hybrid group X25519MLKEM768 runs X25519 and ML-KEM-768 together, so that an attacker has to break both. The [TLS case study](../from-classical.md#hybrid) explains how. It is on by default in Go from 1.24{src:dev-go-124}, in OpenSSL from 3.5{src:dev-openssl-35}, which Node.js and Python use, in JDK 27{src:dev-jep-527}, and in rustls 0.23.48 with its default features{src:dev-rustls}. So the job is seldom to switch it on. The job is to confirm that your connections negotiate it, and to find the ones that do not.

A connection uses the hybrid only if both ends offer it. A load balancer, a proxy or an inspection device between your code and the far end takes part in that negotiation too.

<!--pqcdev:code tls-->

The runtimes differ in what they let you see.

- **C#** has no property that reports the group, in .NET 10{src:dev-our-run}. The tab explains what to do instead.
- **Go** reports the negotiated group in `ConnectionState.CurveID`, from Go 1.25{src:dev-go-125}.
- **Java** has no public method that reports the group a handshake chose, in the JDK 27 we ran{src:dev-our-run}. The example prints what your runtime offers and shows how to offer the hybrid alone, which is safe only where you control both ends. The OpenJDK 25.0.5 build we tested also offered the hybrid by default{src:dev-our-run}, so print the list before you assume a version.
- **Node.js** reports it from `getEphemeralKeyInfo()` on a client socket{src:dev-node-tls}.
- **Python** reports it from `SSLSocket.group()`, from Python 3.15{src:dev-python-ssl}. The answer depends on the OpenSSL your Python is linked against, not on the `cryptography` package, so the example prints that version first.
- **Rust** reports it from `negotiated_key_exchange_group()` on a rustls connection{src:dev-rustls}. The example makes a connection to a server it starts itself, so it runs without a network.
- **Swift** has no example yet, because swift-crypto has no TLS.

If a connection fails once the hybrid is offered, the cause is often an old server or middlebox that cannot read a ClientHello spread over two packets{src:tldr-fail}. Find it and fix it before you consider turning the hybrid off.

## Running the examples yourself { #running }

The files are in the repository under [`site/data/pqc-dev/snippets/`](https://github.com/cafesecurity/research/tree/main/site/data/pqc-dev/snippets), with the script that the weekly check uses. Each example prints one line on success and exits with an error if anything is wrong.

The interoperability check is `interop.sh` in the same folder.

**Check yourself:** you should now be able to say what encapsulate and decapsulate each return, why the shared secret needs a key derivation function, what a context string is for, when you would accept the cost of SLH-DSA, what HPKE does that ML-KEM alone does not, which form of a private key to store, and how you would find out which key exchange one of your own TLS connections used.

Previous: [Libraries](libraries.md). Next: [Traps](traps.md).
