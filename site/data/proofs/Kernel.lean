/-
  The examples on research.cafesecurity.com/lean/kernel/ (Inside the kernel).
  The page shows the code between each "-- @example NAME" line and the next "-- @end", and
  quotes Lean's output from Kernel.expected between "@output NAME" and the next "@output".
  Core Lean 4 only, no Mathlib. `import Lean` is needed only for the node count at the end.
  Check: python3 scripts/check_lean_examples.py (needs Lean; see lean-toolchain).
  Licence: MIT. Café Security Research.
-/
import Lean

-- @example kernel-implication
theorem modus_ponens (p q : Prop) (hpq : p → q) (hp : p) : q :=
  hpq hp
-- @end

-- @example kernel-and-swap
theorem and_swap (p q : Prop) (h : p ∧ q) : q ∧ p :=
  ⟨h.2, h.1⟩

theorem and_swap_tactics (p q : Prop) (h : p ∧ q) : q ∧ p := by
  constructor
  · exact h.2
  · exact h.1
-- @end

-- What the kernel receives for each proof, with Lean's notation switched off.
#eval IO.println "@output and-swap-terms"
set_option pp.explicit true in
set_option pp.notation false in
set_option pp.fieldNotation false in
set_option pp.structureInstances false in
#print and_swap
set_option pp.explicit true in
set_option pp.notation false in
set_option pp.fieldNotation false in
set_option pp.structureInstances false in
#print and_swap_tactics

-- The recursor the kernel generated for the natural numbers: proof by cases and induction.
#eval IO.println "@output nat-rec"
#check @Nat.rec

-- @example kernel-arithmetic
theorem big_product : 123456789 * 987654321 = 121932631112635269 := rfl

theorem big_product_native : 123456789 * 987654321 = 121932631112635269 := by
  decide +native
-- @end

#eval IO.println "@output arithmetic-axioms"
#print axioms big_product
#print axioms big_product_native

-- How big is the proof the kernel checks? The two-line tactic proof from the examples page,
-- expanded into the kernel's language, counted node by node (a repeated piece counts each
-- time it appears, as it would if the term were printed out in full).
def double (n : Nat) : Nat := n + n

theorem double_is_even (n : Nat) : double n % 2 = 0 := by
  unfold double
  omega

open Lean Meta in
partial def treeSize : Expr → Nat
  | .app f a => 1 + treeSize f + treeSize a
  | .lam _ t b _ | .forallE _ t b _ => 1 + treeSize t + treeSize b
  | .letE _ t v b _ => 1 + treeSize t + treeSize v + treeSize b
  | .mdata _ e | .proj _ _ e => 1 + treeSize e
  | _ => 1

open Lean Meta in
/-- Nodes in a theorem's proof, including the helper lemmas Lean generated for it. -/
partial def proofSize (n : Name) : MetaM Nat := do
  let some ci := (← getEnv).find? n | throwError "unknown constant {n}"
  let some v := ci.value? (allowOpaque := true) | return 0
  let mut total := treeSize v
  for c in v.getUsedConstants do
    if n.isPrefixOf c && c != n then total := total + (← proofSize c)
  return total

#eval IO.println "@output proof-size"
open Lean Meta in
#eval show MetaM Unit from do
  IO.println s!"double_is_even: {← proofSize ``double_is_even} nodes"
