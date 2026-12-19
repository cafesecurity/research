/-
  A false theorem handed straight to Lean's kernel, skipping the elaborator and the tactics.
  The kernel must refuse it: scripts/check_lean_examples.py fails if this file compiles.
  Licence: MIT. Café Security Research.
-/
import Lean

-- @example kernel-bypass
open Lean in
#eval show CoreM Unit from do
  -- Claim: 2 = 5. "Proof": Eq.refl 2, which proves 2 = 2.
  let claim := mkApp3 (mkConst ``Eq [1]) (mkConst ``Nat) (mkNatLit 2) (mkNatLit 5)
  let proof := mkApp2 (mkConst ``Eq.refl [1]) (mkConst ``Nat) (mkNatLit 2)
  addDecl (.thmDecl { name := `two_eq_five, levelParams := [], type := claim, value := proof })
-- @end
