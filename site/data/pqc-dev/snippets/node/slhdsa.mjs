// SLH-DSA-SHA2-128s with Node.js's built-in crypto module (Node.js 24.8 or later, built
// with OpenSSL 3.5). SLH-DSA is the hash-based signature: small keys, large signatures,
// slow signing.
import { createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';

// Generate a key pair and publish the public key (X.509 SubjectPublicKeyInfo, DER).
// The "s" parameter sets give the smallest signatures; the "f" sets sign faster.
const pair = generateKeyPairSync('slh-dsa-sha2-128s');
const published = pair.publicKey.export({ type: 'spki', format: 'der' });

const context = Buffer.from('example.com/firmware-signing/v1');
const message = Buffer.from('firmware 7.1.3, sha256:41be...');

// Sign. Expect this to take far longer than an ML-DSA signature.
const started = performance.now();
const signature = sign(null, message, { key: pair.privateKey, context }); // 7,856 bytes
const signingMs = Math.round(performance.now() - started);

// Verify, starting from the encoded public key as a receiver would.
const publicKey = createPublicKey({ key: published, type: 'spki', format: 'der' });
if (!verify(null, message, { key: publicKey, context }, signature)) {
  throw new Error('signature rejected');
}

// A changed message must fail.
if (verify(null, Buffer.from('firmware 7.1.4'), { key: publicKey, context }, signature)) {
  throw new Error('signature accepted for another message');
}
console.log(`SLH-DSA-SHA2-128s: signature ${signature.length} bytes, signed in ${signingMs} ms, verified`);
