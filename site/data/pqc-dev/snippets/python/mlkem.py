"""ML-KEM-768 with pyca/cryptography (the "cryptography" package on PyPI).

Alice publishes a public key; Bob uses it to agree a 32-byte secret with her.
"""
import hmac

from cryptography.hazmat.primitives.asymmetric.mlkem import MLKEM768PrivateKey, MLKEM768PublicKey

# Alice: generate a key pair. private_bytes_raw() is the 64-byte seed to store.
alice = MLKEM768PrivateKey.generate()
published = alice.public_key().public_bytes_raw()  # 1,184 bytes, safe to publish

# Bob: parse Alice's key and encapsulate.
alice_public = MLKEM768PublicKey.from_public_bytes(published)
bob_secret, ciphertext = alice_public.encapsulate()  # 32-byte secret, 1,088-byte ciphertext

# Alice: decapsulate. A ciphertext that was tampered with does not raise here:
# it returns a secret, just not Bob's.
alice_secret = alice.decapsulate(ciphertext)

if not hmac.compare_digest(alice_secret, bob_secret):
    raise SystemExit("secrets differ")

# Do not use the secret directly as a key. Feed it to a key derivation function
# (cryptography's HKDF) with the context of your protocol, or use HPKE or TLS instead.
print(f"ML-KEM-768: key {len(published)} bytes, ciphertext {len(ciphertext)} bytes, "
      f"shared secret {len(alice_secret)} bytes")
