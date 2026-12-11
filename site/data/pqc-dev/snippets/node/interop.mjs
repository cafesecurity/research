// Interoperability harness, Node.js side. ../interop.sh drives it and explains the phases.
// Usage: node interop.mjs make|use|finish DIR ME OTHER...
import {
  createPrivateKey, createPublicKey, decapsulate, encapsulate, sign, verify, timingSafeEqual,
} from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [phase, dir, me, ...others] = process.argv.slice(2);
const message = Buffer.from('interop test message');
const context = Buffer.from('example.com/interop/v1');
const read = (...p) => readFileSync([dir, ...p].join('/'));
const write = (name, data) => writeFileSync(`${dir}/${me}/${name}`, data);
const report = (test, from, to, ok) => console.log(`${test} ${from} ${to} ${ok ? 'ok' : 'FAIL'}`);

const kemKey = () => createPrivateKey({ key: read('seed.kem'), format: 'raw-seed', asymmetricKeyType: 'ml-kem-768' });
const dsaKey = () => createPrivateKey({ key: read('seed.dsa'), format: 'raw-seed', asymmetricKeyType: 'ml-dsa-65' });
const rawPublic = (key) => createPublicKey(key).export({ format: 'raw-public' });
const publicFrom = (raw, type) => createPublicKey({ key: raw, format: 'raw-public', asymmetricKeyType: type });

if (phase === 'make') {
  mkdirSync(`${dir}/${me}`, { recursive: true });
  write('kem.pub', rawPublic(kemKey()));
  write('dsa.pub', rawPublic(dsaKey()));
  write('dsa.sig', sign(null, message, { key: dsaKey(), context }));
  write('dsa.sig0', sign(null, message, dsaKey()));
  write('from-seed-kem', '');
  write('from-seed-dsa', '');
} else if (phase === 'use') {
  for (const other of others) {
    const { sharedKey, ciphertext } = encapsulate(publicFrom(read(other, 'kem.pub'), 'ml-kem-768'));
    write(`kem-to-${other}.ct`, ciphertext);
    write(`kem-to-${other}.ss`, sharedKey);
    const key = publicFrom(read(other, 'dsa.pub'), 'ml-dsa-65');
    if (existsSync(`${dir}/${other}/dsa.sig`)) {
      report('dsa-context', other, me, verify(null, message, { key, context }, read(other, 'dsa.sig')));
    }
    report('dsa-no-context', other, me, verify(null, message, key, read(other, 'dsa.sig0')));
  }
} else if (phase === 'finish') {
  for (const other of others) {
    const secret = decapsulate(kemKey(), read(other, `kem-to-${me}.ct`));
    report('kem', other, me, timingSafeEqual(secret, read(other, `kem-to-${me}.ss`)));
  }
} else {
  throw new Error('usage: node interop.mjs make|use|finish DIR ME OTHER...');
}
