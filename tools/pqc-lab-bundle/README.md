# Browser bundle for the post-quantum lab

The page [/pqc/developers/lab/](https://research.cafesecurity.com/pqc/developers/lab/) runs
ML-KEM, ML-DSA and SLH-DSA in the reader's browser. The site serves its own copy of the
code, in one file: `site/assets/javascripts/vendor/noble-pqc.js`. This folder builds it.

- **What is in it:** the algorithms named in `entry.mjs`, from `@noble/post-quantum` and
  `@noble/curves` (MIT licence, Paul Miller), at the exact versions in `package.json` and
  `package-lock.json`, which records a hash for every package.
- **To rebuild:** `npm ci --ignore-scripts && npm run build`. esbuild is pinned too, so the
  output is the same byte for byte. `noble-pqc.sha256` records its hash.
- **Checks:** `tests/pqc-lab.test.mjs` fails if the served file does not match the hash, and
  tests the bundle against Node.js's built-in ML-KEM and ML-DSA. The `bundle` job in
  `.github/workflows/pqc-snippets.yml` rebuilds the file and fails if it differs.
- **To update:** change the versions in `package.json`, run `npm install --ignore-scripts`,
  rebuild, run the tests, and update the versions named on the page and on the libraries page.

These libraries have not been independently audited and do not claim constant-time
execution. The page uses them for demonstration and says so.
