// Check which key exchange a TLS connection negotiated, with rustls.
// With its default features, rustls 0.23.48 uses aws-lc-rs and prefers the hybrid
// X25519MLKEM768, so there is nothing to switch on: the job is to confirm that you got it.
//
// To keep the example self-contained it talks to a server it starts itself. In your own
// code, call negotiated_key_exchange_group() on the connection you already have.
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Arc;

use rustls::pki_types::{PrivateKeyDer, ServerName};
use rustls::{ClientConfig, ClientConnection, NamedGroup, RootCertStore, ServerConfig};
use rustls::{ServerConnection, StreamOwned};

type Failure = Box<dyn std::error::Error + Send + Sync>;

fn main() -> Result<(), Failure> {
    // A throwaway certificate for the example server.
    let cert = rcgen::generate_simple_self_signed(vec!["localhost".to_string()])?;
    let cert_der = cert.cert.der().clone();
    let key_der = PrivateKeyDer::try_from(cert.signing_key.serialize_der())?;

    // Server: default settings.
    let server_config = Arc::new(
        ServerConfig::builder()
            .with_no_client_auth()
            .with_single_cert(vec![cert_der.clone()], key_der)?,
    );
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    let server = std::thread::spawn(move || -> Result<(), Failure> {
        let (socket, _) = listener.accept()?;
        let mut tls = StreamOwned::new(ServerConnection::new(server_config)?, socket);
        let mut byte = [0u8; 1];
        tls.read_exact(&mut byte)?;
        tls.write_all(&byte)?;
        Ok(())
    });

    // Client: default settings too.
    let mut roots = RootCertStore::empty();
    roots.add(cert_der)?;
    let client_config = Arc::new(
        ClientConfig::builder()
            .with_root_certificates(roots)
            .with_no_client_auth(),
    );
    let name = ServerName::try_from("localhost")?;
    let mut tls = StreamOwned::new(
        ClientConnection::new(client_config, name)?,
        TcpStream::connect(address)?,
    );
    tls.write_all(b"x")?;
    let mut byte = [0u8; 1];
    tls.read_exact(&mut byte)?;
    server.join().map_err(|_| "the server thread panicked")??;

    let group = tls
        .conn
        .negotiated_key_exchange_group()
        .map(|g| g.name())
        .ok_or("no key exchange group was negotiated")?;
    println!("negotiated key exchange: {group:?}");
    if group != NamedGroup::X25519MLKEM768 {
        // In production, log and alert here. Refuse the connection only if you know that
        // every peer supports the hybrid.
        return Err("the connection did not use the post-quantum hybrid".into());
    }
    Ok(())
}
