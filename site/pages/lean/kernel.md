---
title: "3. Inside the kernel"
description: "How Lean's kernel checks a proof: the elaborator and the kernel, statements as types and proofs as values, reduction and definitional equality, what the kernel trusts, independent kernels, and the checks to run on a proof you didn't write."
---

# 3. Inside the kernel

[Page 1](what-a-proof-is.md) said that a small program at the centre of Lean, the kernel, checks every step of a proof, and that nothing else in Lean has to be trusted. This page opens the kernel up: what it is given, the rules it applies, what you still trust when it accepts a proof, and how to re-check a proof without trusting the tools that wrote it. It is written for engineers and reviewers who want the next level of detail. The rest of the guide doesn't depend on it, so you can go straight to [page 4](in-use.md).

Our build compiles every Lean example on this page with Lean <!--proofs:lean-version-->, and the output quoted is the output Lean printed.

## The elaborator proposes, the kernel decides

When you write Lean you use a rich language: notation such as `∧` and `⟨ ⟩`, arguments that Lean fills in for you, and **tactics** such as `omega` and `simp`, which are programs that search for proof steps. The part of Lean that handles all of this is called the **elaborator**. Its output is a term in a much smaller language, the kernel's, in which every step is spelled out, and the kernel checks that term and nothing else{src:type-checking-lean4}.

Here is a small theorem proved twice, once by writing the proof directly and once with tactics:

<!--proofs:lean:kernel-and-swap-->

In words: "if p and q are both true, then q and p are both true". Asked to print what the kernel received, with the notation switched off, Lean shows the same term for both:

<!--proofs:kout:and-swap-terms-->

The two routes produced the same proof, so the kernel has no way of knowing which route was used, and no need to. A proof assistant built this way, where an elaborate system searches for proofs but writes them out in a small language that a small checker verifies, is said to meet the **de Bruijn criterion**{src:type-checking-lean4}. The benefit is that a bug in the search can produce a wrong proof, but it can't get a wrong proof accepted.

Terms in the kernel's language are much longer than what people write. The two-line tactic proof that `double n` is always even, from [page 2](examples.md), becomes a term of this many parts, counted by a short program in our example file:

<!--proofs:kout:proof-size-->

That count writes out a repeated piece each time it appears, as a full printout would, and most of it is the work that `omega` did. Nobody reads terms of this size, and the point of the kernel is that nobody has to.

## Statements are types, proofs are values

The kernel is a **type checker**, the same kind of program as the part of a compiler that refuses to pass text to a function that expects a number. In Lean, a statement is a type, and a proof of the statement is a value of that type. *Theorem Proving in Lean 4* puts it this way: "A proof of `p` is then simply an object `t : p` of the right type"{src:tpil}. So checking a proof means checking that a value has the type it claims, which is a mechanical job that takes no judgement.

This idea is called **propositions as types**, or the Curry–Howard correspondence{src:tpil}. Each way of building a statement matches a way of building a type:

| In logic | In the kernel's language |
| --- | --- |
| "if p then q" | A function that turns any proof of p into a proof of q |
| "p and q" | A pair holding a proof of p and a proof of q, built with `And.intro` |
| "for every n, P(n) holds" | A function that takes any n and returns a proof of P(n) |
| "false" | A type with no values, so no proof of it can be built |
| A proof by cases or by induction | A **recursor**, a function the kernel generates for each type of data |

The first row is the easiest to see in Lean. A proof of "if p then q" is a function, and using it is a function call:

<!--proofs:lean:kernel-implication-->

`hpq hp` applies the proof of "if p then q" to the proof of p, and the result has type q. Logicians call that step modus ponens; in the kernel it is an ordinary function application{src:tpil}.

## The kernel's three jobs

The kernel's work comes down to three operations: working out the type of a term, called **type inference**; computing with terms, called **reduction**; and deciding whether two terms count as the same, called **definitional equality**{src:type-checking-lean4}. To check that a proof proves a statement, the kernel infers the type of the proof and asks whether it is definitionally equal to the statement.

Reduction is how the kernel computes. It can apply a function to its argument, replace a name with its definition, and take apart a value built by a known constructor, which is how pattern matching works{src:type-checking-lean4}. Two terms are definitionally equal if reduction brings them to the same form, and a few extra rules add to that. One of them is **proof irrelevance**: any two proofs of the same statement count as equal, because nothing can depend on which proof you have{src:type-checking-lean4}.

This is why `rfl` works. To accept `2 + 2 = 4 := rfl`, the kernel computes both sides and finds that they agree. For large numbers it does the arithmetic directly on binary numbers, rather than counting up one step at a time. In Lean 4.36.0 it has this shortcut for addition, subtraction, multiplication, powers, division, remainders, greatest common divisors, comparisons and bitwise operations{src:lean4-kernel-src}:

