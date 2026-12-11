"""Hybrid public key encryption (HPKE, RFC 9180) with pyca/cryptography (51 or later).

The key encapsulation is the hybrid of ML-KEM-768 and X25519 known as X-Wing. Its HPKE
code point comes from an Internet-Draft, not yet from an RFC.
Alice publishes a public key; Bob encrypts a message that only she can read.
"""

from cryptography.hazmat.primitives import hpke
from cryptography.hazmat.primitives.asymmetric import mlkem, x25519

suite = hpke.Suite(hpke.KEM.MLKEM768_X25519, hpke.KDF.HKDF_SHA256, hpke.AEAD.AES_256_GCM)

# Alice: the hybrid key is an ML-KEM-768 key and an X25519 key. Its public form is the
# two public keys one after the other (1,184 + 32 = 1,216 bytes).
alice_pq, alice_classical = mlkem.MLKEM768PrivateKey.generate(), x25519.X25519PrivateKey.generate()
alice = hpke.MLKEM768X25519PrivateKey(alice_pq, alice_classical)
published = (
    alice_pq.public_key().public_bytes_raw() + alice_classical.public_key().public_bytes_raw()
)

# Both sides must use the same info. It binds the message to your protocol and purpose.
info = b"example.com/reports/v1"
message = b"quarterly figures"

# Bob: parse Alice's key and encrypt. The output is the encapsulated key (1,120 bytes)
# followed by the ciphertext. Nothing here says who Bob is: sign the message if Alice
# needs to know.
alice_public = hpke.MLKEM768X25519PublicKey(
    mlkem.MLKEM768PublicKey.from_public_bytes(published[:1184]),
    x25519.X25519PublicKey.from_public_bytes(published[1184:]),
)
sealed = suite.encrypt(message, alice_public, info=info)

# Alice: decrypt. Unlike a bare ML-KEM decapsulation, this fails if anything was altered.
assert suite.decrypt(sealed, alice, info=info) == message

# A different info must fail.
try:
    suite.decrypt(sealed, alice, info=b"example.com/other/v1")
except Exception:  # noqa: BLE001 - the library raises its own error type here
    pass
else:
    raise SystemExit("decrypted under the wrong info")

print(
    f"HPKE with X-Wing: public key {len(published)} bytes, "
    f"sealed message {len(sealed)} bytes for {len(message)} bytes of plaintext"
)
