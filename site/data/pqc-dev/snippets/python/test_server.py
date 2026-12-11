"""Test harness, not a recipe: a local TLS server with default settings, so tls_check.py
can run without the internet. The workflow makes key.pem and cert.pem.

Usage: python test_server.py key.pem cert.pem   (prints the port, serves one connection)
"""
import socket
import ssl
import sys

context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
context.minimum_version = ssl.TLSVersion.TLSv1_3
context.load_cert_chain(sys.argv[2], sys.argv[1])
with socket.create_server(("127.0.0.1", 0)) as listener:
    print(listener.getsockname()[1], flush=True)
    conn, _ = listener.accept()
    try:
        with context.wrap_socket(conn, server_side=True):
            pass
    except ssl.SSLError:
        pass
