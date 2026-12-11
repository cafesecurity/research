---
title: "3. Proofs in use today"
description: "Where machine-checked proofs already protect production systems: AWS Cedar authorisation, AWS SampCert differential privacy, Microsoft's SymCrypt post-quantum cryptography, and the UK's Safeguarded AI programme. What each proves and what it leaves out."
---

# 3. Proofs in use today

Machine-checked proofs are not only for mathematicians. Amazon and Microsoft use Lean to prove properties of code that decides who may read data, that adds privacy noise to statistics, and that encrypts traffic. This page sets out what each proves and, as carefully, what it doesn't.

| System | What it does | What is proved | What is outside the proof |
| --- | --- | --- | --- |
| **Cedar** (AWS) | The policy language behind Amazon Verified Permissions: decides whether a request is allowed | Seven properties in Lean, among them that a matching "forbid" policy always wins, that requests are denied by default unless a policy permits them, that the order of policies makes no difference, that policies which pass validation never cause type errors, and that evaluation always finishes{src:cedar-paper} | The production code is written in Rust. Its agreement with the proved Lean model is checked by running millions of random inputs through both, which is strong testing rather than proof{src:cedar-lean} |
| **SampCert** (AWS) | Generates the random noise that differential privacy adds to statistics, so that no single person's data can be picked out | Formally verified Laplace and Gaussian samplers, inside a Lean framework for building and combining privacy mechanisms; the paper says these verified algorithms power AWS's differential privacy offerings{src:sampcert} | The paper's abstract does not name which AWS services use them |
| **SymCrypt** (Microsoft) | The cryptographic library in Windows, being rewritten in Rust | That the Rust code for ML-KEM (the new post-quantum key exchange) and SHA-3 returns the same result as a Lean specification taken from the standards, for every valid input. AES-GCM, FrodoKEM and ML-DSA are in progress{src:symcrypt} | Side channels such as timing are not discussed. Some low-level processor instructions are described by small, reviewed specifications that are trusted rather than proved. The proofs hold only for inputs that meet stated conditions{src:symcrypt} |

The Cedar work is worth a second look for what the proofs found: four bugs in Cedar's validator came to light while the team was writing proofs, and 21 more through differential and property-based testing{src:cedar-paper}. Proof and testing worked together, which is our reading of how most teams will use them.

## AI already does part of this work

At Microsoft, AI agents draft the Lean specifications from the published standards, and people review them, because a specification is shorter and simpler than the code. The agents also write and repair the proofs. They do not change the Rust code, and Lean's kernel checks every proof they produce{src:symcrypt}. This division of labour, with people checking the statement and the machine checking the proof, is the pattern the rest of this guide keeps coming back to.

## Public funding: the UK's Safeguarded AI programme

ARIA, the UK's Advanced Research and Invention Agency, runs a £59m programme called Safeguarded AI. Its stated aim is to "equip AI-produced code, control systems, and models with quantitative guarantees of correctness and fail-safety". During 2026 it refocused on cybersecurity applications, with £22m for eight cybersecurity projects{src:aria-safeguarded}. The programme page does not name Lean; we include it because it funds the same idea, proof-backed guarantees for AI-produced code.

!!! tip "For the curious: why Rust and Lean fit together"
    Rust rules out many memory-safety bugs by design, which leaves logic errors as the main risk. Microsoft uses a tool called Aeneas to translate safe Rust into a Lean model of the same code, then proves the model matches the specification{src:symcrypt}. The translation tool itself becomes part of what you trust.

## Check yourself

You should now be able to name two production systems with machine-checked proofs, say what one of them proves, and say what is outside its proof.

Try to answer each question before you open it.

??? cs-quiz "What does AWS prove about Cedar, and what is outside the proof?"
    Seven properties of the policy language, among them that a matching "forbid" policy always wins and that requests are denied unless a policy permits them{src:cedar-paper}. The production code is in Rust, and its agreement with the proved Lean model is checked by testing on millions of random inputs, which is strong evidence but not proof{src:cedar-lean}.

??? cs-quiz "In Microsoft's SymCrypt work, what does AI do and what do people do?"
    AI agents draft the Lean specifications from the published standards and write and repair the proofs. People review the specifications. The agents don't change the Rust code, and Lean's kernel checks every proof they produce{src:symcrypt}.

**Next:** [4. AI writes the proofs](ai-provers.md)
