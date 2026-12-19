---
title: "1. Testing and proof"
description: "What a proof assistant such as Lean does, how a proof differs from a test, what the kernel checks, what a person still has to trust, and a table comparing proof with code review, static analysis, testing, fuzzing, penetration testing, model checking and other methods."
---

# 1. Testing and proof

A test runs a program on some inputs and checks the answers. A proof shows that the answer is right for every input. This page explains how a computer can check a proof, which parts of the job remain with people, and how proof compares with static analysis, testing, fuzzing and the other ways of checking software.

## A test checks some inputs, a proof covers them all

Suppose a function is meant to double a number and always return an even result. A test might try 0, 1, 7 and a million, and all four pass. That tells you nothing about the numbers nobody tried. A proof is an argument that the result is even for any number at all, written precisely enough that a computer can check each step.

Writing such an argument by hand has always been possible. The trouble is that a long argument written by a person can hide a mistake that another person, reading it, also misses. A **proof assistant** removes that doubt for the steps themselves. You write the statement and the proof in a formal language, and the program accepts the proof only if every step follows from the ones before it by the rules of logic.

## Lean, in brief

Lean is a proof assistant and also a programming language, so the same file can hold a program and proofs about it. Leonardo de Moura began it at Microsoft Research in 2013; the current version, Lean 4, is a reimplementation released in 2021{src:lean-wiki}. Since July 2023 it has been developed by the Lean FRO, a non-profit "focused research organisation" that de Moura co-founded{src:lean-fro}.

Most of the mathematics that people and AI systems build on lives in **Mathlib**, a shared library begun in 2017{src:lean-wiki}. Its own statistics page lists 142,990 definitions and 298,706 theorems from 772 contributors (read on 10 December 2026){src:mathlib-stats}. A proof that uses Mathlib can rely on all of that having been checked already.

Other proof assistants exist, among them Rocq (formerly Coq) and Isabelle, and tools such as Dafny and Verus check code more automatically. We use Lean here because the industrial work and the AI provers on the following pages mostly use it.

## The checker, and what you still trust

At the centre of Lean is a small program called the **kernel**. Everything else, including the automatic tactics that fill in routine steps and any AI that writes proofs, only proposes steps. The kernel accepts or refuses them. This is why it matters so little who, or what, wrote a proof: if the kernel accepts it, the steps are valid.

That leaves three things a person still has to trust. The statement is the specification; the axioms and the kernel are what computer scientists call the **trusted computing base**:

<div class="cs-pf-core" markdown="0">
  <div class="cs-pf-box"><strong>The statement</strong><p>What the theorem says. People must read it and agree that it says what was meant. This is the part most often wrong.</p></div>
  <div class="cs-pf-arrow" aria-hidden="true">&rarr;</div>
  <div class="cs-pf-box is-machine"><strong>The proof</strong><p>Can be thousands or millions of lines, written by people, tactics or AI. Nobody needs to read it, because the kernel checks every step.</p></div>
  <div class="cs-pf-box is-trust cs-pf-wide"><strong>The foundations</strong><p>The axioms the proof is allowed to assume, and the kernel itself. Lean has three standard axioms{src:rh-schiller}; a proof that quietly adds its own can prove anything. The kernel is small, but it is software and has had bugs.</p></div>
</div>

Lean can list the axioms any theorem depends on, which is how reviewers spot a proof that assumed what it was meant to show. The pages on [the examples](examples.md) and [the limits](limits.md) show what goes wrong at each of the three points.

!!! tip "For the curious: why the kernel can be trusted more than the rest"
    The kernel checks proofs in a small, fixed logic (a dependent type theory), so it can be kept short and reviewed closely. Independent reimplementations exist, such as nanoda, written in Rust, and lean4lean, written in Lean itself; reviewers of the Riemann hypothesis claim ran both{src:rh-cairn}. When two separately written checkers accept the same proof, a bug in one of them is much less likely to explain the result. [Page 3](kernel.md) opens the kernel up: the rules it applies, what it trusts, and the checks to run on a proof you didn't write.

## What this gives a defender

