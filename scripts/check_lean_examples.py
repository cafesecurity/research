"""Check the Lean examples on the /lean/ pages with a real Lean.

- site/data/proofs/Examples.lean must compile, and Lean's output must match Examples.expected
  exactly (the sorry warning and the axioms each proof depends on), because the pages quote it.
- site/data/proofs/Fails.lean must be refused, with the error the page describes.
- site/data/proofs/Kernel.lean (the kernel page) must compile with its output matching Kernel.expected,
  and site/data/proofs/Bypass.lean, a false theorem handed straight to the kernel, must be refused
  by the kernel itself.
- site/data/proofs/Ledger.lean (the payments example) must compile with its output matching
  Ledger.expected, and its program must agree with the Python "production" code in payments.py
  on every one of a few thousand inputs (differential testing). A deliberately broken copy of
  the Python must disagree, which shows the test can catch a bug.

Needs `lean` on the PATH, at the version in site/data/proofs/lean-toolchain (with elan this is
picked up automatically, because the check runs in that folder). Set LEAN to use another binary.

Licence: MIT. Café Security Research.
"""
import importlib.util
import os
import random
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "site", "data", "proofs")
LEAN = os.environ.get("LEAN", "lean")


def run(name):
    p = subprocess.run([LEAN, name], cwd=DIR, capture_output=True, text=True, timeout=600)
    return p.returncode, (p.stdout + p.stderr).strip()


def compare_expected(name, problems):
    code, out = run(name + ".lean")
    with open(os.path.join(DIR, name + ".expected"), encoding="utf-8") as f:
        expected = f.read().strip()
    if code != 0:
        problems.append(f"{name}.lean did not compile:\n{out}")
    elif out != expected:
        problems.append(f"Lean's output for {name}.lean differs from {name}.expected.\n--- got\n{out}\n--- expected\n{expected}")


def cases(n=3000, seed=2026):
    """Inputs for the differential test: the edges first, then random ones."""
    rnd = random.Random(seed)
    out = [(0, 0, 0), (100, 0, 100), (100, 0, 101), (100, 0, 99), (0, 0, 1), (-5, 0, 1),
           (100, 0, -1), (10**12, 10**12, 10**12), (1, 1, 1)]
    while len(out) < n:
        payer = rnd.choice([rnd.randint(-1000, 1000), rnd.randint(0, 10**9)])
        amt = rnd.choice([payer, payer + 1, payer - 1, rnd.randint(-10, 10**9), 0])
        out.append((payer, rnd.randint(-1000, 10**9), amt))
    return out


def python_says(fn, c):
    r = fn(*c)
    return "refused" if r is None else f"ok {r[0]} {r[1]}"


def differential(problems):
    spec = importlib.util.spec_from_file_location("payments", os.path.join(DIR, "payments.py"))
    payments = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(payments)
    cs = cases()
    stdin = "".join(f"{a} {b} {c}\n" for a, b, c in cs)
    p = subprocess.run([LEAN, "--run", "Ledger.lean"], cwd=DIR, input=stdin, capture_output=True,
                       text=True, timeout=900)
    if p.returncode != 0:
        problems.append(f"the Ledger.lean program failed:\n{p.stderr}")
        return
    # Lean prints the file's own messages (#eval, #print) first; the program's answers are the last lines.
    lean = p.stdout.strip().splitlines()[-len(cs):]
    bad = [(c, l, python_says(payments.transfer, c)) for c, l in zip(cs, lean) if l != python_says(payments.transfer, c)]
    for c, l, py in bad[:5]:
        problems.append(f"Lean and payments.py disagree on {c}: Lean says {l}, Python says {py}")

    def broken(payer, payee, amt):  # the classic off-by-one: >= where > was meant
        if amt <= 0 or amt >= payer:
            return None
        return (payer - amt, payee + amt)
    if all(l == python_says(broken, c) for c, l in zip(cs, lean)):
        problems.append("the differential test did not catch the deliberately broken copy")
    return len(cs) - len(bad)


def main():
    problems = []
    with open(os.path.join(DIR, "lean-toolchain"), encoding="utf-8") as f:
        want = f.read().strip().rsplit(":v", 1)[-1]
    version = subprocess.run([LEAN, "--version"], capture_output=True, text=True).stdout
    if f"version {want}," not in version:
        problems.append(f"lean is not version {want} (lean-toolchain): {version.strip()}")

    compare_expected("Examples", problems)
    compare_expected("Ledger", problems)
    compare_expected("Kernel", problems)
    agreed = differential(problems)

    code, out = run("Fails.lean")
    if code == 0:
        problems.append("Fails.lean compiled, but the page says Lean refuses it")
    elif "Not a definitional equality" not in out:
        problems.append(f"Fails.lean was refused with a different error from the one the page describes:\n{out}")

    code, out = run("Bypass.lean")
    if code == 0:
        problems.append("Bypass.lean compiled, but the kernel page says the kernel refuses it")
    elif "(kernel) declaration type mismatch" not in out:
        problems.append(f"Bypass.lean was refused with a different error from the one the page describes:\n{out}")

    for p in problems:
        print("error:", p, file=sys.stderr)
    if not problems:
        print("Lean examples: all compile as the pages say; Fails.lean and Bypass.lean are refused.")
        print(f"Payments example: Lean and payments.py agree on all {agreed} inputs; the broken copy is caught.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
