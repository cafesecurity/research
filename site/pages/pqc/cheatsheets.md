---
title: "Post-quantum cheat sheets"
description: "One-page references for post-quantum migration: what stays and what goes, the new algorithm names and sizes, deadlines by country, what to switch on first, the three vendor questions, and a jargon decoder."
---

# Cheat sheets

Short references to keep open in a meeting. Everything here is sourced on the [sources page](sources.md), and the dated parts are reviewed every month (last reviewed <!--pqc:reviewed-->).

## What stays and what goes

Cryptography does four jobs. A quantum computer would leave two of them alone and break the other two.

| Job | Uses in | Today | Migrate to | Priority |
| --- | --- | --- | --- | --- |
| **Encrypting data** | The data in every secure connection once its key is agreed: TLS (HTTPS, QUIC), IPsec, SSH, WireGuard. Disk and file encryption, and cloud key management. Usually in an AEAD mode, which encrypts and checks integrity in one step | AES-128, AES-192 and AES-256, including in AEAD modes such as AES-GCM and AES-CCM; ChaCha20-Poly1305 | **Nothing; AES-128 stays secure.** AES-256 where a rule requires it (the NSA's; ANSSI encourages it in France), and a sensible default for new systems. | None, unless a rule applies |
| **Hashing** | Message authentication with a shared key (HMAC) in IPsec, SSH and JSON Web Tokens; turning an agreed secret into session keys (key derivation, such as HKDF in TLS 1.3); file and software checksums; and inside every signature and X.509 certificate | SHA-2, SHA-3, and HMAC and HKDF built on them | **Nothing; SHA-256 stays secure.** SHA-384 or longer where a rule requires it (the NSA's; ANSSI encourages it in France). | None, unless a rule applies |
| **Key exchange** (agreeing a secret key) | TLS (HTTPS, QUIC), IPsec and IKEv2 VPNs, SSH, WireGuard, and encrypted email (S/MIME, OpenPGP) | Diffie-Hellman, ECDH, X25519, RSA key transport | **ML-KEM**, normally in a hybrid with X25519 | **First.** Exposed today: traffic recorded now can be decrypted later. |
| **Signatures** (proving who sent something) | X.509 certificates and the PKI behind them, code and firmware signing (including secure boot), Git commit and tag signing, SSH keys, passkeys (FIDO2), JSON Web Tokens, DNSSEC, and signed email and documents | RSA, ECDSA, Ed25519 | **ML-DSA** for most uses; [see which signature](#which-signature) | **Second, but plan now.** The lead times are years. |

**Why symmetric cryptography is safe.** The quantum search algorithm (Grover's) is often said to halve a key's strength, so that 128-bit keys need doubling. In practice its speed-up mostly disappears when the work is shared across many machines, and breaking AES-128 that way would cost vastly more than breaking an elliptic curve with Shor's algorithm. NIST, the NCSC and the BSI all keep AES-128 ([sources](sources.md#valsorda-128)); France's ANSSI is a little more conservative ([source](sources.md#anssi-hybrid)).

**Other symmetric algorithms follow the same rule.** Any modern cipher with a key of at least 128 bits, any MAC built on one, and any hash with an output of at least 256 bits stays. That covers ChaCha20 and Salsa20, Poly1305, BLAKE2 and BLAKE3, SHA-3 and SHAKE, KMAC and CMAC, Camellia, national ciphers such as ARIA and SM4, and password hashing such as Argon2, scrypt and bcrypt. What should go has nothing to do with quantum computers: 3DES and other 64-bit block ciphers, RC4, MD5 and SHA-1 are weak against classical computers, and if your inventory finds them, retire them as part of the same work.

Key exchange is also called key agreement. In the new standards the mechanism is a KEM, a key encapsulation mechanism, which does the same job.

## The new names

| Name | Standard | Replaces | Built on | Size on the wire |
| --- | --- | --- | --- | --- |
| **ML-KEM** (was Kyber) | FIPS 203, final | Key exchange: ECDH, X25519, RSA key transport | Lattices | ML-KEM-768 key 1,184 bytes, against 32 for X25519 |
| **ML-DSA** (was Dilithium) | FIPS 204, final | General-purpose signatures: RSA, ECDSA, Ed25519 | Lattices | ML-DSA-44 signature 2,420 bytes, against 64 for Ed25519 |
| **SLH-DSA** (was SPHINCS+) | FIPS 205, final | Signatures, where you want the most conservative assumption | Hash functions only | Smallest signature 7,856 bytes |
| **FN-DSA** (was Falcon) | FIPS 206, not yet published | Signatures, where size matters | Lattices | About 666 bytes (Falcon specification) |
| **HQC** | FIPS 207, not yet published; final expected 2027 | A backup for ML-KEM | Error-correcting codes | To be set |

## Nicknames to remember them by { #nicknames }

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

Three families on purpose: lattices, hash functions and codes. New mathematics has had less time to be attacked than the old, so nobody sensible wants to depend on one idea alone. SIKE, a candidate from a fourth family, reached the fourth round of NIST's process and was then broken in about an hour on a single core ([source](sources.md#castryck-decru)).

## Which signature? { #which-signature }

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

### Where the protocols stand { #protocol-status }

The algorithms are standardised; the protocols that use them are at different stages. As at December 2026:

| Protocol | Key exchange | Signatures |
| --- | --- | --- |
| **TLS and HTTPS** | Hybrid ML-KEM on by default in the main browsers ([source](sources.md#cloudflare-defaults)) | ML-DSA in X.509 certificates is standardised (RFC 9881), but publicly trusted certificates with it don't exist yet. Chrome plans to use Merkle Tree Certificates instead, and has said it expects to accept ML-DSA certificates in private PKIs from late 2026 ([source](sources.md#chrome-mtc)). |
| **SSH** | Hybrid ML-KEM is the default in OpenSSH since version 10.0, April 2025 ([source](sources.md#openssh-10)) | ML-DSA and hybrid signatures are still drafts ([source](sources.md#ssh-composite)) |
| **Email and Git with OpenPGP** | Standardised: ML-KEM in a hybrid with elliptic curves (RFC 9980, May 2026) ([source](sources.md#rfc-9980)). Proton's libraries and Sequoia follow it. GnuPG 2.5 encrypts with ML-KEM under its own specification, LibrePGP, which may not interoperate ([sources](sources.md#gnupg-pqc)). | Standardised: ML-DSA in a hybrid, or SLH-DSA alone (RFC 9980). GnuPG, Git's default tool for OpenPGP signing, can't sign with post-quantum algorithms yet. |
| **Git with SSH or Sigstore keys** | Not applicable | Waits on SSH signatures, or on Sigstore, which has made room for ML-DSA and LMS but not yet switched ([source](sources.md#sigstore-agility)) |
| **Passkeys (WebAuthn, FIDO2)** | Not applicable | The format is standardised (ML-DSA in COSE, RFC 9964, May 2026), and the first ML-DSA passkeys shipped in October 2026 ([source](sources.md#passkeys-mldsa)). Hardware keys such as YubiKeys will need replacing: their firmware can't be updated after manufacture, and Yubico's first post-quantum key went into beta in November 2026 ([sources](sources.md#yubikey-pqc)). |

**What this means in practice.** Passkeys and Git signatures carry nothing secret, so there is nothing to harvest today. The risk arrives with the machine: anyone holding your public key could then forge a login or a signed commit. A passkey's public key sits in the website's user database, so a stolen database is the way in; signed Git history stays trustworthy only if it is also timestamped somewhere independent, such as a transparency log. Plan both with the rest of your signatures, in step 7.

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
| **Classical computer** | The kind of computer in use today, as opposed to a quantum one. |
| **Harvest now, decrypt later** | Recording encrypted traffic today to decrypt once a suitable machine exists. |
| **Hybrid** | An old algorithm and a new one used together, so an attacker has to break both. |
| **KEM** | Key encapsulation mechanism: how the new standards do key exchange. |
| **AEAD** | Authenticated encryption with associated data: a mode that encrypts data and proves it hasn't been altered in one step, such as AES-GCM or ChaCha20-Poly1305. TLS 1.3 uses only AEAD modes. |
| **Cryptographic agility** | Being able to change an algorithm as a setting and not as a project. |
| **Logical qubit** | One reliable qubit built from many fragile physical ones. Code-breaking designs need hundreds of physical qubits for each. |
| **CRQC** | A cryptographically relevant quantum computer: one large and reliable enough to break today's public-key cryptography. |
| **CNSA 2.0** | The NSA's list of algorithms for US national security systems. |
| **Shor's algorithm** | The quantum method that breaks RSA, Diffie-Hellman and elliptic curves. |
| **Grover's algorithm** | The quantum method that speeds up key search by a square root. The reason AES-128 is sometimes called weakened, and why that is an overreaction. |

More plain-English definitions are in our [AI glossary](../glossary/index.md).
