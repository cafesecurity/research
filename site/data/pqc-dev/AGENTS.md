## Post-quantum cryptography

<!-- From research.cafesecurity.com/pqc/developers/agents/, facts checked 11 December 2026.
     Review this block when you update your dependencies. -->

These rules apply to any change that creates, stores or uses a cryptographic key, a signature,
a key exchange or a TLS setting.

### Stop and ask a person before you

- change an algorithm, a parameter set, a key format or a TLS setting;
- add, remove or upgrade a cryptographic dependency;
- edit a file under the paths this project lists as cryptographic code.

### Algorithms

- Use only the final NIST standards: ML-KEM (FIPS 203), ML-DSA (FIPS 204) and SLH-DSA (FIPS 205).
- Never use their pre-standard versions (Kyber, Dilithium, SPHINCS+), or a TLS group with "Kyber"
  or "Draft" in its name. They do not interoperate with the standards.
- Defaults: ML-KEM-768 for key establishment, combined with X25519 in a specified hybrid (in TLS,
  the group X25519MLKEM768); ML-DSA-65 for signatures. Use other parameter sets only when a
  person names the requirement, for example CNSA 2.0.
- Prefer a complete protocol (TLS 1.3, HPKE, SSH) to assembling primitives.

### Libraries

Use only these, by these exact names. If the language or the algorithm you need is not listed,
stop and ask. Never install a package because its name looks right, and never guess a name.

- C and C++: OpenSSL 3.5 or later, or AWS-LC.
- C# and .NET: System.Security.Cryptography in .NET 10 or later (MLKem, MLDsa), after testing IsSupported.
- Go: the standard library: crypto/mlkem, crypto/mldsa (Go 1.27 or later) and crypto/tls.
- Java and Kotlin on the JVM: the JDK's own providers (JDK 24 or later): KeyPairGenerator, KEM and Signature with the names ML-KEM-768 and ML-DSA-65.
- JavaScript and TypeScript on Node.js: node:crypto (Node.js 24.8 or later, built with OpenSSL 3.5).
- Python: the cryptography package from PyPI, version 48 or later.
- Rust: the aws-lc-rs crate, version 1.18 or later, and rustls for TLS.
- Swift: CryptoKit on Apple platforms (iOS 26, macOS 26 or later), or the apple/swift-crypto package elsewhere.

Do not use liboqs, PQClean or reference implementations in production code. Never write or
modify an implementation of a cryptographic primitive.

### Writing the code

- A KEM's shared secret is not an encryption key. Pass it through HKDF with a label for the
  protocol and its purpose, then use an AEAD.
- ML-KEM decapsulation returns a secret even for a ciphertext that was tampered with. That is by
  design (implicit rejection). Do not add a check for it and do not treat it as a bug.
- Give every ML-DSA signature a context string that names its purpose, where the library has one.
- Keep the library's default hedged signing. Do not switch to deterministic signing.
- Store private keys as seeds, in the library's standard encoding. Use one key for one purpose.
- Take randomness only from the operating system, through the library.
- Post-quantum keys and signatures are kilobytes long. Check every fixed-size buffer, database
  column, length prefix, header and token that will hold one.

### Tests and secrets

- Never change the expected values in a known-answer or interoperability test, skip such a
  test or loosen a check to make a build pass. A failing vector means the code is wrong.
- Never put a private key, a seed or a shared secret in a prompt, a log line, an error message
  or a test fixture. Generate test keys when the test runs.
- Pin every cryptographic dependency to an exact version with a hash in the lockfile.

Code that touches cryptography needs review by a person before it is merged.
