---
title: "Post-quantum traps: the mistakes developers make with ML-KEM, ML-DSA and SLH-DSA"
description: "Eighteen traps in post-quantum code and how to avoid each: using a KEM's secret as a key, decapsulation that never fails, key and seed reuse, stateful signatures restored from a backup, pre-standard Kyber, key formats, context strings, sizes, side channels, FIPS claims and hybrid combiners."
---

# Traps

Post-quantum algorithms fail in different places from RSA and elliptic curves. Most of the mistakes below produce code that compiles, passes a round-trip test and is still wrong. Each entry says what goes wrong and what to do instead. The [TLS case study](../from-classical.md#habits-that-catch-classical-cryptographers-out) lists the differences in the algorithms themselves; this page is about the code.

!!! abstract "Key takeaways"
    - A KEM's shared secret is raw material, and decapsulation gives no error for a forged ciphertext. Derive keys with a key derivation function and let an authenticated cipher detect tampering.
    - Reusing an ML-KEM key pair is safe by design; reusing a seed, or one key for two purposes, is not. Stateful hash-based signatures are the dangerous case, where reusing state lets others forge.
    - Kyber is not ML-KEM. Anything older than the August 2024 standards will not interoperate.
    - Sizes break more systems than mathematics does. Find every fixed-size field before your users do.

## Key encapsulation { #kem }

### A shared secret is not a key { #secret-is-not-a-key }

Encapsulation gives you 32 bytes that both sides share{src:fips-203}. Using those bytes directly as an AES key, or as two keys, skips the step that binds them to your protocol. Pass the secret through a key derivation function such as HKDF, with a label that names the protocol and the purpose, and derive a separate key for each direction and each use. NIST's guidance on KEMs sets out the pattern{src:sp-800-227}. HPKE and TLS already follow it.

### Decapsulation never fails { #decapsulation-never-fails }

Give ML-KEM a ciphertext that someone has altered and it does not return an error. It returns a different secret that looks random, derived from the ciphertext and a value hidden in the private key. FIPS 203 calls this implicit rejection{src:fips-203}. The design is deliberate: it gives an attacker who submits altered ciphertexts no signal to learn from. Three things follow. A successful decapsulation proves nothing about who sent the ciphertext. The first sign of tampering is an authenticated cipher refusing the first message, so you must use one. And code that "handles the decapsulation error" is handling only a ciphertext of the wrong length, as we saw when we altered a ciphertext in the Go, Java, Node.js and Python examples on the [code page](code.md#mlkem){src:dev-our-run}.

### Key reuse, stated exactly { #key-reuse }

Reusing an ML-KEM key pair for many encapsulations is safe. The algorithm is built to resist an attacker who can submit ciphertexts of their choice to the key holder, which is the property a long-lived key needs{src:fips-203}{src:fo-hhk}. What a long-lived key costs you is forward secrecy: whoever later obtains it can decrypt every session recorded against it. For sessions, generate a fresh key pair each time and destroy it afterwards, as TLS does and as NIST advises for ephemeral keys{src:sp-800-227}.

The reuse that does harm is of other things. Never feed the same seed or the same random bytes to two key generations or two encapsulations. Never use one key pair for two purposes, such as two protocols or two tenants. Those two rules are our advice, drawn from the general principle of key separation.

### A KEM is not Diffie-Hellman { #not-diffie-hellman }

With Diffie-Hellman, two parties who each hold a long-term key can compute a shared secret without exchanging a message, and being able to compute it shows who they are. A KEM does neither. One side must send a ciphertext to the other, and anyone can encapsulate to a public key{src:sp-800-227}. Protocols that relied on those properties had to be redesigned and not merely re-keyed: Signal's PQXDH adds a KEM beside its Diffie-Hellman exchanges and still depends on them for authentication{src:pqxdh}. If your design combines long-term Diffie-Hellman keys, replacing the function call will not carry it over. The [TLS case study](../from-classical.md) has more on this.

### Check the inputs, or use a library that does { #input-checks }

FIPS 203 requires an encapsulation key to be checked before use and a ciphertext to have the right length before decapsulation{src:fips-203}. The libraries on our list do this when they parse a key: in Go, for example, the check happens in `NewEncapsulationKey768`. Skipping the parse step, by passing raw bytes into a lower-level function, skips the check.

## Signatures { #signatures }

### Stateful signatures and the restored backup { #stateful }

LMS and XMSS are hash-based signatures in which every signature uses up a one-time key, and the signer must record which ones are spent. Sign twice from the same state and an attacker can forge. NIST's standard for them requires the keys to be generated and used inside hardware modules that do not allow the private key to be exported, for that reason{src:sp-800-208}. State is reused in ordinary operations: by restoring a backup, cloning a virtual machine, or running two copies of a signer. If you are not building firmware signing with a hardware security module, you almost certainly want SLH-DSA instead, which is stateless and has no such failure{src:fips-205}, or ML-DSA.

### Contexts and the three kinds of ML-DSA { #mldsa-variants }

ML-DSA comes in more than one form. "Pure" ML-DSA signs the message. HashML-DSA signs a hash of it and is a different algorithm: a signature from one does not verify as the other{src:fips-204}. A third arrangement, called external mu, lets a caller hash the message outside the module and produces ordinary pure signatures; the certificate standard for ML-DSA describes it{src:rfc-9881}. Decide which your protocol uses, and write it down.

Both forms take a context string of up to 255 bytes{src:fips-204}. Use one to separate purposes, and make sure signer and verifier agree on it. Libraries differ: the JDK cannot set a context at all{src:dev-jep-497}, so a signature made in Go with a context will not verify in Java.

### Leave hedged signing on { #hedged }

By default ML-DSA mixes fresh randomness into each signature. A deterministic variant exists, and FIPS 204 advises against it where side channels are a concern{src:fips-204}. Keep the default unless a protocol requires otherwise.

### SLH-DSA is slow and large { #slh-dsa-cost }

SLH-DSA signatures run from 7,856 bytes to 49,856 bytes depending on the parameter set, and a key should make no more than 2^64 signatures{src:fips-205}. Signing with the small-signature sets is slow enough to matter in a request path: one SLH-DSA-SHA2-128s signature took about 0.4 seconds in our [examples](code.md#slhdsa){src:dev-our-run}. It suits things signed rarely and verified often.

## Formats and interoperability { #formats }

### Kyber is not ML-KEM { #pre-standard }

The standards published in August 2024 differ from the submissions they came from. ML-KEM is not interchangeable with Kyber, and FIPS 203 lists the differences{src:fips-203}; the same holds for ML-DSA and Dilithium, and for SLH-DSA and SPHINCS+{src:fips-204}{src:fips-205}. A library, a tutorial or a model's suggestion that says "Kyber" is describing something that will not talk to a standard implementation. The same goes for draft TLS groups with Kyber in their names.

### Seeds, expanded keys and the format that holds both { #key-formats }

An ML-KEM private key can be stored as a 64-byte seed and an ML-DSA private key as a 32-byte seed, from which the full key is regenerated{src:fips-203}{src:fips-204}. Some libraries export the seed, some the expanded key, and the standard encoding for ML-DSA keys in certificates allows either or both{src:rfc-9881}. Moving a key between two libraries is where this bites. Store the seed, which is what the Go and Python libraries on our list hand you, and test an export and import between every pair of systems that must share a key. The [code page](code.md#key-storage) lists the calls for each library, and our [interoperability check](code.md#interop) does that test for seven of them.

### Sizes break things { #sizes }

An ML-KEM-768 public key is 1,184 bytes and an ML-DSA-65 signature 3,309 bytes{src:fips-203}{src:fips-204}, where an X25519 public key is 32 bytes{src:rfc-7748} and an Ed25519 signature 64{src:rfc-8032}. The team that brought these algorithms to Python's `cryptography` found the same thing: fields, length prefixes and chunking assumptions have to grow{src:dev-pyca-tob}. Look for fixed-size buffers, database columns, one-byte and two-byte length prefixes, HTTP header and cookie limits, tokens that carry a signature, and anything that must fit in one network packet. TLS met this first, when servers that could not read a ClientHello spread over two packets began to drop connections{src:tldr-fail}.

## Implementation and deployment { #deployment }

### Side channels { #side-channels }

An implementation can be correct and still leak the key through how long it takes. KyberSlash showed that in real ML-KEM code, through a division whose timing depended on secret values{src:kyberslash}. This is the main reason not to write your own. It also limits where a pure JavaScript library is appropriate: the one on our list says plainly that it does not claim to run in constant time{src:dev-noble-readme}.

### Randomness { #randomness }

Key generation, encapsulation and hedged signing all need random bytes from an approved generator{src:fips-203}{src:fips-204}. In practice that means the operating system's, reached through the library. Never seed from the time, a counter or anything a user supplies, and be careful with virtual machines that are cloned after they start.

### "FIPS validated" is narrower than it sounds { #fips-claims }

A validation certificate covers one version of one module, on listed platforms, run in its approved mode. Using a later release, or the same code built differently, is outside it. The details catch people: Go's `crypto/mldsa`, for instance, returns errors if the program is built against the earlier v1.0.0 of Go's validated module, which predates ML-DSA{src:dev-go-mldsa-doc}. If validation is a requirement for you, read the certificate and its security policy, not the project's home page.

### Hybrids need a specified combiner { #combiners }

Running a classical and a post-quantum algorithm together is sound only if their secrets are combined properly. Hashing the two secrets together is not enough to keep resistance to chosen-ciphertext attacks; NIST recommends including the ciphertexts and public keys as well{src:sp-800-227}. Use a combiner that someone has specified and analysed, which in practice means the TLS hybrid group or HPKE. Do not design your own.

### Falling back quietly { #downgrade }

A hybrid protects nothing on the connections that do not use it. The risk we see most is in retry logic: code that, when a handshake fails, tries again with the post-quantum group removed, and never reports that it did. Anyone who can make the first attempt fail then decides which algorithm you use. This is our assessment, not a published finding. Log every connection that negotiates a classical group, alert on it, and remove the fallback once your peers are ready.

### Don't write the algorithms yourself { #do-not-implement }

Every trap in this section is harder to avoid in code you wrote than in a library that has been tested against it. Use the libraries on the [libraries page](libraries.md). If you want to implement ML-KEM to understand it, that is a good exercise, and [Inside the algorithms](../inside.md) will help; keep the result out of production.

Coding agents add some traps of their own, which the [next page](agents.md#agent-traps) covers.

**Check yourself:** you should now be able to say why a successful decapsulation proves nothing, which kinds of reuse are safe and which are not, why a restored backup is dangerous for LMS and XMSS but not for SLH-DSA, and where in your own system a 3,309-byte signature would not fit.

Previous: [Try it](lab.md). Next: [Coding agents](agents.md).
