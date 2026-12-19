---
title: "8. Bringing Lean into a team"
description: "What Lean gives an engineering or security team, what it really costs (skills, specifications, proof upkeep, the gap between model and code, toolchain security), and a small pilot plan with what to measure."
---

# 8. Bringing Lean into a team

This page is for security and engineering leads who want to know what Lean would give their team, what it would cost, and how to find out cheaply. It draws on what AWS and Microsoft have published about their own use and on a 2025 interview study of people who verify software for a living. Where the advice is ours rather than theirs, we say so.

!!! note cs-compact "General guidance"
    This is general security information, written for December 2026. Lean, its tools and the AI systems that write proofs are all changing quickly, so check the details against the [learning resources](learn.md) and the tools' own documentation before you plan around them.

## What you gain

**Evidence for every input.** A test checks the inputs someone tried; a proof covers every input, for the property it states. AWS proved seven properties of Cedar, its authorisation language, among them that a request is denied unless some policy permits it, and found four bugs in Cedar's validator while writing the proofs{src:cedar-paper}.

**A specification you can run.** Cedar's Lean model is about ten times smaller than its production code{src:cedar-lean}, and it is a program, not a document: AWS runs millions of random inputs through both the model and the Rust code and checks that they agree, at about 5 microseconds a test in Lean against 7 in Rust{src:cedar-lean}. A short, executable statement of what a component must do is useful to reviewers and auditors even before anything is proved; that is our assessment.

**A release gate.** AWS does not release a new version of Cedar unless the model, the proofs and the differential tests are current{src:cedar-lean}. Checking every proof and compiling the models takes about three minutes{src:cedar-paper}, which fits in an ordinary build.

**Proof work that AI can do.** At Microsoft, AI agents draft the Lean specifications for SymCrypt from the published standards, people review them, and the agents write and repair the proofs. The agents don't change the Rust code, and Lean's kernel checks everything they produce{src:symcrypt}.

**A free and open toolchain.** Lean is open source under the Apache 2.0 licence{src:lean4-repo}, its shared library Mathlib holds about 300,000 checked theorems{src:mathlib-stats}, and the books and courses on [page 9](learn.md) are free.

## What it costs, and what to do about it

### Skills are scarce

Explaining why Cedar's production code is in Rust, its team wrote that "Lean is a new programming language, so it has a limited developer pool"{src:cedar-paper}. In the 2025 interview study, 19 of the 29 practitioners said the expertise that verification demands holds back its adoption, and one described verification as "many orders of magnitude more difficult" than writing the software{src:brugger-survey}.

**What to do:** start with one or two people who want to learn it, and give them time for the free material on [page 9](learn.md). The Lean community runs a Zulip forum and weekly office hours for newcomers{src:lean-get-started}. AI assistants lower the bar for writing proofs, but someone on the team still has to read the statements, and that skill is the one to build first. The study's authors also recommend investing in training and education{src:brugger-survey}.

### The specification is the hard part

Lean checks that a proof proves its statement; it does not check that the statement is what anyone meant{src:faults-benchmarks}. One interviewee put it as "Transcribing the user intent is [...] the bottleneck"{src:brugger-survey}. A proof of the wrong statement gives false confidence, which is worse than none.

**What to do:** write every property in plain English first, and have someone who owns the business rule, not the person who wrote the proof, sign it off. Keep statements short enough to read in a review. Our [bad-spec demo](examples.md) shows how easily a reasonable-looking specification lets a broken function through.

### Proofs need upkeep

Lean releases a new version every month, and Mathlib renames and reorganises definitions often enough that code written for one version may not compile on the next; renamed names stay available with a warning for several months{src:mathlib-maintenance}. Changes to your own code cause the same churn. "You slightly tweak a definition, then you have random proofs breaking CI," as one interviewee put it{src:brugger-survey}.

**What to do:** pin the Lean version in the project, upgrade on a schedule rather than whenever a release appears, and choose a first component whose rules change rarely. Depend on Mathlib only if you need it; our payments example uses core Lean alone. These are our recommendations.

### A proof about a model is not a proof about your code

Most teams will prove facts about a Lean model and test their production code against it, as AWS does for Cedar; that is strong testing, not proof{src:cedar-lean}. To prove the shipped code itself, you either write that component in Lean or translate your code into Lean with a tool such as Aeneas for Rust, which then becomes part of what you trust{src:symcrypt}.

**What to do:** choose the route on purpose. [Page 7](application.md) compares the three routes and shows the middle one working, with a differential test between Lean and Python.

### Proofs nobody reads

