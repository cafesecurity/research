---
title: "Post-quantum cheat sheets"
description: "One-page references for post-quantum migration: what stays and what goes, the new algorithm names and sizes, deadlines by country, what to switch on first, the three vendor questions, and a jargon decoder."
---

# Cheat sheets

Short references to keep open in a meeting. Everything here is sourced on the [sources page](sources.md), and the dated parts are reviewed every month (last reviewed <!--pqc:reviewed-->).

## What stays and what goes

| | Algorithms | Where you meet them | What to do |
| --- | --- | --- | --- |
| **Stays** | AES, SHA-2, SHA-3 | Encrypting data, checking integrity | Nothing. Some rules require AES-256 regardless, including the NSA's for national security systems; if they apply to you, follow them. |
| **Goes** | RSA, Diffie-Hellman, elliptic curves (ECDH, ECDSA, X25519, Ed25519) | Web traffic, VPNs, remote access, certificates, code signing | Replace, in the order below. |
| **Key exchange →** | ML-KEM, normally in a hybrid with an elliptic curve | Every connection | First. It is exposed today: traffic recorded now can be decrypted later. |
| **Signatures →** | ML-DSA, or SLH-DSA as the conservative alternative | Certificates, software updates, logins, firmware | Second, but plan now: the lead times are years. |

Key exchange is also called key agreement. In the new standards the mechanism is a KEM, a key encapsulation mechanism, which does the same job.

## The new names

| Name | Standard | Replaces | Built on | Size on the wire |
| --- | --- | --- | --- | --- |
| **ML-KEM** (was Kyber) | FIPS 203, final | Key exchange: ECDH, X25519, RSA key transport | Lattices | ML-KEM-768 key 1,184 bytes, against 32 for X25519 |
| **ML-DSA** (was Dilithium) | FIPS 204, final | General-purpose signatures: RSA, ECDSA, Ed25519 | Lattices | ML-DSA-44 signature 2,420 bytes, against 64 for Ed25519 |
| **SLH-DSA** (was SPHINCS+) | FIPS 205, final | Signatures, where you want the most conservative assumption | Hash functions only | Smallest signature 7,856 bytes |
| **FN-DSA** (was Falcon) | FIPS 206, draft | Signatures, where size matters | Lattices | About 666 bytes (draft) |
| **HQC** | In development; expected 2027 | A backup for ML-KEM | Error-correcting codes | To be set |

Three families on purpose: lattices, hash functions and codes. New mathematics has had less time to be attacked than the old, so nobody sensible wants to depend on one idea alone. SIKE, a candidate from a fourth family, reached the fourth round of NIST's process and was then broken in about an hour on a single core ([source](sources.md#castryck-decru)).

## Deadlines

<!--pqc:deadlines-->

Nearly all of these adopt the NIST standards. South Korea has selected algorithms of its own (HAETAE, AIMer, SMAUG-T and NTRU+), and China is running its own open competition. If you operate in several countries, that means one migration with regional settings.

"Standing" says how binding each line is. A requirement applies to those it names; guidance and recommendations do not bind you, though a regulator or a customer may make them binding.

## What to switch on first

- **The hybrid's name is `X25519MLKEM768`.** It pairs X25519 with ML-KEM-768. You may see it in a browser's connection details.
- **Browsers already use it by default:** Chrome 131 and later, Edge 131 and later, Firefox 132 and later on desktop, Safari 26 and later ([source](sources.md#cloudflare-defaults)).
- **On your own servers it is usually one setting.** For example, nginx built with OpenSSL 3.5 or later:

    ```nginx
    ssl_ecdh_curve X25519MLKEM768:X25519;
    ```

    The hybrid comes first and the old algorithm stays as a fallback for clients that don't have it yet ([source](sources.md#nginx-pqc)).
- **Test the whole path.** The first message of a connection grows past one network packet ([source](sources.md#chromium-clienthello)), and old load balancers, firewalls and content delivery settings are where it fails.
- **Then switch the old defaults off**, once everything works.

## Three questions for every vendor

From the list published by Australia's ASD with CISA and the NSA ([source](sources.md#asd-vendors)). Ask at every renewal.

1. Which post-quantum algorithms will you support, and when?
2. Can your firmware be updated to post-quantum signatures?
3. Which of our data flows still depend on the old algorithms?

**Red flags in the answer:** no dates; "we're waiting for the standards" (three are final); no way to update firmware. Where a supplier isn't ready, ask for a written commitment to deliver the update, with a date.

## Key figures

<!--pqc:figures-->

## Jargon decoder

| Term | Meaning |
| --- | --- |
| **Post-quantum cryptography (PQC)** | Ordinary software that runs on classical computers and is designed to resist a quantum one. Nothing about it is quantum. |
| **Classical computer** | What physicists call an ordinary computer. |
| **Harvest now, decrypt later** | Recording encrypted traffic today to decrypt once a suitable machine exists. |
| **Hybrid** | An old algorithm and a new one used together, so an attacker has to break both. |
| **KEM** | Key encapsulation mechanism: how the new standards do key exchange. |
| **Cryptographic agility** | Being able to change an algorithm as a setting and not as a project. |
| **Logical qubit** | One reliable qubit built from many fragile physical ones. Code-breaking designs need hundreds of physical qubits for each. |
| **CRQC** | A cryptographically relevant quantum computer: one large and reliable enough to break today's public-key cryptography. |
| **CNSA 2.0** | The NSA's list of algorithms for US national security systems. |
| **Shor's algorithm** | The quantum method that breaks RSA, Diffie-Hellman and elliptic curves. |
| **Grover's algorithm** | The quantum method that speeds up key search by a square root. The reason AES-128 is sometimes called weakened, and why that is an overreaction. |

More plain-English definitions are in our [AI glossary](../glossary/index.md).
