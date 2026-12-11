// Interoperability harness, Rust side. ../../../interop.sh drives it and explains the phases.
// Usage: cargo run --bin interop -- make|use|finish DIR ME OTHER...
use aws_lc_rs::constant_time::verify_slices_are_equal;
use aws_lc_rs::kem::{Ciphertext, DecapsulationKey, EncapsulationKey, ML_KEM_768};
use aws_lc_rs::signature::{
    KeyPair, PqdsaKeyPair, UnparsedPublicKey, ML_DSA_65, ML_DSA_65_SIGNING,
};
use std::error::Error;
use std::fs;
use std::path::{Path, PathBuf};

const MESSAGE: &[u8] = b"interop test message";

fn report(test: &str, from: &str, to: &str, ok: bool) {
    println!("{test} {from} {to} {}", if ok { "ok" } else { "FAIL" });
}

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.len() < 3 {
        return Err("usage: interop make|use|finish DIR ME OTHER...".into());
    }
    let (phase, dir, me, others) = (&args[0], Path::new(&args[1]), &args[2], &args[3..]);
    let mine: PathBuf = dir.join(me);

    match phase.as_str() {
        "make" => {
            fs::create_dir_all(&mine)?;
            // aws-lc-rs 1.19 imports an ML-DSA seed but has no ML-KEM seed import, so the
            // ML-KEM key is generated here and kept in its expanded form for the last phase.
            let kem = DecapsulationKey::generate(&ML_KEM_768)?;
            fs::write(mine.join("kem.priv"), kem.key_bytes()?.as_ref())?;
            fs::write(
                mine.join("kem.pub"),
                kem.encapsulation_key()?.key_bytes()?.as_ref(),
            )?;
            let dsa = PqdsaKeyPair::from_seed(&ML_DSA_65_SIGNING, &fs::read(dir.join("seed.dsa"))?)
                .map_err(|_| "seed rejected")?;
            fs::write(mine.join("dsa.pub"), dsa.public_key().as_ref())?;
            let mut signature = vec![0u8; ML_DSA_65_SIGNING.signature_len()];
            let written = dsa.sign(MESSAGE, &mut signature)?;
            fs::write(mine.join("dsa.sig0"), &signature[..written])?;
            fs::write(mine.join("from-seed-dsa"), b"")?;
        }
        "use" => {
            for other in others {
                let theirs = dir.join(other);
                let key = EncapsulationKey::new(&ML_KEM_768, &fs::read(theirs.join("kem.pub"))?)
                    .map_err(|_| "key rejected")?;
                let (ciphertext, secret) = key.encapsulate()?;
                fs::write(mine.join(format!("kem-to-{other}.ct")), ciphertext.as_ref())?;
                fs::write(mine.join(format!("kem-to-{other}.ss")), secret.as_ref())?;
                let public = fs::read(theirs.join("dsa.pub"))?;
                let verifier = UnparsedPublicKey::new(&ML_DSA_65, &public);
                let signature = fs::read(theirs.join("dsa.sig0"))?;
                report(
                    "dsa-no-context",
                    other,
                    me,
                    verifier.verify(MESSAGE, &signature).is_ok(),
                );
            }
        }
        "finish" => {
            let kem = DecapsulationKey::new(&ML_KEM_768, &fs::read(mine.join("kem.priv"))?)
                .map_err(|_| "key rejected")?;
            for other in others {
                let theirs = dir.join(other);
                let ciphertext = fs::read(theirs.join(format!("kem-to-{me}.ct")))?;
                let expected = fs::read(theirs.join(format!("kem-to-{me}.ss")))?;
                let received: Ciphertext = ciphertext.as_slice().into();
                let ok = kem.decapsulate(received).is_ok_and(|secret| {
                    verify_slices_are_equal(secret.as_ref(), &expected).is_ok()
                });
                report("kem", other, me, ok);
            }
        }
        _ => return Err("unknown phase".into()),
    }
    Ok(())
}
