// Hybrid public key encryption (HPKE, RFC 9180) with the Go standard library
// (crypto/hpke). The key encapsulation is the hybrid of ML-KEM-768 and X25519 known as
// X-Wing. Its HPKE code point comes from an Internet-Draft, not yet from an RFC.
// Alice publishes a public key; Bob encrypts a message that only she can read.
package main

import (
	"bytes"
	"crypto/hpke"
	"fmt"
	"log"
)

func main() {
	kem, kdf, aead := hpke.MLKEM768X25519(), hpke.HKDFSHA256(), hpke.AES256GCM()

	// Alice: generate a key pair and publish the public key (1,216 bytes).
	alice, err := kem.GenerateKey()
	if err != nil {
		log.Fatal(err)
	}
	published := alice.PublicKey().Bytes()

	// Both sides must use the same info. It binds the message to your protocol and purpose.
	info := []byte("example.com/reports/v1")
	message := []byte("quarterly figures")

	// Bob: parse Alice's key and seal. The output is the encapsulated key (1,120 bytes)
	// followed by the ciphertext. Nothing here says who Bob is: sign the message if
	// Alice needs to know.
	alicePublic, err := kem.NewPublicKey(published)
	if err != nil {
		log.Fatal(err)
	}
	sealed, err := hpke.Seal(alicePublic, kdf, aead, info, message)
	if err != nil {
		log.Fatal(err)
	}

	// Alice: open. Unlike a bare ML-KEM decapsulation, this fails if anything was altered.
	opened, err := hpke.Open(alice, kdf, aead, info, sealed)
	if err != nil {
		log.Fatal("could not open: ", err)
	}
	if !bytes.Equal(opened, message) {
		log.Fatal("wrong plaintext")
	}

	// A different info must fail.
	if _, err := hpke.Open(alice, kdf, aead, []byte("example.com/other/v1"), sealed); err == nil {
		log.Fatal("opened under the wrong info")
	}
	fmt.Printf("HPKE with X-Wing: public key %d bytes, sealed message %d bytes for %d bytes of plaintext\n",
		len(published), len(sealed), len(message))
}
