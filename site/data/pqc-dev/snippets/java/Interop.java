// Interoperability harness, Java side. ../interop.sh drives it and explains the phases.
// Usage: java Interop.java make|use|finish DIR ME OTHER...
// The JDK reads and writes keys in the standard DER wrappers (PKCS #8 and
// SubjectPublicKeyInfo), so this file adds and removes those to exchange raw bytes.
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.HexFormat;
import javax.crypto.KEM;

public class Interop {
    static final byte[] MESSAGE = "interop test message".getBytes();
    // DER prefixes: the algorithm identifier, then the raw key or the seed.
    static final byte[] KEM_SPKI = HexFormat.of().parseHex("308204b2300b0609608648016503040402038204a100");
    static final byte[] DSA_SPKI = HexFormat.of().parseHex("308207b2300b0609608648016503040312038207a100");
    static final byte[] KEM_SEED = HexFormat.of().parseHex("3054020100300b060960864801650304040204428040");
    static final byte[] DSA_SEED = HexFormat.of().parseHex("3034020100300b060960864801650304031204228020");
    static Path dir;
    static String me;

    static byte[] join(byte[] a, byte[] b) {
        byte[] out = Arrays.copyOf(a, a.length + b.length);
        System.arraycopy(b, 0, out, a.length, b.length);
        return out;
    }

    static byte[] read(String... parts) throws Exception {
        return Files.readAllBytes(Path.of(dir.toString(), parts));
    }

    static void write(String name, byte[] data) throws Exception {
        Files.write(dir.resolve(me).resolve(name), data);
    }

    static void report(String test, String from, String to, boolean ok) {
        System.out.println(test + " " + from + " " + to + " " + (ok ? "ok" : "FAIL"));
    }

    static PrivateKey privateKey(String algorithm, byte[] prefix, String seedFile) throws Exception {
        return KeyFactory.getInstance(algorithm)
            .generatePrivate(new PKCS8EncodedKeySpec(join(prefix, read(seedFile))));
    }

    static PublicKey publicKey(String algorithm, byte[] prefix, byte[] raw) throws Exception {
        return KeyFactory.getInstance(algorithm).generatePublic(new X509EncodedKeySpec(join(prefix, raw)));
    }

    public static void main(String[] args) throws Exception {
        String phase = args[0];
        dir = Path.of(args[1]);
        me = args[2];
        String[] others = Arrays.copyOfRange(args, 3, args.length);

        switch (phase) {
            case "make" -> {
                // The JDK has no public call that derives a public key from an imported seed,
                // so Java publishes keys it generates and tests seed import in the next phase.
                Files.createDirectories(dir.resolve(me));
                KeyPair kem = KeyPairGenerator.getInstance("ML-KEM-768").generateKeyPair();
                write("kem.pkcs8", kem.getPrivate().getEncoded());
                write("kem.pub", tail(kem.getPublic().getEncoded(), 1184));
                KeyPair dsa = KeyPairGenerator.getInstance("ML-DSA-65").generateKeyPair();
                write("dsa.pub", tail(dsa.getPublic().getEncoded(), 1952));
                write("dsa.sig0", sign(dsa.getPrivate()));
            }
            case "use" -> {
                PrivateKey seedKem = privateKey("ML-KEM-768", KEM_SEED, "seed.kem");
                PrivateKey seedDsa = privateKey("ML-DSA-65", DSA_SEED, "seed.dsa");
                for (String other : others) {
                    PublicKey theirKem = publicKey("ML-KEM-768", KEM_SPKI, read(other, "kem.pub"));
                    KEM.Encapsulated sent = KEM.getInstance("ML-KEM").newEncapsulator(theirKem).encapsulate();
                    write("kem-to-" + other + ".ct", sent.encapsulation());
                    write("kem-to-" + other + ".ss", sent.key().getEncoded());
                    PublicKey theirDsa = publicKey("ML-DSA-65", DSA_SPKI, read(other, "dsa.pub"));
                    report("dsa-no-context", other, me, verify(theirDsa, read(other, "dsa.sig0")));
                    // Where their public key came from a shared seed, the key Java imports from
                    // the same seed must match it, or these checks fail.
                    if (Files.exists(dir.resolve(other).resolve("from-seed-kem"))) {
                        byte[] opened = KEM.getInstance("ML-KEM").newDecapsulator(seedKem)
                            .decapsulate(sent.encapsulation()).getEncoded();
                        report("seed-kem", other, me, MessageDigest.isEqual(opened, sent.key().getEncoded()));
                    }
                    if (Files.exists(dir.resolve(other).resolve("from-seed-dsa"))) {
                        report("seed-dsa", other, me, verify(theirDsa, sign(seedDsa)));
                    }
                }
            }
            case "finish" -> {
                PrivateKey kem = KeyFactory.getInstance("ML-KEM-768")
                    .generatePrivate(new PKCS8EncodedKeySpec(read(me, "kem.pkcs8")));
                for (String other : others) {
                    byte[] secret = KEM.getInstance("ML-KEM").newDecapsulator(kem)
                        .decapsulate(read(other, "kem-to-" + me + ".ct")).getEncoded();
                    report("kem", other, me, MessageDigest.isEqual(secret, read(other, "kem-to-" + me + ".ss")));
                }
            }
            default -> throw new IllegalArgumentException("usage: java Interop.java make|use|finish DIR ME OTHER...");
        }
    }

    static byte[] tail(byte[] data, int length) {
        return Arrays.copyOfRange(data, data.length - length, data.length);
    }

    static byte[] sign(PrivateKey key) throws Exception {
        Signature signer = Signature.getInstance("ML-DSA");
        signer.initSign(key);
        signer.update(MESSAGE);
        return signer.sign();
    }

    static boolean verify(PublicKey key, byte[] signature) throws Exception {
        Signature verifier = Signature.getInstance("ML-DSA");
        verifier.initVerify(key);
        verifier.update(MESSAGE);
        return verifier.verify(signature);
    }
}