<!--proofs:lean:kernel-arithmetic-->

The two theorems say the same thing, but they are checked in different ways, and Lean reports the difference when asked for their axioms:

<!--proofs:kout:arithmetic-axioms-->

The kernel computed the first one itself. The second, `decide +native`, asks Lean's compiler to run the check as a program, and the kernel takes the answer on trust. Lean records that trust as an axiom created for this one computation, so the compiler joins the list of things you rely on, and checkers outside Lean can't re-check the proof{src:lean-ref-validating}. [Page 6](limits.md) lists `native_decide`, which works the same way, among the escape hatches to look for.

## What the kernel builds on

The kernel keeps an **environment**: every definition, theorem, axiom and type that it has already accepted{src:type-checking-lean4}. Each new declaration is checked against the environment and added only if it passes. An axiom is the one kind of declaration accepted without a proof, which is why Lean can list the axioms that any theorem depends on.

When someone declares a new type of data, such as the natural numbers or a list, the kernel checks the declaration and then generates the type's recursor itself{src:type-checking-lean4}. One of the checks is **positivity**, which makes sure, in the words of *Theorem Proving in Lean 4*, that the values of a new type "are built from the bottom up"{src:tpil}. The kernel refuses any declaration with what its source calls "a non positive occurrence of the datatypes being declared"{src:lean4-kernel-src}.

The recursor is the kernel's rule for proofs by cases and by induction. For the natural numbers it reads:

<!--proofs:kout:nat-rec-->

In words: to prove something (the `motive`) for every natural number `t`, prove it for zero, and show that whenever it holds for `n` it also holds for the number after `n`. That is proof by induction, and the kernel derived it from the definition of the natural numbers rather than having it built in.

## A false proof handed straight to the kernel

Because the kernel checks only the final term, it makes no difference how the term was made, even by code that skips the elaborator altogether. This short program builds the claim that two equals five, offers as its proof `Eq.refl 2`, which proves only that two equals two, and hands both directly to the kernel:

<!--proofs:lean:kernel-bypass-->

The kernel refuses it:

```text
error: (kernel) declaration type mismatch, 'two_eq_five' has type
  2 = 2
but it is expected to have type
  2 = 5
```

The `(kernel)` at the start of the message shows which part of Lean refused. This is the property that lets an AI model write proofs without being trusted. Whatever produces the term, a false claim needs a term that the kernel will accept, and as long as the kernel and the axioms are sound, no such term exists.

## What you trust, and how much code that is

When the kernel accepts a proof, the list of things you are trusting is short, and everything else in Lean has been checked:

<div class="cs-pf-core" markdown="0">
  <div class="cs-pf-box is-machine"><strong>Checked by the kernel, every time</strong><p>The parser and the elaborator, tactics such as <code>simp</code> and <code>omega</code>, AI provers, the editor, and every proof in Mathlib. A bug here can stop a proof being found, but it can't get a wrong proof accepted.</p></div>
  <div class="cs-pf-arrow" aria-hidden="true">&rarr;</div>
  <div class="cs-pf-box is-trust"><strong>Trusted: reviewed by people</strong><p>The kernel, about 7,500 lines of C++; Lean's three standard axioms; and the kernel's built-in handling of numbers and strings.</p></div>
  <div class="cs-pf-box cs-pf-wide"><strong>Underneath, as for any program</strong><p>The compiler that built Lean, the operating system and the hardware.</p></div>
</div>

The statement itself sits outside this picture, because only people can check that it says what was meant, as [page 1](what-a-proof-is.md) explains.

Our count of the kernel's source in Lean 4.36.0 is 34 C++ files and 7,556 lines, including comments and blank lines. It also uses shared code from Lean's runtime, such as the arithmetic on large numbers. For comparison, the folder that holds the elaborator, the tactics, the compiler and the editor support, `src/Lean`, has 288,788 lines of Lean{src:lean4-kernel-src}. The kernel is a small fraction of Lean, and it is the only part a proof depends on.

The kernel is still software, and in 2026 it had a bug that let a deliberately malicious file prove anything{src:lean-4322}. That is why the next section exists.

## Second opinions: independent kernels

Lean can export everything the kernel accepted to a plain file, in a documented format with one JSON object per line, so that checkers written by other people can check it again{src:lean-ref-kernels}. The Lean reference lists four{src:lean-ref-kernels}:

- **con-leche**, written in Lean by the Lean FRO. It comes with a machine-checked proof that every environment it accepts has a model in set theory, so it never accepts a proof of `False`.
- **con-ron**, the Lean FRO's port of con-leche to Rust.
- **nanoda**, written in Rust by Chris Bailey.
- **lean4lean**, Mario Carneiro's port of the official kernel to Lean, with significant parts proved correct against a specification of Lean's type theory.

Reviewers of the Riemann hypothesis claim ran nanoda and lean4lean as well as the official kernel{src:rh-cairn}. In our reading, a bug in one kernel is unlikely to be repeated in a checker that other people wrote separately, often in another language, so a proof that several of them accept is much less likely to rest on a kernel bug.

## How to check a proof you didn't write

The Lean reference sets out the checks in order of strength{src:lean-ref-validating}. In summary, from the quickest to the strongest:

1. **Build it.** Lean's editor shows two blue ticks beside a theorem once it has been checked, and `lake build` should finish with no errors or warnings. This catches an unfinished proof in the file, but not a `sorry` in something the file depends on.
2. **List the axioms.** `#print axioms` on each important theorem should show nothing beyond `propext`, `Classical.choice` and `Quot.sound`, which the reference calls "standard axioms of Lean's logic, and benign". `sorryAx` means something is unfinished, a name containing `_native` means the compiler was trusted, and any other axiom is an assumption the proof rests on.
3. **Replay it through the kernel.** `lean4checker --fresh` sends the compiled files back through the kernel from scratch, and can run in continuous integration. It assumes that the compiled files are well-formed, so it is not a defence against someone who crafts them on purpose.
4. **Compare it with your own statement, using several kernels.** For proofs from a source you don't trust, such as an AI agent or a third party, `lake comparator` takes a challenge file that you wrote, with your statements and `sorry` in place of the proofs, and a solution file that holds the proofs. It builds the solution in a sandbox, checks that its statements match yours exactly and use only the axioms you allow, and runs every kernel you have configured. The reference says to use its `--paranoid` flag where the proofs may be malicious.

Even the strongest check rests on Lean's logic being sound, on the comparison tool and its sandbox, on no bug being shared by every kernel, and on your challenge statement saying what you meant{src:lean-ref-validating}. The last of these is the limit this guide keeps returning to.

For a team pilot, our suggestion is to run checks 2 and 3 in continuous integration on every change, and check 4 for any proof an AI agent wrote about code that matters. [Page 8](adopt.md) sets out the rest of a pilot.

!!! tip "For the curious: the kernel's whole language"
    In Lean 4.36.0, every term the kernel sees is one of twelve kinds{src:lean4-kernel-src}: a bound or free variable; a metavariable, which is a gap the elaborator hasn't filled and which the kernel refuses; a **sort**, such as `Prop` for statements or `Type` for data; a constant that names something in the environment; a function application; a function (`fun`); a function type (`∀`); a `let`; a number or string literal; a metadata wrapper; and a projection, which takes a field out of a structure. Mathlib's 298,706 theorems{src:mathlib-stats} are all built from these twelve kinds of term.

!!! tip "For the curious: what else a running Lean program trusts"
    The list above is for checking proofs. If you also run a Lean program, as in the first route on [page 7](application.md), Mario Carneiro's list of what you trust adds the Lean compiler, which turns Lean into C, the C compiler that builds the result, and any parts of the program replaced by outside code{src:type-checking-lean4}.

## Check yourself

You should now be able to explain what the elaborator and the kernel each do, why a statement is a type and its proof a value, what `rfl` asks the kernel to do, what `decide +native` adds to what you trust, and which checks to run on a proof you didn't write.

Try to answer each question before you open it.

??? cs-quiz "A tactic proof and a hand-written proof of the same theorem reach the kernel. How does it treat them?"
    In the same way. The elaborator turns both into terms in the kernel's small language, and in our example the two terms are identical. The kernel checks the term and never sees the tactics{src:type-checking-lean4}.

??? cs-quiz "What does `#print axioms` tell you, and which answers should worry you?"
    It lists the axioms a theorem rests on. `propext`, `Classical.choice` and `Quot.sound` are Lean's standard axioms. `sorryAx` means the proof is unfinished, a name containing `_native` means Lean's compiler was trusted, and any other axiom is an extra assumption{src:lean-ref-validating}.

??? cs-quiz "Why re-check an important proof with a second kernel?"
    The kernel is software, and in 2026 it had a bug that let a malicious file prove anything{src:lean-4322}. A kernel that other people wrote separately is unlikely to share the same bug, so a proof that several kernels accept is much less likely to rest on one{src:lean-ref-kernels}.

**Next:** [4. Proofs in use today](in-use.md)