For a security team the important property is the one in the first section. Testing finds bugs in the cases someone thought of, and attackers look for the cases nobody thought of. A proof that "no request without a permit policy is ever allowed" covers the strange inputs too. Amazon's Cedar team proved seven properties of this kind about its authorisation language and found four bugs in the process, alongside 21 more found by testing{src:cedar-paper}. That is our reading of why proofs matter to security: they close off whole classes of input rather than individual bugs.

## How proof compares with other ways of checking software

Proof is one of many ways to look for security bugs, and the others don't go away. NIST's guidelines on minimum standards for verifying software, for example, recommend eleven techniques, from threat modelling and static scanning to fuzzing{src:nist-8397}. They fall into five broad families, each good at catching different problems. No family catches everything, and the gaps in one are filled by another.

<!--proofs:methods-matrix-->

Read down a column to see what a family is good at, and across a row to see which families cover a problem. Every row has at least one strong rating, and no column is strong everywhere: that is the case for using several families together.

### The five families

<!--proofs:methods-cards-->

### How they fill each other's gaps

Three real cases show the families covering for each other.

- **Heartbleed.** A flaw in OpenSSL's heartbeat feature let attackers read memory from servers and clients. It shipped in OpenSSL releases from March 2012, and was found independently in 2014 by a Google security engineer and by a team at Codenomicon, who were improving their security testing tools{src:heartbleed}. In 2015 Hanno Böck showed that fuzzing with AddressSanitizer finds it, in about six hours of running time{src:wheeler-heartbleed}; AddressSanitizer reports it as a read past the end of a block of memory{src:clusterfuzz-heartbleed}. That is the kind of error a memory-safe language rules out, which is our reading of how a third family would have prevented it.
- **A data-loss bug at AWS.** Model checking of DynamoDB's design found a bug that could lose data. Its shortest trace took 35 steps, and it "had passed unnoticed through extensive design reviews, code reviews, and testing"{src:aws-tla}.
- **Cedar.** While writing proofs about Amazon's authorisation language, its team found four bugs, and differential and property-based testing found 21 more{src:cedar-paper}. The team kept both.

In our reading, a sensible default for a team is: safe-by-design languages for new code, review and static analysis on every change, tests on everything with fuzzing on anything that reads outside input, a penetration test before launch, and proof for the few rules where a mistake is most expensive. Our [payments example](application.md) uses proof for the money rules and tests for the rest.

AI is changing several rows at once. Google's AI-written fuzz targets found 26 new vulnerabilities, including one in OpenSSL{src:google-ai-fuzz}, and AI now writes proofs, as [page 5](ai-provers.md) sets out. AI finds flaws for attackers too, although the well-evidenced cases are still few, as our [commentary on AI and critical software flaws](../framework/now.md#bugs) records. In our view that is one more reason to cover the most important rules with proof, not only with tests.

