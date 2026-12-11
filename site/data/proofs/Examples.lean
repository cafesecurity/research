/-
  The five examples on research.cafesecurity.com/proofs/examples/.
  The page shows the code between each "-- @example NAME" line and the next "-- @end",
  so what readers see is exactly what the check compiles. Core Lean 4 only, no Mathlib.
  Check: python3 scripts/check_lean_examples.py (needs Lean; see lean-toolchain).
  Licence: MIT. Café Security Research.
-/

-- @example arithmetic
theorem two_plus_two : 2 + 2 = 4 := rfl
-- @end

-- @example every-input
def double (n : Nat) : Nat := n + n

theorem double_is_even (n : Nat) : double n % 2 = 0 := by
  unfold double
  omega
-- @end

-- @example access
def canRead (isOwner isAdmin : Bool) : Bool := isOwner || isAdmin

theorem no_access_without_role (o a : Bool) :
    canRead o a = true → (o = true ∨ a = true) := by
  cases o <;> cases a <;> simp [canRead]
-- @end

-- @example weak-spec
def isSorted : List Nat → Prop
  | [] => True
  | [_] => True
  | a :: b :: rest => a ≤ b ∧ isSorted (b :: rest)

def badSort (_ : List Nat) : List Nat := []   -- throws the data away

theorem badSort_is_sorted (xs : List Nat) : isSorted (badSort xs) := by
  simp [badSort, isSorted]
-- @end

-- @example sorry
theorem not_really : 1 = 2 := by sorry

#print axioms not_really
-- @end

-- The other proofs need no axioms beyond Lean's three standard ones (or none at all).
#print axioms two_plus_two
#print axioms double_is_even
#print axioms no_access_without_role
#print axioms badSort_is_sorted
