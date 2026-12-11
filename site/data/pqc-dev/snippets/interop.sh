#!/usr/bin/env bash
# Checks that the libraries on /pqc/developers/ understand each other's keys, ciphertexts
# and signatures. Usage: ./interop.sh LANGUAGE...   (csharp go java node python rust swift)
#
# Every language has a small program with three phases, run for all languages in turn:
#   make    publish an ML-KEM-768 key, an ML-DSA-65 key and signatures over a fixed message
#           (with a context string where the library has one, and without), and where the
#           library has HPKE, an X-Wing key. Keys come from two shared random seeds where
#           the library can import a seed.
#   use     encapsulate to every language's ML-KEM key, verify every language's signatures,
#           and seal an HPKE message to every HPKE key.
#   finish  decapsulate what the others sent and compare secrets; open the HPKE messages.
# Everything is exchanged as the raw bytes of FIPS 203 and FIPS 204 in a temporary folder.
# The seeds are random on each run and nothing is kept. The script fails on any mismatch.
# DOTNET_OPENSSL_DIR, if set, is the folder of an OpenSSL 3.5 or later for .NET alone.
# Licence: MIT. Café Security Research.
set -euo pipefail
cd "$(dirname "$0")"
[ $# -ge 1 ] || { echo "usage: $0 LANGUAGE..." >&2; exit 2; }

work="$(mktemp -d)"
trap 'rm -rf "$work" 2>/dev/null || true' EXIT
head -c 64 /dev/urandom > "$work/seed.kem"
head -c 32 /dev/urandom > "$work/seed.dsa"

run() {
  local lang="$1"; shift
  case "$lang" in
    # shellcheck disable=SC2086
    csharp) (cd csharp && LD_LIBRARY_PATH="${DOTNET_OPENSSL_DIR:-${LD_LIBRARY_PATH:-}}" \
              dotnet run ${DOTNET_RUN_FLAGS:-} Interop.cs -- "$@") ;;
    go)     (cd go && go run ./interop "$@") ;;
    java)   java java/Interop.java "$@" ;;
    node)   node node/interop.mjs "$@" ;;
    python) python python/interop.py "$@" ;;
    rust)   (cd rust && cargo run --quiet --locked --bin interop -- "$@") ;;
    # SWIFT_RUN can wrap the command, for example to run it in a container.
    # shellcheck disable=SC2086
    swift)  (cd swift && ${SWIFT_RUN:-} swift run --quiet Interop "$@") ;;
    *) echo "unknown language: $lang" >&2; exit 2 ;;
  esac
}

for phase in make use finish; do
  for lang in "$@"; do
    run "$lang" "$phase" "$work" "$lang" "$@"
  done
done | tee "$work/results"

# Languages that imported the shared seeds must have derived identical public keys.
for key in kem dsa; do
  first=""
  for lang in "$@"; do
    [ -e "$work/$lang/from-seed-$key" ] || continue
    if [ -z "$first" ]; then first="$lang"; continue; fi
    if cmp -s "$work/$first/$key.pub" "$work/$lang/$key.pub"; then
      echo "seed-$key-public $first $lang ok"
    else
      echo "seed-$key-public $first $lang FAIL"
    fi
  done
done | tee -a "$work/results"

if grep -q FAIL "$work/results"; then
  echo "interoperability check failed" >&2
  exit 1
fi
echo "interoperability: $(grep -c ' ok$' "$work/results") checks passed, none failed"
