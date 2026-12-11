// ML-DSA-65 with Node.js's built-in crypto module (Node.js 24.6 or later for ML-DSA,
// 24.8 or later for the context option; built with OpenSSL 3.5).
import { createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';

// Generate a key pair and publish the public key (X.509 SubjectPublicKeyInfo, DER).
const pair = generateKeyPairSync('ml-dsa-65');
const published = pair.publicKey.export({ type: 'spki', format: 'der' });

// The context separates signatures made for different purposes with one key.
// Signer and verifier must use the same one. At most 255 bytes.
const context = Buffer.from('example.com/release-signing/v1');
const message = Buffer.from('release 4.2.0, sha256:9f2c...');

// Sign. The algorithm argument is null because ML-DSA hashes the message itself. Signing
// is hedged (fresh randomness in every signature), so two signatures over the same
// message differ.
const signature = sign(null, message, { key: pair.privateKey, context }); // 3,309 bytes

// Verify, starting from the encoded public key as a receiver would.
const publicKey = createPublicKey({ key: published, type: 'spki', format: 'der' });
if (!verify(null, message, { key: publicKey, context }, signature)) {
  throw new Error('signature rejected');
}

// A different context must fail, even with the right key and message.
const other = Buffer.from('example.com/login/v1');
if (verify(null, message, { key: publicKey, context: other }, signature)) {
  throw new Error('signature accepted under the wrong context');
}
console.log(`ML-DSA-65: signature ${signature.length} bytes, verified`);
