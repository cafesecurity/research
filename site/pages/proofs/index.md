---
title: "Machine-checked proofs: AI on the defender's side"
description: "What a machine-checked proof is, how AWS and Microsoft use them to show that authorisation and cryptography code does what its specification says, how AI systems now write such proofs at scale, and what to ask anyone who says their software is formally verified."
hide:
  - toc
---

# Machine-checked proofs: AI on the defender's side

!!! abstract "Key takeaways"
    - A machine-checked proof shows that software does what its specification says for every possible input, not only the inputs someone thought to test.
    - AWS and Microsoft already use such proofs, written in a tool called Lean, for authorisation and cryptography code.
    - AI systems now write these proofs at a scale no human team could, and a small, independent program checks every step.
    - A proof is only as good as the statement it proves. People still have to check that the specification asks for the right thing.

*Reviewed <!--proofs:reviewed-->. Next review <!--proofs:next-review-->.*

Most of the AI security news this autumn has been about attackers, as our [commentary on AI as a weapon](../framework/now.md) records. This guide is about a change that favours defenders and gets far less attention outside specialist circles. AI systems can now write machine-checked proofs: mathematical arguments that a small, separate program verifies line by line. Companies already use such proofs to show that code which decides who can read what, or which encrypts data, does exactly what its specification says{src:cedar-paper}{src:symcrypt}. AI systems now produce them far faster than people can: in September 2026, AI agents wrote a complete machine-checked proof of Fermat's Last Theorem in about 11 days{src:flt-anthropic}.

We explain what a machine-checked proof guarantees, show five small examples you can read without knowing the language, and set out what a proof leaves to human judgement. The last page lists the questions to ask anyone who tells you their software is "formally verified". The optimism here is our own reading of the evidence, and every claim on these pages carries its source.

## Where to start

<div class="track-grid" markdown="1">

[**I sit on a board or run an organisation**<br>What "formally verified" promises, and the questions to ask before you rely on it.<br><span class="track-meta">Start with: what to ask</span>](questions.md){ .track-card }

[**I run security**<br>Where proofs already protect systems, what they cover and what they leave out.<br><span class="track-meta">Start with: proofs in use today</span>](in-use.md){ .track-card }

[**I write or review code**<br>Five small Lean examples, two demos, and a payments example that shows how proofs connect to the code you ship.<br><span class="track-meta">Start with: the examples</span>](examples.md){ .track-card }

[**I'm curious about AI and mathematics**<br>From Olympiad problems to Fermat's Last Theorem and the Riemann hypothesis claim, with what has and hasn't been checked.<br><span class="track-meta">Start with: AI writes the proofs</span>](ai-provers.md){ .track-card }

</div>

## The guide

<div class="track-grid" markdown="1">

[**1. Testing and proof**<br>What a proof assistant does, what the checker is, and what you still have to trust.<br><span class="track-meta">Explainer · diagram</span>](what-a-proof-is.md){ .track-card }

[**2. Five small examples**<br>Lean code, each line explained in plain English, compiled by our build.<br><span class="track-meta">Examples · two demos</span>](examples.md){ .track-card }

[**3. Lean in an application**<br>A payments example: the rules proved in Lean, run as a program, and tested against the "production" code.<br><span class="track-meta">Worked example</span>](application.md){ .track-card }

[**4. Proofs in use today**<br>AWS Cedar and SampCert, Microsoft SymCrypt, and the UK's Safeguarded AI programme.<br><span class="track-meta">Reference</span>](in-use.md){ .track-card }

[**5. AI writes the proofs**<br>What AI provers have done since 2024, and how far each result has been checked.<br><span class="track-meta">Timeline · reviewed <!--proofs:reviewed--></span>](ai-provers.md){ .track-card }

[**6. What a proof doesn't promise**<br>Wrong statements, escape hatches, bugs in the checker and proofs nobody has read.<br><span class="track-meta">Limits</span>](limits.md){ .track-card }

[**7. What to ask about "formally verified"**<br>Questions for buyers, boards and engineering leads.<br><span class="track-meta">Checklist</span>](questions.md){ .track-card }

[**Sources**<br>Every source, marked by how we know it.<br><span class="track-meta">Reference</span>](sources.md){ .track-card }

</div>

!!! note cs-compact "About our sources"
    Two of the largest AI results on these pages, the Fermat's Last Theorem proof and the Riemann hypothesis claim, come from Anthropic, which makes the Claude models. For both, we rely on checks by people outside Anthropic and say whose.

## Check yourself

You should now be able to say, in one sentence, what a machine-checked proof shows and what it does not.

**Next:** [1. Testing and proof](what-a-proof-is.md)
