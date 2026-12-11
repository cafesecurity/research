// The algorithms that /pqc/developers/lab/ uses, gathered into one global for the page's
// worker. Nothing else from the packages is included.
export { ml_kem512, ml_kem768, ml_kem1024 } from '@noble/post-quantum/ml-kem.js';
export { ml_dsa44, ml_dsa65, ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
export {
  slh_dsa_sha2_128f, slh_dsa_sha2_128s, slh_dsa_sha2_192f, slh_dsa_sha2_192s,
  slh_dsa_sha2_256f, slh_dsa_sha2_256s,
} from '@noble/post-quantum/slh-dsa.js';
// Classical algorithms from the same author, as a like-for-like baseline in the benchmark.
export { ed25519, x25519 } from '@noble/curves/ed25519.js';
