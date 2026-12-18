---
title: "6. Try it: Lean in an application"
description: "A worked payments example: where Lean fits in an application, the rules of a money transfer proved in Lean, how to run the Lean code as a program, and how a differential test ties the proofs to production code written in another language."
---

# 6. Try it: Lean in an application

The [five small examples](examples.md) were small facts. This page shows how Lean fits into a real application, using a simplified payments service: which parts are worth proving, the rules written and proved in Lean, how to run the Lean code, and how the proofs connect to the code that ships. Every piece of code here is compiled and run by our build.

!!! note cs-compact "A teaching model"
    The payments code is a model written to explain the method, not code to deploy. Amounts are whole pence, and it leaves out currencies, concurrency and persistence.

## Where Lean fits

A proof costs effort, so it pays where a rule is short to state and expensive to get wrong. In a payments service that means the rules about money itself: a transfer never creates or destroys money, an account is never left overdrawn, a fee is never more than the payment, and rounding always goes the same way. The screens, the database plumbing and the messages to customers change often and are better served by ordinary tests. That division is our recommendation, and it matches where the [production users](in-use.md) put their proofs: authorisation decisions and cryptography{src:cedar-paper}{src:symcrypt}.

There are three ways to connect a Lean proof to the code you run. They differ in how much of the shipped code the proof covers.

| Approach | What you write in Lean | What runs in production | What the proof covers | Used by |
| --- | --- | --- | --- | --- |
| **Lean is the implementation** | The code and the proofs | The Lean code, compiled to a native program or library | The code that runs, under the stated assumptions | Small, self-contained components |
| **Lean is the reference model** | A model of the rules, and proofs about it | Code in your usual language, tested against the model on many inputs | The model; the production code is covered by testing, not proof | AWS Cedar{src:cedar-lean} |
| **The production code is translated into Lean** | Specifications and proofs | Your usual code, unchanged | The production code itself, through a translation tool you also trust | Microsoft SymCrypt, from Rust{src:symcrypt} |

The example below takes the middle route, because it is the easiest to adopt: your team keeps writing Python, Java or Rust, and Lean holds the precise rules.

## Step 1: write the rule in Lean

<!--proofs:lean:ledger-transfer-->

In words: "to move an amount from a payer to a payee, refuse if the amount is zero or negative, refuse if the payer can't cover it, and otherwise take it from one and add it to the other". `Option` is Lean's way of saying a function may return nothing: `some` with the new balances, or `none` for a refusal. Lean's `Int` is a mathematical integer with no maximum, so nothing can overflow.

## Step 2: state the properties and prove them

<!--proofs:lean:ledger-theorems-->

The three theorems say, for every possible balance and amount:

1. **Conservation.** If a transfer succeeds, the two new balances add up to the two old ones.
2. **No overdraft.** If a transfer succeeds, the payer's new balance is zero or more. Writing this proof showed that it needs no assumption about the starting balance: the refusal rule alone guarantees it.
3. **Refusal.** A payment larger than the payer's balance is always refused.

All three say what the rule must never do. None of them says what the rule must do, so a rule that refused every payment would satisfy all three. A fourth theorem closes that gap:

<!--proofs:lean:ledger-accepts-->

In words: "a payment is always accepted when the amount is positive and the payer can cover it". To see why this matters, take a common off-by-one mistake, `≥` where `>` was meant, which refuses a payer who spends their whole balance:

<!--proofs:lean:ledger-broken-->

Lean accepts proofs of the first three properties for the broken rule. The broken rule fails the fourth property for a payment of exactly the balance, so no proof of that property can exist for it. A specification has to say what the code must do as well as what it must never do.

The fee rule gets the same treatment:

<!--proofs:lean:ledger-fee-->

In words: "the fee is 0.25% of the payment, rounded down to the penny; the fee is never more than the payment; and the fee plus what the payee receives is exactly the payment". Rounding rules are a common source of small, repeated errors in financial code, which is why they are worth stating precisely. These proofs use only Lean's standard axioms, which our build checks.

!!! tip "For the curious: how the proofs work"
    `unfold transfer` replaces the function name with its definition. `split` divides the proof into one case per branch of the `if`s. In the two refusal branches the hypothesis says the result was `some`, which contradicts `none`, so `contradiction` closes them. In the remaining branch `cases h` names the new balances, and `omega`, a decision procedure for arithmetic with addition and comparison, finishes the job. None of this needs to be read to trust the result, because Lean's kernel checks it.

## Step 3: run it

Lean is a programming language as well as a proof assistant, so the same definitions run. In an editor such as VS Code with the Lean extension, `#eval` lines show their results beside the code:

