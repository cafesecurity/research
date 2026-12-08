---
title: "Post-quantum cryptography: where things stand"
description: "Threat meters for each family of cryptographic algorithms on a fixed four-point scale, with the date last reviewed and the source for every needle, plus the deadlines and a change log. Reviewed monthly."
---

# Where things stand

Last reviewed: **<!--pqc:reviewed-->**. We review this page every month and after any major notice.

Each meter places a family of algorithms on one fixed scale. The needle is Café Security Research's own reading of the public evidence, with the sources beside it. It is a summary for busy readers, and the sources carry the detail.

| Zone | Meaning |
| --- | --- |
| **NO ATTACK** | Nothing better than the generic attacks is publicly known. |
| **ON PAPER** | A published attack exists, but it needs resources or a machine that nobody has. |
| **WEAKENED** | Published results reduce the security margin enough that authorities advise against new use, or move to larger parameters. |
| **PRACTICAL BREAK** | Broken with equipment that exists. |

A dashed needle marks a reading that is unverified: reported or inferred, but not confirmed by a public source. Where the evidence sits near the edge of a zone, the needle does too.

## The meters

<!--pqc:meters-->

## Deadlines

<!--pqc:deadlines-->

Nearly all of these adopt the NIST standards. South Korea has selected algorithms of its own (HAETAE, AIMer, SMAUG-T and NTRU+), and China is running its own open competition. If you operate in several countries, that means one migration with regional settings.

"Standing" says how binding each line is. A requirement applies to those it names; guidance and recommendations do not bind you, though a regulator or a customer may make them binding.

## Key figures

<!--pqc:figures-->

## Protocols { #protocols }

The algorithms are standardised; the protocols that use them are at different stages. As at December 2026:

| Protocol | Key exchange | Signatures |
| --- | --- | --- |
| **TLS and HTTPS** | Hybrid ML-KEM on by default in the main browsers ([source](sources.md#cloudflare-defaults)) | ML-DSA in X.509 certificates is standardised (RFC 9881), but publicly trusted certificates with it don't exist yet. Chrome plans to use Merkle Tree Certificates instead, and has said it expects to accept ML-DSA certificates in private PKIs from late 2026 ([source](sources.md#chrome-mtc)). |
| **SSH** | Hybrid ML-KEM is the default in OpenSSH since version 10.0, April 2025 ([source](sources.md#openssh-10)) | ML-DSA and hybrid signatures are still drafts ([source](sources.md#ssh-composite)) |
| **Email and Git with OpenPGP** | Standardised: ML-KEM in a hybrid with elliptic curves (RFC 9980, May 2026) ([source](sources.md#rfc-9980)). Proton's libraries and Sequoia follow it. GnuPG 2.5 encrypts with ML-KEM under its own specification, LibrePGP, which may not interoperate ([sources](sources.md#gnupg-pqc)). | Standardised: ML-DSA in a hybrid, or SLH-DSA alone (RFC 9980). GnuPG, Git's default tool for OpenPGP signing, can't sign with post-quantum algorithms yet. |
| **Git with SSH or Sigstore keys** | Not applicable | Waits on SSH signatures, or on Sigstore, which has made room for ML-DSA and LMS but not yet switched ([source](sources.md#sigstore-agility)) |
| **Passkeys (WebAuthn, FIDO2)** | Not applicable | The format is standardised (ML-DSA in COSE, RFC 9964, May 2026), and the first ML-DSA passkeys shipped in October 2026 ([source](sources.md#passkeys-mldsa)). Hardware keys such as YubiKeys will need replacing: their firmware can't be updated after manufacture, and Yubico's first post-quantum key went into beta in November 2026 ([sources](sources.md#yubikey-pqc)). |

**What this means in practice.** Passkeys and Git signatures carry nothing secret, so there is nothing to harvest today. The risk arrives with the machine: anyone holding your public key could then forge a login or a signed commit. A passkey's public key sits in the website's user database, so a stolen database is the way in; signed Git history stays trustworthy only if it is also timestamped somewhere independent, such as a transparency log. Plan both with the rest of your signatures, in [step 7 of the plan](plan.md#the-eight-steps).

## How we review

Once a month we check each meter and each dated fact against primary sources: NIST, the NSA, CISA, the NCSC, the BSI, ANSSI, the ASD, the EU's roadmap, and the research archives. Where a notice and the press coverage differ, we follow the notice. A needle moves only on published evidence, and every move is recorded below with its source. We don't attribute attacks to groups or nations.

The meters, deadlines and figures on these pages come from [one data file](repo:site/data/pqc.json) in the research repository, so you can see exactly what changed and when.

## Changes

<!--pqc:changes-->

Seen something we've missed or got wrong? [Tell us](../about/contributing.md).
