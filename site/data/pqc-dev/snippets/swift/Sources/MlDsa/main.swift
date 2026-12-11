// ML-DSA-65 with swift-crypto, which has the same interface as Apple CryptoKit
// (iOS 26 and macOS 26 or later; on Linux, swift-crypto's own implementation).
// On an Apple platform you can write "import CryptoKit" instead.
import Crypto
import Foundation

// Generate a key pair and publish the public key (1,952 bytes).
// privateKey.seedRepresentation is the 32-byte seed to store.
let privateKey = try MLDSA65.PrivateKey()
let published = privateKey.publicKey.rawRepresentation

// The context separates signatures made for different purposes with one key.
// Signer and verifier must use the same one. At most 255 bytes.
let context = Data("example.com/release-signing/v1".utf8)
let message = Data("release 4.2.0, sha256:9f2c...".utf8)

// Sign.
let signature = try privateKey.signature(for: message, context: context)  // 3,309 bytes

// Verify, starting from the encoded public key as a receiver would.
let publicKey = try MLDSA65.PublicKey(rawRepresentation: published)
guard publicKey.isValidSignature(signature, for: message, context: context) else {
    fatalError("signature rejected")
}

// A different context must fail, even with the right key and message.
let other = Data("example.com/login/v1".utf8)
guard !publicKey.isValidSignature(signature, for: message, context: other) else {
    fatalError("signature accepted under the wrong context")
}

print("ML-DSA-65: public key \(published.count) bytes, signature \(signature.count) bytes, verified")
