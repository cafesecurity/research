"""Interoperability harness, Python side. ../interop.sh drives it and explains the phases.

Usage: python interop.py make|use|finish DIR ME OTHER...
"""

import hmac
import sys
from pathlib import Path

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hpke
from cryptography.hazmat.primitives.asymmetric import mldsa, mlkem, x25519

MESSAGE = b"interop test message"
PLAINTEXT = b"interop plaintext"
INFO = b"example.com/interop/hpke/v1"
CONTEXT = b"example.com/interop/v1"
SUITE = hpke.Suite(hpke.KEM.MLKEM768_X25519, hpke.KDF.HKDF_SHA256, hpke.AEAD.AES_256_GCM)

phase, root, me, *others = sys.argv[1:]
root = Path(root)
mine = root / me


def report(test: str, sender: str, receiver: str, ok: bool) -> None:
    print(test, sender, receiver, "ok" if ok else "FAIL")


def verifies(key, signature: bytes, context: bytes | None) -> bool:
    try:
        key.verify(signature, MESSAGE, context)
    except InvalidSignature:
        return False
    return True


def kem_key() -> mlkem.MLKEM768PrivateKey:
    return mlkem.MLKEM768PrivateKey.from_seed_bytes((root / "seed.kem").read_bytes())


def hpke_key() -> hpke.MLKEM768X25519PrivateKey:
    # The hybrid private key is an ML-KEM-768 seed and an X25519 private key.
    stored = (mine / "hpke.priv").read_bytes()
    return hpke.MLKEM768X25519PrivateKey(
        mlkem.MLKEM768PrivateKey.from_seed_bytes(stored[:64]),
        x25519.X25519PrivateKey.from_private_bytes(stored[64:]),
    )


if phase == "make":
    mine.mkdir(parents=True, exist_ok=True)
    (mine / "kem.pub").write_bytes(kem_key().public_key().public_bytes_raw())
    dsa = mldsa.MLDSA65PrivateKey.from_seed_bytes((root / "seed.dsa").read_bytes())
    (mine / "dsa.pub").write_bytes(dsa.public_key().public_bytes_raw())
    (mine / "dsa.sig").write_bytes(dsa.sign(MESSAGE, CONTEXT))
    (mine / "dsa.sig0").write_bytes(dsa.sign(MESSAGE))
    (mine / "from-seed-kem").write_bytes(b"")
    (mine / "from-seed-dsa").write_bytes(b"")
    pq, classical = mlkem.MLKEM768PrivateKey.generate(), x25519.X25519PrivateKey.generate()
    (mine / "hpke.priv").write_bytes(pq.private_bytes_raw() + classical.private_bytes_raw())
    # The X-Wing public key is the ML-KEM-768 key followed by the X25519 key.
    (mine / "hpke.pub").write_bytes(
        pq.public_key().public_bytes_raw() + classical.public_key().public_bytes_raw()
    )
elif phase == "use":
    for other in others:
        theirs = root / other
        key = mlkem.MLKEM768PublicKey.from_public_bytes((theirs / "kem.pub").read_bytes())
        secret, ciphertext = key.encapsulate()
        (mine / f"kem-to-{other}.ct").write_bytes(ciphertext)
        (mine / f"kem-to-{other}.ss").write_bytes(secret)
        pub = mldsa.MLDSA65PublicKey.from_public_bytes((theirs / "dsa.pub").read_bytes())
        if (theirs / "dsa.sig").exists():
            report("dsa-context", other, me, verifies(pub, (theirs / "dsa.sig").read_bytes(), CONTEXT))
        report("dsa-no-context", other, me, verifies(pub, (theirs / "dsa.sig0").read_bytes(), None))
        if (theirs / "hpke.pub").exists():
            raw = (theirs / "hpke.pub").read_bytes()
            to = hpke.MLKEM768X25519PublicKey(
                mlkem.MLKEM768PublicKey.from_public_bytes(raw[:1184]),
                x25519.X25519PublicKey.from_public_bytes(raw[1184:]),
            )
            (mine / f"hpke-to-{other}.bin").write_bytes(SUITE.encrypt(PLAINTEXT, to, info=INFO))
elif phase == "finish":
    for other in others:
        theirs = root / other
        secret = kem_key().decapsulate((theirs / f"kem-to-{me}.ct").read_bytes())
        report("kem", other, me, hmac.compare_digest(secret, (theirs / f"kem-to-{me}.ss").read_bytes()))
        sealed = theirs / f"hpke-to-{me}.bin"
        if sealed.exists():
            try:
                ok = SUITE.decrypt(sealed.read_bytes(), hpke_key(), info=INFO) == PLAINTEXT
            except Exception:  # noqa: BLE001 - any failure to open is a failed test
                ok = False
            report("hpke", other, me, ok)
else:
    sys.exit("usage: python interop.py make|use|finish DIR ME OTHER...")
