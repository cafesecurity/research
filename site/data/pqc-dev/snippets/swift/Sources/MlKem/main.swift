// ML-KEM-768 with swift-crypto, which has the same interface as Apple CryptoKit
// (iOS 26 and macOS 26 or later; on Linux, swift-crypto's own implementation).
// On an Apple platform you can write "import CryptoKit" instead.
// Alice publishes a public key; Bob uses it to agree a 32-byte secret with her.
import Crypto
import Foundation

// Alice: generate a key pair and publish the public key (1,184 bytes).
// alice.seedRepresentation is the 64-byte seed to store.
let alice = try MLKEM768.PrivateKey()
let published = alice.publicKey.rawRepresentation

// Bob: parse Alice's key and encapsulate.
let alicePublic = try MLKEM768.PublicKey(rawRepresentation: published)
let sent = try alicePublic.encapsulate()
let ciphertext = sent.encapsulated  // 1,088 bytes, sent to Alice
let bobSecret = sent.sharedSecret   // 32 bytes

// Alice: decapsulate. A ciphertext that was tampered with does not throw here:
// it returns a secret, just not Bob's.
let aliceSecret = try alice.decapsulate(ciphertext)

// SymmetricKey compares in constant time.
guard aliceSecret == bobSecret else {
    fatalError("secrets differ")
}

// Do not use the secret directly as a key. Feed it to a key derivation function (HKDF)
// with the context of your protocol, or use HPKE, which swift-crypto and CryptoKit include.
print("ML-KEM-768: key \(published.count) bytes, ciphertext \(ciphertext.count) bytes, "
    + "shared secret \(aliceSecret.bitCount / 8) bytes")
