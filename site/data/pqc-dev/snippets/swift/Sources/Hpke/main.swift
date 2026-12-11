// Hybrid public key encryption (HPKE, RFC 9180) with swift-crypto, which has the same
// interface as Apple CryptoKit. The key encapsulation is the hybrid of ML-KEM-768 and
// X25519 known as X-Wing. Its HPKE code point comes from an Internet-Draft, not yet
// from an RFC. Alice publishes a public key; Bob encrypts a message that only she can read.
import Crypto
import Foundation

let suite = HPKE.Ciphersuite.XWingMLKEM768X25519_SHA256_AES_GCM_256

// Alice: generate a key pair and publish the public key (1,216 bytes).
let alice = try XWingMLKEM768X25519.PrivateKey()
let published = alice.publicKey.rawRepresentation

// Both sides must use the same info. It binds the message to your protocol and purpose.
let info = Data("example.com/reports/v1".utf8)
let message = Data("quarterly figures".utf8)

// Bob: parse Alice's key and seal. He sends the encapsulated key (1,120 bytes) and the
// ciphertext. Nothing here says who Bob is: sign the message if Alice needs to know.
let alicePublic = try XWingMLKEM768X25519.PublicKey(rawRepresentation: published)
var sender = try HPKE.Sender(recipientKey: alicePublic, ciphersuite: suite, info: info)
let ciphertext = try sender.seal(message)
let encapsulatedKey = sender.encapsulatedKey

// Alice: open. Unlike a bare ML-KEM decapsulation, this throws if anything was altered.
var recipient = try HPKE.Recipient(
    privateKey: alice, ciphersuite: suite, info: info, encapsulatedKey: encapsulatedKey)
guard try recipient.open(ciphertext) == message else {
    fatalError("wrong plaintext")
}

// A different info must fail.
var wrong = try HPKE.Recipient(
    privateKey: alice, ciphersuite: suite, info: Data("example.com/other/v1".utf8),
    encapsulatedKey: encapsulatedKey)
if (try? wrong.open(ciphertext)) != nil {
    fatalError("opened under the wrong info")
}

print("HPKE with X-Wing: public key \(published.count) bytes, "
    + "sealed message \(encapsulatedKey.count + ciphertext.count) bytes for \(message.count) bytes of plaintext")
