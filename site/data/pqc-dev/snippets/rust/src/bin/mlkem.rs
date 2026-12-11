// ML-KEM-768 with aws-lc-rs (the kem module).
// Alice publishes an encapsulation key; Bob uses it to agree a 32-byte secret with her.
use aws_lc_rs::constant_time::verify_slices_are_equal;
use aws_lc_rs::kem::{Ciphertext, DecapsulationKey, EncapsulationKey, ML_KEM_768};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Alice: generate a key pair and publish the encapsulation key (1,184 bytes).
    let alice = DecapsulationKey::generate(&ML_KEM_768)?;
    let published = alice.encapsulation_key()?.key_bytes()?;

    // Bob: parse Alice's key and encapsulate.
    let alice_public = EncapsulationKey::new(&ML_KEM_768, published.as_ref())?;
    let (ciphertext, bob_secret) = alice_public.encapsulate()?; // 1,088 and 32 bytes

    // Alice: decapsulate what arrived. A ciphertext that was tampered with does not
    // return an error here: it returns a secret, just not Bob's.
    let received: Ciphertext = ciphertext.as_ref().into();
    let alice_secret = alice.decapsulate(received)?;

    verify_slices_are_equal(alice_secret.as_ref(), bob_secret.as_ref())
        .map_err(|_| "secrets differ")?;

    // Do not use the secret directly as a key. Feed it to a key derivation function
    // (aws_lc_rs::hkdf) with the context of your protocol, or use HPKE or TLS instead.
    println!(
        "ML-KEM-768: key {} bytes, ciphertext {} bytes, shared secret {} bytes",
        published.as_ref().len(),
        ciphertext.as_ref().len(),
        alice_secret.as_ref().len()
    );
    Ok(())
}
