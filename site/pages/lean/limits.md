---
title: "5. What a proof doesn't promise"
description: "The limits of machine-checked proofs: wrong statements, escape hatches such as sorry and extra axioms, bugs in the checker, proofs nobody has read, and properties outside the specification."
---

# 5. What a proof doesn't promise

A machine-checked proof is strong evidence of exactly one thing: that the statement follows from the axioms. Each limit below is a way that falls short of what a reader might assume, and each comes with the check that catches it.

!!! warning cs-compact "The one-line version"
    Lean checks that the proof proves the statement. It does not check that the statement is what anyone meant.

## The wrong statement, proved correctly

The researchers who audited five public collections of Lean problems, about 10,000 in all, put it plainly: "Lean does not certify that the formal statement matches the intended informal problem"{src:faults-benchmarks}. Their automated checks raised 4,833 findings, of which 398 came with a machine-checkable certificate that the statement was unprovable or empty of content. Typical faults were missing conditions, division by zero quietly treated as zero, and hypotheses that contradict each other, which let a "proof" start from a falsehood{src:faults-benchmarks}. When they asked AI models to find such faults in a set of 92 problems, the best caught 82% of them but raised many false alarms: only 30% of what it flagged was a real fault{src:faults-benchmarks}.

**The check:** people read and agree the statement, ideally against a reference version (as the Fermat proof was compared with Mathlib's statement{src:flt-anthropic}).

## Escape hatches

Three features let a proof rest on more than it seems{src:faults-benchmarks}:

- `sorry` turns an unfinished proof into an assumption, as example 5 showed.
- A file can declare its own axiom, and then "prove" anything that follows from it.
- `native_decide` asks the compiler, not the kernel, to evaluate a check, which widens what you have to trust.

The same audit found that a bug in an older version of Lean's interactive tools, fixed in 4.20.0, let at least three proofs from one AI prover pass without a full kernel check{src:faults-benchmarks}.

**The check:** list the axioms every theorem depends on, refuse `sorry` and unexpected axioms, and re-check the finished proof with the kernel alone.

## A bug in the checker

The kernel is small, but it is software. On 2 August 2026 a security researcher disclosed a soundness bug in Lean's kernel on the oss-security mailing list: a deliberately malicious file could make the kernel accept a proof of `False`, and he showed a proof that 0 equals 1{src:lean-oss-security}. Versions up to 4.31.0 were affected. The Lean 4.32.2 release notes say it "fixes a soundness bug in the kernel" and that a malicious meta program "can trick the kernel into accepting a proof of `False`, or any other theorem"{src:lean-4322}.

**The check:** use a current Lean version, and for anything important re-check with an independent checker such as nanoda or lean4lean, as reviewers of the Riemann hypothesis claim did{src:rh-cairn}.

A related point is our inference from the same advisory: the exploit worked through a metaprogram, code that Lean runs while it reads a file. Building a Lean project from someone you don't trust therefore means running their code, as with any other build system{src:lean-oss-security}. Build untrusted proofs in a sandbox.

## Proofs nobody has read

AI systems now write proofs far longer than any person will read: about 13 million lines for Fermat's Last Theorem{src:flt-anthropic}, and about 175,000 files for the Riemann hypothesis claim{src:rh-schiller}. Anthropic itself says that a formal proof should not replace "a human-understandable exposition"{src:flt-anthropic}. For a security team the lesson is practical. A verified component can be trusted for what its statement says, but the proof may not tell you why it holds, which makes it harder to change the code later without breaking the proof.

## Properties outside the specification

A proof covers only what the specification mentions. Microsoft's SymCrypt proofs show that the code computes the right answer; the post about them does not discuss timing or other side channels, and some low-level processor instructions are trusted rather than proved{src:symcrypt}. The compiler, the hardware and the configuration are outside the proof too. This is normal and not a criticism; it is the reason to ask what the specification covers before relying on a claim of verification.

## Check yourself

You should now be able to name five ways a machine-checked proof can fall short of what a reader assumes, and the check that catches each.

Try to answer each question before you open it.

??? cs-quiz "In one line, what does Lean not check?"
    Whether the statement is what anyone meant. It checks only that the proof proves the statement.

??? cs-quiz "Name the three escape hatches that let a proof rest on more than it seems."
    `sorry`, an axiom the file declares for itself, and `native_decide`, which asks the compiler rather than the kernel to evaluate a check{src:faults-benchmarks}.

??? cs-quiz "A bug in Lean's kernel was disclosed in 2026. What could it do, and what is the defence?"
    A malicious file could make the kernel accept a proof of `False`, and so of anything{src:lean-oss-security}. It was fixed in Lean 4.32.2{src:lean-4322}. The defence is to use a current version, re-check important proofs with an independent checker, and build untrusted Lean projects in a sandbox.

**Next:** [6. Try it: Lean in an application](application.md)
