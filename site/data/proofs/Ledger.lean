/-
  A worked example for research.cafesecurity.com/proofs/application/: the core rules of a
  payments service, written in Lean, proved, and run.
  It is a teaching model, not production payment code. Amounts are whole pence.
  The page shows the code between each "-- @example NAME" line and the next "-- @end".
  Check: python3 scripts/check_lean_examples.py (needs Lean; see lean-toolchain).
  Licence: MIT. Café Security Research.
-/

-- @example ledger-transfer
/-- Move `amt` pence from one balance to another. Refuse (return `none`) if the amount
    isn't positive or the payer can't cover it. -/
def transfer (payer payee amt : Int) : Option (Int × Int) :=
  if amt ≤ 0 then none
  else if amt > payer then none
  else some (payer - amt, payee + amt)
-- @end

-- @example ledger-theorems
/-- Money is neither created nor destroyed. -/
theorem transfer_conserves (payer payee amt p' q' : Int)
    (h : transfer payer payee amt = some (p', q')) :
    p' + q' = payer + payee := by
  unfold transfer at h
  split at h
  · contradiction
  · split at h
    · contradiction
    · cases h; omega

/-- After a transfer the payer is never overdrawn. -/
theorem transfer_no_overdraft (payer payee amt p' q' : Int)
    (h : transfer payer payee amt = some (p', q')) :
    0 ≤ p' := by
  unfold transfer at h
  split at h
  · contradiction
  · split at h
    · contradiction
    · cases h; omega

/-- A payment larger than the balance is always refused. -/
theorem transfer_refuses_overdraft (payer payee amt : Int)
    (h : amt > payer) :
    transfer payer payee amt = none := by
  simp [transfer, h]
-- @end

-- @example ledger-accepts
/-- A payment the payer can cover is always accepted. The three theorems above only say what
    the rule must never do, so a rule that refused every payment would satisfy all of them.
    This one says what the rule must do. -/
theorem transfer_accepts (payer payee amt : Int)
    (h1 : 0 < amt) (h2 : amt ≤ payer) :
    transfer payer payee amt = some (payer - amt, payee + amt) := by
  unfold transfer
  have a : ¬ amt ≤ 0 := by omega
  have b : ¬ amt > payer := by omega
  simp [a, b]
-- @end

-- @example ledger-broken
/-- The classic off-by-one: `≥` where `>` was meant. It refuses a payer who spends their
    whole balance. -/
def transferBroken (payer payee amt : Int) : Option (Int × Int) :=
  if amt ≤ 0 then none
  else if amt ≥ payer then none
  else some (payer - amt, payee + amt)

/-- The broken rule still passes the first three properties... -/
theorem broken_conserves (payer payee amt p' q' : Int)
    (h : transferBroken payer payee amt = some (p', q')) :
    p' + q' = payer + payee := by
  unfold transferBroken at h
  split at h
  · contradiction
  · split at h
    · contradiction
    · cases h; omega

theorem broken_no_overdraft (payer payee amt p' q' : Int)
    (h : transferBroken payer payee amt = some (p', q')) :
    0 ≤ p' := by
  unfold transferBroken at h
  split at h
  · contradiction
  · split at h
    · contradiction
    · cases h; omega

theorem broken_refuses_overdraft (payer payee amt : Int)
    (h : amt > payer) :
    transferBroken payer payee amt = none := by
  unfold transferBroken
  have a : amt ≥ payer := by omega
  simp [a]

/-- ...but it fails the fourth: a payment of exactly the balance is refused, so no proof that
    it accepts every payment the payer can cover can exist. -/
theorem broken_refuses_whole_balance : transferBroken 2500 0 2500 = none := by
  decide
-- @end

-- @example ledger-fee
/-- A 0.25% fee, rounded down to the penny. -/
def fee (amt : Nat) : Nat := amt * 25 / 10000

/-- The fee never exceeds the payment, and fee plus what the payee receives is the payment. -/
theorem fee_le (amt : Nat) : fee amt ≤ amt := by
  unfold fee; omega

theorem fee_split (amt : Nat) : (amt - fee amt) + fee amt = amt := by
  have := fee_le amt
  omega
-- @end

-- @example ledger-eval
#eval transfer 10_000 500 2_500    -- some (7500, 3000)
#eval transfer 1_000 0 2_500       -- none: not enough money
#eval fee 100_000                  -- 250 pence on £1,000
-- @end

-- @example ledger-main
/-- A command-line program: read lines of "payer payee amount" and print the result of each
    transfer, so other code can call the proved model. -/
def runLine (line : String) : String :=
  let words := (String.ofList (line.toList.filter (fun c => c ≠ '\n' ∧ c ≠ '\r'))).splitOn " "
  match (words.filter (· ≠ "")).map String.toInt? with
  | [some p, some q, some a] =>
    match transfer p q a with
    | some (p', q') => s!"ok {p'} {q'}"
    | none => "refused"
  | _ => "bad input"

partial def loop (stdin : IO.FS.Stream) (stdout : IO.FS.Stream) : IO Unit := do
  let line ← stdin.getLine
  if line.isEmpty then return
  stdout.putStrLn (runLine line)
  loop stdin stdout

def main : IO Unit := do
  loop (← IO.getStdin) (← IO.getStdout)
-- @end

#print axioms transfer_conserves
#print axioms transfer_no_overdraft
#print axioms transfer_refuses_overdraft
#print axioms transfer_accepts
#print axioms fee_split
