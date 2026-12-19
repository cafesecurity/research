---
title: "Lean proofs: proving software correct, now that AI can write them"
description: "Why Lean could change how critical software is secured: what a machine-checked proof is, why AI writing proofs changes the economics, where AWS and Microsoft already rely on it, the honest costs for a team, how to try it in ten minutes, and free courses to learn it."
hide:
  - toc
---

# Lean proofs: proving software correct, now that AI can write them

!!! abstract "Key takeaways"
    - Lean is a free, open-source tool that checks proofs, including proofs that code does what its specification says for every possible input, not only the inputs someone thought to test.
    - Such proofs used to take years of specialist effort, so very few systems had them. AI systems now write them far faster, and Lean's small checker refuses any step that doesn't follow, whoever or whatever wrote it.
    - AWS and Microsoft already use Lean proofs for authorisation and cryptography code.
    - What remains hard is the specification. Lean proves exactly what you wrote down, so people still have to check that it asks for the right thing.

*Reviewed <!--proofs:reviewed-->. Next review <!--proofs:next-review-->.*

Proving that a program is correct, rather than testing it and hoping, has been possible for decades, and has stayed what Martin Kleppmann calls "a bit of a fringe pursuit" because it is slow and expensive. His example is the seL4 operating-system kernel: proving its 8,700 lines of C correct took 20 person-years and about 200,000 lines of proof{src:kleppmann-2025}. So proofs stayed in a handful of high-profile projects, and everyone else relied on testing.

Two things have changed since 2024. AI systems have become good at writing proofs: in September 2026 a team of AI agents wrote a complete machine-checked proof of Fermat's Last Theorem, about 13 million lines of Lean, in about 11 days{src:flt-anthropic}, and Microsoft now has AI agents write the proofs about its Rust cryptography code{src:symcrypt}. And with Lean you don't have to trust the AI. A small program at Lean's centre, the kernel, checks every step and refuses any that doesn't follow. A fluent but unreliable writer paired with a strict checker gives results you can rely on, as far as the statement goes.

Our reading is that this could move proofs out of those few projects and into the parts of ordinary systems where a mistake is expensive: who may see what, how money moves, how data is encrypted. Kleppmann made the same prediction in December 2025, that AI "will make formal verification go mainstream"{src:kleppmann-2025}. That is a forecast, his and ours, not a result yet. Most of the AI security news this autumn has been about attackers, as our [commentary on AI as a weapon](../framework/now.md) records; in our view this is one of the clearest cases of AI working for defenders.

This guide follows three questions. **What** is a machine-checked proof, and what does Lean actually check? **Why** does it matter now, and where does it stop? **How** can you try it, bring it into a team and learn it? Every claim carries its source, and opinions are labelled as ours.

## What Lean is

Lean is a programming language and a proof assistant in one. In the same file you can write a program, a statement about it, and a proof of that statement. Here is a toy access rule from our [examples](examples.md), compiled by our build with Lean <!--proofs:lean-version-->:

<!--proofs:lean:access-->

In words: "you can read if you are the owner or an admin; and for every combination of the two, if you can read, then you are the owner or an admin". A test would try a few users. The proof covers every case, and if someone later adds a back door to `canRead`, the proof stops compiling.

Leonardo de Moura began Lean at Microsoft Research in 2013, and since 2023 it has been developed by the Lean FRO, a non-profit he co-founded{src:lean-wiki}{src:lean-fro}. It is free and open source under the Apache 2.0 licence{src:lean4-repo}. Its development environment for VS Code passed 300,000 installs in September 2026, up from 100,000 a year earlier{src:lean-fro}. Page 1, [Testing and proof](what-a-proof-is.md), explains the kernel and what you still have to trust, and [page 3](kernel.md) looks inside it. Page 1 also compares proof with the other families of ways to check software: reading the code, testing it, attacking the running system and safe-by-design languages.

## Why it matters

**A proof covers the inputs nobody thought to test.** Attackers go looking for exactly those inputs. While building Cedar, Amazon's authorisation language, the team found a bug that could make Cedar's policy validator run forever. They found it while proving that the validator always finishes, and say it "would have been difficult to detect through testing"{src:cedar-paper}.

