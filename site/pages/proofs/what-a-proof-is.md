---
title: "1. Testing and proof"
description: "What a proof assistant such as Lean does, how a proof differs from a test, what the kernel checks, and what a person still has to trust."
---

# 1. Testing and proof

A test runs a program on some inputs and checks the answers. A proof shows that the answer is right for every input. This page explains how a computer can check a proof, and which parts of the job remain with people.

## A test samples, a proof covers everything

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
    The kernel checks proofs in a small, fixed logic (a dependent type theory), so it can be kept short and reviewed closely. Independent reimplementations exist, such as nanoda, written in Rust, and lean4lean, written in Lean itself; reviewers of the Riemann hypothesis claim ran both{src:rh-cairn}. When two separately written checkers accept the same proof, a bug in one of them is much less likely to explain the result.

## What this gives a defender

For a security team the important property is the one in the first section. Testing finds bugs in the cases someone thought of, and attackers look for the cases nobody thought of. A proof that "no request without a permit policy is ever allowed" covers the strange inputs too. Amazon's Cedar team proved seven properties of this kind about its authorisation language and found four bugs in the process, alongside 21 more found by testing{src:cedar-paper}. That is our reading of why proofs matter to security: they close off whole classes of input rather than individual bugs.

## Check yourself

You should now be able to explain why a test cannot show that code is correct for every input, what the kernel does, and name the three things a person still has to trust.

**Next:** [2. Five small examples](examples.md)
