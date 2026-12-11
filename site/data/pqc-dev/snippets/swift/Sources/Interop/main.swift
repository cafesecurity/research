// Interoperability harness, Swift side. ../../../interop.sh drives it and explains the phases.
// Usage: swift run Interop make|use|finish DIR ME OTHER...
import Crypto
import Foundation

let arguments = CommandLine.arguments
guard arguments.count >= 4 else {
    fatalError("usage: Interop make|use|finish DIR ME OTHER...")
}
let phase = arguments[1]
let dir = URL(fileURLWithPath: arguments[2])
let me = arguments[3]
let others = arguments.dropFirst(4)
let mine = dir.appendingPathComponent(me)

let message = Data("interop test message".utf8)
let plaintext = Data("interop plaintext".utf8)
let info = Data("example.com/interop/hpke/v1".utf8)
let context = Data("example.com/interop/v1".utf8)
let suite = HPKE.Ciphersuite.XWingMLKEM768X25519_SHA256_AES_GCM_256
let encapsulatedKeySize = 1120

func read(_ parts: String...) throws -> Data {
    try Data(contentsOf: parts.reduce(dir) { $0.appendingPathComponent($1) })
}
func exists(_ parts: String...) -> Bool {
    FileManager.default.fileExists(atPath: parts.reduce(dir) { $0.appendingPathComponent($1) }.path)
}
func write(_ name: String, _ data: Data) throws {
    try data.write(to: mine.appendingPathComponent(name))
}
func report(_ test: String, _ from: String, _ to: String, _ ok: Bool) {
    print("\(test) \(from) \(to) \(ok ? "ok" : "FAIL")")
}

switch phase {
case "make":
    try FileManager.default.createDirectory(at: mine, withIntermediateDirectories: true)
    let kem = try MLKEM768.PrivateKey(seedRepresentation: read("seed.kem"), publicKey: nil)
    try write("kem.pub", kem.publicKey.rawRepresentation)
    let dsa = try MLDSA65.PrivateKey(seedRepresentation: read("seed.dsa"), publicKey: nil)
    try write("dsa.pub", dsa.publicKey.rawRepresentation)
    try write("dsa.sig", dsa.signature(for: message, context: context))
    try write("dsa.sig0", dsa.signature(for: message))
    try write("from-seed-kem", Data())
    try write("from-seed-dsa", Data())
    let recipient = try XWingMLKEM768X25519.PrivateKey()
    try write("hpke.priv", recipient.seedRepresentation)
    try write("hpke.pub", recipient.publicKey.rawRepresentation)
case "use":
    for other in others {
        let theirKem = try MLKEM768.PublicKey(rawRepresentation: read(other, "kem.pub"))
        let sent = try theirKem.encapsulate()
        try write("kem-to-\(other).ct", sent.encapsulated)
        try write("kem-to-\(other).ss", sent.sharedSecret.withUnsafeBytes { Data($0) })
        let theirDsa = try MLDSA65.PublicKey(rawRepresentation: read(other, "dsa.pub"))
        if exists(other, "dsa.sig") {
            report("dsa-context", other, me,
                theirDsa.isValidSignature(try read(other, "dsa.sig"), for: message, context: context))
        }
        report("dsa-no-context", other, me, theirDsa.isValidSignature(try read(other, "dsa.sig0"), for: message))
        if exists(other, "hpke.pub") {
            let to = try XWingMLKEM768X25519.PublicKey(rawRepresentation: read(other, "hpke.pub"))
            var sender = try HPKE.Sender(recipientKey: to, ciphersuite: suite, info: info)
            let sealed = try sender.seal(plaintext)
            // The same layout as Go and Python: the encapsulated key, then the ciphertext.
            try write("hpke-to-\(other).bin", sender.encapsulatedKey + sealed)
        }
    }
case "finish":
    let kem = try MLKEM768.PrivateKey(seedRepresentation: read("seed.kem"), publicKey: nil)
    let recipient = try XWingMLKEM768X25519.PrivateKey(seedRepresentation: read(me, "hpke.priv"), publicKey: nil)
    for other in others {
        let secret = try kem.decapsulate(read(other, "kem-to-\(me).ct"))
        report("kem", other, me, secret == SymmetricKey(data: try read(other, "kem-to-\(me).ss")))
        if exists(other, "hpke-to-\(me).bin") {
            let received = try read(other, "hpke-to-\(me).bin")
            var opened: Data?
            do {
                var receiver = try HPKE.Recipient(
                    privateKey: recipient, ciphersuite: suite, info: info,
                    encapsulatedKey: received.prefix(encapsulatedKeySize))
                opened = try receiver.open(received.dropFirst(encapsulatedKeySize))
            } catch {
                opened = nil
            }
            report("hpke", other, me, opened == plaintext)
        }
    }
default:
    fatalError("unknown phase \(phase)")
}
