---
title: "Post-quantum libraries: which to use, and on what evidence"
description: "Post-quantum cryptography libraries for C and C++, C#, Go, Java, JavaScript, Python, Rust and Swift, each measured against a stated test: final NIST standards only, a validation certificate, audit or formal verification as evidence, and active maintenance. With the sources for every claim and the date it was checked."
---

# Libraries

This page names the library to use in each language and gives the evidence for it. "Trusted" means nothing until we say trusted on what grounds, so the page starts with the test and then applies it. The facts in the tables were checked on <!--pqcdev:checked-->, and we recheck them every month.

!!! abstract "Key takeaways"
    - A library is listed as meeting the test only if it implements the final standards and has evidence a reader can check: a validation certificate that names the algorithm, a published independent audit, or the standing of being the platform's own cryptography.
    - In Go, Java, Node.js, .NET and Python, and in Swift on Apple's platforms, you do not need a new dependency: the platform or its standard cryptography package has ML-KEM and ML-DSA.
    - SLH-DSA is the least widely available of the three. OpenSSL 3.5, Node.js and .NET have it; Go, the JDK, Python's `cryptography`, aws-lc-rs and CryptoKit do not yet.
    - A validation certificate covers one version of one module run in its approved mode. It does not cover every build that contains the same code.

## The test { #the-test }

A library meets the test when all three of these hold.

1. **It implements the final standards.** That means ML-KEM as in FIPS 203, ML-DSA as in FIPS 204 and SLH-DSA as in FIPS 205{src:fips-203}{src:fips-204}{src:fips-205}, and not only their pre-standard versions, Kyber, Dilithium and SPHINCS+, which produce different outputs.
2. **There is evidence we can point to.** The strongest kinds are a certificate from NIST's Cryptographic Module Validation Program (CMVP) that lists the algorithm, a published independent audit, and formal verification of the implementation. We also accept the standing of a platform's own cryptography, such as a language's standard library, and where that is the only evidence the table says so in those words.
3. **It is maintained.** It has had a release in the past twelve months.

A library that fails one part of the test, and is still the only practical choice somewhere, appears as "usable with the stated limit". The limit is in its row. Nothing in that group is a recommendation.

Each kind of evidence has limits of its own. A CMVP certificate says that a laboratory tested one version of a module against FIPS 140-3; it is not a code audit, and it applies only to that version run in its approved mode. An audit covers the code as it was on the day and the scope the auditors were given. The tables say which kind of evidence each library has, and the source circles lead to it.

## The libraries { #the-libraries }

Within each language the libraries are in alphabetical order. "Hybrid TLS" means the X25519MLKEM768 key exchange in TLS 1.3.

<!--pqcdev:libraries-->

The same facts are published as [libraries.json](libraries.json) for tools to read.

## What we leave out, and why { #left-out }

<!--pqcdev:left-out-->

Until a library has a row here, we have not assessed it, which is different from having rejected it.

## Before you add a dependency { #before-you-add }

Four checks apply to any library, listed here or not.

- **Check the version you will run.** Support often arrived in a specific release, as the tables show, and a system package can be older than you expect. The [TLS recipe](code.md#tls) prints what your runtime offers.
- **Check what "FIPS" means for your build.** If you need a validated module, you need the certified version, configured in its approved mode, on a platform the certificate lists. Linking against the same project is not enough.
- **Read the project's security policy.** Know how it announces vulnerabilities and how you would report one, before you depend on it.
- **Pin it.** Record the exact version and its hash in your lockfile, so that the code you reviewed is the code you ship.

**Check yourself:** you should now be able to say what evidence stands behind the library you would use in your language, what a CMVP certificate does and does not tell you, and why liboqs is not on the list.

Previous: [For developers](index.md). Next: [Code](code.md).
