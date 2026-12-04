#!/usr/bin/env python3
"""Worked example for the blockchain guide: one public, never-use private key, every derivation step.
Path A is computed by hand from primitives; path B uses bip_utils. They must agree."""
import hashlib, json
from ecdsa import SECP256k1, SigningKey
from ecdsa.ellipticcurve import Point
from Crypto.Hash import RIPEMD160, keccak

N = SECP256k1.order
SEED_TEXT = "Cafe Security Research worked example. This key is public: never send funds to it."
k = int.from_bytes(hashlib.sha256(SEED_TEXT.encode()).digest(), "big") % N
priv = k.to_bytes(32, "big")
G = SECP256k1.generator
P = k * G
x, y = P.x(), P.y()
pub_unc = b"\x04" + x.to_bytes(32, "big") + y.to_bytes(32, "big")
pub_c = (b"\x02" if y % 2 == 0 else b"\x03") + x.to_bytes(32, "big")

def sha(b): return hashlib.sha256(b).digest()
def rmd(b): h = RIPEMD160.new(); h.update(b); return h.digest()
def kec(b): h = keccak.new(digest_bits=256); h.update(b); return h.digest()

# --- Base58Check (legacy P2PKH)
B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
def b58(b):
    n = int.from_bytes(b, "big"); s = ""
    while n: n, r = divmod(n, 58); s = B58[r] + s
    return "1" * (len(b) - len(b.lstrip(b"\0"))) + s

# --- bech32 / bech32m (BIP 173 / BIP 350 reference)
CH = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"
def polymod(v):
    g = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]; c = 1
    for d in v:
        t = c >> 25; c = (c & 0x1ffffff) << 5 ^ d
        for i in range(5): c ^= g[i] if (t >> i) & 1 else 0
    return c
def hrpx(h): return [ord(c) >> 5 for c in h] + [0] + [ord(c) & 31 for c in h]
def checksum(h, data, const):
    p = polymod(hrpx(h) + data + [0] * 6) ^ const
    return [(p >> 5 * (5 - i)) & 31 for i in range(6)]
def convertbits(data, f, t):
    acc = bits = 0; out = []; maxv = (1 << t) - 1
    for v in data:
        acc = (acc << f) | v; bits += f
        while bits >= t: bits -= t; out.append((acc >> bits) & maxv)
    if bits: out.append((acc << (t - bits)) & maxv)
    return out
def segwit(hrp, ver, prog):
    data = [ver] + convertbits(prog, 8, 5)
    const = 1 if ver == 0 else 0x2bc830a3
    return hrp + "1" + "".join(CH[d] for d in data + checksum(hrp, data, const))

def tagged(tag, msg):
    t = sha(tag.encode()); return sha(t + t + msg)

A = {}
A["private_key"] = priv.hex()
A["pub_uncompressed"] = pub_unc.hex()
A["pub_compressed"] = pub_c.hex()
# Legacy P2PKH
h160 = rmd(sha(pub_c))
A["sha256_of_pub"] = sha(pub_c).hex()
A["hash160"] = h160.hex()
payload = b"\x00" + h160
A["p2pkh_checksum"] = sha(sha(payload))[:4].hex()
A["p2pkh"] = b58(payload + sha(sha(payload))[:4])
# P2WPKH
A["p2wpkh"] = segwit("bc", 0, h160)
# P2TR (key path only, BIP 86 style: no script tree)
Pe = P if y % 2 == 0 else Point(SECP256k1.curve, x, SECP256k1.curve.p() - y)   # even-y internal key
xonly = x.to_bytes(32, "big")
t = int.from_bytes(tagged("TapTweak", xonly), "big")
Q = Pe + t * G
A["pub_xonly"] = xonly.hex()
A["taptweak"] = t.to_bytes(32, "big").hex()
A["p2tr_output_key"] = Q.x().to_bytes(32, "big").hex()
A["p2tr"] = segwit("bc", 1, Q.x().to_bytes(32, "big"))
# Ethereum
kh = kec(pub_unc[1:])
A["keccak_of_pub"] = kh.hex()
raw = kh[-20:].hex()
hh = kec(raw.encode()).hex()
A["eth_lower"] = "0x" + raw
A["eth"] = "0x" + "".join(c.upper() if c.isalpha() and int(hh[i], 16) >= 8 else c for i, c in enumerate(raw))
# Solana-style: Ed25519 public key in base58 is a different curve, so not derived here.

# --- Path B
from bip_utils import P2PKHAddr, P2WPKHAddr, P2TRAddr, EthAddr, Secp256k1PrivateKey, CoinsConf
sk = Secp256k1PrivateKey.FromBytes(priv); pk = sk.PublicKey()
B = {
    "pub_compressed": pk.RawCompressed().ToHex(),
    "p2pkh": P2PKHAddr.EncodeKey(pk, net_ver=CoinsConf.BitcoinMainNet.ParamByKey("p2pkh_net_ver")),
    "p2wpkh": P2WPKHAddr.EncodeKey(pk, hrp="bc", wit_ver=0),
    "p2tr": P2TRAddr.EncodeKey(pk, hrp="bc"),
    "eth": EthAddr.EncodeKey(pk),
}
for key, v in B.items():
    assert A[key] == v, (key, A[key], v)
# ecdsa cross-check on the public key
assert SigningKey.from_string(priv, curve=SECP256k1).get_verifying_key().to_string("compressed").hex() == A["pub_compressed"]
A["seed_text"] = SEED_TEXT
print("worked example: path A and path B agree")
json.dump(A, open("site/data/pqb_example_key.json", "w"), indent=1)
