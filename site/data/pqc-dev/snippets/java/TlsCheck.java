// The post-quantum hybrid in Java's TLS (JDK 27 or later, JEP 527).
// JDK 27 offers X25519MLKEM768 first by default, so there is nothing to switch on. Java has
// no public method that reports which group a finished handshake used, so this example
// shows the two things you can do: check what your runtime offers, and, where you know the
// peer supports it, offer the hybrid alone so that a classical handshake cannot happen.
import java.util.Arrays;
import java.util.List;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;

public class TlsCheck {
    static final String HYBRID = "X25519MLKEM768";

    public static void main(String[] args) throws Exception {
        // 1. What does this runtime offer by default, and in what order of preference?
        SSLParameters defaults = SSLContext.getDefault().getDefaultSSLParameters();
        List<String> groups = Arrays.asList(defaults.getNamedGroups());
        System.out.println("named groups offered by default: " + groups);
        if (!groups.contains(HYBRID)) {
            throw new IllegalStateException(HYBRID + " is not offered: this needs JDK 27 or later, "
                    + "and jdk.tls.namedGroups or jdk.tls.disabledAlgorithms must not remove it");
        }
        if (!groups.get(0).equals(HYBRID)) {
            System.out.println("warning: " + HYBRID + " is offered but is not the first choice");
        }

        // 2. To insist on the hybrid for one connection, offer nothing else. Apply the
        //    parameters with SSLSocket.setSSLParameters, SSLEngine.setSSLParameters or
        //    HttpClient.newBuilder().sslParameters(...). The handshake then fails against a
        //    peer without the hybrid, so use this only where you control both ends.
        SSLParameters hybridOnly = SSLContext.getDefault().getDefaultSSLParameters();
        hybridOnly.setProtocols(new String[] {"TLSv1.3"});
        hybridOnly.setNamedGroups(new String[] {HYBRID});
        System.out.println("hybrid-only parameters: " + Arrays.toString(hybridOnly.getNamedGroups()));

        // To see what a real handshake chose, run with -Djavax.net.debug=ssl:handshake and
        // look for the key_share extension in the ServerHello.
    }
}
