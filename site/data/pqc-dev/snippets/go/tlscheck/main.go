// Check which key exchange a TLS connection negotiated (crypto/tls, Go 1.25 or later for
// ConnectionState.CurveID). Go has offered the hybrid X25519MLKEM768 by default since
// Go 1.24, so there is nothing to switch on: the job is to confirm that you got it.
//
// To keep the example self-contained it talks to a server it starts itself. In your own
// code, read ConnectionState().CurveID on the connection you already have.
package main

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"fmt"
	"log"
	"math/big"
	"time"
)

func main() {
	cert, pool := selfSigned("localhost")

	// Server: default settings. Leave CurvePreferences unset to keep Go's defaults.
	ln, err := tls.Listen("tcp", "127.0.0.1:0", &tls.Config{Certificates: []tls.Certificate{cert}})
	if err != nil {
		log.Fatal(err)
	}
	defer ln.Close()
	go func() {
		conn, err := ln.Accept()
		if err != nil {
			return
		}
		defer conn.Close()
		conn.(*tls.Conn).Handshake()
	}()

	// Client: default settings too.
	conn, err := tls.Dial("tcp", ln.Addr().String(), &tls.Config{RootCAs: pool, ServerName: "localhost"})
	if err != nil {
		log.Fatal(err)
	}
	defer conn.Close()

	group := conn.ConnectionState().CurveID
	fmt.Println("negotiated key exchange:", group)
	if group != tls.X25519MLKEM768 {
		// In production, log and alert here. Refuse the connection only if you know
		// that every peer supports the hybrid.
		log.Fatal("the connection did not use the post-quantum hybrid")
	}
}

// selfSigned makes a throwaway certificate for the example server.
func selfSigned(name string) (tls.Certificate, *x509.CertPool) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		log.Fatal(err)
	}
	tmpl := &x509.Certificate{
		SerialNumber: big.NewInt(1),
		Subject:      pkix.Name{CommonName: name},
		DNSNames:     []string{name},
		NotBefore:    time.Now().Add(-time.Minute),
		NotAfter:     time.Now().Add(time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, &key.PublicKey, key)
	if err != nil {
		log.Fatal(err)
	}
	leaf, err := x509.ParseCertificate(der)
	if err != nil {
		log.Fatal(err)
	}
	pool := x509.NewCertPool()
	pool.AddCert(leaf)
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key, Leaf: leaf}, pool
}