**It is already in production.** Amazon will not release a new version of Cedar unless its Lean model, its proofs and its differential tests are up to date{src:cedar-lean}. Microsoft has proved that the Rust code for ML-KEM, the new post-quantum key exchange, and SHA-3 in its SymCrypt library matches a Lean specification taken from the standards{src:symcrypt}.

**AI changes the cost.** The expensive part of verification was always the proof. At Microsoft, AI agents write and repair the SymCrypt proofs while people review the specifications{src:symcrypt}. AI is not yet good at everything here: in a 2025 benchmark, off-the-shelf models wrote verified code for 27% of the Lean tasks, against 82% in Dafny, an easier tool{src:vericoding}. Progress since 2024 has been fast, as [page 5](ai-provers.md) sets out, and we expect the gap to narrow; that is our forecast.

**You don't have to trust whoever wrote the proof.** Lean's kernel checks every step. A reviewer reads the statement, which may be a few lines, not the proof, which may be millions{src:flt-anthropic}.

**The specification becomes something people can read.** Cedar's Lean model is about ten times smaller than its production code{src:cedar-lean}: 1,673 lines of Lean against 15,693 lines of Rust{src:cedar-paper}. A short, precise and executable description of what the system must do is valuable to reviewers and auditors even before anything is proved. That last point is our assessment.

## What it costs, honestly

A proof is strong evidence for exactly what it states, and getting there has real costs for a team. The short version is below; [page 8](adopt.md) goes through each with what to do about it.

| What you gain | What it costs |
| --- | --- |
| Evidence that holds for every input, which no amount of testing gives{src:cedar-paper} | People who can write and read Lean are scarce. Explaining why Cedar's production code is in Rust, its team wrote that "Lean is a new programming language, so it has a limited developer pool"{src:cedar-paper} |
| Bugs that testing would struggle to find, caught while writing the proof{src:cedar-paper} | Writing the right specification is the hard part, and a proof of the wrong one is worthless. "Transcribing the user intent is [...] the bottleneck", as one interviewee in a 2025 study put it{src:brugger-survey} |
| A small, checkable trusted base: the kernel and the axioms, not the author{src:cedar-lean} | Proofs need upkeep. Lean releases a new version every month, and a changed definition can break proofs in the build{src:mathlib-maintenance}{src:brugger-survey} |
| AI can write much of the proof, and the checker keeps it honest{src:symcrypt} | Proofs written by AI can be far too long for anyone to read, which makes later changes harder{src:flt-anthropic} |
| A free, open-source toolchain with a large shared library and an active community{src:lean4-repo}{src:mathlib-stats} | The checker is software too: a kernel bug fixed in July 2026 let a malicious file prove anything{src:lean-4322} |

