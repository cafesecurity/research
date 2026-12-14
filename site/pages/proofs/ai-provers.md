---
title: "4. AI writes the proofs"
description: "What AI systems that write Lean proofs have done since 2024, from Olympiad problems to Fermat's Last Theorem and the Riemann hypothesis claim, with how far each result has been checked."
---

# 4. AI writes the proofs

*Reviewed <!--proofs:reviewed-->. This page tracks a fast-moving story and will be checked again by <!--proofs:next-review-->.*

AI systems that write proofs pair well with a proof checker. A language model can produce a convincing argument that is wrong; Lean refuses a wrong step whoever wrote it. So the checker turns a fluent but unreliable writer into a source of results that can be trusted as far as the statement goes. That is our reading of why most AI proving work targets Lean{src:deepmind-imo-2024}{src:aristotle}{src:flt-anthropic}.

## What has happened, and how far it is checked

Each event below carries three marks. The first says whether Lean's kernel accepted the proof. The second says whether people checked that the formal statement says what was meant. The third says whether people have read the argument itself, as mathematicians read each other's papers.

<!--proofs:timeline-->

## Reading the timeline

Two points stand out to us. First, the kernel check is usually the quickest part, and the slow part is people agreeing on the statement. For the Fermat proof, a comparison tool confirmed that its final theorem matches the statement of Fermat's Last Theorem already in Mathlib{src:flt-anthropic}, and Kevin Buzzard, who leads the human project, reviewed the result{src:flt-tnw}. Second, the gap between "checked" and "understood" is new. The Fermat proof follows a known argument, so mathematicians know why it is true. The Riemann hypothesis archive is different: one independent audit called its status "accepted by the Lean 4.33.1 kernel, not understood"{src:rh-schiller}. On 21 November 2026 the Lean FRO and the Mathlib Initiative published a joint statement: "We hereby certify that both the statement and the proof of the Riemann Hypothesis are correct"{src:rh-fro}. Their four criteria are all about the formal side: the statement is the one in Mathlib, vetted by experts; the library compiles; comparison tools confirm that the proved theorem is that statement; and several independent checkers accept the proof{src:rh-fro}. The statement does not claim that anyone understands the argument. It looks forward to the work in the mathematical community "that will help explain the new ideas in this proof"{src:rh-fro}.

That is where things stood in early December. Andrew Sutherland of MIT, who re-ran the checks, says a proof "is also supposed to be an argument that other mathematicians can understand", and "by that standard we do not yet have one"{src:rh-spectrum}. Shorter versions of the proof, made with Claude's help, have also passed the checkers{src:rh-spectrum}. No paper has been published in a journal, which is the first of the Clay Mathematics Institute's conditions for its prize{src:rh-spectrum}.

## AI that writes verified code

Proving facts about mathematics and proving facts about programs use the same tools. A 2025 benchmark of 12,504 formal specifications asked AI models to write code together with its proof, which the authors call "vericoding". Off-the-shelf models succeeded on 27% of the Lean tasks, 44% in Verus (for Rust) and 82% in Dafny{src:vericoding}. Lean was the hardest of the three, and the SymCrypt work on [the previous page](in-use.md) shows the approach in production, with people writing the code and AI writing the proofs.

## Cryptography

Several AI-found results this autumn concern the hard problems that cryptography depends on, and some come with Lean proofs written by AI. Anthropic's formalisation of its lattice results covers 132 statements, and its README says what a reader must still trust: that the Lean statements say what the papers say{src:anthropic-lattice}. Our post-quantum guide reads these results in [What did the AI labs find?](../pqc/december-2026.md). Anthropic's own papers say its algorithms are not practical against the parameter sets of ML-KEM and ML-DSA{src:anthropic-lattice}.

## Check yourself

You should now be able to say which of the three checks is the slowest, and why a result can be accepted by the kernel without anyone understanding it.

Try to answer each question before you open it.

??? cs-quiz "Of the three checks in the timeline, which is usually the slowest?"
    People agreeing that the formal statement says what was meant. The kernel check is usually the quickest part.

??? cs-quiz "How can a result be accepted by the kernel without anyone understanding it?"
    The kernel checks each step, not whether a person can follow the argument. One audit described the Riemann hypothesis archive, about 175,000 files, as "accepted by the Lean 4.33.1 kernel, not understood"{src:rh-schiller}.

**Next:** [5. What a proof doesn't promise](limits.md)