??? tip "For the curious: the methods one by one"
    This table splits the five families into the individual methods, from the most familiar to the most mathematical.

    | Method | How it works | What it covers | Best at finding | Limits and costs |
    | --- | --- | --- | --- | --- |
    | **Code review** | People read each change before it is merged | Whatever the reviewers read closely | Design and logic problems that no tool models; it also spreads knowledge across a team{src:code-review-msr} | Depends on attention. A Microsoft study found reviews "are less about defects than expected"{src:code-review-msr} |
    | **Static analysis** | A tool reads the source code, without running it, and flags patterns of known bugs | Every path the tool can see, approximately: it can miss bugs and raise false alarms | Known bug patterns, early and cheaply, on every change | False alarms erode trust. Google aims for under 10% effective false positives in the checks it shows reviewers{src:google-static} |
    | **Example-based tests** | Run the code on inputs someone chose and compare the answers with the expected ones | Only the inputs written down | Checking intended behaviour, and stopping old bugs from coming back | Testing can show "the presence of bugs but never [...] their absence", as Dijkstra put it{src:dijkstra-ewd303} |
    | **Property-based tests** | State a rule that should hold for all inputs; a tool generates many inputs and checks it{src:hypothesis} | Many generated inputs, but still a sample | Edge cases nobody thought to write down | Someone has to state the rules, which is also the first step towards a proof |
    | **Fuzzing** | Feed the program huge numbers of generated, often malformed inputs, steered towards code not yet reached, and watch for crashes{src:nist-8397}{src:oss-fuzz} | The inputs generated | Memory corruption and crashes in code that handles untrusted input. By May 2025, OSS-Fuzz had helped find and fix over 13,000 vulnerabilities in 1,000 open-source projects{src:oss-fuzz} | Sees only what makes the program crash or trip a check; a wrong answer that doesn't crash passes |
    | **Runtime checks (sanitisers)** | Build the program with extra checks that stop it the moment it misuses memory{src:asan} | The runs you make, usually alongside tests and fuzzing | Silent memory errors such as out-of-bounds reads and use-after-free, turned into clear reports{src:asan} | Only as good as the inputs; AddressSanitizer typically makes a program twice as slow{src:asan} |
    | **Penetration testing and scanning** | Testers, or scanners, attack the running system as an attacker would{src:ncsc-pentest} | The deployed system as configured, on the day | Configuration and integration flaws, and realistic attack paths | A snapshot, and not meant to be the main way you find vulnerabilities, in the NCSC's guidance{src:ncsc-pentest} |
    | **Memory-safe languages and type systems** | The language's rules make whole kinds of bug impossible to compile | All code written in the language, for those kinds of bug | Removing a class of bug at the source. Memory-safety issues fell from 76% of Android vulnerabilities in 2019 to 24% in 2024 as Google wrote new code in memory-safe languages{src:android-memory-safety} | Logic errors are untouched |
    | **Model checking** | A tool explores every reachable state of a precise model of a design, looking for one that breaks a rule{src:formal-verification-wiki} | Every state of the model | Subtle design bugs in distributed systems. At AWS it found a DynamoDB data-loss bug, 35 steps long, that had passed design reviews, code reviews and testing{src:aws-tla} | Checks the design model, not the code that ships |
    | **Sound static analysis** | Static analysis built on mathematics so that it never misses an error of the kinds it looks for, at the cost of some false alarms{src:astree} | Every possible run, for a fixed list of error kinds | Proving the absence of run-time errors. Astrée did this for 132,000 lines of Airbus A340 flight-control code in 2003{src:astree} | Only the error kinds it was built for |
    | **Machine-checked proof** | People or AI write a proof that the code meets a stated property, and a small checker verifies every step | Every input, for the stated property, under stated assumptions | Rules where a mistake is expensive, such as authorisation and cryptography{src:cedar-paper}{src:symcrypt} | The specification, the skills and the upkeep; [page 8](adopt.md) covers each |

    NIST's list also includes techniques that answer other questions: threat modelling, for flaws in the design before any code exists, scanning for secrets left in code, and checking the libraries and packages you include{src:nist-8397}.

### Formal verification and proof: the same thing?

Not quite. **Formal verification** is the family name for methods that use mathematics to show that a system meets a formal specification{src:formal-verification-wiki}. The last three rows of the table belong to it: model checking, sound static analysis and machine-checked proof, which is also called deductive verification. Type systems are counted in the family too{src:formal-verification-wiki}. In our reading, machine-checked proof is the most general of these, because it can state and check almost any property, and it is the one this guide is about. So when a supplier says a product is "formally verified", the first question is which of these methods they mean, and for what; [page 10](questions.md) lists the rest.

## Check yourself

You should now be able to explain why a test cannot show that code is correct for every input, what the kernel does, and name the three things a person still has to trust. You should also be able to say where proof sits among static analysis, testing, fuzzing and the other methods, and what "formal verification" covers.

Try to answer each question before you open it.

??? cs-quiz "A function passes tests on 0, 1, 7 and a million. What does that tell you about the inputs nobody tried?"
    Nothing for certain. As Dijkstra put it, testing can show "the presence of bugs but never [...] their absence"{src:dijkstra-ewd303}. A proof covers every input at once.

??? cs-quiz "When Lean accepts a proof, which three things does a person still have to trust?"
    The statement, which must say what was meant; the axioms the proof is allowed to assume; and the kernel, the small program that checks the proof.

??? cs-quiz "Is "formal verification" the same thing as a machine-checked proof?"
    Not quite. Formal verification is the family of methods that use mathematics to show a system meets a specification{src:formal-verification-wiki}. Machine-checked proof is one member, alongside model checking and sound static analysis, so it is worth asking which one a claim means.

**Next:** [2. Five small examples](examples.md)