Page 6, [What a proof doesn't promise](limits.md), sets out the limits in full.

## How to start

You can try Lean today without installing anything, and decide afterwards whether it deserves more of your time.

- **In ten minutes:** play the first levels of the [Natural Number Game](https://adam.math.hhu.de/#/g/leanprover-community/NNG4) in your browser{src:nng4}, or paste one of [our examples](examples.md) into the online editor at [live.lean-lang.org](https://live.lean-lang.org/){src:glimpse}.
- **In an afternoon:** work through our payments example, [Try it: Lean in an application](application.md), where the rules of a money transfer are proved in Lean, run as a program and tested against Python code.
- **Over a few weeks:** run a small pilot on one component where a mistake is expensive. [Bringing Lean into a team](adopt.md) suggests how, and what to measure.
- **To learn it properly:** [Learn Lean](learn.md) lists free books, games and courses by background, each checked on 11 December 2026.

!!! example "If you want to raise this at work"
    A paragraph you can send to a colleague, your team or your manager, in our words:

    "Lean is a free tool that checks proofs that code meets its specification for every possible input, not only the ones we test. AWS uses it for its Cedar authorisation language and Microsoft for post-quantum cryptography code. AI tools now write much of the proof, and Lean checks every step, so we don't have to trust the AI. The hard parts are writing the right specification and finding people who can read it. A short pilot on one component where mistakes are expensive, such as access rules or payment rules, would show us what it costs and what it finds. There's a plain-English guide at research.cafesecurity.com/lean/."

## Where to start

<div class="track-grid" markdown="1">

[**I sit on a board or run an organisation**<br>What "formally verified" promises, and the questions to ask before you rely on it.<br><span class="track-meta">Start with: what to ask</span>](questions.md){ .track-card }

[**I run security or engineering**<br>Where proofs already protect systems, and what a pilot in your team would cost and find.<br><span class="track-meta">Start with: bringing Lean into a team</span>](adopt.md){ .track-card }

[**I write or review code**<br>Small Lean examples, two demos, and a payments example that connects proofs to the code you ship.<br><span class="track-meta">Start with: try it</span>](application.md){ .track-card }

[**I'm curious about AI and mathematics**<br>From Olympiad problems to Fermat's Last Theorem and the Riemann hypothesis claim, with what has and hasn't been checked.<br><span class="track-meta">Start with: AI writes the proofs</span>](ai-provers.md){ .track-card }

</div>

## The guide

### What it is

<div class="track-grid" markdown="1">

[**1. Testing and proof**<br>What a proof assistant does, what you still have to trust, and how proof complements testing, fuzzing and other methods.<br><span class="track-meta">Explainer · comparison chart</span>](what-a-proof-is.md){ .track-card }

[**2. Five small examples**<br>Lean code, each line explained in plain English, compiled by our build.<br><span class="track-meta">Examples · two demos</span>](examples.md){ .track-card }

</div>

### Why it matters

<div class="track-grid" markdown="1">

[**3. Proofs in use today**<br>AWS Cedar and SampCert, Microsoft SymCrypt, and the UK's Safeguarded AI programme.<br><span class="track-meta">Reference</span>](in-use.md){ .track-card }

[**4. AI writes the proofs**<br>What AI provers have done since 2024, and how far each result has been checked.<br><span class="track-meta">Timeline · reviewed <!--proofs:reviewed--></span>](ai-provers.md){ .track-card }

[**5. What a proof doesn't promise**<br>Wrong statements, escape hatches, bugs in the checker and proofs nobody has read.<br><span class="track-meta">Limits</span>](limits.md){ .track-card }

</div>

### How to start

<div class="track-grid" markdown="1">

[**6. Try it: Lean in an application**<br>A payments example: the rules proved in Lean, run as a program, and tested against the "production" code.<br><span class="track-meta">Worked example</span>](application.md){ .track-card }

[**7. Bringing Lean into a team**<br>What you gain, what it costs, and a pilot plan with what to measure.<br><span class="track-meta">Practical guide</span>](adopt.md){ .track-card }

[**8. Learn Lean**<br>Free books, games and courses, by background, with the date we checked each one.<br><span class="track-meta">Reference · checked 11 Dec 2026</span>](learn.md){ .track-card }

[**9. What to ask about "formally verified"**<br>Questions for buyers, boards and engineering leads.<br><span class="track-meta">Checklist</span>](questions.md){ .track-card }

[**Sources**<br>Every source, marked by how we know it.<br><span class="track-meta">Reference</span>](sources.md){ .track-card }

</div>

!!! note cs-compact "About our sources"
    Two of the largest AI results on these pages, the Fermat's Last Theorem proof and the Riemann hypothesis claim, come from Anthropic, which makes the Claude models. For both, we rely on checks by people outside Anthropic and say whose.

## Check yourself

You should now be able to tell a colleague, in a few sentences, what Lean checks, why AI makes proofs affordable where they weren't before, and which part of the job still needs a person.

Try to answer each question before you open it.

??? cs-quiz "What exactly does Lean check, and what does it leave to people?"
    Lean's kernel checks that every step of a proof follows from the ones before, so the proof really does prove its statement, whoever or whatever wrote it. People still have to check that the statement says what was meant, and to trust the axioms and the kernel itself.

??? cs-quiz "Why does AI make proofs affordable where they weren't before?"
    The proof itself was the expensive part: the proof for the seL4 kernel took 20 person-years{src:kleppmann-2025}. AI systems now write proofs far faster, as the 11-day Fermat's Last Theorem proof showed{src:flt-anthropic}. And because the kernel checks every step, nobody has to trust the AI.

??? cs-quiz "Name two production systems that rely on Lean proofs today."
    AWS's Cedar, the authorisation language behind Amazon Verified Permissions{src:cedar-lean}, and Microsoft's SymCrypt cryptographic library, where the Rust code for ML-KEM and SHA-3 is proved to match its specification{src:symcrypt}.

**Next:** [1. Testing and proof](what-a-proof-is.md)
