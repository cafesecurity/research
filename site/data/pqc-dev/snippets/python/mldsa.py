"""ML-DSA-65 with pyca/cryptography (the "cryptography" package on PyPI)."""
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey, MLDSA65PublicKey

# Generate a key pair. private_bytes_raw() is the 32-byte seed: store that.
private_key = MLDSA65PrivateKey.generate()
published = private_key.public_key().public_bytes_raw()  # 1,952 bytes, safe to publish

# The context separates signatures made for different purposes with one key.
# Signer and verifier must use the same one. At most 255 bytes.
context = b"example.com/release-signing/v1"
message = b"release 4.2.0, sha256:9f2c..."

# Sign. Signing is hedged (fresh randomness in every signature), so two signatures over
# the same message differ.
signature = private_key.sign(message, context)  # 3,309 bytes

# Verify, starting from the encoded public key as a receiver would. verify() returns
# nothing on success and raises InvalidSignature on failure.
public_key = MLDSA65PublicKey.from_public_bytes(published)
public_key.verify(signature, message, context)

# A different context must fail, even with the right key and message.
try:
    public_key.verify(signature, message, b"example.com/login/v1")
except InvalidSignature:
    pass
else:
    raise SystemExit("signature accepted under the wrong context")

print(f"ML-DSA-65: public key {len(published)} bytes, signature {len(signature)} bytes, verified")
