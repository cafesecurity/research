// Test harness, not a recipe: starts a local TLS server with default settings so that
// tls-check.mjs can be run without the internet. The workflow makes key.pem and cert.pem.
// Usage: node test-server.mjs key.pem cert.pem   (prints the port, serves one connection)
import fs from 'node:fs';
import tls from 'node:tls';

const [keyFile, certFile] = process.argv.slice(2);
const server = tls.createServer({ key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile), minVersion: 'TLSv1.3' }, (socket) => {
  socket.end();
  server.close();
});
server.listen(0, '127.0.0.1', () => console.log(server.address().port));
