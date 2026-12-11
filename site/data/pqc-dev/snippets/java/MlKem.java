// ML-KEM-768 with the JDK's own provider (JDK 24 or later, JEP 496).
// Alice publishes a public key; Bob uses it to agree a 32-byte secret with her.
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.spec.X509EncodedKeySpec;
import javax.crypto.KEM;
import javax.crypto.SecretKey;

public class MlKem {
    public static void main(String[] args) throws Exception {
        // Alice: generate a key pair and publish the public key (X.509 SubjectPublicKeyInfo).
        KeyPair alice = KeyPairGenerator.getInstance("ML-KEM-768").generateKeyPair();
        byte[] published = alice.getPublic().getEncoded();

        // Bob: parse Alice's key and encapsulate.
        PublicKey alicePublic = KeyFactory.getInstance("ML-KEM")
                .generatePublic(new X509EncodedKeySpec(published));
        KEM kem = KEM.getInstance("ML-KEM");
        KEM.Encapsulated sent = kem.newEncapsulator(alicePublic).encapsulate();
        byte[] ciphertext = sent.encapsulation(); // 1,088 bytes, sent to Alice
        SecretKey bobSecret = sent.key();         // 32 bytes

        // Alice: decapsulate. A ciphertext that was tampered with does not throw here:
        // it returns a secret, just not Bob's.
        SecretKey aliceSecret = kem.newDecapsulator(alice.getPrivate()).decapsulate(ciphertext);

        if (!MessageDigest.isEqual(aliceSecret.getEncoded(), bobSecret.getEncoded())) {
            throw new IllegalStateException("secrets differ");
        }
        // Do not use the secret directly as a key. Feed it to a key derivation function
        // (HKDF, in javax.crypto.KDF from JDK 25) with the context of your protocol,
        // or use HPKE or TLS instead.
        System.out.printf("ML-KEM-768: ciphertext %d bytes, shared secret %d bytes%n",
                ciphertext.length, aliceSecret.getEncoded().length);
    }
}
