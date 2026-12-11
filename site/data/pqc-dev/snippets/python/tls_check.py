"""Check which key exchange a TLS connection negotiated (Python 3.15 or later, where the
ssl module gained SSLSocket.group(), on a Python linked against OpenSSL 3.5 or later).

OpenSSL 3.5 offers the hybrid X25519MLKEM768 by default, so there is nothing to switch on:
the job is to confirm that you got it.

Usage: python tls_check.py example.org [443]
"""
import socket
import ssl
import sys

HYBRID = "X25519MLKEM768"


def negotiated_group(host: str, port: int = 443) -> str:
    context = ssl.create_default_context()
    context.minimum_version = ssl.TLSVersion.TLSv1_3
    with socket.create_connection((host, port), timeout=10) as raw:
        with context.wrap_socket(raw, server_hostname=host) as tls:
            return tls.group()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("usage: python tls_check.py <host> [port]")
    host = sys.argv[1]
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 443
    print(f"OpenSSL in this Python: {ssl.OPENSSL_VERSION}")
    group = negotiated_group(host, port)
    print(f"{host}: key exchange {group}")
    if group != HYBRID:
        # In production, log and alert here. Refuse the connection only if you know that
        # every peer supports the hybrid.
        raise SystemExit("the connection did not use the post-quantum hybrid")
