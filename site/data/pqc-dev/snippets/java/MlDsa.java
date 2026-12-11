// ML-DSA-65 with the JDK's own provider (JDK 24 or later, JEP 497).
// The JDK API has no way to set a context string as of JDK 27; signatures use the empty
// context. To separate purposes, use a different key for each, or put a purpose label
// inside the message you sign.
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;

public class MlDsa {
    public static void main(String[] args) throws Exception {
        // Generate a key pair and publish the public key (X.509 SubjectPublicKeyInfo).
        KeyPair pair = KeyPairGenerator.getInstance("ML-DSA-65").generateKeyPair();
        byte[] published = pair.getPublic().getEncoded();

        byte[] message = "release 4.2.0, sha256:9f2c...".getBytes(StandardCharsets.UTF_8);

        // Sign. The JDK signs in hedged mode (fresh randomness in every signature), so two
        // signatures over the same message differ.
        Signature signer = Signature.getInstance("ML-DSA");
        signer.initSign(pair.getPrivate());
        signer.update(message);
        byte[] signature = signer.sign(); // 3,309 bytes

        // Verify, starting from the encoded public key as a receiver would.
        PublicKey publicKey = KeyFactory.getInstance("ML-DSA")
                .generatePublic(new X509EncodedKeySpec(published));
        Signature verifier = Signature.getInstance("ML-DSA");
        verifier.initVerify(publicKey);
        verifier.update(message);
        if (!verifier.verify(signature)) {
            throw new IllegalStateException("signature rejected");
        }

        // A changed message must fail.
        verifier.initVerify(publicKey);
        verifier.update("release 4.2.1".getBytes(StandardCharsets.UTF_8));
        if (verifier.verify(signature)) {
            throw new IllegalStateException("signature accepted for another message");
        }
        System.out.printf("ML-DSA-65: signature %d bytes, verified%n", signature.length);
    }
}
