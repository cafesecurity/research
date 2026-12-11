---
title: "Post-quantum cryptography for developers: libraries, code and traps"
description: "A developer's guide to post-quantum cryptography: which libraries meet a stated test in C, C#, Go, Java, JavaScript, Python, Rust and Swift, tested code for ML-KEM, ML-DSA, SLH-DSA and hybrid TLS in tabs for each language, the traps that catch people out, and rules to give a coding agent."
---

# For developers

These pages are for the person who has to write the code. They say which libraries to use and on what evidence, show code that we run every week, list the mistakes that are easy to make, and give rules for a coding agent working in your repository. The rest of the [post-quantum guide](../index.md) explains why the migration matters and how the algorithms work.

!!! abstract "Key takeaways"
    - Use what your platform already ships. Go, the JDK, Node.js, .NET 10, Apple's CryptoKit and Python's `cryptography` package all include ML-KEM and ML-DSA, and OpenSSL 3.5 underlies several of them.
    - Start with TLS. In current Go, Node.js, OpenSSL and JDK 27 the post-quantum hybrid key exchange is already on by default, so the first job is to confirm that your connections use it.
    - Post-quantum primitives are not drop-in replacements. A key encapsulation mechanism is not Diffie-Hellman, its output is not an encryption key, and keys and signatures are kilobytes long.
    - A coding agent trained before the standards were final will suggest the wrong names. Give it written rules.

!!! warning "About the code on these pages"
    The code is illustrative and provided as it is, without warranty of any kind, under the [MIT licence](https://github.com/cafesecurity/research/blob/main/LICENSES/MIT.txt). It shows how each library is meant to be called. Nobody has reviewed it for your system or your threat model. Prefer a complete protocol such as TLS, HPKE or SSH to assembling primitives yourself, have cryptographic code reviewed before it protects real data, and check versions and certificates yourself: the facts here were checked on <!--pqcdev:checked-->. Listing a library is not an endorsement, and Café Security Research has no commercial relationship with any of the projects named. This is general security information, not legal or compliance advice.

<div class="track-grid" markdown="1">

[**Libraries**<br>Which library to use in each language, the test each one had to meet, and the evidence for it.<br><span class="track-meta">Reference · checked <!--pqcdev:checked--></span>](libraries.md){ .track-card }

[**Code**<br>ML-KEM, ML-DSA, SLH-DSA, HPKE and a check for hybrid TLS, in seven languages. Every example is a file that we run.<br><span class="track-meta">Recipes</span>](code.md){ .track-card }

[**Try it**<br>Sign and verify, encrypt with ML-KEM, tamper with either, and benchmark the algorithms against each other, in your browser.<br><span class="track-meta">Demos · benchmark</span>](lab.md){ .track-card }

[**Traps**<br>Key reuse, decapsulation that never fails, signing state restored from a backup, and the other mistakes that are easy to make.<br><span class="track-meta">Read before you ship</span>](traps.md){ .track-card }

[**Coding agents**<br>A block of rules for your AGENTS.md or CLAUDE.md, the mistakes agents make with post-quantum code, and prompts to start from.<br><span class="track-meta">For teams using AI tools</span>](agents.md){ .track-card }

</div>

## Which algorithm for which job { #which-algorithm }

Three algorithms are NIST standards today, and each does one job. ML-KEM agrees a shared secret between two parties, the job that Diffie-Hellman and RSA key transport do now{src:fips-203}. ML-DSA and SLH-DSA sign{src:fips-204}{src:fips-205}. [Inside the algorithms](../inside.md) explains how each one works.

| The job | Use | Parameter set to start with | Where to look |
| --- | --- | --- | --- |
| Protect data in transit | TLS 1.3 with the hybrid group X25519MLKEM768, which runs X25519 and ML-KEM-768 together | Fixed by the group | [Check your TLS](code.md#tls) |
| Agree a key in your own protocol | ML-KEM, preferably inside HPKE or a specified hybrid | ML-KEM-768 | [ML-KEM](code.md#mlkem) and [HPKE](code.md#hpke) |
| Sign software, documents or tokens | ML-DSA | ML-DSA-65 | [ML-DSA](code.md#mldsa) |
| Sign something that must be trusted for decades, such as a root key | SLH-DSA, whose security rests on a hash function alone{src:fips-205}, or ML-DSA where SLH-DSA's signatures are too large or too slow to make. This row is our suggestion. | The "s" sets give smaller signatures and slower signing, the "f" sets the reverse | [SLH-DSA](code.md#slhdsa) |
| Encrypt data at rest with a symmetric key | Nothing new: keep AES-256 | AES-256-GCM | [How it works](../how-it-works.md) |

The parameter sets in the third column need a word of explanation. NIST recommends ML-KEM-768 as the default for ML-KEM{src:fips-203}. No standard names a default for ML-DSA. ML-DSA-65 is our choice, because it sits at the same security category as ML-KEM-768 and so keeps one level across a system. The United States' requirements for national security systems are higher, ML-KEM-1024 and ML-DSA-87{src:cnsa-faq}, and if a regulator or a customer sets your level, theirs is the one to use. [What the security levels mean](../inside.md#what-the-security-levels-mean) has the detail.

## What these pages cover, and what they don't yet

The libraries and code cover C and C++ (libraries only), C#, Go, Java, JavaScript, Python, Rust and Swift. The [demos and benchmark](lab.md) run in your browser.

**Check yourself:** you should now be able to say which of the three standard algorithms does which job, which parameter set you would start with and who might require a different one, and why TLS is the place to begin.

Next: [Libraries](libraries.md).
