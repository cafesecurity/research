---
title: "10. What to ask about \"formally verified\""
description: "Questions for boards, buyers and engineering leads to ask when a vendor or team says software is formally verified: which property, under which assumptions, which checker, who reviewed the statement, and what is outside the proof."
---

# 10. What to ask about "formally verified"

"Formally verified" is a strong claim when it is backed by a machine-checked proof, and an empty one when it isn't. The questions below turn the earlier pages into a checklist. They are general security information, not a procurement standard, and the wording is ours.

## For boards and buyers

When a supplier or an internal team says a product is formally verified, ask:

1. **Which method, and which property?** "Formally verified" can mean model checking, sound static analysis or a machine-checked proof, which cover different things ([page 1](what-a-proof-is.md) compares them). Ask for the property in one sentence: "The authorisation engine never allows a request that no policy permits" is a property. "The product is verified" is not.
2. **Which part of the system does the proof cover?** A library, one algorithm, a model of the code, or the code that actually ships?
3. **Who checked that the statement says what you need?** The statement is the part most often wrong{src:faults-benchmarks}, so someone independent of whoever wrote the proof should have read it.
4. **What does the proof assume?** Ask for the list of axioms and for any parts that are trusted rather than proved, such as hardware instructions or a translation tool{src:symcrypt}.
5. **Which checker, and which version?** A Lean version before 4.32.2 had a kernel soundness bug{src:lean-4322}. For high-stakes claims, ask whether an independent checker also accepted the proof.
6. **Are the proofs published,** or available to you or an auditor under agreement, so the claim can be checked?
7. **What is outside the proof,** such as side channels, configuration or the compiler, and how is that tested instead?
8. **How does the proof keep up with the code?** A proof of last year's version says little about this year's unless it is re-checked on every change, as a build step.

## For engineering and security leads

- **Start where a mistake is expensive and the specification is short.** Authorisation decisions, parsers of untrusted input and cryptographic code fit well. Cedar and SymCrypt are both examples{src:cedar-paper}{src:symcrypt}. This choice of starting points is our recommendation.
- **Keep testing.** Cedar's team found more bugs by differential and property-based testing than by proof, and used both{src:cedar-paper}.
- **Let AI write proofs, and let people own the statements.** That is the split Microsoft describes for SymCrypt{src:symcrypt}. Review every specification an AI drafts as carefully as you would review code.
- **Make the checks part of the build.** Compile the proofs on every change with a pinned Lean version, refuse `sorry` and unexpected axioms, and treat untrusted Lean projects as untrusted code{src:lean-oss-security}.

!!! note cs-compact "Our own practice"
    The examples in this guide are compiled by our build on every change, with the version pinned, and the build fails if Lean's output differs from what the pages quote. The code is in `site/data/proofs/` and the check is `scripts/check_lean_examples.py` in our [research repository](https://github.com/cafesecurity/research).

## Check yourself

You should now be able to take a claim that something is "formally verified" and ask the three questions that matter most: which property, who checked the statement, and what is outside the proof.

Try to answer each question before you open it.

??? cs-quiz "What are the three questions that matter most about a "formally verified" claim?"
    Which property was proved, and by which method; who checked that the statement says what you need; and what is outside the proof.

??? cs-quiz "Why ask which version of the checker was used?"
    Lean versions before 4.32.2 had a kernel bug that let a malicious file prove anything{src:lean-4322}. And a proof of last year's code says little about this year's unless it is re-checked on every change.

**Back to:** [the start of the guide](index.md)
