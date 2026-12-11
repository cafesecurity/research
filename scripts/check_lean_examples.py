"""Check the Lean examples on the /proofs/ pages with a real Lean.

- site/data/proofs/Examples.lean must compile, and Lean's output must match Examples.expected
  exactly (the sorry warning and the axioms each proof depends on), because the pages quote it.
- site/data/proofs/Fails.lean must be refused, with the error the page describes.

Needs `lean` on the PATH, at the version in site/data/proofs/lean-toolchain (with elan this is
picked up automatically, because the check runs in that folder). Set LEAN to use another binary.

Licence: MIT. Café Security Research.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "site", "data", "proofs")
LEAN = os.environ.get("LEAN", "lean")


def run(name):
    p = subprocess.run([LEAN, name], cwd=DIR, capture_output=True, text=True, timeout=600)
    return p.returncode, (p.stdout + p.stderr).strip()


def main():
    problems = []
    with open(os.path.join(DIR, "lean-toolchain"), encoding="utf-8") as f:
        want = f.read().strip().rsplit(":v", 1)[-1]
    version = subprocess.run([LEAN, "--version"], capture_output=True, text=True).stdout
    if f"version {want}," not in version:
        problems.append(f"lean is not version {want} (lean-toolchain): {version.strip()}")

    code, out = run("Examples.lean")
    with open(os.path.join(DIR, "Examples.expected"), encoding="utf-8") as f:
        expected = f.read().strip()
    if code != 0:
        problems.append(f"Examples.lean did not compile:\n{out}")
    elif out != expected:
        problems.append(f"Lean's output for Examples.lean differs from Examples.expected.\n--- got\n{out}\n--- expected\n{expected}")

    code, out = run("Fails.lean")
    if code == 0:
        problems.append("Fails.lean compiled, but the page says Lean refuses it")
    elif "Not a definitional equality" not in out:
        problems.append(f"Fails.lean was refused with a different error from the one the page describes:\n{out}")

    for p in problems:
        print("error:", p, file=sys.stderr)
    if not problems:
        print("Lean examples: all compile as the pages say, and Fails.lean is refused.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
