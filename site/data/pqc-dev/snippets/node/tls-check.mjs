// Check which key exchange a TLS connection negotiated (Node.js 24 or later, built with
// OpenSSL 3.5). Node.js offers the hybrid X25519MLKEM768 by default, so there is nothing
// to switch on: the job is to confirm that you got it.
//
// Usage: node tls-check.mjs example.org [443]
import tls from 'node:tls';

const HYBRID = 'X25519MLKEM768';
const [host, port = '443'] = process.argv.slice(2);
if (!host) {
  console.error('usage: node tls-check.mjs <host> [port]');
  process.exit(2);
}

const socket = tls.connect({ host, port: Number(port), servername: host, minVersion: 'TLSv1.3' }, () => {
  // On a client socket this reports the group the server chose for the key exchange.
  const { type, name } = socket.getEphemeralKeyInfo();
  console.log(`${host}: ${socket.getProtocol()}, key exchange ${name} (${type})`);
  socket.end();
  if (name !== HYBRID) {
    // In production, log and alert here. Refuse the connection only if you know that
    // every peer supports the hybrid.
    console.error('the connection did not use the post-quantum hybrid');
    process.exitCode = 1;
  }
});
socket.on('error', (err) => {
  console.error(`${host}: ${err.message}`);
  process.exitCode = 1;
});