AI systems can write proofs far longer than any person will read, and Anthropic itself says a formal proof should not replace "a human-understandable exposition"{src:flt-anthropic}. A long machine-written proof still holds, but it can make the code harder to change, because nobody knows which part of the proof depends on which detail.

**What to do:** review statements as carefully as code, keep the proved component small, and treat a proof that breaks after a small change as a prompt to ask why, not only to regenerate it. This is our recommendation.

### The toolchain is software too

In July 2026 Lean 4.32.2 fixed a kernel bug that let a malicious file prove anything{src:lean-4322}. The exploit worked through a metaprogram, code that Lean runs while it reads a file{src:lean-oss-security}. Our inference is that building a Lean project from someone you don't trust means running their code, as with any build system.

**What to do:** keep Lean current, build third-party proofs in a sandbox, and for high-stakes claims re-check the proof with an independent checker, as [page 6](limits.md) describes.

### The cost may not pay off everywhere

One interviewee called verification "ridiculously expensive", and one of the study's recommendations to users is to "Concentrate verification efforts on critical components"{src:brugger-survey}. In our reading, AI is cutting the cost of the proof, but not yet the cost of deciding what to prove.

**What to do:** don't set out to verify a whole system. Pick the small parts where a mistake is expensive and the rules are short to state.

## A pilot plan

The plan below is our suggestion for finding out, at a bounded cost, whether Lean is worth it for your team. The timings are our estimate, not a measured figure.

1. **Pick one component.** Good candidates have short rules, expensive mistakes and few changes: authorisation decisions, a parser for untrusted input, the rules for moving money, or a wrapper around cryptographic code. Cedar and SymCrypt are examples of the first and last{src:cedar-paper}{src:symcrypt}.
2. **Name two people.** An engineer who owns the Lean model and proofs, and a domain owner, such as a security architect for access rules or a finance lead for payment rules, who signs off the statements.
3. **Learn first.** Give the engineer time with one of the programming books on [page 9](learn.md) and our [payments example](application.md) before the pilot starts.
4. **Write the rules and the properties.** Write each property in plain English, get it signed off, then write the Lean model and the theorem.
5. **Prove them, with AI help if you like.** Accept a proof only if Lean's kernel checks it, with no `sorry` and no axioms beyond Lean's standard ones; our [examples](examples.md) show what to look for. If you use an AI assistant on proprietary code, follow your organisation's rules for sharing code with AI services.
6. **Connect the model to the real code.** Run a differential test between the Lean model and the production code on generated inputs, edge cases first, as AWS does for Cedar{src:cedar-lean} and our payments example does on 3,000 inputs.
7. **Put it in the build.** Pin the Lean version, check the proofs and run the differential test on every change.
8. **Measure, then decide.** After six to eight weeks, look at the evidence below and decide whether to extend the pilot, keep it as it is, or stop.

### What to measure

- Bugs, and ambiguities in the business rules, that the work found, and whether existing tests would have caught them.
- Hours spent by people, split between learning, writing statements, proving and upkeep, and any spending on AI tools.
- How long the proof check adds to the build.
- How long it takes to upgrade to a new Lean version.
- Whether a second engineer can change a rule and repair the proofs without the first.

A pilot that finds no bugs and costs little is still useful evidence: it tells you what proof would cost for the next, more critical component.

## Making the case

A pilot like this is small, bounded and reversible, which makes it an easier request than a new platform. The [start of the guide](index.md) has a paragraph you can send to a colleague or a manager. If you are assessing someone else's claim of verification rather than building your own, [page 10](questions.md) lists the questions to ask.

## Check yourself

You should now be able to name three real costs of adopting Lean and the step that reduces each, and to describe a pilot that would show your team whether it pays off.

Try to answer each question before you open it.

??? cs-quiz "Name three real costs of adopting Lean and the step that reduces each."
    Scarce skills: start with one or two keen people and the free courses. The difficulty of writing the right specification: write each property in plain English and have the owner of the business rule sign it off. Proof upkeep: pin the Lean version, upgrade on a schedule and pick a component whose rules change rarely.

??? cs-quiz "What makes a good first component for a pilot?"
    Short rules, expensive mistakes and few changes. Authorisation decisions, a parser for untrusted input, the rules for moving money, or a wrapper around cryptographic code all fit.

??? cs-quiz "What should the pilot measure before you decide?"
    The bugs and rule ambiguities it found, the hours people spent, how long the proof check adds to the build, how long a Lean upgrade takes, and whether a second engineer can change a rule and repair the proofs.

**Next:** [9. Learn Lean](learn.md)
