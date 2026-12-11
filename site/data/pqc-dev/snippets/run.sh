#!/usr/bin/env bash
# Runs the examples for one language and fails if any of them fails.
# Usage: ./run.sh csharp|go|java|node|python|rust|swift
# The weekly check (.github/workflows/pqc-snippets.yml) calls this with pinned toolchains.
# Licence: MIT. Café Security Research.
set -euo pipefail
cd "$(dirname "$0")"

# A throwaway key and certificate for the local TLS test servers. Nothing is committed.
make_cert() {
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 1 \
    -keyout "$tmp/key.pem" -out "$tmp/cert.pem" -subj /CN=localhost \
    -addext subjectAltName=DNS:localhost 2>/dev/null
}

# Start a test server that prints its port, and wait for the port.
start_server() {
  "$@" > "$tmp/port" &
  for _ in $(seq 50); do
    [ -s "$tmp/port" ] && return 0
    sleep 0.1
  done
  echo "the test server did not start" >&2
  return 1
}

case "${1:-}" in
  csharp)
    # ML-DSA and SLH-DSA need Microsoft's .NET 10 runtime with OpenSSL 3.5 or later.
    # DOTNET_RUN_FLAGS lets a machine with a distribution-packaged runtime pass
    # "-r linux-x64 --self-contained" to fetch Microsoft's runtime instead.
    cd csharp
    # shellcheck disable=SC2086
    dotnet run ${DOTNET_RUN_FLAGS:-} MlKem.cs
    # shellcheck disable=SC2086
    dotnet run ${DOTNET_RUN_FLAGS:-} MlDsa.cs
    # shellcheck disable=SC2086
    dotnet run ${DOTNET_RUN_FLAGS:-} SlhDsa.cs
    ;;
  go)
    cd go
    test -z "$(gofmt -l .)"
    go vet ./...
    go run ./mlkem
    go run ./mldsa
    go run ./hpke
    go run ./tlscheck
    ;;
  java)
    cd java
    java MlKem.java
    java MlDsa.java
    java TlsCheck.java
    ;;
  node)
    cd node
    node mlkem.mjs
    node mldsa.mjs
    node slhdsa.mjs
    make_cert
    start_server node test-server.mjs "$tmp/key.pem" "$tmp/cert.pem"
    NODE_EXTRA_CA_CERTS="$tmp/cert.pem" node tls-check.mjs localhost "$(cat "$tmp/port")"
    ;;
  python)
    cd python
    python mlkem.py
    python mldsa.py
    python hpke_xwing.py
    make_cert
    start_server python test_server.py "$tmp/key.pem" "$tmp/cert.pem"
    SSL_CERT_FILE="$tmp/cert.pem" python tls_check.py localhost "$(cat "$tmp/port")"
    ;;
  rust)
    cd rust
    cargo fmt --check
    cargo run --quiet --locked --bin mlkem
    cargo run --quiet --locked --bin mldsa
    cargo run --quiet --locked --bin tlscheck
    ;;
  swift)
    cd swift
    swift run --quiet MlKem
    swift run --quiet MlDsa
    swift run --quiet Hpke
    ;;
  *)
    echo "usage: $0 csharp|go|java|node|python|rust|swift" >&2
    exit 2
    ;;
esac