<!--proofs:lean:ledger-eval-->

To call the rules from other software, wrap them in a small program. This one reads lines of "payer payee amount" and prints the result of each transfer:

<!--proofs:lean:ledger-main-->

To build it as a native program, install Lean with its version manager, elan, then use Lake, Lean's build tool. These are the commands we ran with Lean <!--proofs:lean-version-->:

```sh
# Install elan, which installs and selects Lean versions (Linux and macOS; see its README for Windows)
curl https://raw.githubusercontent.com/leanprover/elan/master/elan-init.sh -sSf | sh

lake new ledger              # creates Ledger/Basic.lean, Main.lean and lakefile.toml
# Put transfer, the theorems, fee and runLine in Ledger/Basic.lean,
# and loop and main in Main.lean (which starts with "import Ledger").
lake build                   # checks every proof, then compiles to a native program
printf "10000 500 2500\n1000 0 2500\n" | .lake/build/bin/ledger
```

```text
ok 7500 3000
refused
```

`lake build` refuses to produce the program if any proof fails, so a change that breaks a rule stops the build in the same way a failing test would. Lean compiles through C to a native executable, so the result runs like any other program your service calls.

## Step 4: connect it to the production code

Suppose the service itself is written in Python. Its transfer function implements the same rule:

<!--proofs:python:transfer-->

The proofs are about the Lean version, not this one. To connect the two, our build runs a **differential test**: it generates 3,000 inputs, starting with the edge cases (a payment of exactly the balance, one penny more, zero, negative amounts, very large numbers) and then random ones, runs each through both the Lean program and the Python function, and fails if they ever disagree. This is the method AWS uses for Cedar, where millions of random inputs are run through both the Lean model and the Rust production code{src:cedar-lean}.

To check that the test can catch a real bug, the build also runs a deliberately broken copy of the Python that uses `amt >= payer` where `amt > payer` was meant. That copy refuses a customer who tries to spend exactly their whole balance, and the differential test catches it every time. The full check is `scripts/check_lean_examples.py` in our [research repository](https://github.com/cafesecurity/research), and the pipeline looks like this:

<div class="cs-pf-core" markdown="0">
  <div class="cs-pf-box"><strong>The rules, in Lean</strong><p>The transfer and fee rules, and the theorems about them. People review the theorem statements.</p></div>
  <div class="cs-pf-arrow" aria-hidden="true">&rarr;</div>
  <div class="cs-pf-box is-machine"><strong>The build</strong><p>Lean checks every proof, then runs the Lean program and the Python code on the same inputs and compares the answers.</p></div>
  <div class="cs-pf-box is-trust cs-pf-wide"><strong>What still rests on testing</strong><p>That the Python matches the Lean model on inputs the test didn't try. A proof covers every input; a differential test covers the ones it generates.</p></div>
</div>

## What this does and doesn't give you

The Lean model is proved for every input. The Python code is tested against it, very thoroughly at the edges, but not proved. If you need the production code itself to be proved, write that component in Lean or use a tool that translates your language into Lean, as Microsoft does for Rust{src:symcrypt}.

The model also only covers what it describes. A real service needs rules for currencies, for two transfers arriving at once, and for what happens when a database write fails half-way. And the choice of integer matters: Lean's and Python's integers have no maximum, but a Java `long` or a C `int64_t` does, so a model of code in those languages has to include overflow, or the proof will promise more than the code delivers. That is the "wrong statement" problem from [page 5](limits.md) in a form every payments team will recognise.

## Check yourself

You should now be able to choose between the three ways of connecting Lean to production code, say which properties of a payment are worth proving, and explain what the differential test adds and what it can't.

Try to answer each question before you open it.

??? cs-quiz "What are the three ways to connect a Lean proof to the code you run?"
    Write the component in Lean and run that; keep Lean as a reference model and test your production code against it, as AWS does for Cedar{src:cedar-lean}; or translate your production code into Lean and prove things about the translation, as Microsoft does for Rust{src:symcrypt}.

??? cs-quiz "What does the differential test add, and what can't it do?"
    It runs the same 3,000 inputs through the Lean program and the Python code and fails if they ever disagree, which caught the deliberately broken copy every time. It covers only the inputs it generates, so the Python code is thoroughly tested but not proved.

??? cs-quiz "Why does the choice of integer type matter in the model?"
    Lean's and Python's integers have no maximum, but a Java `long` or a C `int64_t` does. A model of code in those languages has to include overflow, or the proof promises more than the code delivers.

**Next:** [7. Bringing Lean into a team](adopt.md)
