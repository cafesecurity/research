---
title: "9. Learn Lean"
description: "Free books, games and tools for learning Lean, sorted by background: try it in the browser in ten minutes, books for programmers and security engineers, books for mathematicians, reference and help, with the date each was checked."
---

# 9. Learn Lean

The best material for learning Lean is free. This page lists the books, games and tools we would point a newcomer to, sorted by what you want to do, and suggests a route for each kind of reader. The selection follows the Lean FRO's and the Lean community's own lists{src:lean-learn}{src:community-learn}; the comments on who each one suits are ours.

*We checked every link and detail below on 11 December 2026, and recheck them with the rest of this guide by <!--proofs:next-review-->. Lean releases a new version every month{src:lean-get-started}, so the books are updated over time; the version given is the one each said it used when we checked.*

## Try it in ten minutes, with nothing to install

| Resource | What it is | Good for |
| --- | --- | --- |
| [The Natural Number Game](https://adam.math.hhu.de/#/g/leanprover-community/NNG4) | A game in the browser: you prove facts about counting numbers, one level at a time{src:nng4} | Anyone. The community suggests it "whatever your background"{src:community-learn} |
| [Lean web editor](https://live.lean-lang.org/) | Lean in a browser tab, hosted by the Lean FRO{src:glimpse} | Pasting in [our examples](examples.md) and changing them to see what Lean refuses |
| [A glimpse of Lean](https://github.com/PatrickMassot/GlimpseOfLean) | Patrick Massot's short tutorial, "for the impatient": two or three hours, or up to a day for the longer track. Runs in the web editor or GitHub Codespaces{src:glimpse} | A quick feel for writing proofs. The topics are mathematical |

## For programmers and security engineers

| Resource | What it is | Good for |
| --- | --- | --- |
| [Functional Programming in Lean](https://lean-lang.org/functional_programming_in_lean/) | David Thrane Christiansen's free book on Lean as a programming language, published by the Lean FRO. Code tested with Lean 4.33.0{src:fpil} | Programmers new to Lean. The usual first book if you want to write programs and then prove things about them |
| [Zero to QED](https://sdiehl.github.io/zero-to-qed/) | A free book in beta, written for Lean 4.34, in two parts: Lean as a programming language, then as a theorem prover, with chapters on verified programs and state machines. Updated 2 December 2026{src:zero-to-qed} | It has a reading path for "systems programmers wanting verification"{src:zero-to-qed}, which suits security engineers |
| [Theorem Proving in Lean 4](https://lean-lang.org/theorem_proving_in_lean4/) | The standard book on writing proofs, by Lean's designers among others. Written for Lean 4.33.0{src:tpil} | Your second book: how proofs, tactics and Lean's logic work |
| [The Hitchhiker's Guide to Logical Verification](https://github.com/lean-forward/logical_verification_2025) | Course notes and Lean 4 exercises, 2025 edition, for a graduate course at Vrije Universiteit Amsterdam{src:hitchhiker}{src:lean-learn} | A computer-science view of verification, with exercises{src:community-learn} |

## For mathematicians and students

| Resource | What it is | Good for |
| --- | --- | --- |
| [The Mechanics of Proof](https://hrmacbeth.github.io/math2001/) | Heather Macbeth's book, written for an early university course, Math 2001 at Fordham University; runs locally or on Gitpod{src:mop} | Learning how to write proofs at all, at a gentler pace{src:community-learn} |
| [Mathematics in Lean](https://leanprover-community.github.io/mathematics_in_lean/) | Jeremy Avigad and Patrick Massot's book, version 4.34.0, under a Creative Commons licence{src:mil} | The standard route into Mathlib, Lean's mathematics library{src:community-learn} |

## Reference and help

| Resource | What it is |
| --- | --- |
| [Lean language reference](https://lean-lang.org/doc/reference/latest/) | The full description of the language{src:lean-learn} |
| [Loogle](https://loogle.lean-lang.org/) | A search engine for definitions and theorems in Lean and Mathlib{src:lean-learn} |
| [Lean Zulip forum](https://leanprover.zulipchat.com/) | Where the community answers questions; the Lean FRO recommends it to newcomers and also runs weekly office hours{src:lean-get-started} |
| [Our examples](examples.md) and [payments example](application.md) | Short Lean files, compiled by our build with Lean <!--proofs:lean-version-->, with every line explained |

## Suggested routes

These routes are our suggestions, and the times are rough.

- **Board member or manager, about an hour.** Read pages [1](what-a-proof-is.md) and [5](limits.md) of this guide, then play the first few levels of the Natural Number Game, so you have felt Lean refuse a wrong step.
- **Security lead, about a day.** The Natural Number Game, A glimpse of Lean, then our [payments example](application.md) and [Bringing Lean into a team](adopt.md).
- **Engineer, a few weeks alongside other work.** Functional Programming in Lean or Zero to QED, then Theorem Proving in Lean 4. Then take our payments example and rewrite it for a rule from your own system.
- **Mathematician or student.** The Mechanics of Proof if proofs are new to you, Mathematics in Lean if they aren't.

!!! tip "For the curious: why versions matter when you learn"
    Lean changes from month to month, and so does Mathlib, which renames and reorganises definitions often{src:mathlib-maintenance}. Book projects usually pin the Lean version they were written for, so open the exercises as that project rather than copying them into a newer one. If something in a book doesn't work in the web editor, a version difference is the likeliest reason.

## Check yourself

You should now be able to pick a free starting point that suits your background, and know where to ask when you get stuck.

Try to answer each question before you open it.

??? cs-quiz "Where can you try Lean with nothing installed?"
    The Natural Number Game in your browser{src:nng4}, the Lean web editor at live.lean-lang.org{src:glimpse}, or A glimpse of Lean, which runs in that editor.

??? cs-quiz "You're a programmer. Which book would you start with?"
    Functional Programming in Lean{src:fpil}, or Zero to QED if you want verification sooner. Theorem Proving in Lean 4 makes a good second book.

??? cs-quiz "Where do you ask when you get stuck?"
    On the Lean Zulip forum, which the Lean FRO recommends to newcomers, or at its weekly office hours{src:lean-get-started}.

**Next:** [10. What to ask about "formally verified"](questions.md)
