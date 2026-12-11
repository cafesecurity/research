// Builds site/assets/javascripts/vendor/noble-pqc.js from the pinned packages.
// Run: npm ci --ignore-scripts && npm run build   (see README.md)
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const out = new URL('../../site/assets/javascripts/vendor/noble-pqc.js', import.meta.url).pathname;
const version = (name) =>
  JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, import.meta.url))).version;
const banner = `/*! Bundle for research.cafesecurity.com/pqc/developers/lab/. Do not edit: built by
 * tools/pqc-lab-bundle from @noble/post-quantum ${version('@noble/post-quantum')}, @noble/curves ${version('@noble/curves')} and
 * @noble/hashes ${version('@noble/hashes')} (MIT licence, (c) Paul Miller, paulmillr.com). Licence text:
 * site/assets/javascripts/vendor/noble-LICENSE.txt. These libraries have not been
 * independently audited and do not claim constant-time execution: for demonstration. */`;

await build({
  entryPoints: [new URL('entry.mjs', import.meta.url).pathname],
  bundle: true,
  format: 'iife',
  globalName: 'NoblePQC',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  banner: { js: banner },
  outfile: out,
});
const digest = createHash('sha256').update(readFileSync(out)).digest('hex');
writeFileSync(new URL('noble-pqc.sha256', import.meta.url), `${digest}  noble-pqc.js\n`);
console.log(`${out}: ${readFileSync(out).length} bytes, sha256 ${digest}`);
