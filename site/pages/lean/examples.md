---
title: "2. Five small examples"
description: "Five short Lean examples explained in plain English: a calculation, a proof about every input, an access rule with no back door, a valid proof of a bad specification, and the sorry placeholder. With two interactive demos."
---

# 2. Five small examples

Five short pieces of Lean, each followed by what it says in plain English and what it shows. You don't need to know the language to follow them. Our build compiles every example on this page with Lean <!--proofs:lean-version-->, so the code is exactly what Lean accepted, and the messages quoted are the ones it printed.

## 1. A fact Lean checks by calculation

<!--proofs:lean:arithmetic-->

In words: "two plus two equals four, and the proof is that both sides compute to the same thing". `rfl`, short for reflexivity, asks Lean to work out both sides and compare them. Change the 4 to a 5 and Lean refuses:

<!--proofs:lean:refused-->

```text
error: Not a definitional equality: the left-hand side
  2 + 2
is not definitionally equal to the right-hand side
  5
```

This is the whole idea in miniature. However the proof was produced, by a person or by an AI system, Lean will not accept a false step.

## 2. A guarantee about every input

<!--proofs:lean:every-input-->

In words: "`double` adds a number to itself, and for every natural number `n`, `double n` leaves no remainder when divided by two". The proof has two steps: `unfold` replaces `double n` with `n + n`, and `omega`, an automatic procedure for this kind of arithmetic, finishes the job.

A test would try a few values of `n`. This theorem covers all of them, including the ones nobody would think to try. That is the difference [the previous page](what-a-proof-is.md) described, and it is why a proof can rule out a whole class of bugs at once.

## 3. An access rule with no back door

<!--proofs:lean:access-->

In words: "you can read if you are the owner or an admin; and for every combination, if you can read, then you are the owner or an admin". The proof splits into the four combinations of owner and admin (`cases`) and checks each one (`simp`). It is a toy version of what Amazon proves about its Cedar authorisation language, where one of the proved properties is that a request is denied unless some policy explicitly permits it{src:cedar-paper}.

Try it with a third fact, a share link. Pick the rule the code implements and watch every case being checked:

<div class="cs-pqc-demo" data-proofs-demo="access" markdown="0"><noscript><p>This demo needs JavaScript. It checks four candidate rules against the promise "only an owner or an admin can read" in all eight combinations of owner, admin and share link. "Owner or admin" and "owner, or admin with a share link" keep the promise. "Owner or admin or anyone with a share link" breaks it in one case: someone with no role but a link. "Admin or not owner", a typo, breaks it in two.</p></noscript></div>

## 4. A valid proof of the wrong promise

<!--proofs:lean:weak-spec-->

In words: "a list is sorted if each item is no larger than the next; `badSort` throws its input away and returns an empty list; and for every list, the output of `badSort` is sorted". The proof is valid. The empty list is, after all, in order.

The fault is in the **specification**, the statement of what the code must do. "The output is in order" forgot to say "and it contains the same items as the input". A function that deletes everything meets the specification, and Lean proves that it does. Lean checks that the proof proves the statement; it cannot check that the statement is what you meant. Researchers who audited five public collections of Lean problems found this kind of error at scale, as the page on [limits](limits.md) describes{src:faults-benchmarks}.

Build a specification for sorting and see which functions slip through:

<div class="cs-pqc-demo" data-proofs-demo="spec" markdown="0"><noscript><p>This demo needs JavaScript. It tries six functions on six sample lists. With only "the output is in order", four wrong functions pass, including one that deletes everything. Adding "the output is as long as the input" still lets through a function that replaces every item with 0. Only "in order" together with "the same items as the input, as often" leaves the real sort alone.</p></noscript></div>

## 5. `sorry`: the placeholder that proves anything

<!--proofs:lean:sorry-->

In words: "one equals two, and I'll prove it later". `sorry` is a placeholder for an unfinished proof. Lean accepts the file with a warning, and the theorem can then be used as if it were proved: the placeholder acts as an extra axiom{src:faults-benchmarks}. The last line asks Lean which axioms the theorem rests on, and it answers:

<!--proofs:output:not_really-->

This is why a reviewer's first question about any Lean proof, whoever wrote it, is which axioms it depends on. The other proofs on this page depend on none, or only on Lean's standard axioms such as `propext`. An AI prover that is rewarded simply for producing a file Lean accepts could learn to hide a `sorry` or an extra axiom, so checking the axiom list is routine in serious work{src:faults-benchmarks}.

!!! tip "For the curious: try them yourself"
    The examples use core Lean only, with no libraries, so they run in the online editor at [live.lean-lang.org](https://live.lean-lang.org/). The source file, with the exact output Lean prints, is in our repository at `site/data/proofs/Examples.lean`.

## Check yourself

You should now be able to explain what `rfl`, `cases` and `sorry` do, why example 2 is stronger than a test, and why example 4 is a correct proof that is still worthless.

Try to answer each question before you open it.

??? cs-quiz "What does `rfl` do in the proof that 2 + 2 = 4, and what happens if you change the 4 to a 5?"
    `rfl` asks Lean to compute both sides and compare them. With a 5, the two sides differ, and Lean refuses the proof with an error.

??? cs-quiz "The proof that `badSort` returns a sorted list is valid. Why is it still worthless?"
    The specification only asked for the output to be in order. It forgot to say the output must hold the same items as the input, so a function that throws all the data away satisfies it.

??? cs-quiz "What does `sorry` do, and how does a reviewer catch it?"
    `sorry` stands in for an unfinished proof. Lean accepts the file with a warning, and the theorem can then be used as if it were proved{src:faults-benchmarks}. A reviewer asks Lean which axioms each theorem depends on, and refuses any proof that rests on `sorry` or an unexpected axiom.

**Next:** [3. Proofs in use today](in-use.md)
