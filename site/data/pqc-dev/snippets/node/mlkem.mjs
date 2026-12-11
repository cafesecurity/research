// ML-KEM-768 with Node.js's built-in crypto module (Node.js 24.7 or later, built with
// OpenSSL 3.5). Alice publishes a public key; Bob uses it to agree a 32-byte secret.
import { decapsulate, encapsulate, generateKeyPairSync, createPublicKey, timingSafeEqual } from 'node:crypto';

// Alice: generate a key pair and publish the public key (X.509 SubjectPublicKeyInfo, DER).
const alice = generateKeyPairSync('ml-kem-768');
const published = alice.publicKey.export({ type: 'spki', format: 'der' });

// Bob: parse Alice's key and encapsulate.
const alicePublic = createPublicKey({ key: published, type: 'spki', format: 'der' });
const { sharedKey: bobSecret, ciphertext } = encapsulate(alicePublic); // 32 and 1,088 bytes

// Alice: decapsulate. A ciphertext that was tampered with does not throw here:
// it returns a secret, just not Bob's.
const aliceSecret = decapsulate(alice.privateKey, ciphertext);

if (!timingSafeEqual(aliceSecret, bobSecret)) throw new Error('secrets differ');

// Do not use the secret directly as a key. Feed it to a key derivation function
// (crypto.hkdfSync) with the context of your protocol, or use HPKE or TLS instead.
console.log(`ML-KEM-768: ciphertext ${ciphertext.length} bytes, shared secret ${aliceSecret.length} bytes`);
