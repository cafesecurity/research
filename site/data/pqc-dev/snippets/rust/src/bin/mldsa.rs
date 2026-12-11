// ML-DSA-65 with aws-lc-rs (the signature module; stable from version 1.18).
// This interface has no way to set a context string as of version 1.19: signatures use
// the empty context. To separate purposes, use a different key for each, or put a purpose
// label inside the message you sign.
use aws_lc_rs::signature::{
    KeyPair, PqdsaKeyPair, UnparsedPublicKey, ML_DSA_65, ML_DSA_65_SIGNING,
};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Generate a key pair and publish the public key (1,952 bytes).
    let key_pair = PqdsaKeyPair::generate(&ML_DSA_65_SIGNING)?;
    let published = key_pair.public_key().as_ref().to_vec();

    let message = b"release 4.2.0, sha256:9f2c...";

    // Sign. Signing is hedged (fresh randomness in every signature), so two signatures
    // over the same message differ.
    let mut signature = vec![0u8; ML_DSA_65_SIGNING.signature_len()];
    let written = key_pair.sign(message, &mut signature)?; // 3,309 bytes
    signature.truncate(written);

    // Verify, starting from the encoded public key as a receiver would.
    let public_key = UnparsedPublicKey::new(&ML_DSA_65, &published);
    public_key
        .verify(message, &signature)
        .map_err(|_| "signature rejected")?;

    // A changed message must fail.
    if public_key.verify(b"release 4.2.1", &signature).is_ok() {
        return Err("signature accepted for another message".into());
    }
    println!(
        "ML-DSA-65: public key {} bytes, signature {} bytes, verified",
        published.len(),
        signature.len()
    );
    Ok(())
}
